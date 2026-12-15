// Countryball Marble Race — 2D Rigid-Body Physics Engine & Procedural Course Generator

const TRACK_W = 460;
const VIEW_H = 620;
const WALL_PAD = 18;
const BASE_MARBLE_R = 13.5;

class MarbleRaceEngine {
    constructor(callbacks = {}) {
        this.callbacks = callbacks;

        // World & Course Geometry
        this.courseLength = 5600;
        this.finishY = 5350;
        this.startGateY = 165;
        this.gateOpen = false;
        this.segments = [];
        this.pegs = [];
        this.bumpers = [];
        this.gears = [];
        this.pendulums = [];
        this.boostPads = [];
        this.bombs = [];

        // Entities & Visual FX Pools
        this.marbles = [];
        this.particles = [];
        this.shockwaves = [];
        this.callouts = [];
        this.finishOrder = [];
        this.eliminatedOrder = [];

        // Race State
        this.mode = 'worldcup'; // 'worldcup' | 'elimination' | 'lava'
        this.round = 1;
        this.maxRounds = 1;
        this.qualifyCount = 1;
        this.countdown = 0;
        this.lastCountdownNum = 4;
        this.raceTime = 0;
        this.phase = 'countdown'; // 'countdown' | 'racing' | 'round_break' | 'finished'
        this.roundBreakTimer = 0;
        this.finishGraceTimer = 0;
        this.currentLeaderCode = null;
        this.leadChanges = 0;
        this.totalCollisions = 0;
        this.cheeredCode = null;
        this.photoFinishTriggered = false;

        // Lava Mode State
        this.lavaY = -180;
        this.lavaSpeed = 0;

        // Camera & Shake
        this.cameraY = 0;
        this.targetCameraY = 0;
        this.shakeTime = 0;
        this.shakeMagnitude = 0;
        this.timeScale = 1;
        this.elapsed = 0;

        // Active Modifiers (Powers & Chaos Deck)
        this.timers = {
            boost: 0,
            slowmo: 0,
            gravity: 0,
            vortex: 0,
            giant: 0,
            turbo: 0
        };
        this.vortexPos = { x: TRACK_W / 2, y: 400 };
    }

    emit(type, payload) {
        if (typeof this.callbacks.onEvent === 'function') {
            this.callbacks.onEvent(type, payload);
        }
    }

    startRace(mode = 'worldcup', rosterCodes = null, round = 1) {
        this.mode = mode;
        this.round = round;
        this.particles = [];
        this.shockwaves = [];
        this.callouts = [];
        this.bombs = [];
        this.finishOrder = [];
        this.eliminatedOrder = [];
        this.raceTime = 0;
        this.finishGraceTimer = 0;
        this.roundBreakTimer = 0;
        this.leadChanges = 0;
        this.totalCollisions = 0;
        this.currentLeaderCode = null;
        this.photoFinishTriggered = false;
        this.gateOpen = false;
        this.phase = 'countdown';
        this.countdown = 1.65;
        this.lastCountdownNum = 4;

        Object.keys(this.timers).forEach((k) => { this.timers[k] = 0; });

        // Determine roster & tournament rules
        const allCodes = COUNTRIES.map((c) => c.code);
        let codes = rosterCodes && rosterCodes.length > 0 ? [...rosterCodes] : this._shuffle(allCodes);

        if (mode === 'elimination') {
            this.maxRounds = 4;
            if (round === 1) {
                codes = this._shuffle(allCodes);
                this.qualifyCount = 16;
            } else if (round === 2) {
                this.qualifyCount = Math.min(8, Math.max(1, Math.ceil(codes.length / 2)));
            } else if (round === 3) {
                this.qualifyCount = Math.min(4, Math.max(1, Math.ceil(codes.length / 2)));
            } else {
                this.qualifyCount = 1;
            }
        } else {
            this.maxRounds = 1;
            this.qualifyCount = mode === 'worldcup' ? 3 : 1;
        }

        this.buildCourse(mode, round);
        this.spawnMarbles(codes);

        this.lavaY = -160;
        this.lavaSpeed = 0;
        this.cameraY = 0;
        this.targetCameraY = 0;

        this.emit('race_init', {
            mode: this.mode,
            round: this.round,
            maxRounds: this.maxRounds,
            qualifyCount: this.qualifyCount,
            count: this.marbles.length
        });
    }

