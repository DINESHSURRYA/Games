// World Cup Knockout Live — Procedural Web Audio Stadium SFX Engine

class StadiumAudio {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.masterGain = null;
        this.noiseBuffer = null;
    }

    unlock() {
        if (!this.ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            this.ctx = new Ctx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 0.45;
            this.masterGain.connect(this.ctx.destination);
            this._buildNoiseBuffer();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    _buildNoiseBuffer() {
        if (!this.ctx) return;
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.950 * b2 + w * 0.048;
            data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.4));
        }
        this.noiseBuffer = buf;
    }

    setMuted(m) {
        this.muted = !!m;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.02);
        }
    }

    _ready() {
        if (this.muted) return false;
        if (!this.ctx || this.ctx.state !== 'running') return false;
        return true;
    }

    // Referee pea-whistle with realistic FM trill
    playWhistle(kind = 'kickoff') {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const pattern =
            kind === 'fulltime' ? [[0, 0.16], [0.22, 0.16], [0.46, 0.44]] :
            kind === 'penalty'  ? [[0, 0.28]] :
            kind === 'goal'     ? [[0, 0.22]] :
                                  [[0, 0.26]];

        for (const [offset, dur] of pattern) {
            const t0 = now + offset;
            const osc = this.ctx.createOscillator();
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(2880, t0);
            osc.frequency.linearRampToValueAtTime(2740, t0 + dur);

            lfo.type = 'sine';
            lfo.frequency.value = 34; // Pea trill
            lfoGain.gain.value = 95;
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);

            gain.gain.setValueAtTime(0.001, t0);
            gain.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
            gain.gain.setValueAtTime(0.2, t0 + dur - 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t0);
            lfo.start(t0);
            osc.stop(t0 + dur + 0.02);
            lfo.stop(t0 + dur + 0.02);
        }
    }

    // Crisp leather soccer ball kick
    playKick(power = 0.7) {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const p = Math.max(0.25, Math.min(1.4, power));

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165 + p * 70, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

        gain.gain.setValueAtTime(0.28 * p, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.11);
    }

    // Thunderous Super Shot
    playSuperShot() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;

        // Sub boom
        const sub = this.ctx.createOscillator();
        const subG = this.ctx.createGain();
        sub.type = 'sawtooth';
        sub.frequency.setValueAtTime(220, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.34);
        subG.gain.setValueAtTime(0.36, now);
        subG.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(900, now);
        filt.frequency.exponentialRampToValueAtTime(120, now + 0.34);

        sub.connect(filt);
        filt.connect(subG);
        subG.connect(this.masterGain);
        sub.start(now);
        sub.stop(now + 0.38);

        // Energy whoosh
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1400, now);
            bp.frequency.exponentialRampToValueAtTime(320, now + 0.28);
            bp.Q.value = 2.0;
            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.3, now);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            src.connect(bp);
            bp.connect(ng);
            ng.connect(this.masterGain);
            src.start(now);
            src.stop(now + 0.32);
        }
    }

    // Metallic crossbar / goalpost clang
    playPostClang() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const freqs = [540, 815, 1290];
        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);
            g.gain.setValueAtTime(0.18 / (idx + 1), now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.34);
        });
    }

    // Heroic goalkeeper save
    playSave() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.14);
    }

    // Roaring stadium goal horn + crowd cheer + triumphant chime!
    playGoal() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;

        // Stadium goal horn chord
        const hornFreqs = [146.83, 220, 293.66];
        hornFreqs.forEach((f) => {
            const osc = this.ctx.createOscillator();
            const filt = this.ctx.createBiquadFilter();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now);
            filt.type = 'lowpass';
            filt.frequency.setValueAtTime(1100, now);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.11, now + 0.06);
            g.gain.setValueAtTime(0.1, now + 0.65);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

            osc.connect(filt);
            filt.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 1.18);
        });

        // Stadium crowd roar swell
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(650, now);
            bp.frequency.linearRampToValueAtTime(1150, now + 0.55);
            bp.Q.value = 0.8;

            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.01, now);
            ng.gain.linearRampToValueAtTime(0.32, now + 0.25);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 1.45);

            src.connect(bp);
            bp.connect(ng);
            ng.connect(this.masterGain);
            src.start(now);
            src.stop(now + 1.5);
        }

        // Bright celebratory arpeggio
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
            const t = now + 0.08 + i * 0.08;
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(n, t);
            g.gain.setValueAtTime(0.15, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
            o.connect(g);
            g.connect(this.masterGain);
            o.start(t);
            o.stop(t + 0.28);
        });
    }

    // Penalty suspense heartbeat
    playPenaltyBeat() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        [0, 0.16].forEach((offset, i) => {
            const t = now + offset;
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(i === 0 ? 78 : 64, t);
            o.frequency.exponentialRampToValueAtTime(34, t + 0.12);
            g.gain.setValueAtTime(i === 0 ? 0.26 : 0.18, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
            o.connect(g);
            g.connect(this.masterGain);
            o.start(t);
            o.stop(t + 0.16);
        });
    }

    // Championship Trophy Fanfare
    playTrophyFanfare() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const melody = [
            [392.0, 0.0, 0.16],
            [523.25, 0.16, 0.16],
            [659.25, 0.32, 0.16],
            [783.99, 0.48, 0.34],
            [659.25, 0.84, 0.16],
            [1046.5, 1.02, 0.72]
        ];
        melody.forEach(([freq, off, dur]) => {
            const t = now + off;
            const o1 = this.ctx.createOscillator();
            const o2 = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o1.type = 'triangle';
            o2.type = 'sawtooth';
            o1.frequency.setValueAtTime(freq, t);
            o2.frequency.setValueAtTime(freq * 0.5, t);
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.16, t + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);

            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 2200;

            o1.connect(lp);
            o2.connect(lp);
            lp.connect(g);
            g.connect(this.masterGain);
            o1.start(t);
            o2.start(t);
            o1.stop(t + dur + 0.04);
            o2.stop(t + dur + 0.04);
        });
    }

    playPowerUp() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(360, now);
        o.frequency.exponentialRampToValueAtTime(980, now + 0.22);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now);
        o.stop(now + 0.26);
    }

    playChaos() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        [240, 340, 480, 680].forEach((f, i) => {
            const t = now + i * 0.045;
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'square';
            o.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.09, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
            o.connect(g);
            g.connect(this.masterGain);
            o.start(t);
            o.stop(t + 0.16);
        });
    }

    playShockwave() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(420, now);
        o.frequency.exponentialRampToValueAtTime(85, now + 0.18);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now);
        o.stop(now + 0.22);
    }

    playClick() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(620, now);
        o.frequency.exponentialRampToValueAtTime(400, now + 0.04);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now);
        o.stop(now + 0.06);
    }
}

const soundFX = new StadiumAudio();
