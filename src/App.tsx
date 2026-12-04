/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Play, Share2 } from 'lucide-react';
import { STARTER_ALBUM, THEMES } from './data/themes';
import { AlbumProject, CollageLayout, CutPace, MediaItem, ThemeId } from './types/album';
import {
  deleteMediaBlob,
  loadActiveAlbum,
  saveActiveAlbum,
  saveMediaBlob,
} from './utils/storage';
import { sharedBeatEngine } from './utils/beatEngine';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import { ThemeSelector } from './components/ThemeSelector';
import { MediaStudio } from './components/MediaStudio';
import { CollageStage } from './components/CollageStage';
import { ShowtimePlayer } from './components/ShowtimePlayer';
import { ShareModal } from './components/ShareModal';

function cleanBaseName(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

export default function App() {
  const [album, setAlbum] = useState<AlbumProject>(STARTER_ALBUM);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isShowtimeOpen, setIsShowtimeOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isGuestView, setIsGuestView] = useState(false);
  const [previewingThemeId, setPreviewingThemeId] = useState<ThemeId | null>(null);
  const [sharedLoadError, setSharedLoadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeTheme = THEMES[album.themeId] || THEMES.stadium;

  useEffect(() => {
    let active = true;

    const init = async () => {
      const params = new URLSearchParams(window.location.search);
      const sharedId = params.get('album');

      if (sharedId) {
        try {
          const res = await fetch(`/api/albums/${encodeURIComponent(sharedId)}`);
          if (res.ok) {
            const sharedAlbum = (await res.json()) as AlbumProject;
            if (active && sharedAlbum?.items) {
              setAlbum(sharedAlbum);
              setIsGuestView(true);
              setIsLoaded(true);
              return;
            }
          } else {
            if (active) {
              setSharedLoadError(
                'No encontramos ese enlace compartido; cargamos el álbum inicial.'
              );
            }
          }
        } catch {
          if (active) {
            setSharedLoadError(
              'No se pudo cargar el enlace compartido; cargamos tu álbum local.'
            );
          }
        }
      }

      const saved = await loadActiveAlbum();
      if (active && saved) {
        setAlbum(saved);
      }
      if (active) setIsLoaded(true);
    };

    void init();
    return () => {
      active = false;
      sharedBeatEngine.stop();
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || isGuestView) return;
    void saveActiveAlbum(album);
  }, [album, isLoaded, isGuestView]);

  const handleNavigate = (sectionId: string) => {
    if (sectionId === 'compartir') {
      setIsShareOpen(true);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTriggerUpload = () => {
    const studioEl = document.getElementById('estudio');
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      fileInputRef.current?.click();
    }, 220);
  };

  const handleSelectTheme = (themeId: ThemeId) => {
    const nextTheme = THEMES[themeId];
    setAlbum((prev) => ({
      ...prev,
      themeId,
      aspectMode: nextTheme.recommendedAspect,
      collageLayout: nextTheme.recommendedLayout,
    }));
  };

  const handleToggleAudioPreview = (themeId: ThemeId) => {
    if (previewingThemeId === themeId) {
      sharedBeatEngine.stop();
      setPreviewingThemeId(null);
      return;
    }
    const targetTheme = THEMES[themeId];
    setPreviewingThemeId(themeId);
    void sharedBeatEngine.start(themeId, targetTheme.bpm, undefined, () => {
      // beat pulse handled in full ShowtimePlayer
    });
  };

  const handleStartShowtime = () => {
    setPreviewingThemeId(null);
    sharedBeatEngine.stop();
    if (album.items.length > 0) {
      setIsShowtimeOpen(true);
    }
  };

  const handleUploadFiles = async (files: FileList) => {
    const newItems: MediaItem[] = [];
    for (const file of Array.from(files)) {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) continue;

      const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(id, file);
      const url = URL.createObjectURL(file);

      newItems.push({
        id,
        type: isVideo ? 'video' : 'image',
        url,
        name: file.name,
        caption: cleanBaseName(file.name) || 'Momento épico',
        timestampLabel: isVideo ? 'Clip de video' : 'Fotografía',
        featured: false,
        isStarterAsset: false,
      });
    }

    if (newItems.length > 0) {
      setAlbum((prev) => ({
        ...prev,
        items: [...prev.items, ...newItems],
      }));
    }
  };

  const handleUploadAudio = async (file: File) => {
    await saveMediaBlob(`${album.id}_audio`, file);
    const url = URL.createObjectURL(file);
    setAlbum((prev) => ({
      ...prev,
      customAudioName: file.name,
      customAudioUrl: url,
    }));
  };

  const handleClearCustomAudio = () => {
    void deleteMediaBlob(`${album.id}_audio`);
    setAlbum((prev) => ({
      ...prev,
      customAudioName: undefined,
      customAudioUrl: undefined,
    }));
  };

  const handleUpdateAlbumMeta = (patch: Partial<AlbumProject>) => {
    setAlbum((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateItem = (id: string, patch: Partial<MediaItem>) => {
    setAlbum((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const handleMoveItem = (id: string, direction: -1 | 1) => {
    setAlbum((prev) => {
      const idx = prev.items.findIndex((i) => i.id === id);
      if (idx < 0) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.items.length) return prev;
      const next = [...prev.items];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  };

  const handleRemoveItem = (id: string) => {
    void deleteMediaBlob(id);
    setAlbum((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
  };

  const handleResetStarter = () => {
    setAlbum(STARTER_ALBUM);
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col">
      <Header
        theme={activeTheme}
        isGuestView={isGuestView}
        onNavigate={handleNavigate}
        onTriggerUpload={handleTriggerUpload}
        onExitGuestView={() => setIsGuestView(false)}
      />

      {sharedLoadError && (
        <div className="bg-zinc-900 border-b border-zinc-800 px-6 py-2.5 text-center text-xs text-zinc-300">
          {sharedLoadError}
        </div>
      )}

      <main className="flex-1">
        <HeroShowcase
          album={album}
          theme={activeTheme}
          isGuestView={isGuestView}
          onStartShowtime={handleStartShowtime}
          onTriggerUpload={handleTriggerUpload}
        />

        {!isGuestView && (
          <>
            <ThemeSelector
              activeThemeId={album.themeId}
              previewingThemeId={previewingThemeId}
              onSelectTheme={handleSelectTheme}
              onToggleAudioPreview={handleToggleAudioPreview}
            />

            <MediaStudio
              album={album}
              theme={activeTheme}
              fileInputRef={fileInputRef}
              onUploadFiles={(files) => void handleUploadFiles(files)}
              onUploadAudio={(file) => void handleUploadAudio(file)}
              onClearCustomAudio={handleClearCustomAudio}
              onUpdateAlbumMeta={handleUpdateAlbumMeta}
              onUpdateItem={handleUpdateItem}
              onMoveItem={handleMoveItem}
              onRemoveItem={handleRemoveItem}
              onResetStarter={handleResetStarter}
            />
          </>
        )}

        <CollageStage
          album={album}
          theme={activeTheme}
          isGuestView={isGuestView}
          onChangeLayout={(collageLayout: CollageLayout) =>
            handleUpdateAlbumMeta({ collageLayout })
          }
          onStartShowtime={handleStartShowtime}
        />

        <section className="py-16 lg:py-20">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <p className="text-sm text-zinc-400 mb-2">
                  Listo para enviar al grupo o publicar en redes
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-zinc-50 text-balance mb-3">
                  Comparte el álbum con tus amigos en un solo clic
                </h2>
                <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                  Envía un enlace directo con modo de visualización inmersiva o exporta tu reel al
                  ritmo de la música y tu collage en alta definición.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleStartShowtime}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-zinc-700 text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Ver Showtime</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsShareOpen(true)}
                  style={{
                    backgroundColor: activeTheme.accentHex,
                    color: activeTheme.accentTextHex,
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>Compartir álbum</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800/80 py-8">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span>Krono · Álbumes, collages y reels sincronizados al ritmo</span>
          <span>2026</span>
        </div>
      </footer>

      <ShowtimePlayer
        isOpen={isShowtimeOpen}
        album={album}
        theme={activeTheme}
        onClose={() => setIsShowtimeOpen(false)}
        onChangeCutPace={(cutPace: CutPace) => handleUpdateAlbumMeta({ cutPace })}
        onOpenShare={() => {
          setIsShowtimeOpen(false);
          setIsShareOpen(true);
        }}
      />

      <ShareModal
        isOpen={isShareOpen}
        album={album}
        theme={activeTheme}
        onClose={() => setIsShareOpen(false)}
        onEnterGuestPreview={() => setIsGuestView(true)}
      />
    </div>
  );
}
