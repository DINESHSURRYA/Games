// Web Audio API Sound Synthesizer for Wood Bead Puzzle
// Zero external assets required; 100% reliable offline sound effects

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.volume = 0.7;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
            this.initialized = true;
        } catch (e) {
            console.warn("Web Audio API not supported", e);
        }
    }

    ensureContext() {
        if (!this.initialized) this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setMuted(mute) {
        this.muted = mute;
    }

    // Wooden Bead Lift: Crisp light wooden sliding click
    playLift() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.08);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(450, now);
        filter.Q.setValueAtTime(4, now);

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.25 * this.volume, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.09);

        // Add tiny secondary wooden friction tick
        this.playFrictionClick(now + 0.02, 700);
    }

    // Wooden Bead Drop: Deep resonant hollow wooden "thock / clack"
    playDrop(pitchModifier = 1) {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // Primary resonance: low hollow wooden body
        const osc1 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        osc1.type = 'sine';
        const baseFreq = (240 + Math.random() * 30) * pitchModifier;
        osc1.frequency.setValueAtTime(baseFreq, now);
        osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, now + 0.12);

        gain1.gain.setValueAtTime(0.5 * this.volume, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        // Hard impact clack (bandpassed noise / high triangle)
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(950 * pitchModifier, now);
        osc2.frequency.exponentialRampToValueAtTime(180, now + 0.04);

        gain2.gain.setValueAtTime(0.35 * this.volume, now);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        osc1.connect(gain1);
        gain1.connect(this.ctx.destination);

        osc2.connect(gain2);
        gain2.connect(this.ctx.destination);

        osc1.start(now);
        osc1.stop(now + 0.13);
        osc2.start(now);
        osc2.stop(now + 0.05);
    }

    playFrictionClick(startTime, freq) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.08 * this.volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.02);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.025);
    }

    // Invalid Move / Can't Drop: Dull low wooden bump
    playError() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.linearRampToValueAtTime(90, now + 0.14);

        gain.gain.setValueAtTime(0.4 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.16);
    }

    // Undo Sound: Quick backward sliding swoosh
    playUndo() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);

        gain.gain.setValueAtTime(0.25 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.13);
    }

    // UI Click
    playClick() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.15 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.035);
    }

    // Rod Completed / Color Stack Finished: Bright melodic chime
    playStackComplete() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
            const start = this.ctx.currentTime + idx * 0.06;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.22 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(start);
            osc.stop(start + 0.26);
        });
    }

    // Level Victory: Wooden Marimba / Kalimba Arpeggio + Fanfare
    playVictory() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        // Rich pentatonic wooden chime fanfare
        const notes = [
            { f: 392.00, t: 0.00, d: 0.25 }, // G4
            { f: 523.25, t: 0.10, d: 0.25 }, // C5
            { f: 659.25, t: 0.20, d: 0.25 }, // E5
            { f: 783.99, t: 0.30, d: 0.25 }, // G5
            { f: 880.00, t: 0.42, d: 0.25 }, // A5
            { f: 1046.50, t: 0.54, d: 0.60 } // C6
        ];

        const baseTime = this.ctx.currentTime;
        notes.forEach(note => {
            const now = baseTime + note.t;
            const osc = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(note.f, now);

            // Subtle harmonic overtone like wood marimba bar
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(note.f * 3, now);

            gain.gain.setValueAtTime(0.3 * this.volume, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + note.d);

            osc.connect(gain);
            osc2.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + note.d + 0.02);
            osc2.start(now);
            osc2.stop(now + note.d * 0.4);
        });
    }
}

window.sounds = new SoundEngine();
