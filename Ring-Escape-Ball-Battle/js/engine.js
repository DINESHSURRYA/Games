// Ring Escape Ball Battle — Precision 2D Circular Arc Collision Physics Engine

let ARENA_W = 540;
const ARENA_H = 560;
const INNER_RING_RADIUS = 66;
const OUTER_RING_RADIUS = 232;
const MAX_BALLS = 48;

function setRingArenaWidth(w) {
    ARENA_W = Math.max(540, Math.round(w));
}

function normalizeAngle(a) {
    const TWO_PI = Math.PI * 2;
    let res = a % TWO_PI;
    if (res < 0) res += TWO_PI;
    return res;
}

function shortestAngleDiff(a, b) {
    let diff = (a - b + Math.PI) % (Math.PI * 2);
    if (diff < 0) diff += Math.PI * 2;
    return diff - Math.PI;
}

class RingEscapeEngine {
    constructor() {
        this.mode = 'escape';
        this.themeId = 'cyber';
        this.rivalryId = 'messi_ronaldo';

        this.rings = [];
        this.balls = [];
        this.nextBallId = 1;
        this.totalRings = 10;
        this.ringsShattered = 0;
        this.bouncesTotal = 0;
        this.roundElapsed = 0;
        this.roundWon = false;
        this.winnerBall = null;
        this.winReason = 'escape'; // 'escape' | 'overfill' | 'duel'
        this.spinDirection = 1;

        this.modifiers = {
            boost: false,
            hyperspeed: false,
            widegaps: false,
            rainbow: false
        };

        // Callbacks wired by game.js
        this.onBounce = null;
        this.onRingShatter = null;
        this.onBallSpawn = null;
        this.onBallCollide = null;
        this.onRoundComplete = null;
    }

    getCenter() {
        return {
            cx: ARENA_W / 2,
            cy: ARENA_H / 2 + 4
        };
    }

    reset(mode, themeId, rivalryId) {
        this.mode = mode || this.mode;
        this.themeId = themeId || this.themeId;
        this.rivalryId = rivalryId || this.rivalryId;

        const modeSpec = GAME_MODES[this.mode] || GAME_MODES.escape;
        const theme = THEMES[this.themeId] || THEMES.cyber;

        this.totalRings = modeSpec.ringCount || 10;
        this.rings = [];
        this.balls = [];
        this.nextBallId = 1;
        this.ringsShattered = 0;
        this.bouncesTotal = 0;
        this.roundElapsed = 0;
        this.roundWon = false;
        this.winnerBall = null;
        this.winReason = 'escape';
        this.spinDirection = 1;

        // Build concentric rotating neon rings from innermost (0) to outermost (N-1)
        const count = this.totalRings;
        const startR = this.mode === 'grow' ? 74 : INNER_RING_RADIUS;
        const stepR = (OUTER_RING_RADIUS - startR) / Math.max(1, count - 1);

        for (let i = 0; i < count; i++) {
            const radius = startR + i * stepR;
            // Generous gap arc length so balls escape at an exciting, hypnotic pace
            const t = i / Math.max(1, count - 1);
            const baseGap = this.mode === 'grow'
                ? (0.94 - t * 0.34)
                : (0.88 - t * 0.36);

            const dir = i % 2 === 0 ? 1 : -1;
            const speed = (0.92 + (i % 4) * 0.22 + t * 0.45) * dir;
            const startAngle = normalizeAngle((i * 1.15) + Math.random() * 0.7);

            this.rings.push({
                index: i,
                radius,
                thickness: 7.5,
                angle: startAngle,
                gapAngle: baseGap,
                angularSpeed: speed,
                colorIndex: i % theme.ringPalette.length,
                alive: true,
                hitFlash: 0,
                pulse: 0
            });
        }

        // Spawn starting ball(s) inside innermost ring
        const { cx, cy } = this.getCenter();
        if (this.mode === 'duel') {
            const rival = DUEL_RIVALRIES[this.rivalryId] || DUEL_RIVALRIES.messi_ronaldo;
            this.spawnBall(cx - 18, cy - 10, {
                vx: -175 - Math.random() * 55,
                vy: -135 - Math.random() * 50,
                r: 13.5,
                color: rival.a.color,
                glow: rival.a.glow,
                rim: rival.a.rim,
                team: 'a',
                label: rival.a.short,
                name: rival.a.name,
                emoji: rival.a.emoji
            });
            this.spawnBall(cx + 18, cy - 10, {
                vx: 175 + Math.random() * 55,
                vy: -135 - Math.random() * 50,
                r: 13.5,
                color: rival.b.color,
                glow: rival.b.glow,
                rim: rival.b.rim,
                team: 'b',
                label: rival.b.short,
                name: rival.b.name,
                emoji: rival.b.emoji
            });
        } else {
            const c = theme.ballColors[0];
            const launchAng = -Math.PI * 0.35 + (Math.random() - 0.5) * 0.9;
            const launchSpeed = 290;
            this.spawnBall(cx + (Math.random() - 0.5) * 14, cy - 12, {
                vx: Math.cos(launchAng) * launchSpeed,
                vy: Math.sin(launchAng) * launchSpeed,
                r: this.mode === 'grow' ? 11 : 12.5,
                color: c,
                glow: theme.accent,
                rim: '#ffffff'
            });
        }
    }

