// Chat Chaos TNT Tower — Procedural Web Audio Synthesizer (Zero External Audio Files)

class VoxelAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.noiseBuffer = null;
        this.lastBoomTime = 0;
        this.lastPlaceTime = 0;
        this.lastFuseTime = 0;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
                this._createNoiseBuffer();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    _createNoiseBuffer() {
        if (!this.ctx) return;
        const length = this.ctx.sampleRate * 1.2;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
    }

    unlock() {
        this.init();
    }

    setMuted(flag) {
        this.muted = Boolean(flag);
    }

    isReady() {
        if (this.muted) return false;
        this.init();
        return Boolean(this.ctx);
    }

    // Sizzling TNT / Creeper fuse hiss
    playFuseHiss(duration = 0.28) {
        if (!this.isReady() || !this.noiseBuffer) return;
        const nowMs = performance.now();
        if (nowMs - this.lastFuseTime < 90) return;
        this.lastFuseTime = nowMs;

        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3400, now);
        filter.frequency.exponentialRampToValueAtTime(5800, now + duration);
        filter.Q.value = 1.8;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.085, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + duration + 0.02);
    }

    // Deep punchy voxel explosion boom + chain-reaction crunch
    playExplosion(power = 1.0, chainDepth = 0) {
        if (!this.isReady()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastBoomTime < 42) return;
        this.lastBoomTime = nowMs;

        const now = this.ctx.currentTime;
        const clampedPower = Math.min(2.2, Math.max(0.6, power));
        const dur = 0.28 + clampedPower * 0.18;

        // 1. Sub-bass punch drop
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        const startFreq = 115 + Math.min(55, chainDepth * 9);
        sub.frequency.setValueAtTime(startFreq, now);
        sub.frequency.exponentialRampToValueAtTime(28, now + dur);

        subGain.gain.setValueAtTime(Math.min(0.36, 0.22 * clampedPower), now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        sub.connect(subGain);
        subGain.connect(this.ctx.destination);
        sub.start(now);
        sub.stop(now + dur + 0.02);

        // 2. Crunchy low-pass filtered explosion rumble
        if (this.noiseBuffer) {
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.noiseBuffer;

            const lpf = this.ctx.createBiquadFilter();
            lpf.type = 'lowpass';
            lpf.frequency.setValueAtTime(980 + clampedPower * 420, now);
            lpf.frequency.exponentialRampToValueAtTime(140, now + dur);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(Math.min(0.30, 0.17 * clampedPower), now);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

            noise.connect(lpf);
            lpf.connect(nGain);
            nGain.connect(this.ctx.destination);
            noise.start(now);
            noise.stop(now + dur + 0.03);
        }

        // 3. Chain-reaction rising arcade crunch ping
        if (chainDepth > 0) {
            const ping = this.ctx.createOscillator();
            const pGain = this.ctx.createGain();
            ping.type = 'triangle';
            const f = Math.min(1200, 320 + chainDepth * 78);
            ping.frequency.setValueAtTime(f, now);
            ping.frequency.exponentialRampToValueAtTime(f * 1.32, now + 0.11);

            pGain.gain.setValueAtTime(0.11, now);
            pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

            ping.connect(pGain);
            pGain.connect(this.ctx.destination);
            ping.start(now);
            ping.stop(now + 0.14);
        }
    }

    // Metallic Iron Anvil Slam
    playAnvilSlam() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const freqs = [240, 587, 932, 1480];
        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = idx === 0 ? 'sawtooth' : 'square';
            osc.frequency.setValueAtTime(f, now);
            osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 0.22);

            gain.gain.setValueAtTime(idx === 0 ? 0.16 : 0.055, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.25);
        });
    }

    // Crisp voxel block place pop
    playBlockPlace(pitchBoost = 0) {
        if (!this.isReady()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastPlaceTime < 45) return;
        this.lastPlaceTime = nowMs;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const base = 310 + pitchBoost * 35 + Math.random() * 40;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.065);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
    }

    // Tactical Hero Power chimes (rebuild / shield / freeze)
    playHeroPower(type) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const chords = {
            rebuild: [392.0, 523.25, 659.25, 783.99],
            shield: [293.66, 440.0, 587.33, 880.0],
            freeze: [659.25, 880.0, 1174.66, 1567.98]
        };
        const notes = chords[type] || chords.shield;
        notes.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = now + i * 0.048;
            osc.type = type === 'freeze' ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(f * 1.04, t + 0.26);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.15, t + 0.018);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.30);
        });
    }

    // Quick UI click / biome switch
    playClick() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.065);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    // Core hit warning alarm
    playCoreHit() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
    }

    // Victory / Demolition Clear fanfare
    playVictory() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        notes.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = now + idx * 0.07;
            osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(f, t);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.44);
        });
    }

    // Tower Collapse / Core Shattered fanfare
    playCollapse() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const notes = [392.0, 349.23, 293.66, 220.0];
        notes.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = now + idx * 0.12;
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.26);

            gain.gain.setValueAtTime(0.14, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.29);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.30);
        });
    }
}

const soundFX = new VoxelAudioEngine();
