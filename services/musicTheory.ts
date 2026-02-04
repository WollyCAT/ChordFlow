import { ChordQuality } from '../types';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS: Record<string, string> = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };

function normalizeNote(note: string): string {
  return FLATS[note] || note;
}

function getNoteIndex(note: string): number {
  return NOTES.indexOf(normalizeNote(note));
}

function getNoteFromIndex(index: number): string {
  return NOTES[(index + 120) % 12];
}

export function analyzeChord(chordName: string): { root: string, quality: ChordQuality } {
  const match = chordName.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return { root: 'C', quality: ChordQuality.MAJOR };

  const root = match[1];
  const suffix = match[2];

  let quality = ChordQuality.MAJOR;
  if (suffix === 'm' || suffix === 'min') quality = ChordQuality.MINOR;
  else if (suffix === '7') quality = ChordQuality.DOMINANT;
  else if (suffix === 'maj7') quality = ChordQuality.MAJOR7;
  else if (suffix === 'm7') quality = ChordQuality.MINOR7;
  else if (suffix === 'dim') quality = ChordQuality.DIMINISHED;
  else if (suffix === 'aug') quality = ChordQuality.AUGMENTED;

  return { root, quality };
}

export function getSuggestions(currentChord: string): string[] {
  const { root, quality } = analyzeChord(currentChord);
  const rootIdx = getNoteIndex(root);
  const suggestions: string[] = [];

  // Circle of Fifths Logic
  const dominantIdx = (rootIdx + 7) % 12;
  const subdominantIdx = (rootIdx + 5) % 12;
  const relativeMinorIdx = (rootIdx + 9) % 12;
  const relativeMajorIdx = (rootIdx + 3) % 12;

  const domRoot = getNoteFromIndex(dominantIdx);
  const subRoot = getNoteFromIndex(subdominantIdx);
  
  if (quality === ChordQuality.MAJOR || quality === ChordQuality.MAJOR7) {
    // I -> V, IV, vi
    suggestions.push(`${domRoot}`); // V
    suggestions.push(`${subRoot}`); // IV
    suggestions.push(`${getNoteFromIndex(relativeMinorIdx)}m`); // vi
    suggestions.push(`${domRoot}7`); // V7
  } else if (quality === ChordQuality.MINOR || quality === ChordQuality.MINOR7) {
    // i -> V (harmonic minor), iv, III (relative major)
    suggestions.push(`${domRoot}m`); // v
    suggestions.push(`${domRoot}7`); // V7 (Dominant into minor)
    suggestions.push(`${subRoot}m`); // iv
    suggestions.push(`${getNoteFromIndex(relativeMajorIdx)}`); // III
  } else if (quality === ChordQuality.DOMINANT) {
      // V7 -> I (Resolution)
      const targetMajor = getNoteFromIndex(subdominantIdx); // Resolution down a 5th
      suggestions.push(`${targetMajor}`);
      suggestions.push(`${targetMajor}m`);
  }

  // Common passing chords or interesting chromatic shifts
  // Just standard diatonic neighbors for now
  
  // Dedup
  return Array.from(new Set(suggestions));
}
