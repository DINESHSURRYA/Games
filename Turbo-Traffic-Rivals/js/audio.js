// Turbo Traffic Rivals — Synthesized Engine Purr, Doppler Near-Miss & Nitro Audio

class TurboAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.engineOsc = null;
        this.engineGain = null;
        this.engineRunning = false;
        this.scale = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.5];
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
        if (!this.muted) this.ensureEngine();
    }

    setMuted(flag) {
        this.muted = Boolean(flag);
        if (this.engineGain && this.ctx) {
            this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.032, this.ctx.currentTime, 0.05);
        }
    }

    ready() {
        if (this.muted) return false;
        this.init();
        return Boolean(this.ctx);
    }

    ensureEngine() {
        if (!this.ctx || this.engineRunning) return;
        try {
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = 65;
            filter.type = 'lowpass';
            filter.frequency.value = 260;
            gain.gain.value = 0.001;

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();

            this.engineOsc = osc;
            this.engineFilter = filter;
            this.engineGain = gain;
            this.engineRunning = true;
        } catch (e) { /* ignore */ }
    }

    updateEngine(speedKmh, isBike, nitroActive, active) {
        if (!this.engineRunning || !this.ctx) return;
        const t = this.ctx.currentTime;
        if (this.muted || !active) {
            this.engineGain.gain.setTargetAtTime(0.0001, t, 0.08);
            return;
        }
        // Bikes whine crisp & high-RPM; Cars have a deep aggressive V8 rumble!
        const baseFreq = isBike ? 92 + speedKmh * 0.62 : 48 + speedKmh * 0.28;
        const targetFreq = nitroActive ? baseFreq * 1.38 : baseFreq;
        const targetCut = isBike ? 480 + speedKmh * 2.2 : 240 + speedKmh * 1.2;

        this.engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.06);
        this.engineFilter.frequency.setTargetAtTime(nitroActive ? targetCut * 1.6 : targetCut, t, 0.06);
        this.engineGain.gain.setTargetAtTime(nitroActive ? 0.055 : 0.028, t, 0.06);
    }

    playNearMiss(combo = 1, isLaneSplit = false) {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;

        // 1. Doppler whoosh sweep
        const wOsc = this.ctx.createOscillator();
        const wGain = this.ctx.createGain();
        wOsc.type = 'triangle';
        wOsc.frequency.setValueAtTime(isLaneSplit ? 680 : 480, t);
        wOsc.frequency.exponentialRampToValueAtTime(140, t + 0.14);
        wGain.gain.setValueAtTime(0.14, t);
        wGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        wOsc.connect(wGain);
        wGain.connect(this.ctx.destination);
        wOsc.start(t);
        wOsc.stop(t + 0.16);

        // 2. Ascending musical combo ding
        const note = this.scale[Math.min(this.scale.length - 1, Math.max(0, combo - 1))];
        const ding = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        ding.type = 'sine';
        ding.frequency.setValueAtTime(note * (isLaneSplit ? 1.25 : 1), t + 0.02);
        dGain.gain.setValueAtTime(0.001, t + 0.02);
        dGain.gain.linearRampToValueAtTime(0.16, t + 0.035);
        dGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        ding.connect(dGain);
        dGain.connect(this.ctx.destination);
        ding.start(t + 0.02);
        ding.stop(t + 0.24);
    }

    playCoin() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [987.77, 1318.51].forEach((f, i) => {
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            const st = t + i * 0.04;
            o.type = 'sine';
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.11, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
            o.connect(g);
            g.connect(this.ctx.destination);
            o.start(st);
            o.stop(st + 0.13);
        });
    }

    playNitroStart() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(160, t);
        o.frequency.exponentialRampToValueAtTime(640, t + 0.28);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t);
        o.stop(t + 0.34);
    }

    playSmash() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(190, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.24);
        g.gain.setValueAtTime(0.24, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t);
        o.stop(t + 0.28);
    }

    playPowerUp() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        [523.25, 659.25, 1046.5].forEach((f, i) => {
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            const st = t + i * 0.045;
            o.type = 'triangle';
            o.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.15, st);
            g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
            o.connect(g);
            g.connect(this.ctx.destination);
            o.start(st);
            o.stop(st + 0.2);
        });
    }

    playSirenBlip() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(640, t);
        o.frequency.linearRampToValueAtTime(920, t + 0.18);
        o.frequency.linearRampToValueAtTime(640, t + 0.36);
        g.gain.setValueAtTime(0.07, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t);
        o.stop(t + 0.4);
    }

    playCrash() {
        if (!this.ready()) return;
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(135, t);
        o.frequency.exponentialRampToValueAtTime(24, t + 0.48);
        g.gain.setValueAtTime(0.28, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t);
        o.stop(t + 0.54);
    }
}

const sound = new TurboAudioEngine();
