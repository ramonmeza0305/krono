import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Film,
  Image as ImageIcon,
  Music,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AlbumProject, AspectMode, CutPace, MediaItem, ThemeConfig } from '../types/album';
import { MediaThumb } from './MediaThumb';

interface MediaStudioProps {
  album: AlbumProject;
  theme: ThemeConfig;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => void;
  onUploadAudio: (file: File) => void;
  onClearCustomAudio: () => void;
  onUpdateAlbumMeta: (patch: Partial<AlbumProject>) => void;
  onUpdateItem: (id: string, patch: Partial<MediaItem>) => void;
  onMoveItem: (id: string, direction: -1 | 1) => void;
  onRemoveItem: (id: string) => void;
  onResetStarter: () => void;
}

export const MediaStudio: React.FC<MediaStudioProps> = ({
  album,
  theme,
  fileInputRef,
  onUploadFiles,
  onUploadAudio,
  onClearCustomAudio,
  onUpdateAlbumMeta,
  onUpdateItem,
  onMoveItem,
  onRemoveItem,
  onResetStarter,
}) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <section id="estudio" className="border-b border-zinc-800/80 py-14 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm text-zinc-400 mb-2">
              02. Estudio de carga y secuencia
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 text-balance">
              Sube tus fotos, videos y música
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onResetStarter}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-300 border border-zinc-800 rounded-lg hover:bg-zinc-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restaurar álbum inicial</span>
            </button>
          </div>
        </div>

        {/* Album Metadata + Audio & Rhythm Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          <div className="lg:col-span-5 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-6 space-y-4">
            <div>
              <label
                htmlFor="album-title-input"
                className="block text-xs font-medium text-zinc-400 mb-1.5"
              >
                Título del álbum
              </label>
              <input
                id="album-title-input"
                type="text"
                value={album.title}
                onChange={(e) => onUpdateAlbumMeta({ title: e.target.value })}
                placeholder="Ej. Final Copa Barrio 2026"
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="album-subtitle-input"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Descripción breve
                </label>
                <input
                  id="album-subtitle-input"
                  type="text"
                  value={album.subtitle}
                  onChange={(e) => onUpdateAlbumMeta({ subtitle: e.target.value })}
                  placeholder="Mejores jugadas y festejo"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="album-date-input"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Fecha del evento
                </label>
                <input
                  id="album-date-input"
                  type="text"
                  value={album.eventDate}
                  onChange={(e) => onUpdateAlbumMeta({ eventDate: e.target.value })}
                  placeholder="29 Nov 2026"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-6 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-medium text-zinc-400 mb-2">
                  Cadencia de transiciones
                </p>
                <div className="inline-flex items-center p-1 bg-zinc-900 rounded-lg border border-zinc-800">
                  {(
                    [
                      { id: '1bar', label: 'Cada 4 beats' },
                      { id: '2beat', label: 'Cada 2 beats' },
                      { id: '1beat', label: 'Cada beat' },
                    ] as { id: CutPace; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateAlbumMeta({ cutPace: opt.id })}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        album.cutPace === opt.id
                          ? 'bg-zinc-100 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-400 mb-2">
                  Formato de pantalla
                </p>
                <div className="inline-flex items-center p-1 bg-zinc-900 rounded-lg border border-zinc-800">
                  {(
                    [
                      { id: '16:9', label: '16:9 Cine' },
                      { id: '9:16', label: '9:16 Reels' },
                      { id: '1:1', label: '1:1 Post' },
                    ] as { id: AspectMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateAlbumMeta({ aspectMode: opt.id })}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        album.aspectMode === opt.id
                          ? 'bg-zinc-100 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Music className="w-4 h-4 text-zinc-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-zinc-400">Pista musical sincronizada</p>
                  <p className="text-sm font-medium text-zinc-100 truncate">
                    {album.customAudioName || theme.trackTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadAudio(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-200 hover:bg-zinc-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Subir canción (MP3 / WAV)
                </button>
                {album.customAudioUrl && (
                  <button
                    type="button"
                    onClick={onClearCustomAudio}
                    aria-label="Usar pista integrada de la temática"
                    className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Drag and Drop Media Uploader */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border border-dashed p-8 text-center transition-colors duration-150 mb-10 ${
            isDragging
              ? 'border-zinc-300 bg-zinc-900/70'
              : 'border-zinc-700/80 bg-zinc-950/60 hover:border-zinc-500'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />

          <div className="max-w-lg mx-auto flex flex-col items-center">
            <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
              <Upload className="w-5 h-5 text-zinc-200" />
            </div>
            <h3 className="font-display text-2xl font-bold text-zinc-100 mb-1.5">
              Arrastra fotos y videos del partido o evento
            </h3>
            <p className="text-sm text-zinc-400 mb-5">
              Compatible con JPG, PNG, WebP, MP4, WebM y MOV. Todo se guarda en tu navegador y se
              sincroniza con el ritmo elegido.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentTextHex,
              }}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg hover:brightness-110 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Seleccionar archivos
            </button>
          </div>
        </div>

        {/* Media Sequence Grid */}
        {album.items.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-12 text-center">
            <p className="text-base font-medium text-zinc-200 mb-2">
              Aún no hay fotos ni videos en este álbum
            </p>
            <p className="text-sm text-zinc-400 mb-5">
              Sube tus archivos arriba o restaura el álbum deportivo inicial.
            </p>
            <button
              type="button"
              onClick={onResetStarter}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-100 text-zinc-950 hover:bg-white cursor-pointer"
            >
              Cargar álbum inicial
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {album.items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                  <MediaThumb item={item} filterCss={theme.filterCss} />

                  <div className="absolute inset-x-0 top-0 p-3 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 to-transparent">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-zinc-100">
                      {item.type === 'video' ? (
                        <Film className="w-3.5 h-3.5" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {String(idx + 1).padStart(2, '0')} ·{' '}
                        {item.type === 'video' ? 'Video' : 'Foto'}
                      </span>
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateItem(item.id, { featured: !item.featured })}
                        title={item.featured ? 'Quitar destacado' : 'Destacar en portada'}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          item.featured
                            ? 'bg-white text-black'
                            : 'bg-black/50 text-zinc-200 hover:bg-black/80'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        title="Eliminar elemento"
                        className="p-1.5 rounded-md bg-black/50 text-zinc-200 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) => onUpdateItem(item.id, { caption: e.target.value })}
                      placeholder="Título o frase del momento"
                      aria-label={`Pie de foto ${idx + 1}`}
                      className="w-full px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                    />
                    <input
                      type="text"
                      value={item.timestampLabel}
                      onChange={(e) =>
                        onUpdateItem(item.id, { timestampLabel: e.target.value })
                      }
                      placeholder="Ej. Minuto 89 · Remate"
                      aria-label={`Etiqueta de momento ${idx + 1}`}
                      className="w-full px-3 py-1.5 rounded-md bg-zinc-900/70 border border-zinc-800/80 text-xs font-mono-tabular text-zinc-300 focus:outline-none focus:border-zinc-500"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-zinc-800/80">
                    <span className="text-xs text-zinc-500 truncate max-w-[160px]">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveItem(item.id, -1)}
                        aria-label="Mover antes"
                        className="p-1.5 rounded-md text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === album.items.length - 1}
                        onClick={() => onMoveItem(item.id, 1)}
                        aria-label="Mover después"
                        className="p-1.5 rounded-md text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
