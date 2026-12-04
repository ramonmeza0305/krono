import React, { useState } from 'react';
import { Check, Copy, Download, Eye, Link2, Share2, X } from 'lucide-react';
import { AlbumProject, ThemeConfig } from '../types/album';
import { serializeAlbumForSharing } from '../utils/storage';
import { exportCollagePng } from '../utils/exportStudio';

interface ShareModalProps {
  isOpen: boolean;
  album: AlbumProject;
  theme: ThemeConfig;
  onClose: () => void;
  onEnterGuestPreview: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  album,
  theme,
  onClose,
  onEnterGuestPreview,
}) => {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerateLink = async () => {
    setIsPublishing(true);
    setErrorMsg(null);
    try {
      const payload = await serializeAlbumForSharing(album);
      const res = await fetch('/api/albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error('No se pudo publicar el enlace.');
      }
      const data = (await res.json()) as { id: string };
      const url = `${window.location.origin}/?album=${data.id}`;
      setShareUrl(url);
    } catch {
      setErrorMsg(
        'Si subiste videos muy pesados (>14 MB), descárgalos en Video WebM o comparte la versión ligera.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    const targetUrl = shareUrl || window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: album.title,
          text: `Revive "${album.title}" en Krono al ritmo de la música`,
          url: targetUrl,
        });
      } catch {
        // user cancelled
      }
    }
  };

  const whatsappHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Mira nuestro álbum "${album.title}" en Krono: ${shareUrl}`
      )}`
    : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compartir álbum con amigos"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#0B0B0E] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-zinc-400 mb-1">
              {theme.name} · {album.items.length} momentos
            </p>
            <h2 className="font-display text-3xl font-bold text-zinc-50">
              Compartir con amigos
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de compartir"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          Genera un enlace directo para que tus amigos abran el álbum en modo Showtime inmersivo y
          exploren el collage sin distracciones de edición.
        </p>

        {!shareUrl ? (
          <button
            type="button"
            onClick={handleGenerateLink}
            disabled={isPublishing || album.items.length === 0}
            style={{
              backgroundColor: theme.accentHex,
              color: theme.accentTextHex,
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer mb-4"
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>
              {isPublishing ? 'Preparando enlace compartido...' : 'Crear enlace para amigos'}
            </span>
          </button>
        ) : (
          <div className="mb-5 space-y-3">
            <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-900 border border-zinc-700">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Enlace para compartir"
                className="flex-1 bg-transparent text-xs font-mono-tabular text-zinc-200 px-2 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  backgroundColor: theme.accentHex,
                  color: theme.accentTextHex,
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-200 hover:bg-zinc-900 transition-colors"
                >
                  Enviar por WhatsApp
                </a>
              )}
              {typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartir ahora</span>
                </button>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-amber-400 mb-4 leading-relaxed">{errorMsg}</p>
        )}

        <div className="pt-5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterGuestPreview();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Vista previa de invitado</span>
          </button>

          <button
            type="button"
            onClick={() => void exportCollagePng(album, theme)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-zinc-800 text-zinc-300 hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Guardar PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};
