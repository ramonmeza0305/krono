import React from 'react';
import { Upload } from 'lucide-react';
import { ThemeConfig } from '../types/album';

interface HeaderProps {
  theme: ThemeConfig;
  isGuestView: boolean;
  onNavigate: (sectionId: string) => void;
  onTriggerUpload: () => void;
  onExitGuestView: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  isGuestView,
  onNavigate,
  onTriggerUpload,
  onExitGuestView,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#070709]/90 backdrop-blur-md border-b border-zinc-800/80">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-2xl font-bold tracking-tight text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-300"
        >
          Krono
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          {!isGuestView && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('estudio')}
                className="hover:text-zinc-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Estudio
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tematicas')}
                className="hover:text-zinc-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Temáticas
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onNavigate('collage')}
            className="hover:text-zinc-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Collage
          </button>
          <button
            type="button"
            onClick={() => onNavigate('compartir')}
            className="hover:text-zinc-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compartir
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          {isGuestView ? (
            <button
              type="button"
              onClick={onExitGuestView}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-zinc-100 text-zinc-950 hover:bg-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Volver al editor
            </button>
          ) : (
            <button
              type="button"
              onClick={onTriggerUpload}
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentTextHex,
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg hover:brightness-110 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Subir medios</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
