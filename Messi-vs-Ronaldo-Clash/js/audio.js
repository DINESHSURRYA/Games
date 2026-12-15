// Messi vs Ronaldo Clash — Synthesized Stadium Audio Engine (Web Audio API)

class StadiumAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.noiseBuffer = null;
    }

    init() {
        if (!this.ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) {
                this.ctx = new Ctx();
                this._buildNoiseBuffer();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    unlock() {
        this.init();
    }

    setMuted(flag) {
        this.muted = Boolean(flag);
    }

    ready() {
        if (this.muted) return false;
        this.init();
        return Boolean(this.ctx);
    }

    _buildNoiseBuffer() {
        if (!this.ctx) return;
        const sr = this.ctx.sampleRate;
        const len = Math.floor(sr * 1.5);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
    }

    playKick(power = 0.6, isSuper = false) {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const p = Math.max(0.2, Math.min(1.4, power));

        // Low leather thump
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isSuper ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(isSuper ? 190 : 145 + p * 40, t);
        osc.frequency.exponentialRampToValueAtTime(38, t + (isSuper ? 0.2 : 0.11));

        gain.gain.setValueAtTime(Math.min(0.36, 0.16 * p + (isSuper ? 0.12 : 0)), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (isSuper ? 0.22 : 0.12));

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + (isSuper ? 0.23 : 0.13));

        // Crisp boot snap
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = isSuper ? 1900 : 1200;
            filter.Q.value = 1.4;
            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.09 * p, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
            src.connect(filter);
            filter.connect(ng);
            ng.connect(this.ctx.destination);
            src.start(t);
            src.stop(t + 0.06);
        }
    }

    playSuperShot(legendId) {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        this.playKick(1.3, true);

        if (legendId === 'messi') {
            // Silky crystalline banana curve shimmer
            const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'triangle';
                const st = t + idx * 0.04;
                osc.frequency.setValueAtTime(freq, st);
                osc.frequency.exponentialRampToValueAtTime(freq * 1.18, st + 0.22);
                g.gain.setValueAtTime(0.11, st);
                g.gain.exponentialRampToValueAtTime(0.001, st + 0.25);
                osc.connect(g);
                g.connect(this.ctx.destination);
                osc.start(st);
                osc.stop(st + 0.26);
            });
        } else {
            // Thunderous CR7 knuckleball rocket ignition
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(110, t);
            osc.frequency.exponentialRampToValueAtTime(340, t + 0.14);
            osc.frequency.exponentialRampToValueAtTime(65, t + 0.42);
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1600, t);
            filter.frequency.exponentialRampToValueAtTime(350, t + 0.42);
            g.gain.setValueAtTime(0.22, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
            osc.connect(filter);
            filter.connect(g);
            g.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.45);
        }
    }

    playGoal(legendId) {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;

        // 1. Stadium crowd roar swell
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(620, t);
            filter.frequency.linearRampToValueAtTime(1050, t + 0.35);
            filter.frequency.linearRampToValueAtTime(520, t + 1.35);
            filter.Q.value = 0.8;

            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.18, t + 0.18);
            g.gain.exponentialRampToValueAtTime(0.001, t + 1.42);

            src.connect(filter);
            filter.connect(g);
            g.connect(this.ctx.destination);
            src.start(t);
            src.stop(t + 1.45);
        }

        // 2. Victory stadium brass/synth fanfare
        const chord = legendId === 'messi'
            ? [392.0, 493.88, 587.33, 783.99]
            : [329.63, 415.30, 493.88, 659.25];
        chord.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i === chord.length - 1 ? 'triangle' : 'sawtooth';
            const st = t + i * 0.055;
            osc.frequency.setValueAtTime(freq, st);
            g.gain.setValueAtTime(0.09, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.65);

            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 1800;

            osc.connect(lp);
            lp.connect(g);
            g.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + 0.68);
        });
    }

    playPostClang() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const freqs = [620, 948, 1480];
        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.12 / (idx + 1), t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.36);
        });
    }

    playSave() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        this.playKick(0.85, false);

        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, t + 0.04);
        osc.frequency.exponentialRampToValueAtTime(660, t + 0.22);
        g.gain.setValueAtTime(0.11, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t + 0.04);
        osc.stop(t + 0.25);
    }

    playDash() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, t);
        osc.frequency.exponentialRampToValueAtTime(920, t + 0.13);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
    }

    playPickup() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [587.33, 880, 1174.66].forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            const st = t + i * 0.045;
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.1, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + 0.17);
        });
    }

    playWhistle(kind = 'start') {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const blasts = kind === 'fulltime'
            ? [[0, 0.26], [0.34, 0.16], [0.58, 0.45]]
            : kind === 'goal'
                ? [[0, 0.24]]
                : [[0, 0.22]];

        blasts.forEach(([offset, dur]) => {
            const osc = this.ctx.createOscillator();
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            const g = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(2850, t + offset);
            lfo.type = 'sine';
            lfo.frequency.value = 34;
            lfoGain.gain.value = 110;

            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);

            g.gain.setValueAtTime(0.001, t + offset);
            g.gain.linearRampToValueAtTime(0.09, t + offset + 0.02);
            g.gain.setValueAtTime(0.085, t + offset + Math.max(0.03, dur - 0.04));
            g.gain.exponentialRampToValueAtTime(0.001, t + offset + dur);

            osc.connect(g);
            g.connect(this.ctx.destination);

            osc.start(t + offset);
            lfo.start(t + offset);
            osc.stop(t + offset + dur + 0.02);
            lfo.stop(t + offset + dur + 0.02);
        });
    }

    playChaos() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [240, 360, 520, 740].forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            const st = t + i * 0.045;
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.08, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + 0.19);
        });
    }
}

const sound = new StadiumAudioEngine();
