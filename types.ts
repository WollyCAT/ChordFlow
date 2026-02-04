export type Language = 'en' | 'zh' | 'ja';

export enum ChordQuality {
  MAJOR = 'Major',
  MINOR = 'Minor',
  DOMINANT = 'Dominant',
  DIMINISHED = 'Diminished',
  AUGMENTED = 'Augmented',
  MAJOR7 = 'Major7',
  MINOR7 = 'Minor7',
}

export interface ChordNode {
  id: string;
  name: string; // e.g., "Cm"
  root: string; // e.g., "C"
  quality: ChordQuality;
  x: number;
  y: number;
  parentId: string | null;
  childrenIds: string[];
}

export interface ViewTransform {
  x: number;
  y: number;
  scale: number;
}

export interface Translations {
  [key: string]: {
    en: string;
    zh: string;
    ja: string;
  };
}

export interface ThemeColors {
  [ChordQuality.MAJOR]: string;
  [ChordQuality.MINOR]: string;
  [ChordQuality.DOMINANT]: string;
  [ChordQuality.DIMINISHED]: string;
  [ChordQuality.AUGMENTED]: string;
  [ChordQuality.MAJOR7]: string;
  [ChordQuality.MINOR7]: string;
}