    spawnBall(x, y, opts = {}) {
        if (this.balls.length >= MAX_BALLS) return null;
        const theme = THEMES[this.themeId] || THEMES.cyber;
        const colorPick = opts.color || theme.ballColors[this.nextBallId % theme.ballColors.length];
        const ball = {
            id: this.nextBallId++,
            x,
            y,
            vx: opts.vx ?? ((Math.random() - 0.5) * 320),
            vy: opts.vy ?? (-220 - Math.random() * 90),
            r: opts.r ?? 12.5,
            color: colorPick,
            glow: opts.glow || colorPick,
            rim: opts.rim || '#ffffff',
            team: opts.team || null,
            label: opts.label || '',
            name: opts.name || '',
            emoji: opts.emoji || '',
            trail: [],
            bounces: 0,
            ringsCleared: 0,
            bounceCooldown: 0,
            glowFlash: 0.9,
            escaped: false
        };
        this.balls.push(ball);
        if (this.onBallSpawn) this.onBallSpawn(ball);
        return ball;
    }

    getAliveRingCount() {
        let n = 0;
        for (let i = 0; i < this.rings.length; i++) {
            if (this.rings[i].alive) n++;
        }
        return n;
    }

    getInnermostAliveRing() {
        for (let i = 0; i < this.rings.length; i++) {
            if (this.rings[i].alive) return this.rings[i];
        }
        return null;
    }

    getAverageBallSpeed() {
        if (this.balls.length === 0) return 0;
        let sum = 0;
        for (const b of this.balls) {
            sum += Math.hypot(b.vx, b.vy);
        }
        return Math.round(sum / this.balls.length);
    }

    getMaxBallRadius() {
        let maxR = 0;
        for (const b of this.balls) {
            if (b.r > maxR) maxR = b.r;
        }
        return maxR;
    }

    getLeadingDuelTeam() {
        if (this.mode !== 'duel' || this.balls.length < 2) return null;
        const { cx, cy } = this.getCenter();
        let best = null;
        let bestScore = -1;
        for (const b of this.balls) {
            const dist = Math.hypot(b.x - cx, b.y - cy);
            const score = b.ringsCleared * 1000 + dist;
            if (score > bestScore) {
                bestScore = score;
                best = b.team;
            }
        }
        return best;
    }

    applyImpulseKick(targetX = null, targetY = null) {
        const { cx, cy } = this.getCenter();
        for (const b of this.balls) {
            if (targetX !== null && targetY !== null) {
                const dx = targetX - b.x;
                const dy = targetY - b.y;
                const d = Math.hypot(dx, dy) || 1;
                const kick = 250;
                b.vx += (dx / d) * kick;
                b.vy += (dy / d) * kick - 75;
            } else {
                // Upward + radial kick on Space
                const dx = b.x - cx;
                const dy = b.y - cy;
                const d = Math.hypot(dx, dy) || 1;
                b.vx += (dx / d) * 140 + (Math.random() - 0.5) * 120;
                b.vy -= 260;
            }
            const sp = Math.hypot(b.vx, b.vy);
            const cap = this.modifiers.hyperspeed ? 880 : 660;
            if (sp > cap) {
                b.vx = (b.vx / sp) * cap;
                b.vy = (b.vy / sp) * cap;
            }
            b.glowFlash = 1.0;
        }
    }

