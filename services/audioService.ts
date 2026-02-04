class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  constructor() {
    // Lazy initialization
  }

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3; // Prevent clipping
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private getNoteFrequency(note: string, octave: number = 4): number {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const baseFreq = 261.63; // C4
    
    // Normalize flats to sharps for simplicity
    let normalizedNote = note.replace('b', '#');
    if (normalizedNote === 'Eb') normalizedNote = 'D#'; 
    if (normalizedNote === 'Bb') normalizedNote = 'A#';
    if (normalizedNote === 'Ab') normalizedNote = 'G#';
    if (normalizedNote === 'Db') normalizedNote = 'C#';
    if (normalizedNote === 'Gb') normalizedNote = 'F#';

    const index = notes.indexOf(normalizedNote);
    if (index === -1) return 0;

    // Relative to C4
    const semitones = index + (octave - 4) * 12;
    return baseFreq * Math.pow(2, semitones / 12);
  }

  private getChordNotes(root: string, quality: string): number[] {
    const rootFreq = this.getNoteFrequency(root, 4);
    const notes = [rootFreq];

    // Simple interval multipliers (Approximation for simplicity)
    const semitoneRatio = 1.059463;
    
    // 3rd
    if (quality.includes('m') && !quality.includes('dim')) { // Minor
      notes.push(rootFreq * Math.pow(semitoneRatio, 3));
    } else { // Major
      notes.push(rootFreq * Math.pow(semitoneRatio, 4));
    }

    // 5th
    if (quality.includes('dim')) {
      notes.push(rootFreq * Math.pow(semitoneRatio, 6));
    } else if (quality.includes('aug')) {
      notes.push(rootFreq * Math.pow(semitoneRatio, 8));
    } else {
      notes.push(rootFreq * Math.pow(semitoneRatio, 7));
    }

    // 7th
    if (quality.includes('maj7')) {
      notes.push(rootFreq * Math.pow(semitoneRatio, 11));
    } else if (quality.includes('7')) {
      notes.push(rootFreq * Math.pow(semitoneRatio, 10)); // Minor 7th
    }

    return notes;
  }

  public playChord(chordName: string) {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    // Parse root and quality roughly
    const match = chordName.match(/^([A-G][#b]?)(.*)$/);
    if (!match) return;

    const root = match[1];
    const quality = match[2] || '';
    
    const frequencies = this.getChordNotes(root, quality);

    frequencies.forEach(freq => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'sine'; // Soft tone
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0, this.ctx!.currentTime);
      gain.gain.linearRampToValueAtTime(0.5 / frequencies.length, this.ctx!.currentTime + 0.05); // Attack
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + 1.5); // Decay
      
      osc.connect(gain);
      gain.connect(this.masterGain!);
      
      osc.start();
      osc.stop(this.ctx!.currentTime + 1.5);
    });
  }
}

export const audioService = new AudioService();
