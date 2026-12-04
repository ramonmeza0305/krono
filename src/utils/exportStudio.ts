import { AlbumProject, MediaItem, ThemeConfig } from '../types/album';
import { BeatEngine } from './beatEngine';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    img.src = src;
  });
}

function captureVideoPoster(src: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    const fallback = () => {
      if (ctx) {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      resolve(canvas);
    };

    video.onloadeddata = () => {
      video.currentTime = Math.min(0.5, video.duration / 3 || 0);
    };
    video.onseeked = () => {
      if (ctx) {
        canvas.width = video.videoWidth || 960;
        canvas.height = video.videoHeight || 540;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      resolve(canvas);
    };
    video.onerror = fallback;
    video.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  scale = 1
) {
  const targetRatio = dw / dh;
  const srcRatio = sw / sh;
  let drawW = dw * scale;
  let drawH = dh * scale;
  if (srcRatio > targetRatio) {
    drawH = dh * scale;
    drawW = drawH * srcRatio;
  } else {
    drawW = dw * scale;
    drawH = drawW / srcRatio;
  }
  const offsetX = dx + (dw - drawW) / 2;
  const offsetY = dy + (dh - drawH) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

export async function exportCollagePng(album: AlbumProject, theme: ThemeConfig): Promise<void> {
  const width = 1600;
  const height = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = theme.accentHex;
  ctx.fillRect(56, 52, 42, 4);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${theme.name.toUpperCase()} · ${album.eventDate}`, 114, 60);

  ctx.fillStyle = '#f4f4f5';
  ctx.font = '700 54px "Barlow Condensed", sans-serif';
  ctx.fillText(album.title, 56, 118);

  const items = album.items.slice(0, 6);
  const sources: { el: CanvasImageSource; w: number; h: number; item: MediaItem }[] = [];

  for (const item of items) {
    if (item.type === 'image') {
      try {
        const img = await loadImage(item.url);
        sources.push({ el: img, w: img.naturalWidth, h: img.naturalHeight, item });
      } catch {
        // skip broken
      }
    } else {
      const poster = await captureVideoPoster(item.url);
      sources.push({ el: poster, w: poster.width, h: poster.height, item });
    }
  }

  const gridTop = 152;
  const gridLeft = 56;
  const gridW = width - 112;
  const gridH = height - 210;
  const gap = 16;

  // Dynamic bento coordinates for up to 6 slots
  const colW = (gridW - gap * 2) / 3;
  const rowH = (gridH - gap) / 2;
  const slots = [
    { x: gridLeft, y: gridTop, w: colW * 1.45, h: gridH },
    { x: gridLeft + colW * 1.45 + gap, y: gridTop, w: colW * 0.85, h: rowH },
    { x: gridLeft + colW * 2.3 + gap * 2, y: gridTop, w: colW * 0.7 - gap, h: rowH },
    { x: gridLeft + colW * 1.45 + gap, y: gridTop + rowH + gap, w: colW * 0.75, h: rowH },
    {
      x: gridLeft + colW * 2.2 + gap * 2,
      y: gridTop + rowH + gap,
      w: colW * 0.8 - gap,
      h: rowH,
    },
  ];

  sources.slice(0, slots.length).forEach((src, i) => {
    const slot = slots[i];
    drawCoverImage(ctx, src.el, src.w, src.h, slot.x, slot.y, slot.w, slot.h, 1);

    const grad = ctx.createLinearGradient(0, slot.y + slot.h - 110, 0, slot.y + slot.h);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(slot.x, slot.y + slot.h - 110, slot.w, 110);

    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(src.item.caption || src.item.name, slot.x + 18, slot.y + slot.h - 24);
  });

  ctx.fillStyle = '#71717a';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(`KRONO STUDIO · ${theme.bpm} BPM`, 56, height - 24);

  const link = document.createElement('a');
  link.download = `${album.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-collage.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function exportBeatReelWebM(
  album: AlbumProject,
  theme: ThemeConfig,
  onProgress: (pct: number) => void
): Promise<void> {
  const isVertical = album.aspectMode === '9:16';
  const isSquare = album.aspectMode === '1:1';
  const width = isVertical ? 720 : isSquare ? 960 : 1280;
  const height = isVertical ? 1280 : isSquare ? 960 : 720;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const beatDurationMs = (60 / theme.bpm) * 1000;
  const beatsPerSlide = album.cutPace === '1beat' ? 1 : album.cutPace === '2beat' ? 2 : 4;
  const slideDurationMs = Math.max(700, beatDurationMs * beatsPerSlide);

  const prepared: {
    kind: 'image' | 'video';
    el: HTMLImageElement | HTMLVideoElement;
    w: number;
    h: number;
    item: MediaItem;
  }[] = [];

  for (const item of album.items) {
    if (item.type === 'image') {
      try {
        const img = await loadImage(item.url);
        prepared.push({ kind: 'image', el: img, w: img.naturalWidth, h: img.naturalHeight, item });
      } catch {
        // skip
      }
    } else {
      const video = document.createElement('video');
      video.src = item.url;
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      await new Promise<void>((res) => {
        video.onloadedmetadata = () => res();
        video.onerror = () => res();
      });
      void video.play();
      prepared.push({
        kind: 'video',
        el: video,
        w: video.videoWidth || 1280,
        h: video.videoHeight || 720,
        item,
      });
    }
  }

  if (!prepared.length) return;

  const totalDurationMs = prepared.length * slideDurationMs;
  const engine = new BeatEngine();
  const stream = canvas.captureStream(30);
  const audioStream = engine.getAudioStream();
  if (audioStream) {
    audioStream.getAudioTracks().forEach((track) => stream.addTrack(track));
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  let beatPulse = 0;
  await engine.start(theme.id, theme.bpm, album.customAudioUrl, () => {
    beatPulse = 1;
  });

  recorder.start(200);
  const startTime = performance.now();

  await new Promise<void>((resolve) => {
    const drawFrame = () => {
      const elapsed = performance.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / totalDurationMs) * 100));
      onProgress(pct);

      if (elapsed >= totalDurationMs) {
        resolve();
        return;
      }

      const idx = Math.min(prepared.length - 1, Math.floor(elapsed / slideDurationMs));
      const slideProgress = (elapsed % slideDurationMs) / slideDurationMs;
      const current = prepared[idx];

      beatPulse *= 0.88;
      const scale = 1.03 + slideProgress * 0.08 + beatPulse * 0.035;

      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, width, height);

      drawCoverImage(ctx, current.el, current.w, current.h, 0, 0, width, height, scale);

      // Flash beat hit at start of cut
      if (slideProgress < 0.14) {
        ctx.fillStyle = `rgba(255,255,255,${(0.14 - slideProgress) * 1.4})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Scrim + Caption
      const scrim = ctx.createLinearGradient(0, height - 180, 0, height);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, height - 180, width, 180);

      ctx.fillStyle = theme.accentHex;
      ctx.fillRect(36, height - 94, 28, 3);

      ctx.fillStyle = '#e4e4e7';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText(current.item.timestampLabel, 74, height - 86);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 34px "Barlow Condensed", sans-serif';
      ctx.fillText(current.item.caption || current.item.name, 36, height - 42);

      requestAnimationFrame(drawFrame);
    };

    requestAnimationFrame(drawFrame);
  });

  engine.stop();
  prepared.forEach((p) => {
    if (p.kind === 'video') {
      (p.el as HTMLVideoElement).pause();
    }
  });

  await new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
    recorder.stop();
  });

  const blob = new Blob(chunks, { type: 'video/webm' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${album.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-reel.webm`;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
