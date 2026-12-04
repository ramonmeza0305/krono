import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize,
  Minimize,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AlbumProject,
  CutPace,
  ThemeConfig,
  TransitionStyle,
} from '../types/album';
import { sharedBeatEngine } from '../utils/beatEngine';
import { exportBeatReelWebM } from '../utils/exportStudio';

interface ShowtimePlayerProps {
  isOpen: boolean;
  album: AlbumProject;
  theme: ThemeConfig;
  onClose: () => void;
  onChangeCutPace: (pace: CutPace) => void;
  onOpenShare: () => void;
}

const TRANSITION_LABELS: Record<TransitionStyle, string> = {
  punch: 'Zoom por impacto',
  whip: 'Barrido lateral',
  flash: 'Destello al compás',
  dissolve: 'Disolvencia 35mm',
  shutter: 'Obturador rápido',
  glitch: 'Corte urbano',
};

export const ShowtimePlayer: React.FC<ShowtimePlayerProps> = ({
  isOpen,
  album,
  theme,
  onClose,
  onChangeCutPace,
  onOpenShare,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [beatFlash, setBeatFlash] = useState(false);
  const [beatScale, setBeatScale] = useState(1);
  const [activeTransition, setActiveTransition] = useState<TransitionStyle>(
    theme.transitions[0]
  );
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const items = album.items;
  const currentItem = items[currentIndex] || items[0];

  const beatsPerCut = useMemo(() => {
    if (album.cutPace === '1beat') return 1;
    if (album.cutPace === '2beat') return 2;
    return 4;
  }, [album.cutPace]);

  useEffect(() => {
    if (!isOpen) {
      sharedBeatEngine.stop();
      return;
    }
    setCurrentIndex(0);
    setIsPlaying(true);
  }, [isOpen]);

  useEffect(() => {
    sharedBeatEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (!isOpen || !isPlaying || items.length === 0) {
      sharedBeatEngine.stop();
      return;
    }

    let cutCounter = 0;
    void sharedBeatEngine.start(
      theme.id,
      theme.bpm,
      album.customAudioUrl,
      (beatIndex, isDownbeat) => {
        setBeatScale(isDownbeat ? 1.06 : 1.03);
        window.setTimeout(() => setBeatScale(1), 150);

        if (beatIndex > 0 && beatIndex % beatsPerCut === 0) {
          cutCounter++;
          const nextTrans =
            theme.transitions[cutCounter % theme.transitions.length];
          setActiveTransition(nextTrans);
          setBeatFlash(nextTrans === 'flash' || nextTrans === 'shutter');
          window.setTimeout(() => setBeatFlash(false), 160);
          setCurrentIndex((prev) => (prev + 1) % items.length);
        }
      }
    );

    return () => {
      sharedBeatEngine.stop();
    };
  }, [
    isOpen,
    isPlaying,
    theme.id,
    theme.bpm,
    theme.transitions,
    album.customAudioUrl,
    beatsPerCut,
    items.length,
  ]);

  // Real Web Audio AnalyserNode Spectrum Visualizer
  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;

    const drawSpectrum = () => {
      const canvas = spectrumCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const bytes = sharedBeatEngine.getFrequencyBytes();
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const bars = 32;
          const barW = Math.floor(w / bars) - 2;
          for (let i = 0; i < bars; i++) {
            const val = isPlaying ? bytes[i] || 12 : 8;
            const barH = Math.max(3, (val / 255) * h);
            ctx.fillStyle = i < 6 ? theme.accentHex : 'rgba(244,244,245,0.55)';
            ctx.fillRect(i * (barW + 2), h - barH, barW, barH);
          }
        }
      }
      rafId = requestAnimationFrame(drawSpectrum);
    };

    rafId = requestAnimationFrame(drawSpectrum);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isPlaying, theme.accentHex]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        } else {
          onClose();
        }
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
      if (e.key === 'ArrowRight' && items.length) {
        setCurrentIndex((p) => (p + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length) {
        setCurrentIndex((p) => (p - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, items.length, onClose]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!isOpen || !currentItem) return null;

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void containerRef.current.requestFullscreen().catch(() => {
        // Fallback already covers 100vw x 100vh
      });
    }
  };

  const handleExportVideo = async () => {
    if (exportProgress !== null) return;
    setIsPlaying(false);
    setExportProgress(0);
    try {
      await exportBeatReelWebM(album, theme, (pct) => setExportProgress(pct));
    } finally {
      setExportProgress(null);
    }
  };

  const getStageFrameClass = () => {
    if (album.aspectMode === '9:16') {
      return 'aspect-[9/16] h-[72vh] max-h-[760px] w-auto';
    }
    if (album.aspectMode === '1:1') {
      return 'aspect-square h-[68vh] max-h-[680px] w-auto';
    }
    return 'w-full max-w-6xl aspect-video';
  };

  const getTransitionTransform = () => {
    if (activeTransition === 'whip') return `scale(${beatScale * 1.04}) translate3d(0,0,0)`;
    if (activeTransition === 'glitch')
      return `scale(${beatScale * 1.03}) skewX(${beatFlash ? '1.5deg' : '0deg'})`;
    return `scale(${beatScale})`;
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Reproductor Showtime inmersivo"
      className="fixed inset-0 z-50 bg-[#050507] flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span style={{ color: theme.accentHex }} className="font-semibold">
              {theme.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{theme.bpm} BPM</span>
            <span aria-hidden="true">·</span>
            <span className="hidden sm:inline">{TRANSITION_LABELS[activeTransition]}</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
            {album.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportVideo}
            disabled={exportProgress !== null}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-700 text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>
              {exportProgress !== null
                ? `Renderizando ${exportProgress}%`
                : 'Exportar Video (.webm)'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            style={{
              backgroundColor: theme.accentHex,
              color: theme.accentTextHex,
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Compartir</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Showtime"
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Cinema Stage */}
      <div className="flex-1 flex items-center justify-center my-4 min-h-0">
        <div
          className={`relative rounded-2xl overflow-hidden border border-zinc-800 bg-black shadow-2xl mx-auto ${getStageFrameClass()}`}
        >
          <div
            style={{
              transform: getTransitionTransform(),
              transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="w-full h-full"
          >
            {currentItem.type === 'video' ? (
              <video
                key={currentItem.id}
                src={currentItem.url}
                autoPlay
                loop
                muted
                playsInline
                style={{ filter: theme.filterCss }}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                key={currentItem.id}
                src={currentItem.url}
                alt={currentItem.caption || currentItem.name}
                referrerPolicy="no-referrer"
                style={{ filter: theme.filterCss }}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="absolute inset-0 film-grain opacity-40 pointer-events-none" />
          <div
            style={{ opacity: beatFlash ? 0.32 : 0 }}
            className="absolute inset-0 bg-white pointer-events-none transition-opacity duration-150"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-300 mb-1.5">
                <span style={{ color: theme.accentHex }}>
                  {String(currentIndex + 1).padStart(2, '0')} /{' '}
                  {String(items.length).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentItem.timestampLabel || 'Momento'}</span>
              </div>
              <p className="font-display text-3xl sm:text-5xl font-bold text-white leading-none text-balance">
                {currentItem.caption || currentItem.name}
              </p>
            </div>

            <canvas
              ref={spectrumCanvasRef}
              width={180}
              height={38}
              className="hidden sm:block shrink-0"
            />
          </div>
        </div>
      </div>

      {/* Bottom Transport & Sequence Scrubber */}
      <div className="max-w-6xl w-full mx-auto space-y-3">
        <div className="flex gap-1.5">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Ir a ${item.caption || item.name}`}
              className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden cursor-pointer"
            >
              <div
                style={{
                  backgroundColor:
                    idx <= currentIndex ? theme.accentHex : 'transparent',
                }}
                className="h-full w-full transition-colors duration-150"
              />
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((p) => (p - 1 + items.length) % items.length)
              }
              aria-label="Clip anterior"
              className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentTextHex,
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Pausar ritmo</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Reproducir</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentIndex((p) => (p + 1) % items.length)}
              aria-label="Siguiente clip"
              className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
              className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="inline-flex items-center p-1 bg-zinc-900 rounded-lg border border-zinc-800">
            {(
              [
                { id: '1bar', label: 'Suave (4 beats)' },
                { id: '2beat', label: 'Dinámico (2 beats)' },
                { id: '1beat', label: 'Intenso (1 beat)' },
              ] as { id: CutPace; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeCutPace(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
      </div>
    </div>
  );
};
