// Mega Merge Drop — Custom 2D Sub-Stepped Rigid-Body Circle Physics Engine

let ARENA_W = 440;
const ARENA_H = 600;
const WALL_LEFT = 14;
let WALL_RIGHT = ARENA_W - 14;
const FLOOR_Y = ARENA_H - 14;
const DANGER_Y = 104;
const SPAWN_Y = 46;

function setMergeArenaWidth(width) {
    ARENA_W = Math.max(440, Math.round(width || 440));
    WALL_RIGHT = ARENA_W - WALL_LEFT;
}

class MergePhysics {
    constructor() {
        this.orbs = [];
        this.nextId = 1;
        this.gravity = 1580;
        this.restitution = 0.2;
        this.wallRestitution = 0.22;
        this.friction = 0.28;
        this.substeps = 8;
    }

    reset() {
        this.orbs = [];
        this.nextId = 1;
    }

    spawnOrb(tier, x, y, opts = {}) {
        const clampedTier = Math.max(0, Math.min(TIER_RADII.length - 1, tier));
        const r = TIER_RADII[clampedTier];
        const cx = Math.max(WALL_LEFT + r, Math.min(WALL_RIGHT - r, x));
        const cy = Math.min(FLOOR_Y - r, y);

        const orb = {
            id: this.nextId++,
            tier: clampedTier,
            r,
            x: cx,
            y: cy,
            vx: opts.vx || 0,
            vy: opts.vy || 0,
            angle: opts.angle || 0,
            omega: opts.omega || 0,
            mass: r * r * 0.01,
            scale: opts.popIn ? 0.52 : 1.0,
            scaleVel: opts.popIn ? 5.6 : 0,
            graceTimer: opts.graceTimer !== undefined ? opts.graceTimer : 1.05,
            blinkTimer: 1.5 + Math.random() * 3.5,
            blinkDur: 0,
            happyTimer: opts.happyTimer || 0,
            impactFlash: opts.popIn ? 1.0 : 0,
            age: 0,
            merged: false,
            isMystery: Boolean(opts.isMystery)
        };
        this.orbs.push(orb);
        return orb;
    }

    removeOrb(orbId) {
        const idx = this.orbs.findIndex((o) => o.id === orbId);
        if (idx !== -1) {
            const [removed] = this.orbs.splice(idx, 1);
            return removed;
        }
        return null;
    }

    findOrbAt(x, y) {
        for (let i = this.orbs.length - 1; i >= 0; i--) {
            const o = this.orbs[i];
            const dx = x - o.x;
            const dy = y - o.y;
            if (dx * dx + dy * dy <= (o.r + 4) * (o.r + 4)) {
                return o;
            }
        }
        return null;
    }

