import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { THEME_LIST } from '../data/themes';
import { ThemeId } from '../types/album';

interface ThemeSelectorProps {
  activeThemeId: ThemeId;
  previewingThemeId: ThemeId | null;
  onSelectTheme: (themeId: ThemeId) => void;
  onToggleAudioPreview: (themeId: ThemeId) => void;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  activeThemeId,
  previewingThemeId,
  onSelectTheme,
  onToggleAudioPreview,
}) => {
  return (
    <section id="tematicas" className="border-b border-zinc-800/80 py-14 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm text-zinc-400 mb-2">
              01. Dirección visual y ritmo musical
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 text-balance">
              Temáticas diseñadas para cada historia
            </h2>
          </div>
          <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
            Cada temática ajusta el tempo en BPM, la coreografía de transiciones, el tratamiento
            fotográfico y la banda sonora base.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {THEME_LIST.map((theme) => {
            const isSelected = theme.id === activeThemeId;
            const isPreviewing = previewingThemeId === theme.id;

            return (
              <div
                key={theme.id}
                className={`rounded-2xl p-6 transition-colors duration-150 flex flex-col justify-between border ${
                  isSelected
                    ? 'bg-zinc-900/90 border-zinc-500'
                    : 'bg-zinc-950/80 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4 text-xs text-zinc-400">
                    <span className="font-medium text-zinc-200">{theme.audienceLabel}</span>
                    <span className="font-mono-tabular">{theme.bpm} BPM</span>
                  </div>

                  <div className="flex items-center gap-2.5 mb-2">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: theme.accentHex }}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-2xl font-bold text-zinc-50 tracking-tight">
                      {theme.name}
                    </h3>
                  </div>

                  <p className="text-sm font-medium text-zinc-300 mb-2">{theme.tagline}</p>
                  <p className="text-sm text-zinc-400 leading-relaxed mb-6">
                    {theme.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    style={
                      isSelected
                        ? { backgroundColor: theme.accentHex, color: theme.accentTextHex }
                        : undefined
                    }
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'hover:brightness-110'
                        : 'bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {isSelected ? 'Temática activa' : 'Aplicar temática'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleAudioPreview(theme.id)}
                    aria-label={
                      isPreviewing
                        ? `Detener audio de ${theme.name}`
                        : `Escuchar ritmo de ${theme.name}`
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white rounded-lg hover:bg-zinc-800/80 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPreviewing ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 shrink-0" />
                        <span>Detener</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Escuchar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