    splitBall() {
        if (this.balls.length === 0 || this.balls.length >= MAX_BALLS) return null;
        const src = this.balls[Math.floor(Math.random() * this.balls.length)];
        const ang = Math.atan2(src.vy, src.vx) + (Math.random() < 0.5 ? 0.55 : -0.55);
        const sp = Math.max(300, Math.hypot(src.vx, src.vy));
        const theme = THEMES[this.themeId] || THEMES.cyber;
        const nextColor = src.team
            ? src.color
            : theme.ballColors[this.nextBallId % theme.ballColors.length];

        return this.spawnBall(
            src.x + Math.cos(ang) * 8,
            src.y + Math.sin(ang) * 8,
            {
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp,
                r: Math.max(10, Math.min(14, src.r)),
                color: nextColor,
                glow: src.team ? src.glow : nextColor,
                rim: src.rim,
                team: src.team,
                label: src.label,
                name: src.name,
                emoji: src.emoji
            }
        );
    }

    spawnSwarm(count = 5) {
        const { cx, cy } = this.getCenter();
        const theme = THEMES[this.themeId] || THEMES.cyber;
        const inner = this.getInnermostAliveRing();
        const spawnRad = inner ? Math.min(28, inner.radius * 0.35) : 34;
        const spawned = [];

        for (let i = 0; i < count; i++) {
            if (this.balls.length >= MAX_BALLS) break;
            const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
            const sp = 250 + Math.random() * 140;
            const col = theme.ballColors[(this.nextBallId + i) % theme.ballColors.length];
            const b = this.spawnBall(
                cx + Math.cos(a) * spawnRad * 0.4,
                cy + Math.sin(a) * spawnRad * 0.4,
                {
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp - 60,
                    r: 11.5,
                    color: col,
                    glow: col
                }
            );
            if (b) spawned.push(b);
        }
        return spawned;
    }

    shatterInnermostRing(source = 'power') {
        const ring = this.getInnermostAliveRing();
        if (!ring) return null;
        this._shatterRing(ring, this.balls[0] || null, source);
        return ring;
    }

    reverseRingSpin() {
        this.spinDirection *= -1;
    }

    recenterAfterResize(prevW) {
        if (!prevW || prevW === ARENA_W) return;
        const deltaX = (ARENA_W - prevW) / 2;
        for (const b of this.balls) {
            b.x += deltaX;
            for (const pt of b.trail) {
                pt.x += deltaX;
            }
        }
    }

    _shatterRing(ring, ball, reason = 'escape') {
        if (!ring.alive) return;
        ring.alive = false;
        this.ringsShattered++;

        if (ball) {
            ball.ringsCleared++;
            ball.glowFlash = 1.0;
        }

        // In Multiply Chaos mode, escaping a ring spawns 2x balls (up to MAX_BALLS)!
        let spawnedCount = 0;
        if (this.mode === 'multiply' && reason === 'escape' && ball && this.balls.length < MAX_BALLS) {
            const toSpawn = Math.min(2, MAX_BALLS - this.balls.length);
            const theme = THEMES[this.themeId] || THEMES.cyber;
            for (let k = 0; k < toSpawn; k++) {
                const spread = (k === 0 ? -0.45 : 0.45) + (Math.random() - 0.5) * 0.2;
                const baseAng = Math.atan2(ball.vy, ball.vx) + spread;
                const sp = Math.max(290, Math.hypot(ball.vx, ball.vy) * 0.96);
                const col = theme.ballColors[(this.nextBallId + k) % theme.ballColors.length];
                const nb = this.spawnBall(ball.x, ball.y, {
                    vx: Math.cos(baseAng) * sp,
                    vy: Math.sin(baseAng) * sp,
                    r: 11.5,
                    color: col,
                    glow: col
                });
                if (nb) spawnedCount++;
            }
        }

        const ringsRemaining = this.getAliveRingCount();
        if (this.onRingShatter) {
            this.onRingShatter(ring, ball, reason, ringsRemaining, spawnedCount);
        }

        // Did all rings shatter? Trigger celebratory victory!
        if (ringsRemaining === 0 && !this.roundWon) {
            this.roundWon = true;
            this.winnerBall = ball || this.balls[0] || null;
            this.winReason = this.mode === 'duel' ? 'duel' : reason;
            if (this.onRoundComplete) {
                this.onRoundComplete(this.winnerBall, this.winReason);
            }
        }
    }

