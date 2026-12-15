// Mega Ramp Stunt Jump — Procedural Web Audio SFX Engine

class StuntSoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.lastEngineTime = 0;
        this.lastBoostTime = 0;
        this.lastPinTime = 0;
        this.noiseBuffer = null;
    }

    unlock() {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                this.ctx = new AudioCtx();
                this._buildNoiseBuffer();
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
        } catch (e) {
            // Audio unavailable
        }
    }

    _buildNoiseBuffer() {
        if (!this.ctx) return;
        const length = this.ctx.sampleRate * 1.2;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
    }

    setMuted(m) {
        this.muted = Boolean(m);
    }

    _canPlay() {
        return !this.muted && this.ctx && this.ctx.state === 'running';
    }

    // Revving engine pitch climb on ramp
    playEngineRev(speedRatio = 0.5, boosting = false) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        if (now - this.lastEngineTime < 0.085) return;
        this.lastEngineTime = now;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const baseFreq = 62 + Math.min(1.8, speedRatio) * 165 + (boosting ? 55 : 0);

        osc.type = boosting ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.08);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(boosting ? 0.055 : 0.038, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.095);
    }

    // Rocket afterburner roar burst
    playAfterburnerRoar(superBoost = false) {
        if (!this._canPlay() || !this.noiseBuffer) return;
        const now = this.ctx.currentTime;
        if (now - this.lastBoostTime < 0.11) return;
        this.lastBoostTime = now;

        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(superBoost ? 520 : 340, now);
        filter.frequency.exponentialRampToValueAtTime(superBoost ? 1100 : 620, now + 0.14);
        filter.Q.value = 1.4;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(superBoost ? 0.11 : 0.07, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + 0.16);
    }

    // Turbo boost pad chevron chime on ramp
    playBoostPad(step = 0) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const f = 320 + step * 75;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.9, now + 0.16);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
    }

    // Launch off the mega ramp lip!
    playLaunchBoom() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.34);

        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.37);

        // Whoosh layer
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(400, now);
            filter.frequency.exponentialRampToValueAtTime(1800, now + 0.25);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.09, now);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

            src.connect(filter);
            filter.connect(nGain);
            nGain.connect(this.ctx.destination);
            src.start(now);
            src.stop(now + 0.3);
        }
    }

    // Flaming stunt ring whoosh + harmonic chord
    playRingWhoosh(combo = 1) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const semitone = Math.min(12, (combo - 1) * 2);
        const base = 440 * Math.pow(2, semitone / 12);

        [1, 1.25, 1.5].forEach((mult, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(base * mult, now + idx * 0.03);
            osc.frequency.exponentialRampToValueAtTime(base * mult * 1.18, now + idx * 0.03 + 0.22);

            gain.gain.setValueAtTime(0.001, now + idx * 0.03);
            gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.03 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.28);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.03);
            osc.stop(now + idx * 0.03 + 0.3);
        });

        // Fire whoosh
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(800, now);
            filter.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.08, now);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            src.connect(filter);
            filter.connect(ng);
            ng.connect(this.ctx.destination);
            src.start(now);
            src.stop(now + 0.24);
        }
    }

    // Flip combo chime
    playFlipChime(flipCount = 1) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        const base = notes[Math.min(notes.length - 1, Math.max(0, flipCount - 1))];

        [1, 1.5].forEach((m, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(base * m, now + i * 0.045);

            gain.gain.setValueAtTime(0.11, now + i * 0.045);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.25);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + i * 0.045);
            osc.stop(now + i * 0.045 + 0.26);
        });
    }

    // Giant bowling pin crash / scatter
    playPinCrash(intensity = 1) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        if (now - this.lastPinTime < 0.04) return;
        this.lastPinTime = now;

        // Crisp wooden knock + hollow clatter
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const pitch = 290 + Math.random() * 240;
        osc.type = 'square';
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.08);

        gain.gain.setValueAtTime(Math.min(0.14, 0.07 * intensity), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    // Explosive red barrel boom!
    playBarrelBoom() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        // Sub-bass explosion punch
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(24, now + 0.42);

        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);

        // Filtered explosion rumble noise
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1200, now);
            filter.frequency.exponentialRampToValueAtTime(120, now + 0.45);

            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.2, now);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

            src.connect(filter);
            filter.connect(ng);
            ng.connect(this.ctx.destination);
            src.start(now);
            src.stop(now + 0.5);
        }
    }

    // Windmill metallic clang
    playWindmillClank() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.16);

        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
    }

    // Landing impact / bounce thud
    playLandingImpact(strength = 0.7) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const s = Math.max(0.2, Math.min(1.4, strength));

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(110 * s, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);

        gain.gain.setValueAtTime(0.18 * s, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    // Trophy / Strike / Bullseye Fanfare
    playTrophyFanfare() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            const t = now + i * 0.075;
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.38);
        });
    }

    // Power-up / Chaos / Vehicle Switch sound
    playPowerUp() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        [392, 523.25, 783.99].forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            const t = now + i * 0.045;
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.22);
        });
    }

    playChaos() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.24);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
    }

    playSwitch() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }
}

const soundFX = new StuntSoundEngine();
