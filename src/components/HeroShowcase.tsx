import React from 'react';
import { Play, Upload } from 'lucide-react';
import { AlbumProject, ThemeConfig } from '../types/album';
import { MediaThumb } from './MediaThumb';

interface HeroShowcaseProps {
  album: AlbumProject;
  theme: ThemeConfig;
  isGuestView: boolean;
  onStartShowtime: () => void;
  onTriggerUpload: () => void;
}

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  album,
  theme,
  isGuestView,
  onStartShowtime,
  onTriggerUpload,
}) => {
  const heroItem = album.items.find((i) => i.featured) || album.items[0];
  const secondaryItem = album.items[1] || heroItem;
  const videoCount = album.items.filter((i) => i.type === 'video').length;
  const photoCount = album.items.filter((i) => i.type === 'image').length;

  return (
    <section id="top" className="border-b border-zinc-800/80">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400 mb-5">
                <span style={{ color: theme.accentHex }} className="font-semibold">
                  {theme.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{theme.audienceLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{album.eventDate}</span>
              </div>

              <h1 className="font-display text-5xl sm:text-6xl xl:text-7xl font-extrabold tracking-tight text-zinc-50 leading-[0.95] text-balance mb-6">
                {album.title}
              </h1>

              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl mb-8">
                {album.subtitle}. Convierte tus fotos y videos en un reel sincronizado al ritmo de
                la música y en un collage interactivo listo para compartir con tus amigos.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartShowtime}
                  style={{
                    backgroundColor: theme.accentHex,
                    color: theme.accentTextHex,
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold rounded-lg hover:brightness-110 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Iniciar Showtime al ritmo</span>
                </button>

                {!isGuestView && (
                  <button
                    type="button"
                    onClick={onTriggerUpload}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold rounded-lg border border-zinc-700 text-zinc-200 hover:bg-zinc-900 hover:border-zinc-500 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Añadir fotos y videos</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-zinc-800/80 flex items-center justify-between gap-6 text-xs text-zinc-400">
              <span>{theme.trackTitle}</span>
              <span className="font-mono-tabular text-zinc-300 shrink-0">{theme.bpm} BPM</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[340px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950 group">
              {heroItem ? (
                <MediaThumb
                  item={heroItem}
                  filterCss={theme.filterCss}
                  autoPlayVideo
                  className="lg:h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              ) : null}

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

              {secondaryItem && secondaryItem.id !== heroItem?.id && (
                <div className="hidden sm:block absolute top-5 right-5 w-32 h-24 rounded-xl overflow-hidden border border-white/15 shadow-2xl">
                  <MediaThumb item={secondaryItem} filterCss={theme.filterCss} />
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-mono-tabular text-zinc-300 mb-1">
                    {heroItem?.timestampLabel || 'Momento destacado'}
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
                    {heroItem?.caption || album.title}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onStartShowtime}
                  aria-label="Reproducir presentación inmersiva"
                  className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white hover:bg-white hover:text-black transition-colors duration-150 shrink-0 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-zinc-800/80 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-zinc-50">
              {photoCount} / {videoCount}
            </p>
            <p className="text-xs text-zinc-400 mt-1">Fotos y videos en el álbum</p>
          </div>
          <div>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-zinc-50">
              {theme.bpm} BPM
            </p>
            <p className="text-xs text-zinc-400 mt-1">Sincronización rítmica activa</p>
          </div>
          <div>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-zinc-50">
              {album.aspectMode}
            </p>
            <p className="text-xs text-zinc-400 mt-1">Encuadre listo para exportar</p>
          </div>
          <div>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-zinc-50">
              4 temáticas
            </p>
            <p className="text-xs text-zinc-400 mt-1">Estadio, Urbano, Editorial y Neón</p>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-800/80 py-3 overflow-hidden bg-zinc-950/60">
        <div className="animate-marquee text-xs font-medium text-zinc-400 tracking-wide">
          <span className="mx-6">Estadio Épico · 128 BPM</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Transiciones dinámicas al compás</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Pulso Urbano 9:16 para redes</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Collage interactivo exportable en PNG</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Comparte con amigos en un clic</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Estadio Épico · 128 BPM</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Transiciones dinámicas al compás</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Pulso Urbano 9:16 para redes</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Collage interactivo exportable en PNG</span>
          <span aria-hidden="true">·</span>
          <span className="mx-6">Comparte con amigos en un clic</span>
        </div>
      </div>
    </section>
  );
};