    step(dt) {
        if (dt <= 0) return;
        const speedMult = this.modifiers.hyperspeed ? 1.85 : 1.0;
        const simDt = Math.min(0.05, dt) * speedMult;

        if (!this.roundWon) {
            this.roundElapsed += dt;
        }

        const { cx, cy } = this.getCenter();
        const gravity = this.modifiers.boost ? 940 : 570;
        const gapMult = this.modifiers.widegaps ? 1.85 : 1.0;
        const maxSpeed = this.modifiers.hyperspeed ? 900 : (this.modifiers.boost ? 790 : 660);
        const minBounceSpeed = this.modifiers.boost ? 385 : (this.mode === 'grow' ? 345 : 305);

        const substeps = this.modifiers.hyperspeed ? 8 : 5;
        const subDt = simDt / substeps;

        // Decay ring visual flash & spring pulse
        for (const ring of this.rings) {
            if (ring.hitFlash > 0) ring.hitFlash = Math.max(0, ring.hitFlash - dt * 4.2);
            if (ring.pulse > 0) ring.pulse = Math.max(0, ring.pulse - dt * 5.8);
        }

        for (let s = 0; s < substeps; s++) {
            // 1. Rotate all alive rings
            for (const ring of this.rings) {
                if (!ring.alive) continue;
                ring.angle = normalizeAngle(ring.angle + ring.angularSpeed * this.spinDirection * subDt);
            }

            // 2. Step each ball & resolve concentric ring arc collisions
            for (let bi = 0; bi < this.balls.length; bi++) {
                const ball = this.balls[bi];
                if (ball.bounceCooldown > 0) ball.bounceCooldown = Math.max(0, ball.bounceCooldown - subDt);
                if (ball.glowFlash > 0) ball.glowFlash = Math.max(0, ball.glowFlash - subDt * 3.0);

                const prevDx = ball.x - cx;
                const prevDy = ball.y - cy;
                const prevDist = Math.hypot(prevDx, prevDy);

                // Gravity (gentle zero-drift outward celebration once roundWon)
                ball.vy += (this.roundWon ? 240 : gravity) * subDt;

                // Move
                ball.x += ball.vx * subDt;
                ball.y += ball.vy * subDt;

                const dx = ball.x - cx;
                const dy = ball.y - cy;
                const dist = Math.hypot(dx, dy);

                // Check concentric alive rings from innermost outward
                for (let ri = 0; ri < this.rings.length; ri++) {
                    const ring = this.rings[ri];
                    if (!ring.alive) continue;

                    // Grow mode: check if ball expanded large enough to overfill and burst this ring!
                    if (this.mode === 'grow' && ball.r >= ring.radius - ring.thickness * 0.78) {
                        this._shatterRing(ring, ball, 'overfill');
                        continue;
                    }

                    // Only enforce rings that the ball is inside of (or crossing from inside)
                    if (prevDist > ring.radius + ring.thickness * 0.45) {
                        continue;
                    }

                    const innerWall = Math.max(2, ring.radius - ring.thickness * 0.5 - ball.r);

                    if (dist >= innerWall) {
                        const theta = Math.atan2(dy, dx);
                        const angDiff = Math.abs(shortestAngleDiff(theta, ring.angle));

                        const rawHalfGap = Math.min(1.45, (ring.gapAngle * gapMult) * 0.5);
                        const ballPad = Math.min(
                            rawHalfGap * 0.44,
                            Math.asin(Math.min(0.92, (ball.r * 0.42) / Math.max(18, ring.radius)))
                        );
                        const passHalfGap = Math.max(0.08, rawHalfGap - ballPad);

                        if (angDiff <= passHalfGap) {
                            // Ball is aligned with the rotating gap opening!
                            if (dist >= ring.radius - ring.thickness * 0.2) {
                                // Escaped cleanly through this ring -> SHATTER!
                                const safeD = dist || 1;
                                const outVx = (dx / safeD) * 65;
                                const outVy = (dy / safeD) * 65;
                                ball.vx += outVx;
                                ball.vy += outVy;
                                this._shatterRing(ring, ball, 'escape');
                            }
                            // Let ball glide through the gap without bouncing
                            break;
                        } else {
                            // Solid arc hit -> crisp radial reflection!
                            const safeD = dist || 1;
                            const ux = dx / safeD;
                            const uy = dy / safeD;
                            const nx = -ux; // inward normal
                            const ny = -uy;

                            // Snap cleanly onto inner arc surface
                            ball.x = cx + ux * innerWall;
                            ball.y = cy + uy * innerWall;

                            const vn = ball.vx * nx + ball.vy * ny;
                            if (vn < 0) {
                                const restitution = this.mode === 'grow' ? 1.032 : (this.modifiers.boost ? 1.04 : 1.016);
                                ball.vx -= (1 + restitution) * vn * nx;
                                ball.vy -= (1 + restitution) * vn * ny;

                                // Tangential spin coupling from rotating neon ring
                                const tx = -uy;
                                const ty = ux;
                                const tangentKick = ring.angularSpeed * this.spinDirection * ring.radius * 0.14;
                                ball.vx += tx * tangentKick;
                                ball.vy += ty * tangentKick;

                                // Anti-vertical-stall micro-kick
                                if (Math.abs(ball.vx) < 65) {
                                    ball.vx += (Math.random() < 0.5 ? -1 : 1) * (85 + Math.random() * 55);
                                }

                                // Ensure lively energetic speed
                                let sp = Math.hypot(ball.vx, ball.vy);
                                if (sp < minBounceSpeed) {
                                    const scale = minBounceSpeed / Math.max(1, sp);
                                    ball.vx *= scale;
                                    ball.vy *= scale;
                                    sp = minBounceSpeed;
                                } else if (sp > maxSpeed) {
                                    const scale = maxSpeed / sp;
                                    ball.vx *= scale;
                                    ball.vy *= scale;
                                    sp = maxSpeed;
                                }

                                // Trigger bounce event (melody + sparks + Grow mode expansion)
                                if (ball.bounceCooldown <= 0) {
                                    ball.bounceCooldown = 0.04;
                                    ball.bounces++;
                                    ball.glowFlash = 1.0;
                                    this.bouncesTotal++;
                                    ring.hitFlash = 1.0;
                                    ring.pulse = 1.0;

                                    if (this.mode === 'grow') {
                                        ball.r = Math.min(OUTER_RING_RADIUS, ball.r + 2.5);
                                        ball.vx *= 1.014;
                                        ball.vy *= 1.014;
                                    }

                                    const hitX = cx + ux * (ring.radius - ring.thickness * 0.5);
                                    const hitY = cy + uy * (ring.radius - ring.thickness * 0.5);
                                    if (this.onBounce) {
                                        this.onBounce(ball, ring, hitX, hitY, sp / 450);
                                    }
                                }
                            }
                            break;
                        }
                    }

                    // Since rings are sorted inside-out and the ball is inside this ring, no need to check outer rings
                    break;
                }

                // Keep free-flying post-victory balls loosely inside screen bounds so they bounce around cinematically
                if (this.roundWon) {
                    const pad = ball.r + 8;
                    if (ball.x < pad) { ball.x = pad; ball.vx = Math.abs(ball.vx) * 0.92; }
                    if (ball.x > ARENA_W - pad) { ball.x = ARENA_W - pad; ball.vx = -Math.abs(ball.vx) * 0.92; }
                    if (ball.y < pad) { ball.y = pad; ball.vy = Math.abs(ball.vy) * 0.92; }
                    if (ball.y > ARENA_H - pad) { ball.y = ARENA_H - pad; ball.vy = -Math.abs(ball.vy) * 0.92; }
                }
            }

            // 3. Pairwise elastic ball-vs-ball collisions (exciting Duel bumps & Multiply chaos!)
            if (this.balls.length > 1) {
                for (let i = 0; i < this.balls.length; i++) {
                    const a = this.balls[i];
                    for (let j = i + 1; j < this.balls.length; j++) {
                        const b = this.balls[j];
                        const dx = b.x - a.x;
                        const dy = b.y - a.y;
                        const minDist = a.r + b.r;
                        const distSq = dx * dx + dy * dy;

                        if (distSq > 0.0001 && distSq < minDist * minDist) {
                            const d = Math.sqrt(distSq);
                            const nx = dx / d;
                            const ny = dy / d;
                            const overlap = (minDist - d) * 0.52;

                            a.x -= nx * overlap;
                            a.y -= ny * overlap;
                            b.x += nx * overlap;
                            b.y += ny * overlap;

                            const rvx = b.vx - a.vx;
                            const rvy = b.vy - a.vy;
                            const velAlongNormal = rvx * nx + rvy * ny;

                            if (velAlongNormal < 0) {
                                const jImp = -0.96 * velAlongNormal;
                                a.vx -= jImp * nx;
                                a.vy -= jImp * ny;
                                b.vx += jImp * nx;
                                b.vy += jImp * ny;

                                if (this.onBallCollide && Math.abs(velAlongNormal) > 95 && this.balls.length <= 16) {
                                    this.onBallCollide((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, a, b);
                                }
                            }
                        }
                    }
                }
            }
        }

        // Update silky ribbon trails once per frame
        const maxTrail = this.balls.length > 18 ? 14 : 26;
        for (const ball of this.balls) {
            ball.trail.push({ x: ball.x, y: ball.y });
            while (ball.trail.length > maxTrail) {
                ball.trail.shift();
            }
        }
    }
}
