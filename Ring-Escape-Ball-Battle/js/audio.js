// Ring Escape Ball Battle — Hypnotic Web Audio Melodic Synthesizer

class RingSynthAudio {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.muted = false;
        this.scaleId = 'pentatonic';
        this.noteStep = 0;
        this.lastBounceAudioTime = 0;
    }

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();

            // Dynamics compressor keeps 48-ball Multiply Chaos warm, musical & clip-free
            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
            this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
            this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
            this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
            this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 0.42;

            this.compressor.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    unlock() {
        this.ensureContext();
        if (window.BackgroundRuntime) {
            window.BackgroundRuntime.unlock();
        }
    }

    setMuted(muted) {
        this.muted = Boolean(muted);
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
        }
    }

    setScale(scaleId) {
        if (MUSICAL_SCALES[scaleId]) {
            this.scaleId = scaleId;
            this.noteStep = 0;
        }
    }

    resetMelody() {
        this.noteStep = 0;
    }

    getScale() {
        return MUSICAL_SCALES[this.scaleId] || MUSICAL_SCALES.pentatonic;
    }

    /**
     * Plays a crisp ascending musical bounce note from the active scale.
     * Returns the note object { name, hz } so the renderer can display floating musical notes!
     */
    playBounce(intensity = 1, ballCount = 1, pitchShift = 0) {
        const scale = this.getScale();
        const notes = scale.notes;
        const idx = (this.noteStep + Math.max(0, pitchShift)) % notes.length;
        const note = notes[idx];
        this.noteStep = (this.noteStep + 1) % notes.length;

        if (this.muted) return note;
        const ctx = this.ensureContext();
        if (!ctx) return note;

        // Soft rate limiter so 48 balls in Multiply mode create a sparkling arpeggio instead of noise
        const now = ctx.currentTime;
        const minGap = ballCount > 16 ? 0.036 : (ballCount > 6 ? 0.024 : 0.015);
        if (now - this.lastBounceAudioTime < minGap) {
            return note;
        }
        this.lastBounceAudioTime = now;

        const vel = Math.max(0.35, Math.min(1.15, intensity));
        const crowdAtten = ballCount > 8 ? Math.max(0.45, 1 / Math.sqrt(ballCount / 6)) : 1;
        const peakGain = 0.22 * vel * crowdAtten;

        // Primary melodic voice
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = scale.waveform;
        osc.frequency.setValueAtTime(note.hz, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(7200, note.hz * 5.2), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(420, note.hz * 1.4), now + scale.decay);
        filter.Q.value = 1.6;

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peakGain, now + scale.attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + scale.decay);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.compressor);

        osc.start(now);
        osc.stop(now + scale.decay + 0.03);

        // Shimmering harmonic overtone (octave bell ping)
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        over.type = scale.overtone;
        over.frequency.setValueAtTime(note.hz * 2, now);
        overGain.gain.setValueAtTime(0.0001, now);
        overGain.gain.linearRampToValueAtTime(peakGain * 0.28, now + 0.004);
        overGain.gain.exponentialRampToValueAtTime(0.0001, now + scale.decay * 0.65);

        over.connect(overGain);
        overGain.connect(this.compressor);
        over.start(now);
        over.stop(now + scale.decay * 0.7 + 0.02);

        return note;
    }

    /**
     * Resonant chord arpeggio + glass shimmer burst when a ring shatters!
     */
    playRingShatter(ringIndex = 0, totalRings = 10) {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const scale = this.getScale();
        const notes = scale.notes;
        const baseIdx = Math.min(notes.length - 5, Math.floor((ringIndex / Math.max(1, totalRings)) * (notes.length - 4)));

        // Ascending 4-note chord arpeggio
        scale.chordIntervals.forEach((interval, i) => {
            const n = notes[Math.min(notes.length - 1, baseIdx + interval)];
            const t = now + i * 0.038;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();

            osc.type = i % 2 === 0 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(n.hz, t);
            osc.frequency.exponentialRampToValueAtTime(n.hz * 1.006, t + 0.34);

            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.16, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

            osc.connect(g);
            g.connect(this.compressor);
            osc.start(t);
            osc.stop(t + 0.45);
        });

        // Sub punch for satisfying shatter thump
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(145 + ringIndex * 8, now);
        sub.frequency.exponentialRampToValueAtTime(48, now + 0.19);
        subGain.gain.setValueAtTime(0.24, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        sub.connect(subGain);
        subGain.connect(this.compressor);
        sub.start(now);
        sub.stop(now + 0.23);
    }

    /**
     * Crisp impulse kick sound when player clicks canvas or presses Space
     */
    playKick() {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(now);
        osc.stop(now + 0.12);
    }

    /**
     * Tactical power-up or chaos stinger
     */
    playPower(kind = 'boost') {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const seq = kind === 'shatter'
            ? [392, 523.25, 659.25, 1046.5]
            : kind === 'split'
                ? [440, 587.33, 880]
                : kind === 'reverse'
                    ? [659.25, 493.88, 392, 587.33]
                    : kind === 'rainbow'
                        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
                        : [329.63, 440, 587.33, 783.99];

        seq.forEach((hz, i) => {
            const t = now + i * 0.045;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(hz, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.14, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
            osc.connect(g);
            g.connect(this.compressor);
            osc.start(t);
            osc.stop(t + 0.26);
        });
    }

    /**
     * Subtle UI swap chime
     */
    playUI() {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(now);
        osc.stop(now + 0.09);
    }

    /**
     * Epic victory fanfare when escaping all rings or winning a 1v1 Duel!
     */
    playVictory() {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const scale = this.getScale();
        const notes = scale.notes;
        const picks = [
            notes[0], notes[2], notes[4], notes[5], notes[7], notes[notes.length - 1]
        ];

        picks.forEach((n, i) => {
            const t = now + i * 0.075;
            const dur = i === picks.length - 1 ? 0.72 : 0.28;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = i === picks.length - 1 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(n.hz, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.18, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc.connect(g);
            g.connect(this.compressor);
            osc.start(t);
            osc.stop(t + dur + 0.03);
        });
    }
}

const soundFX = new RingSynthAudio();
