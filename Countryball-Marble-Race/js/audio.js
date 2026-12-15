// Countryball Marble Race — Procedural Web Audio Synthesizer (Zero External Audio Files Needed)

class MarbleAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.unlocked = false;
        this.lastClinkTime = 0;
        this.lastBumperTime = 0;
        this.lastBoostTime = 0;
        this.scale = [
            329.63, 392.00, 440.00, 523.25, 587.33,
            659.25, 783.99, 880.00, 1046.50, 1174.66
        ];
        const autoUnlock = () => this.unlock();
        window.addEventListener('pointerdown', autoUnlock, { passive: true, once: true });
        window.addEventListener('keydown', autoUnlock, { passive: true, once: true });
        window.addEventListener('touchstart', autoUnlock, { passive: true, once: true });
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    unlock() {
        this.unlocked = true;
        this.init();
    }

    setMuted(flag) {
        this.muted = Boolean(flag);
    }

    isReady() {
        if (this.muted || !this.unlocked) return false;
        this.init();
        return Boolean(this.ctx && this.ctx.state === 'running');
    }

    playPegClink(intensity = 0.5) {
        if (!this.isReady()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastClinkTime < 38) return;
        this.lastClinkTime = nowMs;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const freq = this.scale[Math.floor(Math.random() * this.scale.length)] * (0.96 + Math.random() * 0.08);
        const vol = Math.min(0.11, Math.max(0.025, intensity * 0.095));

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.045);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    playBumperBoing() {
        if (!this.isReady()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastBumperTime < 50) return;
        this.lastBumperTime = nowMs;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.16);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
    }

    playBoostWhoosh() {
        if (!this.isReady()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastBoostTime < 90) return;
        this.lastBoostTime = nowMs;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
        filter.Q.value = 1.6;

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    playEliminationBuzz() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.26);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.17, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.29);
    }

    playChaosHorn() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const freqs = [311.13, 392.00, 466.16];
        freqs.forEach((f) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f * 0.96, now);
            osc.frequency.linearRampToValueAtTime(f, now + 0.05);
            osc.frequency.setValueAtTime(f, now + 0.26);
            osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.42);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 1500;

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.085, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.46);
        });
    }

    playBombBlast() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.3);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.34);
    }

    playCountdownBeep(go = false) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = go ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(go ? 880 : 523.25, now);
        if (go) osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.18);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(go ? 0.2 : 0.13, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.32 : 0.14));

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + (go ? 0.34 : 0.16));
    }

    playPowerUp(type) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        if (type === 'boost') {
            this.playBoostWhoosh();
            return;
        }
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        if (type === 'shake') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(98, now);
            osc.frequency.linearRampToValueAtTime(42, now + 0.35);
            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.4);
            return;
        }
        // slowmo
        osc.type = 'sine';
        osc.frequency.setValueAtTime(720, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.38);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.42);
    }

    playFinishCross(rank = 1) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const base = rank === 1 ? 783.99 : rank === 2 ? 659.25 : 587.33;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.14);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
    }

    playVictoryFanfare() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const notes = [
            { f: 523.25, t: 0.00, d: 0.15 },
            { f: 659.25, t: 0.11, d: 0.15 },
            { f: 783.99, t: 0.22, d: 0.18 },
            { f: 1046.50, t: 0.36, d: 0.52 },
            { f: 783.99, t: 0.36, d: 0.52 },
            { f: 1318.51, t: 0.48, d: 0.55 }
        ];
        notes.forEach((n) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            const st = now + n.t;
            osc.frequency.setValueAtTime(n.f, st);
            gain.gain.setValueAtTime(0.001, st);
            gain.gain.linearRampToValueAtTime(0.16, st + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, st + n.d);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(st);
            osc.stop(st + n.d + 0.04);
        });
    }
}

const soundFX = new MarbleAudioEngine();