    _shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    spawnMarbles(codes) {
        this.marbles = [];
        const usableW = TRACK_W - WALL_PAD * 2 - 26;
        const cols = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(codes.length * 2))));
        const spacingX = usableW / Math.max(1, cols - 1);

        codes.forEach((code, idx) => {
            const country = COUNTRY_MAP[code] || COUNTRIES[0];
            const row = Math.floor(idx / cols);
            const col = idx % cols;
            const jitterX = (Math.random() - 0.5) * 10;
            const jitterY = (Math.random() - 0.5) * 6;
            const x = WALL_PAD + 13 + (cols === 1 ? usableW / 2 : col * spacingX) + jitterX;
            const y = 44 + row * 28 + jitterY;

            this.marbles.push({
                id: idx + 1,
                code: country.code,
                name: country.name,
                accent: country.accent,
                secondary: country.secondary,
                x: Math.max(WALL_PAD + BASE_MARBLE_R + 2, Math.min(TRACK_W - WALL_PAD - BASE_MARBLE_R - 2, x)),
                y,
                vx: (Math.random() - 0.5) * 28,
                vy: 0,
                r: BASE_MARBLE_R,
                targetR: BASE_MARBLE_R,
                angle: 0,
                omega: 0,
                alive: true,
                finished: false,
                finishRank: 0,
                finishTime: 0,
                eliminatedAt: 0,
                stuckTimer: 0,
                boostGlow: 0,
                hitFlash: 0,
                trail: []
            });
        });
    }

    buildCourse(mode, round) {
        this.segments = [];
        this.pegs = [];
        this.bumpers = [];
        this.gears = [];
        this.pendulums = [];
        this.boostPads = [];

        const L = WALL_PAD;
        const R = TRACK_W - WALL_PAD;
        const CX = TRACK_W / 2;

        // Build modular obstacle sequence
        const modulePool = [
            'plinko',
            'windmills',
            'bumperCanyon',
            'slalomBoost',
            'gearbox',
            'pendulums',
            'funnelDrop',
            'splitLanes',
            'diamondKickers'
        ];

        const numModules = mode === 'elimination' ? (round === 4 ? 6 : 5) : mode === 'lava' ? 10 : 9;
        const chosen = [];
        let lastPicked = '';
        for (let i = 0; i < numModules; i++) {
            const pool = modulePool.filter((m) => m !== lastPicked);
            const pick = pool[Math.floor(Math.random() * pool.length)];
            chosen.push(pick);
            lastPicked = pick;
        }

        let y = 215;

        // Gentle opening scatter pegs right below the starting gate
        for (let i = 0; i < 6; i++) {
            this.pegs.push({
                x: L + 38 + i * ((R - L - 76) / 5),
                y: y + (i % 2 === 0 ? 0 : 28),
                r: 7,
                hitFlash: 0
            });
        }
        y += 85;

        chosen.forEach((mod, idx) => {
            const flip = idx % 2 === 0 ? 1 : -1;
            y = this._appendModule(mod, y, flip, L, R, CX);
        });

        // Final Photo-Finish Sprint Runway
        this.boostPads.push({ x: L + 34, y: y + 25, w: 72, h: 150, fx: 0, fy: 920 });
        this.boostPads.push({ x: R - 106, y: y + 25, w: 72, h: 150, fx: 0, fy: 920 });
        this.bumpers.push({ x: CX, y: y + 95, r: 22, power: 420, hitFlash: 0 });
        // Last-second drama pegs
        this.pegs.push({ x: CX - 75, y: y + 210, r: 8, hitFlash: 0 });
        this.pegs.push({ x: CX + 75, y: y + 210, r: 8, hitFlash: 0 });
        this.pegs.push({ x: CX, y: y + 265, r: 9, hitFlash: 0 });

        this.finishY = y + 360;
        this.courseLength = this.finishY + 280;

        // Outer left & right boundary walls spanning full course
        this.segments.push({ ax: L, ay: 0, bx: L, by: this.courseLength, type: 'wall', restitution: 0.72 });
        this.segments.push({ ax: R, ay: 0, bx: R, by: this.courseLength, type: 'wall', restitution: 0.72 });
        // Catcher floor below finish line
        this.segments.push({ ax: L, ay: this.courseLength - 22, bx: R, by: this.courseLength - 22, type: 'floor', restitution: 0.35 });
    }

    _appendModule(mod, y, flip, L, R, CX) {
        const W = R - L;
        switch (mod) {
            case 'plinko': {
                const rows = 5;
                for (let r = 0; r < rows; r++) {
                    const count = r % 2 === 0 ? 6 : 5;
                    const margin = r % 2 === 0 ? 34 : 62;
                    for (let c = 0; c < count; c++) {
                        const px = L + margin + (c * (W - margin * 2)) / Math.max(1, count - 1);
                        this.pegs.push({ x: px, y: y + r * 66, r: 7.5, hitFlash: 0 });
                    }
                }
                // Side deflectors to prevent wall hugging
                this.segments.push({ ax: L, ay: y + 90, bx: L + 46, by: y + 135, type: 'ramp', restitution: 0.8 });
                this.segments.push({ ax: R, ay: y + 90, bx: R - 46, by: y + 135, type: 'ramp', restitution: 0.8 });
                return y + rows * 66 + 65;
            }

            case 'windmills': {
                this.gears.push({
                    x: CX - 88, y: y + 110, radius: 74, blades: 4,
                    angle: 0, omega: 2.35 * flip, hubR: 15, type: 'cross'
                });
                this.gears.push({
                    x: CX + 88, y: y + 110, radius: 74, blades: 4,
                    angle: Math.PI / 4, omega: -2.35 * flip, hubR: 15, type: 'cross'
                });
                this.gears.push({
                    x: CX, y: y + 280, radius: 86, blades: 4,
                    angle: 0.2, omega: 2.6 * -flip, hubR: 17, type: 'cross'
                });
                // Funnel lips guiding into the center windmill
                this.segments.push({ ax: L, ay: y + 205, bx: L + 86, by: y + 260, type: 'ramp', restitution: 0.72 });
                this.segments.push({ ax: R, ay: y + 205, bx: R - 86, by: y + 260, type: 'ramp', restitution: 0.72 });
                return y + 410;
            }

            case 'bumperCanyon': {
                this.bumpers.push({ x: CX - 102, y: y + 70, r: 24, power: 460, hitFlash: 0 });
                this.bumpers.push({ x: CX + 102, y: y + 70, r: 24, power: 460, hitFlash: 0 });
                this.bumpers.push({ x: CX, y: y + 160, r: 28, power: 500, hitFlash: 0 });
                this.bumpers.push({ x: CX - 86, y: y + 255, r: 23, power: 460, hitFlash: 0 });
                this.bumpers.push({ x: CX + 86, y: y + 255, r: 23, power: 460, hitFlash: 0 });
                // Angled bounce walls
                this.segments.push({ ax: L, ay: y + 125, bx: L + 68, by: y + 175, type: 'ramp', restitution: 0.92 });
                this.segments.push({ ax: R, ay: y + 125, bx: R - 68, by: y + 175, type: 'ramp', restitution: 0.92 });
                this.pegs.push({ x: CX, y: y + 325, r: 8, hitFlash: 0 });
                return y + 390;
            }

            case 'slalomBoost': {
                const dir = flip;
                // Ramp 1
                if (dir > 0) {
                    this.segments.push({ ax: L, ay: y + 20, bx: CX + 95, by: y + 125, type: 'ramp', restitution: 0.65 });
                    this.boostPads.push({ x: L + 30, y: y + 22, w: 135, h: 42, fx: 560, fy: 420 });
                    this.segments.push({ ax: R, ay: y + 190, bx: CX - 95, by: y + 295, type: 'ramp', restitution: 0.65 });
                    this.boostPads.push({ x: R - 165, y: y + 192, w: 135, h: 42, fx: -560, fy: 420 });
                } else {
                    this.segments.push({ ax: R, ay: y + 20, bx: CX - 95, by: y + 125, type: 'ramp', restitution: 0.65 });
                    this.boostPads.push({ x: R - 165, y: y + 22, w: 135, h: 42, fx: -560, fy: 420 });
                    this.segments.push({ ax: L, ay: y + 190, bx: CX + 95, by: y + 295, type: 'ramp', restitution: 0.65 });
                    this.boostPads.push({ x: L + 30, y: y + 192, w: 135, h: 42, fx: 560, fy: 420 });
                }
                this.bumpers.push({ x: CX + (dir > 0 ? 135 : -135), y: y + 115, r: 19, power: 400, hitFlash: 0 });
                this.bumpers.push({ x: CX + (dir > 0 ? -135 : 135), y: y + 285, r: 19, power: 400, hitFlash: 0 });
                return y + 395;
            }

            case 'gearbox': {
                this.gears.push({
                    x: CX - 105, y: y + 95, radius: 66, blades: 6,
                    angle: 0, omega: 2.1 * flip, hubR: 22, type: 'gear'
                });
                this.gears.push({
                    x: CX + 105, y: y + 95, radius: 66, blades: 6,
                    angle: 0.5, omega: -2.1 * flip, hubR: 22, type: 'gear'
                });
                this.gears.push({
                    x: CX, y: y + 245, radius: 76, blades: 8,
                    angle: 0.3, omega: 1.9 * -flip, hubR: 25, type: 'gear'
                });
                this.pegs.push({ x: CX, y: y + 95, r: 8, hitFlash: 0 });
                this.pegs.push({ x: L + 44, y: y + 245, r: 8, hitFlash: 0 });
                this.pegs.push({ x: R - 44, y: y + 245, r: 8, hitFlash: 0 });
                return y + 380;
            }

            case 'pendulums': {
                this.pendulums.push({
                    px: CX, py: y + 15, len: 130, bobR: 21,
                    amp: 1.05, speed: 2.45, phase: 0, angle: 0,
                    x: CX, y: y + 145, vx: 0, vy: 0
                });
                this.pendulums.push({
                    px: CX, py: y + 195, len: 130, bobR: 21,
                    amp: 1.05, speed: 2.7, phase: Math.PI, angle: 0,
                    x: CX, y: y + 325, vx: 0, vy: 0
                });
                // Guard pegs on sides
                this.pegs.push({ x: L + 45, y: y + 115, r: 8, hitFlash: 0 });
                this.pegs.push({ x: R - 45, y: y + 115, r: 8, hitFlash: 0 });
                this.pegs.push({ x: L + 45, y: y + 290, r: 8, hitFlash: 0 });
                this.pegs.push({ x: R - 45, y: y + 290, r: 8, hitFlash: 0 });
                return y + 395;
            }

            case 'funnelDrop': {
                const throat = 32; // half-width (64px wide throat — dramatic squeeze, zero jams!)
                this.segments.push({ ax: L, ay: y + 15, bx: CX - throat, by: y + 155, type: 'funnel', restitution: 0.6 });
                this.segments.push({ ax: R, ay: y + 15, bx: CX + throat, by: y + 155, type: 'funnel', restitution: 0.6 });
                // Boost through the throat
                this.boostPads.push({ x: CX - 26, y: y + 140, w: 52, h: 90, fx: 0, fy: 850 });
                // Explosive bumper underneath funnel
                this.bumpers.push({ x: CX, y: y + 270, r: 26, power: 520, hitFlash: 0 });
                this.pegs.push({ x: CX - 95, y: y + 260, r: 8, hitFlash: 0 });
                this.pegs.push({ x: CX + 95, y: y + 260, r: 8, hitFlash: 0 });
                return y + 365;
            }

            case 'splitLanes': {
                // Center splitter wedge
                this.segments.push({ ax: CX, ay: y + 10, bx: CX - 24, by: y + 55, type: 'ramp', restitution: 0.78 });
                this.segments.push({ ax: CX, ay: y + 10, bx: CX + 24, by: y + 55, type: 'ramp', restitution: 0.78 });
                this.segments.push({ ax: CX, ay: y + 55, bx: CX, by: y + 320, type: 'wall', restitution: 0.7 });

                // Left lane: Boost + Spinning Blocker
                const boostLeft = flip > 0;
                const fastX = boostLeft ? L + (W * 0.25) : R - (W * 0.25);
                const pegX = boostLeft ? R - (W * 0.25) : L + (W * 0.25);

                this.boostPads.push({ x: fastX - 30, y: y + 85, w: 60, h: 170, fx: 0, fy: 820 });
                this.gears.push({
                    x: fastX, y: y + 215, radius: 56, blades: 4,
                    angle: 0, omega: 3.1 * flip, hubR: 13, type: 'cross'
                });

                // Other lane: Bumper + Pegs
                this.bumpers.push({ x: pegX, y: y + 145, r: 22, power: 440, hitFlash: 0 });
                this.pegs.push({ x: pegX - 42, y: y + 230, r: 7.5, hitFlash: 0 });
                this.pegs.push({ x: pegX + 42, y: y + 230, r: 7.5, hitFlash: 0 });
                this.pegs.push({ x: pegX, y: y + 280, r: 7.5, hitFlash: 0 });

                return y + 385;
            }

            case 'diamondKickers':
            default: {
                // Central diamond island
                const dy = y + 150;
                this.segments.push({ ax: CX, ay: dy - 62, bx: CX + 64, by: dy, type: 'ramp', restitution: 0.8 });
                this.segments.push({ ax: CX + 64, ay: dy, bx: CX, by: dy + 62, type: 'ramp', restitution: 0.8 });
                this.segments.push({ ax: CX, ay: dy + 62, bx: CX - 64, by: dy, type: 'ramp', restitution: 0.8 });
                this.segments.push({ ax: CX - 64, ay: dy, bx: CX, by: dy - 62, type: 'ramp', restitution: 0.8 });

                // Side kickers & pegs
                this.bumpers.push({ x: L + 48, y: dy, r: 20, power: 440, hitFlash: 0 });
                this.bumpers.push({ x: R - 48, y: dy, r: 20, power: 440, hitFlash: 0 });
                this.boostPads.push({ x: L + 22, y: dy + 80, w: 68, h: 90, fx: 180, fy: 700 });
                this.boostPads.push({ x: R - 90, y: dy + 80, w: 68, h: 90, fx: -180, fy: 700 });
                this.pegs.push({ x: CX - 56, y: dy + 135, r: 8, hitFlash: 0 });
                this.pegs.push({ x: CX + 56, y: dy + 135, r: 8, hitFlash: 0 });
                return y + 365;
            }
        }
    }

    // Tactical Powers [Q / W / E]
    triggerPower(type) {
        if (this.phase === 'finished') return false;

        if (type === 'boost') {
            this.timers.boost = 4.0;
            this.marbles.forEach((m) => {
                if (!m.alive || m.finished) return;
                m.vy += 260 + Math.random() * 140;
                m.vx += (Math.random() - 0.5) * 180;
                m.boostGlow = 1;
            });
            this.addCallout('⚡ TURBO SURGE!', TRACK_W / 2, this.cameraY + VIEW_H * 0.36, '#fde047', 1.35);
            this.addShake(0.28, 7);
            this.emit('power', { type: 'boost' });
            return true;
        }

        if (type === 'shake') {
            this.addShake(0.55, 13);
            this.marbles.forEach((m) => {
                if (!m.alive || m.finished) return;
                const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
                const mag = 360 + Math.random() * 240;
                m.vx += Math.cos(angle) * mag;
                m.vy += Math.sin(angle) * mag * 0.8 + 120;
                m.hitFlash = 0.8;
            });
            this.addShockwave(TRACK_W / 2, this.cameraY + VIEW_H * 0.45, 220, '#f97316');
            this.addCallout('🌋 EARTHQUAKE UNSTICK!', TRACK_W / 2, this.cameraY + VIEW_H * 0.36, '#fb923c', 1.3);
            this.emit('power', { type: 'shake' });
            return true;
        }

        if (type === 'slowmo') {
            this.timers.slowmo = 4.5;
            this.addCallout('⏱️ PHOTO-FINISH SLOW-MO!', TRACK_W / 2, this.cameraY + VIEW_H * 0.36, '#38bdf8', 1.25);
            this.emit('power', { type: 'slowmo' });
            return true;
        }

        return false;
    }

    // Streamer Chaos Deck [1 - 5]
    triggerChaos(type) {
        if (this.phase === 'finished') return false;

        if (type === 'gravity') {
            this.timers.gravity = 8.0;
            this.addCallout('🪐 LOW-G SUPER BOUNCE!', TRACK_W / 2, this.cameraY + VIEW_H * 0.34, '#c084fc', 1.3);
            this.emit('chaos', { type: 'gravity', label: 'Low-G Bounce' });
            return true;
        }

        if (type === 'vortex') {
            this.timers.vortex = 6.5;
            const lead = this.getLeadPackCenter();
            this.vortexPos.x = TRACK_W / 2;
            this.vortexPos.y = Math.min(this.finishY - 120, lead.y + 110);
            this.addCallout('🌪️ SPINNING VORTEX!', TRACK_W / 2, this.cameraY + VIEW_H * 0.34, '#00f5d4', 1.35);
            this.addShockwave(this.vortexPos.x, this.vortexPos.y, 170, '#00f5d4');
            this.emit('chaos', { type: 'vortex', label: 'Spinning Vortex' });
            return true;
        }

        if (type === 'bombs') {
            const lead = this.getLeadPackCenter();
            for (let i = 0; i < 5; i++) {
                const bx = WALL_PAD + 55 + Math.random() * (TRACK_W - WALL_PAD * 2 - 110);
                const by = Math.min(this.finishY - 90, lead.y + 70 + i * 72 + Math.random() * 35);
                this.bombs.push({
                    x: bx,
                    y: by,
                    r: 15,
                    blastR: 118,
                    pulse: Math.random() * Math.PI * 2,
                    armed: true
                });
            }
            this.addCallout('💣 TRACK BOMBS DEPLOYED!', TRACK_W / 2, this.cameraY + VIEW_H * 0.34, '#f43f5e', 1.3);
            this.emit('chaos', { type: 'bombs', label: 'Track Bombs' });
            return true;
        }

        if (type === 'giant') {
            this.timers.giant = 8.5;
            const alive = this.marbles.filter((m) => m.alive && !m.finished);
            const picks = this._shuffle(alive).slice(0, Math.min(6, alive.length));
            picks.forEach((m) => {
                m.targetR = BASE_MARBLE_R * 1.54;
                m.hitFlash = 1;
                this.addShockwave(m.x, m.y, 58, '#fde047');
            });
            this.addCallout('🦍 GIANT MARBLES!', TRACK_W / 2, this.cameraY + VIEW_H * 0.34, '#fde047', 1.35);
            this.emit('chaos', { type: 'giant', label: 'Giant Marbles' });
            return true;
        }

        if (type === 'turbo') {
            this.timers.turbo = 8.0;
            this.addCallout('🚀 2X HYPER SPEED!', TRACK_W / 2, this.cameraY + VIEW_H * 0.34, '#22c55e', 1.35);
            this.addShake(0.25, 6);
            this.emit('chaos', { type: 'turbo', label: '2X Hyper Speed' });
            return true;
        }

        return false;
    }

    // Canvas click interaction: either select a marble to cheer, or pulse-nudge nearby marbles
    handleCanvasClick(worldX, worldY) {
        let closest = null;
        let minDist = 34;
        for (const m of this.marbles) {
            if (!m.alive) continue;
            const d = Math.hypot(m.x - worldX, m.y - worldY);
            if (d < minDist) {
                minDist = d;
                closest = m;
            }
        }
        if (closest) {
            this.cheeredCode = closest.code;
            this.addShockwave(closest.x, closest.y, 48, '#fde047');
            this.addCallout(`⭐ CHEERING ${closest.code}!`, closest.x, closest.y - 24, '#fde047', 0.95);
            this.emit('cheer', { code: closest.code, name: closest.name });
            return closest;
        }

        // Otherwise create a playful micro shock-pulse on the track
        this.addShockwave(worldX, worldY, 75, '#38bdf8');
        for (const m of this.marbles) {
            if (!m.alive || m.finished) continue;
            const dx = m.x - worldX;
            const dy = m.y - worldY;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 95) {
                const force = (1 - dist / 95) * 260;
                m.vx += (dx / dist) * force;
                m.vy += (dy / dist) * force;
            }
        }
        return null;
    }

    getLeadPackCenter() {
        const active = this.marbles.filter((m) => m.alive && !m.finished);
        if (active.length === 0) {
            return { x: TRACK_W / 2, y: Math.max(200, this.cameraY + VIEW_H * 0.4) };
        }
        active.sort((a, b) => b.y - a.y);
        const top = active.slice(0, Math.min(4, active.length));
        let sx = 0;
        let sy = 0;
        top.forEach((m, i) => {
            const w = i === 0 ? 1.8 : 1;
            sx += m.x * w;
            sy += m.y * w;
        });
        const totalW = 1.8 + Math.max(0, top.length - 1);
        return { x: sx / totalW, y: sy / totalW };
    }

    getStandings() {
        const list = [...this.marbles];
        list.sort((a, b) => {
            if (a.finished && b.finished) return a.finishRank - b.finishRank;
            if (a.finished) return -1;
            if (b.finished) return 1;
            if (a.alive && !b.alive) return -1;
            if (!a.alive && b.alive) return 1;
            if (!a.alive && !b.alive) return b.eliminatedAt - a.eliminatedAt;
            return b.y - a.y;
        });
        return list;
    }

    getLeaderProgress() {
        const standings = this.getStandings();
        if (!standings.length) return 0;
        const top = standings[0];
        if (top.finished) return 1;
        return Math.max(0, Math.min(1, (top.y - this.startGateY) / Math.max(1, this.finishY - this.startGateY)));
    }

    step(rawDt) {
        const dt = Math.min(rawDt, 0.04);
        this.elapsed += dt;

        // Update timers in real time
        Object.keys(this.timers).forEach((k) => {
            if (this.timers[k] > 0) {
                this.timers[k] = Math.max(0, this.timers[k] - dt);
            }
        });

        // Return giant marbles smoothly to normal radius when timer ends
        if (this.timers.giant <= 0) {
            for (const m of this.marbles) {
                m.targetR = BASE_MARBLE_R;
            }
        }

        // Compute dynamic timeScale (Slow-Mo vs 2X Hyper Speed)
        let targetScale = 1.0;
        if (this.timers.slowmo > 0) targetScale *= 0.36;
        if (this.timers.turbo > 0) targetScale *= 1.82;
        this.timeScale += (targetScale - this.timeScale) * Math.min(1, dt * 10);

        const simDt = dt * this.timeScale;

        // Shake decay
        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - dt);
        }

        // Update VFX (particles, shockwaves, callouts)
        this._updateVFX(dt);

        // Phase: Round Break (Elimination multi-heat transition)
        if (this.phase === 'round_break') {
            this.roundBreakTimer -= dt;
            this._stepObstacles(simDt);
            if (this.roundBreakTimer <= 0) {
                const qualifiers = this.finishOrder.slice(0, this.qualifyCount).map((m) => m.code);
                this.startRace('elimination', qualifiers, this.round + 1);
            }
            return;
        }

        // Phase: Countdown before gate opens
        if (this.phase === 'countdown') {
            this.countdown -= dt;
            const num = Math.ceil(this.countdown / 0.52);
            if (num < this.lastCountdownNum && num >= 1) {
                this.lastCountdownNum = num;
                this.emit('countdown', { num });
            }
            this._stepObstacles(simDt);
            // Gentle settle inside starting pen
            this._stepPhysics(simDt, false);
            if (this.countdown <= 0) {
                this.phase = 'racing';
                this.gateOpen = true;
                this.addCallout('🏁 GO! GO! GO!', TRACK_W / 2, 180, '#22c55e', 1.45);
                this.addShake(0.2, 5);
                this.emit('countdown_go', {});
            }
            return;
        }

        // Phase: Racing or Finished (keep marbles rolling into catch basin after finish!)
        if (this.phase === 'racing') {
            this.raceTime += dt;
        }

        this._stepObstacles(simDt);
        this._stepPhysics(simDt, true);

        if (this.phase === 'racing') {
            this._updateModeLogic(dt, simDt);
        }

        this._updateCamera(dt);
    }

    _stepObstacles(dt) {
        // Rotate spinning crosses & gears
        for (const g of this.gears) {
            g.angle += g.omega * dt;
        }

        // Swing pendulums & track instantaneous bob velocity
        for (const p of this.pendulums) {
            const prevX = p.x;
            const prevY = p.y;
            p.angle = Math.sin(this.elapsed * p.speed + p.phase) * p.amp;
            p.x = p.px + Math.sin(p.angle) * p.len;
            p.y = p.py + Math.cos(p.angle) * p.len;
            if (dt > 0.0001) {
                p.vx = (p.x - prevX) / dt;
                p.vy = (p.y - prevY) / dt;
            }
        }

        // Decay flashes on pegs & bumpers
        for (const p of this.pegs) {
            if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 5);
        }
        for (const b of this.bumpers) {
            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4.2);
        }
        for (const b of this.bombs) {
            b.pulse += dt * 7;
        }
    }

    _stepPhysics(dt, gateIsOpen) {
        const substeps = 4;
        const subDt = dt / substeps;
        const lowG = this.timers.gravity > 0;
        const gravity = lowG ? 390 : 790;
        const restMult = lowG ? 1.28 : 1.0;

        // Vortex follows slightly ahead of pack while active
        if (this.timers.vortex > 0) {
            const lead = this.getLeadPackCenter();
            this.vortexPos.y += (Math.min(this.finishY - 120, lead.y + 70) - this.vortexPos.y) * Math.min(1, dt * 2.5);
        }

        for (let s = 0; s < substeps; s++) {
            // 1. Integrate forces & velocity
            for (const m of this.marbles) {
                if (!m.alive) continue;

                // Smooth radius interpolation (Giant Marbles power)
                if (Math.abs(m.r - m.targetR) > 0.05) {
                    m.r += (m.targetR - m.r) * Math.min(1, subDt * 8);
                }

                m.vy += gravity * subDt;

                // Active Turbo Surge extra downward thrust
                if (this.timers.boost > 0 && !m.finished && gateIsOpen) {
                    m.vy += 320 * subDt;
                    m.boostGlow = Math.min(1, m.boostGlow + subDt * 3);
                }

                // Active Spinning Vortex force
                if (this.timers.vortex > 0 && !m.finished && gateIsOpen) {
                    const dx = this.vortexPos.x - m.x;
                    const dy = this.vortexPos.y - m.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 8 && dist < 240) {
                        const pull = (1 - dist / 240) * 1150;
                        const nx = dx / dist;
                        const ny = dy / dist;
                        // Inward pull + strong tangential swirl
                        m.vx += (nx * pull * 0.55 - ny * pull * 1.15) * subDt;
                        m.vy += (ny * pull * 0.55 + nx * pull * 1.15) * subDt;
                    }
                }

                // Speed Boost Pads
                if (gateIsOpen && !m.finished) {
                    for (const pad of this.boostPads) {
                        if (m.x >= pad.x && m.x <= pad.x + pad.w && m.y >= pad.y && m.y <= pad.y + pad.h) {
                            m.vx += pad.fx * subDt;
                            m.vy += pad.fy * subDt;
                            if (m.boostGlow < 0.5) {
                                this.emit('boost_pad', { marble: m });
                            }
                            m.boostGlow = 1;
                        }
                    }
                }

                // Air drag & max velocity clamp
                m.vx *= 1 - 0.14 * subDt;
                m.vy *= 1 - 0.08 * subDt;
                const maxSpd = this.timers.turbo > 0 ? 1180 : 920;
                const spd = Math.hypot(m.vx, m.vy);
                if (spd > maxSpd) {
                    const scale = maxSpd / spd;
                    m.vx *= scale;
                    m.vy *= scale;
                }

                m.x += m.vx * subDt;
                m.y += m.vy * subDt;
                m.angle += m.omega * subDt;
                m.omega *= 1 - 1.5 * subDt;

                // Keep above ceiling
                if (m.y < m.r + 6) {
                    m.y = m.r + 6;
                    if (m.vy < 0) m.vy = -m.vy * 0.4;
                }

                // Closed start gate bar during countdown
                if (!gateIsOpen) {
                    if (m.y + m.r > this.startGateY) {
                        m.y = this.startGateY - m.r;
                        if (m.vy > 0) m.vy = -m.vy * 0.25;
                    }
                }

                // Hard track walls safety clamp
                if (m.x - m.r < WALL_PAD) {
                    m.x = WALL_PAD + m.r;
                    if (m.vx < 0) m.vx = -m.vx * 0.72;
                } else if (m.x + m.r > TRACK_W - WALL_PAD) {
                    m.x = TRACK_W - WALL_PAD - m.r;
                    if (m.vx > 0) m.vx = -m.vx * 0.72;
                }
            }

            // 2. Static Segments (Walls, Ramps, Funnels, Floor)
            for (const m of this.marbles) {
                if (!m.alive) continue;
                for (const seg of this.segments) {
                    this._resolveCircleSegment(m, seg.ax, seg.ay, seg.bx, seg.by, Math.min(0.95, seg.restitution * restMult), 0, 0, 3);
                }
            }

            // 3. Pegs
            for (const m of this.marbles) {
                if (!m.alive) continue;
                for (const p of this.pegs) {
                    const dx = m.x - p.x;
                    const dy = m.y - p.y;
                    const minD = m.r + p.r;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < minD * minD && distSq > 0.0001) {
                        const dist = Math.sqrt(distSq);
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const overlap = minD - dist;
                        m.x += nx * overlap;
                        m.y += ny * overlap;

                        const vn = m.vx * nx + m.vy * ny;
                        if (vn < 0) {
                            const rest = Math.min(0.96, 0.78 * restMult);
                            m.vx -= (1 + rest) * vn * nx;
                            m.vy -= (1 + rest) * vn * ny;
                            // Slight horizontal nudge if perfectly vertical hit
                            if (Math.abs(nx) < 0.08) {
                                m.vx += (Math.random() < 0.5 ? -1 : 1) * 55;
                            }
                            m.omega += (-ny * m.vx + nx * m.vy) * 0.012;
                            p.hitFlash = 1;
                            if (-vn > 90) {
                                this.totalCollisions++;
                                this.emit('peg_hit', { intensity: Math.min(1, -vn / 480) });
                                this._spawnSpark(p.x + nx * p.r, p.y + ny * p.r, '#fde047', 2);
                            }
                        }
                    }
                }
            }

            // 4. High-Energy Neon Bumpers
            for (const m of this.marbles) {
                if (!m.alive) continue;
                for (const b of this.bumpers) {
                    const dx = m.x - b.x;
                    const dy = m.y - b.y;
                    const minD = m.r + b.r;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < minD * minD && distSq > 0.0001) {
                        const dist = Math.sqrt(distSq);
                        const nx = dx / dist;
                        const ny = dy / dist;
                        m.x += nx * (minD - dist);
                        m.y += ny * (minD - dist);

                        const kick = b.power * (lowG ? 1.15 : 1.0);
                        m.vx = nx * kick + (Math.random() - 0.5) * 40;
                        m.vy = ny * kick + 35;
                        m.hitFlash = 1;
                        b.hitFlash = 1;
                        this.totalCollisions++;
                        this.addShockwave(b.x, b.y, b.r + 36, '#f43f5e');
                        this._spawnSpark(b.x + nx * b.r, b.y + ny * b.r, '#fde047', 6);
                        this.emit('bumper_hit', { bumper: b, marble: m });
                    }
                }
            }

            // 5. Spinning Gears & Cross Windmills
            for (const m of this.marbles) {
                if (!m.alive) continue;
                for (const g of this.gears) {
                    // Broad-phase check
                    const gdx = m.x - g.x;
                    const gdy = m.y - g.y;
                    const maxReach = g.radius + m.r + 12;
                    if (gdx * gdx + gdy * gdy > maxReach * maxReach) continue;

                    // Center hub collision
                    const hubMin = m.r + g.hubR;
                    const hubDistSq = gdx * gdx + gdy * gdy;
                    if (hubDistSq < hubMin * hubMin && hubDistSq > 0.0001) {
                        const d = Math.sqrt(hubDistSq);
                        const nx = gdx / d;
                        const ny = gdy / d;
                        m.x += nx * (hubMin - d);
                        m.y += ny * (hubMin - d);
                        const vn = m.vx * nx + m.vy * ny;
                        if (vn < 0) {
                            m.vx -= 1.75 * vn * nx;
                            m.vy -= 1.75 * vn * ny;
                        }
                    }

                    // Rotating blades (each blade is a moving capsule segment)
                    const bladeThick = g.type === 'gear' ? 7 : 5.5;
                    for (let i = 0; i < g.blades; i++) {
                        const a = g.angle + (i * Math.PI * 2) / g.blades;
                        const ax = g.x + Math.cos(a) * (g.hubR * 0.5);
                        const ay = g.y + Math.sin(a) * (g.hubR * 0.5);
                        const bx = g.x + Math.cos(a) * g.radius;
                        const by = g.y + Math.sin(a) * g.radius;

                        // Surface velocity at midpoint/contact point
                        const hit = this._resolveCircleSegment(m, ax, ay, bx, by, Math.min(0.92, 0.78 * restMult), 0, 0, bladeThick, g);
                        if (hit) {
                            this.totalCollisions++;
                        }
                    }
                }
            }

            // 6. Swinging Pendulums
            for (const m of this.marbles) {
                if (!m.alive) continue;
                for (const p of this.pendulums) {
                    const dx = m.x - p.x;
                    const dy = m.y - p.y;
                    const minD = m.r + p.bobR;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < minD * minD && distSq > 0.0001) {
                        const d = Math.sqrt(distSq);
                        const nx = dx / d;
                        const ny = dy / d;
                        m.x += nx * (minD - d);
                        m.y += ny * (minD - d);

                        const rvx = m.vx - p.vx;
                        const rvy = m.vy - p.vy;
                        const vn = rvx * nx + rvy * ny;
                        if (vn < 0) {
                            m.vx -= 1.85 * vn * nx;
                            m.vy -= 1.85 * vn * ny;
                            m.hitFlash = 0.9;
                            this.emit('peg_hit', { intensity: 0.9 });
                            this._spawnSpark(p.x + nx * p.bobR, p.y + ny * p.bobR, '#f59e0b', 5);
                        }
                    }
                }
            }

            // 7. Marble-to-Marble Elastic Collisions
            const len = this.marbles.length;
            for (let i = 0; i < len; i++) {
                const a = this.marbles[i];
                if (!a.alive) continue;
                for (let j = i + 1; j < len; j++) {
                    const b = this.marbles[j];
                    if (!b.alive) continue;
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const minD = a.r + b.r;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < minD * minD && distSq > 0.0001) {
                        const dist = Math.sqrt(distSq);
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const overlap = minD - dist;

                        const massA = a.r * a.r;
                        const massB = b.r * b.r;
                        const totalM = massA + massB;
                        const ratioA = massB / totalM;
                        const ratioB = massA / totalM;

                        a.x -= nx * overlap * ratioA;
                        a.y -= ny * overlap * ratioA;
                        b.x += nx * overlap * ratioB;
                        b.y += ny * overlap * ratioB;

                        const rvx = b.vx - a.vx;
                        const rvy = b.vy - a.vy;
                        const vn = rvx * nx + rvy * ny;
                        if (vn < 0) {
                            const rest = Math.min(0.92, 0.72 * restMult);
                            const imp = -(1 + rest) * vn / (1 / massA + 1 / massB);
                            a.vx -= (imp / massA) * nx;
                            a.vy -= (imp / massA) * ny;
                            b.vx += (imp / massB) * nx;
                            b.vy += (imp / massB) * ny;
                            // Spin transfer
                            const tangent = (-ny * rvx + nx * rvy) * 0.008;
                            a.omega += tangent;
                            b.omega -= tangent;
                        }
                    }
                }
            }

            // 8. Proximity Track Bombs (Chaos Deck [3])
            for (let bi = this.bombs.length - 1; bi >= 0; bi--) {
                const bomb = this.bombs[bi];
                if (!bomb.armed) continue;
                let triggered = false;
                for (const m of this.marbles) {
                    if (!m.alive || m.finished) continue;
                    const d = Math.hypot(m.x - bomb.x, m.y - bomb.y);
                    if (d < m.r + bomb.r + 14) {
                        triggered = true;
                        break;
                    }
                }
                if (triggered) {
                    bomb.armed = false;
                    this.bombs.splice(bi, 1);
                    this._detonateBomb(bomb);
                }
            }
        }

        // Update trails, glow decay & anti-stuck safeguard once per step
        for (const m of this.marbles) {
            if (!m.alive) continue;
            if (m.boostGlow > 0) m.boostGlow = Math.max(0, m.boostGlow - dt * 2.2);
            if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt * 3.5);

            // Trail recording
            const speed = Math.hypot(m.vx, m.vy);
            if (speed > 210 || m.boostGlow > 0.1) {
                m.trail.push({ x: m.x, y: m.y });
                if (m.trail.length > 9) m.trail.shift();
            } else if (m.trail.length > 0) {
                m.trail.shift();
            }

            // Anti-jam nudge if any marble stays nearly immobile during racing
            if (gateIsOpen && !m.finished && this.phase === 'racing') {
                if (speed < 34) {
                    m.stuckTimer += dt;
                    if (m.stuckTimer > 1.35) {
                        m.vx += (Math.random() < 0.5 ? -1 : 1) * (140 + Math.random() * 120);
                        m.vy -= 120 + Math.random() * 80;
                        m.stuckTimer = 0;
                    }
                } else {
                    m.stuckTimer = Math.max(0, m.stuckTimer - dt * 2);
                }
            }
        }
    }

    _resolveCircleSegment(m, ax, ay, bx, by, restitution, svx = 0, svy = 0, segThickness = 3, gearRef = null) {
        const abx = bx - ax;
        const aby = by - ay;
        const abLenSq = abx * abx + aby * aby;
        if (abLenSq < 0.0001) return false;

        let t = ((m.x - ax) * abx + (m.y - ay) * aby) / abLenSq;
        t = Math.max(0, Math.min(1, t));
        const cx = ax + abx * t;
        const cy = ay + aby * t;

        const dx = m.x - cx;
        const dy = m.y - cy;
        const minD = m.r + segThickness;
        const distSq = dx * dx + dy * dy;

        if (distSq < minD * minD && distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minD - dist;
            m.x += nx * overlap;
            m.y += ny * overlap;

            // Compute exact tangential velocity if rotating gear blade
            let surfVx = svx;
            let surfVy = svy;
            if (gearRef) {
                const rx = cx - gearRef.x;
                const ry = cy - gearRef.y;
                surfVx = -gearRef.omega * ry;
                surfVy = gearRef.omega * rx;
            }

            const rvx = m.vx - surfVx;
            const rvy = m.vy - surfVy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
                m.vx -= (1 + restitution) * vn * nx;
                m.vy -= (1 + restitution) * vn * ny;
                // Tangential friction & gear scoop impulse
                const tx = -ny;
                const ty = nx;
                const vt = rvx * tx + rvy * ty;
                m.vx -= vt * 0.06 * tx;
                m.vy -= vt * 0.06 * ty;
                m.omega = Math.max(-18, Math.min(18, vt / Math.max(6, m.r)));
                return true;
            }
        }
        return false;
    }

    _detonateBomb(bomb) {
        this.addShockwave(bomb.x, bomb.y, bomb.blastR, '#f43f5e');
        this.addShockwave(bomb.x, bomb.y, bomb.blastR * 0.6, '#fde047');
        this._spawnSpark(bomb.x, bomb.y, '#f97316', 20);
        this.addShake(0.32, 10);
        this.emit('bomb_blast', { x: bomb.x, y: bomb.y });

        for (const m of this.marbles) {
            if (!m.alive || m.finished) continue;
            const dx = m.x - bomb.x;
            const dy = m.y - bomb.y;
            const d = Math.hypot(dx, dy);
            if (d < bomb.blastR && d > 0.1) {
                const power = (1 - d / bomb.blastR) * 760 + 180;
                m.vx += (dx / d) * power;
                m.vy += (dy / d) * power - 140;
                m.hitFlash = 1;
            }
        }
    }

    _updateModeLogic(dt, simDt) {
        // Check finish line crossings
        for (const m of this.marbles) {
            if (!m.alive || m.finished) continue;
            if (m.y >= this.finishY) {
                m.finished = true;
                m.finishRank = this.finishOrder.length + 1;
                m.finishTime = this.raceTime;
                this.finishOrder.push(m);
                this._spawnConfetti(m.x, this.finishY, m.accent, m.secondary, m.finishRank === 1 ? 34 : 14);
                this.addShockwave(m.x, this.finishY, 85, m.finishRank === 1 ? '#fde047' : '#38bdf8');
                this.emit('marble_finished', { marble: m, rank: m.finishRank });

                if (m.finishRank === 1) {
                    this.addCallout(`🏆 ${m.name.toUpperCase()} WINS!`, TRACK_W / 2, this.finishY - 75, '#fde047', 1.45);
                }
            }
        }

        // Leader change tracking
        const standings = this.getStandings();
        const leader = standings[0];
        if (leader && !leader.finished && leader.alive) {
            if (this.currentLeaderCode && this.currentLeaderCode !== leader.code && this.raceTime > 1.2) {
                this.leadChanges++;
                this.emit('lead_change', { leader });
            }
            this.currentLeaderCode = leader.code;

            // Automatic Photo-Finish Slow-Mo drama right before the finish line!
            if (!this.photoFinishTriggered && leader.y > this.finishY - 190 && standings.length >= 2) {
                const second = standings[1];
                if (second && second.alive && !second.finished && (leader.y - second.y) < 115) {
                    this.photoFinishTriggered = true;
                    this.timers.slowmo = Math.max(this.timers.slowmo, 2.2);
                    this.addCallout('📸 PHOTO FINISH!', TRACK_W / 2, this.finishY - 140, '#38bdf8', 1.35);
                }
            }
        }

        // Mode-specific win / elimination rules
        if (this.mode === 'lava') {
            // Molten lava surges downward after 2.2s grace period
            if (this.raceTime > 2.2) {
                // Rubber-band lava speed smoothly so it continuously pressures the back of the pack
                const alive = this.marbles.filter((m) => m.alive && !m.finished);
                const baseSpeed = 128 + this.raceTime * 4.8;
                let targetSpeed = baseSpeed;
                if (alive.length > 1) {
                    const lowestY = Math.min(...alive.map((m) => m.y));
                    if (lowestY - this.lavaY > 380) {
                        targetSpeed = baseSpeed * 1.65;
                    }
                }
                this.lavaSpeed += (targetSpeed - this.lavaSpeed) * Math.min(1, dt * 3);
                this.lavaY += this.lavaSpeed * simDt;

                // Vaporize any marble touched by the molten lava wave
                for (const m of this.marbles) {
                    if (!m.alive || m.finished) continue;
                    if (m.y - m.r * 0.4 <= this.lavaY) {
                        this._eliminateMarble(m, 'VAPORIZED BY LAVA');
                    }
                }
            }

            const remaining = this.marbles.filter((m) => m.alive);
            if (this.finishOrder.length >= 1) {
                this.finishGraceTimer += dt;
                if (this.finishOrder.length >= Math.min(3, remaining.length) || this.finishGraceTimer > 2.4) {
                    this._completeRace();
                }
            } else if (remaining.length <= 1) {
                if (remaining.length === 1) {
                    const survivor = remaining[0];
                    survivor.finished = true;
                    survivor.finishRank = 1;
                    survivor.finishTime = this.raceTime;
                    this.finishOrder.unshift(survivor);
                    this._spawnConfetti(survivor.x, survivor.y, survivor.accent, survivor.secondary, 36);
                    this.addCallout(`🔥 ${survivor.name.toUpperCase()} SURVIVES!`, TRACK_W / 2, survivor.y - 50, '#fde047', 1.45);
                }
                this._completeRace();
            }
        } else if (this.mode === 'elimination') {
            if (this.finishOrder.length >= this.qualifyCount) {
                // Eliminate all non-qualifiers dramatically!
                const cutList = this.marbles.filter((m) => m.alive && !m.finished);
                cutList.forEach((m) => this._eliminateMarble(m, 'ELIMINATED', true));

                if (this.qualifyCount <= 1 || this.round >= this.maxRounds) {
                    this._completeRace();
                } else {
                    this.phase = 'round_break';
                    this.roundBreakTimer = 2.4;
                    this.addCallout(
                        `🔥 TOP ${this.qualifyCount} ADVANCE!`,
                        TRACK_W / 2,
                        this.cameraY + VIEW_H * 0.42,
                        '#fde047',
                        1.4
                    );
                    this.emit('round_complete', {
                        round: this.round,
                        qualifyCount: this.qualifyCount,
                        eliminatedCount: cutList.length
                    });
                }
            }
        } else {
            // World Cup 32-Nation Championship Race
            if (this.finishOrder.length >= 1) {
                this.finishGraceTimer += dt;
                if (this.finishOrder.length >= 3 || this.finishGraceTimer > 2.6) {
                    this._completeRace();
                }
            }
        }
    }

    _eliminateMarble(m, reason = 'ELIMINATED', silentBulk = false) {
        if (!m.alive) return;
        m.alive = false;
        m.eliminatedAt = this.raceTime;
        this.eliminatedOrder.push(m);
        this._spawnSpark(m.x, m.y, '#ef4444', 12);
        this._spawnSpark(m.x, m.y, '#f97316', 8);
        this.addShockwave(m.x, m.y, 44, '#ef4444');
        if (!silentBulk) {
            this.addCallout(`💥 ${m.code} OUT!`, m.x, m.y - 16, '#fca5a5', 0.88);
            this.emit('marble_eliminated', { marble: m, reason });
        }
    }

    _completeRace() {
        if (this.phase === 'finished') return;
        this.phase = 'finished';
        const standings = this.getStandings();
        const podium = standings.slice(0, 3);
        const winner = podium[0] || this.marbles[0];
        this.emit('race_finished', {
            mode: this.mode,
            winner,
            podium,
            raceTime: this.raceTime,
            leadChanges: this.leadChanges,
            collisions: this.totalCollisions
        });
    }

    _updateCamera(dt) {
        let focusY = 0;
        const cheered = this.cheeredCode ? this.marbles.find((m) => m.code === this.cheeredCode && m.alive && !m.finished) : null;
        if (cheered) {
            focusY = cheered.y - VIEW_H * 0.42;
        } else if (this.finishOrder.length > 0 && this.phase === 'finished') {
            focusY = this.finishY - VIEW_H * 0.65;
        } else {
            const leadPack = this.getLeadPackCenter();
            focusY = leadPack.y - VIEW_H * 0.36;
        }

        const maxCam = Math.max(0, this.courseLength - VIEW_H);
        this.targetCameraY = Math.max(0, Math.min(maxCam, focusY));
        this.cameraY += (this.targetCameraY - this.cameraY) * Math.min(1, dt * 6.5);
    }

    addShake(duration, magnitude) {
        this.shakeTime = Math.max(this.shakeTime, duration);
        this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    }

    addShockwave(x, y, maxR, color) {
        this.shockwaves.push({ x, y, r: 8, maxR, color, alpha: 1 });
        if (this.shockwaves.length > 32) this.shockwaves.shift();
    }

    addCallout(text, x, y, color = '#ffffff', scale = 1.0) {
        this.callouts.push({
            text,
            x: Math.max(95, Math.min(TRACK_W - 95, x)),
            y,
            color,
            scale,
            life: 1.55,
            maxLife: 1.55
        });
        if (this.callouts.length > 10) this.callouts.shift();
    }

    _spawnSpark(x, y, color, count = 6) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 210;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: 2 + Math.random() * 2.8,
                color,
                life: 0.38 + Math.random() * 0.3,
                maxLife: 0.68,
                gravity: 220
            });
        }
        if (this.particles.length > 260) {
            this.particles.splice(0, this.particles.length - 260);
        }
    }

    _spawnConfetti(x, y, c1, c2, count = 24) {
        const palette = [c1, c2, '#fde047', '#ffffff', '#38bdf8'];
        for (let i = 0; i < count; i++) {
            const a = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
            const spd = 120 + Math.random() * 340;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: 3 + Math.random() * 3.5,
                color: palette[i % palette.length],
                life: 1.0 + Math.random() * 0.8,
                maxLife: 1.8,
                gravity: 340,
                confetti: true
            });
        }
    }

    _updateVFX(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }
            p.vy += (p.gravity || 160) * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.985;
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.r += (s.maxR - s.r) * Math.min(1, dt * 8.5) + 45 * dt;
            s.alpha -= dt * 2.2;
            if (s.alpha <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.callouts.length - 1; i >= 0; i--) {
            const c = this.callouts[i];
            c.life -= dt;
            c.y -= 28 * dt;
            if (c.life <= 0) this.callouts.splice(i, 1);
        }
    }
}
