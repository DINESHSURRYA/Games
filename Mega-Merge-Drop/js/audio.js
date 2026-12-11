// Mega Merge Drop — Procedural Web Audio Synthesizer (Zero External Audio Files Needed)

class MergeAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.lastBumpTime = 0;
        // Bright ascending C-major pentatonic frequencies across 3 octaves for euphoric combo chains
        this.scale = [
            261.63, 293.66, 329.63, 392.00, 440.00,
            523.25, 587.33, 659.25, 783.99, 880.00,
            1046.50, 1174.66, 1318.51, 1567.98, 1760.00
        ];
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

    playDrop(tier = 0) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        const baseFreq = Math.max(190, 460 - tier * 38);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * 1.25, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.09);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
    }

    playBump(intensity = 0.5) {
        if (!this.isReady()) return;
        const nowMs = performance.now();
        if (nowMs - this.lastBumpTime < 55) return;
        this.lastBumpTime = nowMs;

        const vol = Math.min(0.12, Math.max(0.02, intensity * 0.1));
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145 + Math.random() * 45, now);
        osc.frequency.exponentialRampToValueAtTime(62, now + 0.055);

        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.065);
    }

    playMerge(tier, combo = 1, isFever = false) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;

        const idx = Math.min(this.scale.length - 1, Math.max(0, tier + Math.min(4, combo - 1)));
        const freq = this.scale[idx] * (isFever ? 1.06 : 1.0);

        // 1. Crisp bubble pop / glassy chime
        const osc1 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq * 0.85, now);
        osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.035);
        osc1.frequency.exponentialRampToValueAtTime(freq * 1.02, now + 0.22);

        gain1.gain.setValueAtTime(0.001, now);
        gain1.gain.linearRampToValueAtTime(0.24, now + 0.012);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

        osc1.connect(gain1);
        gain1.connect(this.ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.27);

        // 2. Sparkle harmonic overtone
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 1.5, now + 0.02);
        osc2.frequency.exponentialRampToValueAtTime(freq * 2.0, now + 0.18);

        gain2.gain.setValueAtTime(0.001, now + 0.02);
        gain2.gain.linearRampToValueAtTime(0.11 + Math.min(0.08, combo * 0.015), now + 0.04);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        osc2.connect(gain2);
        gain2.connect(this.ctx.destination);
        osc2.start(now + 0.02);
        osc2.stop(now + 0.25);

        // 3. Punchy sub-bass thump for big tier merges (Tier 5+) or combos (3x+)
        if (tier >= 5 || combo >= 3) {
            const sub = this.ctx.createOscillator();
            const subGain = this.ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(125, now);
            sub.frequency.exponentialRampToValueAtTime(42, now + 0.24);

            subGain.gain.setValueAtTime(0.28, now);
            subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

            sub.connect(subGain);
            subGain.connect(this.ctx.destination);
            sub.start(now);
            sub.stop(now + 0.27);
        }
    }

    playSupernova() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];

        chord.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = i % 2 === 0 ? 'triangle' : 'sine';
            const t = now + i * 0.055;
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(f * 1.03, t + 0.55);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.68);
        });

        // Deep cosmic boom
        const boom = this.ctx.createOscillator();
        const boomGain = this.ctx.createGain();
        boom.type = 'sawtooth';
        boom.frequency.setValueAtTime(110, now);
        boom.frequency.exponentialRampToValueAtTime(28, now + 0.65);
        boomGain.gain.setValueAtTime(0.22, now);
        boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        boom.connect(boomGain);
        boomGain.connect(this.ctx.destination);
        boom.start(now);
        boom.stop(now + 0.7);
    }

    playFeverStart() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const notes = [440, 554.37, 659.25, 880, 1108.73];
        notes.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = now + idx * 0.055;
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.17, t + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.26);
        });
    }

    playPowerUp(type) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        if (type === 'quake') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(95, now);
            osc.frequency.linearRampToValueAtTime(42, now + 0.34);
            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.38);
            return;
        }

        if (type === 'laser') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(1350, now);
            osc.frequency.exponentialRampToValueAtTime(160, now + 0.22);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.25);
            return;
        }

        // Default sparkle (evolve / chaos / mystery)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.27);
    }

    playSwap() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playClutchSave() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        [523.25, 659.25, 1046.5].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = now + idx * 0.06;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.16, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.23);
        });
    }

    playDangerTick(urgency = 0.5) {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(620 + urgency * 340, now);
        gain.gain.setValueAtTime(0.07 + urgency * 0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    playGameOver() {
        if (!this.isReady()) return;
        const now = this.ctx.currentTime;
        const notes = [440, 392, 349.23, 261.63];
        notes.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = now + idx * 0.12;
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.25);

            gain.gain.setValueAtTime(0.18, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.3);
        });
    }
}

const soundFX = new MergeAudioEngine();
