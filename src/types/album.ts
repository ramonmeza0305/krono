export type ThemeId = 'stadium' | 'urban' | 'editorial' | 'nightfall';

export type TransitionStyle =
  | 'whip'
  | 'punch'
  | 'flash'
  | 'dissolve'
  | 'shutter'
  | 'glitch';

export type CutPace = '1bar' | '2beat' | '1beat';

export type AspectMode = '16:9' | '9:16' | '1:1';

export type CollageLayout = 'bento' | 'magazine' | 'strip' | 'mosaic';

export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  name: string;
  caption: string;
  timestampLabel: string;
  featured?: boolean;
  isStarterAsset?: boolean;
}

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  audienceLabel: string;
  tagline: string;
  description: string;
  bpm: number;
  accentHex: string;
  accentTextHex: string;
  surfaceTint: string;
  trackTitle: string;
  transitions: TransitionStyle[];
  recommendedAspect: AspectMode;
  recommendedLayout: CollageLayout;
  filterCss: string;
}

export interface AlbumProject {
  id: string;
  title: string;
  subtitle: string;
  eventDate: string;
  themeId: ThemeId;
  cutPace: CutPace;
  aspectMode: AspectMode;
  collageLayout: CollageLayout;
  customAudioName?: string;
  customAudioUrl?: string;
  items: MediaItem[];
}
