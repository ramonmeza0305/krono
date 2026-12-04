import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SHARE_DIR = path.join(process.cwd(), '.krono_shared');

function ensureShareDir() {
  if (!fs.existsSync(SHARE_DIR)) {
    fs.mkdirSync(SHARE_DIR, { recursive: true });
  }
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
}

async function startServer() {
  ensureShareDir();
  const app = express();

  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/albums', (req, res) => {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.items)) {
        res.status(400).json({ error: 'Formato de álbum inválido.' });
        return;
      }

      const id = crypto.randomBytes(5).toString('hex');
      const record = {
        ...payload,
        sharedId: id,
        sharedAt: new Date().toISOString(),
      };

      const filePath = path.join(SHARE_DIR, `${id}.json`);
      fs.writeFileSync(filePath, JSON.stringify(record), 'utf-8');

      res.status(201).json({ id });
    } catch (err) {
      console.error('Error saving shared album:', err);
      res.status(500).json({ error: 'No se pudo guardar el álbum para compartir.' });
    }
  });

  app.get('/api/albums/:id', (req, res) => {
    try {
      const id = sanitizeId(req.params.id || '');
      if (!id) {
        res.status(400).json({ error: 'Identificador inválido.' });
        return;
      }

      const filePath = path.join(SHARE_DIR, `${id}.json`);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Álbum compartido no encontrado o expirado.' });
        return;
      }

      const raw = fs.readFileSync(filePath, 'utf-8');
      res.json(JSON.parse(raw));
    } catch (err) {
      console.error('Error reading shared album:', err);
      res.status(500).json({ error: 'Error al cargar el álbum compartido.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Krono studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