    applyQuake(strength = 1.0) {
        for (const o of this.orbs) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            o.vx += dir * (170 + Math.random() * 240) * strength;
            o.vy -= (280 + Math.random() * 280) * strength;
            o.omega += (Math.random() - 0.5) * 10 * strength;
            o.graceTimer = Math.max(o.graceTimer, 0.75);
        }
    }

    applyRadialPush(cx, cy, radius, force) {
        for (const o of this.orbs) {
            if (o.merged) continue;
            const dx = o.x - cx;
            const dy = o.y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0.01 && d2 < radius * radius) {
                const d = Math.sqrt(d2);
                const falloff = 1 - d / radius;
                const push = force * falloff / Math.max(0.6, Math.sqrt(o.mass));
                o.vx += (dx / d) * push;
                o.vy += (dy / d) * push - 22 * falloff;
            }
        }
    }

    step(dt, modifiers, callbacks) {
        const subDt = dt / this.substeps;
        const g = modifiers.zeroG ? -140 : this.gravity;
        const magnetStrength = modifiers.magnet ? 560 : (modifiers.fever ? 130 : 0);

        // Visual & timer updates once per frame
        for (const o of this.orbs) {
            o.age += dt;
            if (o.graceTimer > 0) o.graceTimer = Math.max(0, o.graceTimer - dt);
            if (o.happyTimer > 0) o.happyTimer = Math.max(0, o.happyTimer - dt);
            if (o.impactFlash > 0) o.impactFlash = Math.max(0, o.impactFlash - dt * 3.5);

            // Spring animation for pop-in scale
            const force = (1.0 - o.scale) * 145;
            o.scaleVel = (o.scaleVel + force * dt) * Math.pow(0.08, dt);
            o.scale += o.scaleVel * dt;
            if (Math.abs(1.0 - o.scale) < 0.002 && Math.abs(o.scaleVel) < 0.01) {
                o.scale = 1.0;
                o.scaleVel = 0;
            }

            // Cute eye blinking cycle
            if (o.blinkDur > 0) {
                o.blinkDur -= dt;
            } else {
                o.blinkTimer -= dt;
                if (o.blinkTimer <= 0) {
                    o.blinkDur = 0.13;
                    o.blinkTimer = 2.0 + Math.random() * 4.2;
                }
            }
        }

        const mergePairs = [];

        for (let s = 0; s < this.substeps; s++) {
            const count = this.orbs.length;

            // 1. Optional same-tier magnetic pull
            if (magnetStrength > 0) {
                for (let i = 0; i < count; i++) {
                    const a = this.orbs[i];
                    if (a.merged) continue;
                    for (let j = i + 1; j < count; j++) {
                        const b = this.orbs[j];
                        if (b.merged || a.tier !== b.tier) continue;
                        const dx = b.x - a.x;
                        const dy = b.y - a.y;
                        const distSq = dx * dx + dy * dy;
                        const maxRange = (a.r + b.r) * 3.4;
                        if (distSq > 4 && distSq < maxRange * maxRange) {
                            const dist = Math.sqrt(distSq);
                            const pull = magnetStrength * (1 - dist / maxRange) * subDt;
                            const nx = dx / dist;
                            const ny = dy / dist;
                            a.vx += nx * pull;
                            a.vy += ny * pull;
                            b.vx -= nx * pull;
                            b.vy -= ny * pull;
                        }
                    }
                }
            }

            // 2. Integrate velocity & position
            for (let i = 0; i < count; i++) {
                const o = this.orbs[i];
                if (o.merged) continue;

                o.vy += g * subDt;

                // Subtle air damping
                const damp = modifiers.zeroG ? 0.996 : 0.9985;
                o.vx *= damp;
                o.vy *= damp;
                o.omega *= 0.994;

                // Velocity cap for bulletproof stability
                const maxV = 1250;
                const v2 = o.vx * o.vx + o.vy * o.vy;
                if (v2 > maxV * maxV) {
                    const inv = maxV / Math.sqrt(v2);
                    o.vx *= inv;
                    o.vy *= inv;
                }

                o.x += o.vx * subDt;
                o.y += o.vy * subDt;
                o.angle += o.omega * subDt;
            }

            // 3. Pairwise circle-circle collisions & merge checks
            for (let i = 0; i < count; i++) {
                const a = this.orbs[i];
                if (a.merged) continue;

                for (let j = i + 1; j < count; j++) {
                    const b = this.orbs[j];
                    if (b.merged) continue;

                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const minDist = a.r + b.r;
                    const mergeTol = a.tier === b.tier ? 1.8 : 0;
                    const checkDist = minDist + mergeTol;
                    const distSq = dx * dx + dy * dy;

                    if (distSq >= checkDist * checkDist) continue;

                    // Same-tier merge detection!
                    if (a.tier === b.tier) {
                        a.merged = true;
                        b.merged = true;
                        mergePairs.push([a, b]);
                        break;
                    }

                    // Standard rigid-body collision response
                    let dist = Math.sqrt(distSq);
                    let nx, ny;
                    if (dist < 0.0001) {
                        nx = 0;
                        ny = -1;
                        dist = 0.0001;
                    } else {
                        nx = dx / dist;
                        ny = dy / dist;
                    }

                    const overlap = minDist - dist;
                    if (overlap <= 0) continue;

                    const invMassA = 1 / a.mass;
                    const invMassB = 1 / b.mass;
                    const invMassSum = invMassA + invMassB;

                    // Positional separation
                    const percent = 0.8;
                    const corr = (overlap * percent) / invMassSum;
                    a.x -= nx * corr * invMassA;
                    a.y -= ny * corr * invMassA;
                    b.x += nx * corr * invMassB;
                    b.y += ny * corr * invMassB;

                    // Relative velocity along normal
                    const rvx = b.vx - a.vx;
                    const rvy = b.vy - a.vy;
                    const velAlongNormal = rvx * nx + rvy * ny;

                    if (velAlongNormal < 0) {
                        const e = Math.abs(velAlongNormal) < 42 ? 0 : this.restitution;
                        const jImp = (-(1 + e) * velAlongNormal) / invMassSum;

                        a.vx -= jImp * invMassA * nx;
                        a.vy -= jImp * invMassA * ny;
                        b.vx += jImp * invMassB * nx;
                        b.vy += jImp * invMassB * ny;

                        // Tangential friction + realistic rolling rotation
                        const tx = -ny;
                        const ty = nx;
                        const velTangent = rvx * tx + rvy * ty;
                        let jt = (-velTangent * this.friction) / invMassSum;
                        const maxJt = jImp * 0.45;
                        jt = Math.max(-maxJt, Math.min(maxJt, jt));

                        a.vx -= jt * invMassA * tx;
                        a.vy -= jt * invMassA * ty;
                        b.vx += jt * invMassB * tx;
                        b.vy += jt * invMassB * ty;

                        // Spin transfer
                        a.omega -= (jt / (a.mass * a.r)) * 0.45;
                        b.omega += (jt / (b.mass * b.r)) * 0.45;

                        if (s === 0 && -velAlongNormal > 155 && callbacks.onBump) {
                            callbacks.onBump(Math.min(1, (-velAlongNormal - 155) / 480));
                        }
                    }
                }
            }

            // 4. Arena walls & floor constraints
            for (let i = 0; i < count; i++) {
                const o = this.orbs[i];
                if (o.merged) continue;

                // Floor
                if (o.y + o.r > FLOOR_Y) {
                    const impact = o.vy;
                    o.y = FLOOR_Y - o.r;
                    if (o.vy > 0) {
                        o.vy = Math.abs(o.vy) < 35 ? 0 : -o.vy * this.wallRestitution;
                        o.vx *= 0.94;
                        o.omega = (o.vx / o.r) * 0.85;
                        if (s === 0 && impact > 210 && callbacks.onBump) {
                            callbacks.onBump(Math.min(1, (impact - 210) / 520));
                        }
                    }
                }

                // Ceiling safety during Zero-G
                if (modifiers.zeroG && o.y - o.r < 18) {
                    o.y = 18 + o.r;
                    if (o.vy < 0) o.vy = -o.vy * 0.35;
                }

                // Left Wall
                if (o.x - o.r < WALL_LEFT) {
                    o.x = WALL_LEFT + o.r;
                    if (o.vx < 0) {
                        o.vx = -o.vx * this.wallRestitution;
                        o.omega -= (o.vy / o.r) * 0.12;
                    }
                }

                // Right Wall
                if (o.x + o.r > WALL_RIGHT) {
                    o.x = WALL_RIGHT - o.r;
                    if (o.vx > 0) {
                        o.vx = -o.vx * this.wallRestitution;
                        o.omega += (o.vy / o.r) * 0.12;
                    }
                }
            }
        }

        // Remove merged orbs & invoke game merge callbacks
        if (mergePairs.length > 0) {
            this.orbs = this.orbs.filter((o) => !o.merged);
            for (const [a, b] of mergePairs) {
                if (callbacks.onMerge) {
                    callbacks.onMerge(a, b);
                }
            }
        }

        // Micro sleep settle for ultra-clean resting stacks
        for (const o of this.orbs) {
            if (Math.abs(o.vx) < 2.2 && Math.abs(o.vy) < 2.2 && o.y + o.r >= FLOOR_Y - 1.5) {
                o.vx *= 0.65;
                o.vy = 0;
                o.omega *= 0.7;
            }
        }
    }

    getDangerState() {
        let inDanger = false;
        let highestOrb = null;
        let minTop = Infinity;

        for (const o of this.orbs) {
            if (o.graceTimer > 0) continue;
            const top = o.y - o.r;
            if (top < DANGER_Y) {
                inDanger = true;
                if (top < minTop) {
                    minTop = top;
                    highestOrb = o;
                }
            }
        }
        return { inDanger, highestOrb };
    }
}
