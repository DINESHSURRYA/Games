// Neon Ball Blitz — Procedural Web Audio ASMR Synth & Explosive SFX Engine

class BlitzAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.lastHitMs = 0;
        this.lastLaunchMs = 0;
        // Bright synth pentatonic scale for hypnotic rapid-fire brick bounces!
        this.notes = [
            329.63, 392.00, 440.00, 523.25, 587.33,
            659.25, 783.99, 880.00, 1046.50, 1174.66,
            1318.51, 1567.98, 1760.00
        ];
    }

    init() {
        if (!this.ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) this.ctx = new Ctx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    unlock() {
        this.init();
    }

    setMuted(m) {
        this.muted = Boolean(m);
    }

    ready() {
        if (this.muted) return false;
        this.init();
        return Boolean(this.ctx);
    }

    playLaunch() {
        if (!this.ready()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastLaunchMs < 42) return;
        this.lastLaunchMs = nowMs;

        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(220, t + 0.05);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.06);
    }

    playHit(combo = 1, isCrit = false) {
        if (!this.ready()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastHitMs < 24) return;
        this.lastHitMs = nowMs;

        const t = this.ctx.currentTime;
        const idx = Math.min(this.notes.length - 1, Math.floor(combo / 2) % this.notes.length);
        const freq = this.notes[idx] * (isCrit ? 1.25 : 1.0);

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isCrit ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.05, t + 0.055);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(isCrit ? 0.16 : 0.1, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);
    }

    playBreak(isBoss = false) {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;

        if (isBoss) {
            const chord = [261.63, 329.63, 392.00, 523.25, 659.25, 1046.5];
            chord.forEach((f, i) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                const st = t + i * 0.055;
                osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
                osc.frequency.setValueAtTime(f, st);
                gain.gain.setValueAtTime(0.14, st);
                gain.gain.exponentialRampToValueAtTime(0.001, st + 0.42);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(st);
                osc.stop(st + 0.44);
            });
            return;
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240 + Math.random() * 90, t);
        osc.frequency.exponentialRampToValueAtTime(85, t + 0.1);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
    }

    playBomb() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(32, t + 0.34);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
    }

    playLaser() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1240, t);
        osc.frequency.exponentialRampToValueAtTime(260, t + 0.16);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
    }

    playPickup() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [587.33, 880.00].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const st = t + idx * 0.045;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, st);
            gain.gain.setValueAtTime(0.13, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + 0.15);
        });
    }

    playLightning() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(980, t);
        osc.frequency.exponentialRampToValueAtTime(340, t + 0.08);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    playPerkSelect() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const st = t + i * 0.055;
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, st);
            gain.gain.setValueAtTime(0.16, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + 0.24);
        });
    }

    playGameOver() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [440, 392, 329.63, 246.94].forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const st = t + i * 0.12;
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, st);
            gain.gain.setValueAtTime(0.18, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + 0.3);
        });
    }
}

const sfx = new BlitzAudioEngine();
