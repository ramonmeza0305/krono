import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Maximize2, Play, X } from 'lucide-react';
import { AlbumProject, CollageLayout, MediaItem, ThemeConfig } from '../types/album';
import { MediaThumb } from './MediaThumb';
import { exportCollagePng } from '../utils/exportStudio';

interface CollageStageProps {
  album: AlbumProject;
  theme: ThemeConfig;
  isGuestView: boolean;
  onChangeLayout: (layout: CollageLayout) => void;
  onStartShowtime: () => void;
}

export const CollageStage: React.FC<CollageStageProps> = ({
  album,
  theme,
  isGuestView,
  onChangeLayout,
  onStartShowtime,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % album.items.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + album.items.length) % album.items.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, album.items.length]);

  const handleDownloadPng = async () => {
    if (!album.items.length || isExporting) return;
    setIsExporting(true);
    try {
      await exportCollagePng(album, theme);
    } finally {
      setIsExporting(false);
    }
  };

  const layouts: { id: CollageLayout; label: string }[] = [
    { id: 'bento', label: 'Bento Pro' },
    { id: 'magazine', label: 'Portada Revista' },
    { id: 'strip', label: 'Tira Película' },
    { id: 'mosaic', label: 'Mosaico 9:16' },
  ];

  const renderTile = (item: MediaItem, idx: number, extraClasses: string) => (
    <button
      key={item.id}
      type="button"
      onClick={() => setLightboxIndex(idx)}
      className={`group relative rounded-2xl overflow-hidden border border-zinc-800/90 bg-zinc-950 text-left focus-visible:outline-2 focus-visible:outline-zinc-300 cursor-pointer ${extraClasses}`}
    >
      <MediaThumb
        item={item}
        filterCss={theme.filterCss}
        autoPlayVideo
        className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

      <div className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity duration-150">
        <Maximize2 className="w-3.5 h-3.5" />
      </div>

      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-300 mb-1">
          <span>{item.timestampLabel || `Toma ${idx + 1}`}</span>
          {item.type === 'video' && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: theme.accentHex }}>Video</span>
            </>
          )}
        </div>
        <p className="font-display text-xl sm:text-2xl font-bold text-white leading-tight line-clamp-2">
          {item.caption || item.name}
        </p>
      </div>
    </button>
  );

  const activeLightboxItem =
    lightboxIndex !== null ? album.items[lightboxIndex] : null;

  return (
    <section id="collage" className="border-b border-zinc-800/80 py-14 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm text-zinc-400 mb-2">
              {isGuestView ? 'Álbum compartido · Collage interactivo' : '03. Composición y descarga'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 text-balance">
              Collage interactivo del álbum
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isGuestView && (
              <div className="inline-flex items-center p-1 bg-zinc-900 rounded-lg border border-zinc-800">
                {layouts.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onChangeLayout(l.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      album.collageLayout === l.id
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!album.items.length || isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-700 text-zinc-100 hover:bg-zinc-900 transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{isExporting ? 'Generando PNG...' : 'Descargar Collage PNG'}</span>
            </button>

            <button
              type="button"
              onClick={onStartShowtime}
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentTextHex,
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg hover:brightness-110 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>Ver en Showtime</span>
            </button>
          </div>
        </div>

        {album.items.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 p-12 text-center text-sm text-zinc-400">
            Sube fotos o videos para armar el collage automáticamente.
          </div>
        ) : album.collageLayout === 'bento' ? (
          <div className="grid grid-cols-1 md:grid-cols-4 auto-rows-[230px] gap-4">
            {album.items.map((item, idx) => {
              const spanClass =
                idx === 0
                  ? 'md:col-span-2 md:row-span-2'
                  : idx === 3
                  ? 'md:col-span-2 md:row-span-1'
                  : 'md:col-span-1 md:row-span-1';
              return renderTile(item, idx, spanClass);
            })}
          </div>
        ) : album.collageLayout === 'magazine' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              {renderTile(album.items[0], 0, 'w-full h-[460px] lg:h-[560px]')}
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              {album.items.slice(1, 4).map((item, i) =>
                renderTile(item, i + 1, 'w-full h-[173px]')
              )}
            </div>
            {album.items.length > 4 && (
              <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {album.items.slice(4).map((item, i) =>
                  renderTile(item, i + 4, 'w-full h-[240px]')
                )}
              </div>
            )}
          </div>
        ) : album.collageLayout === 'strip' ? (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
            {album.items.map((item, idx) =>
              renderTile(item, idx, 'min-w-[290px] sm:min-w-[340px] h-[420px] snap-start shrink-0')
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {album.items.map((item, idx) =>
              renderTile(item, idx, 'aspect-[3/4]')
            )}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visor de detalle"
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs font-mono-tabular text-zinc-400">
              {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
              {String(album.items.length).padStart(2, '0')} ·{' '}
              {activeLightboxItem.timestampLabel}
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Cerrar visor"
              className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-100 hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
            <button
              type="button"
              onClick={() =>
                setLightboxIndex(
                  (lightboxIndex - 1 + album.items.length) % album.items.length
                )
              }
              aria-label="Anterior"
              className="hidden sm:flex w-11 h-11 rounded-full bg-zinc-900/90 border border-zinc-700 items-center justify-center text-white hover:bg-zinc-800 mr-4 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="max-w-5xl max-h-full w-full h-full flex items-center justify-center">
              {activeLightboxItem.type === 'video' ? (
                <video
                  src={activeLightboxItem.url}
                  controls
                  autoPlay
                  playsInline
                  style={{ filter: theme.filterCss }}
                  className="max-w-full max-h-[75vh] rounded-xl border border-zinc-800"
                />
              ) : (
                <img
                  src={activeLightboxItem.url}
                  alt={activeLightboxItem.caption || activeLightboxItem.name}
                  referrerPolicy="no-referrer"
                  style={{ filter: theme.filterCss }}
                  className="max-w-full max-h-[75vh] object-contain rounded-xl border border-zinc-800"
                />
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setLightboxIndex((lightboxIndex + 1) % album.items.length)
              }
              aria-label="Siguiente"
              className="hidden sm:flex w-11 h-11 rounded-full bg-zinc-900/90 border border-zinc-700 items-center justify-center text-white hover:bg-zinc-800 ml-4 shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="text-center max-w-2xl mx-auto">
            <p className="font-display text-2xl sm:text-3xl font-bold text-white">
              {activeLightboxItem.caption || activeLightboxItem.name}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
