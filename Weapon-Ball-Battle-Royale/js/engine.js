// Weapon Ball Battle Royale — 2D Arena Combat Physics Engine

const ARENA_W = 540;
const ARENA_H = 540;
const WALL_PAD = 18;
const ARENA_CX = ARENA_W / 2;
const ARENA_CY = ARENA_H / 2;

function distSq(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
}

function pointToSegmentInfo(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0.0001) {
        t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
    }
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return { x: cx, y: cy, distSq: distSq(px, py, cx, cy), t };
}

function segmentsIntersectPoint(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax;
    const rY = by - ay;
    const sX = dx - cx;
    const sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return null;
    const qpX = cx - ax;
    const qpY = cy - ay;
    const t = (qpX * sY - qpY * sX) / denom;
    const u = (qpX * rY - qpY * rX) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        return { x: ax + t * rX, y: ay + t * rY };
    }
    return null;
}

function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
}

class BattleEngine {
    constructor(callbacks = {}) {
        this.cb = callbacks;
        this.nextId = 1;
        this.mode = 'duel'; // 'duel' | 'royale' | 'boss'
        this.fighters = [];
        this.projectiles = [];
        this.pickups = [];
        this.bombs = [];
        this.elapsed = 0;
        this.matchOver = false;
        this.winner = null; // Fighter or { name, weaponId, isTeam, teamName, emoji }

        // Sudden Death Danger Zone
        this.dangerRadius = 380;
        this.targetDangerRadius = 380;
        this.minDangerRadius = 78;
        this.shrinkActive = false;
        this.shrinkRate = 10;

        // Global Timed Modifiers
        this.overclockTimer = 0;
        this.berserkTimer = 0;
        this.hitstopTimer = 0;

        // Telemetry
        this.totalClashes = 0;
        this.totalHits = 0;
        this.totalKOs = 0;
        this.pickupSpawnTimer = 5.5;
        this.clashCooldowns = new Map();
    }

    reset(mode, options = {}) {
        this.mode = mode;
        this.nextId = 1;
        this.fighters = [];
        this.projectiles = [];
        this.pickups = [];
        this.bombs = [];
        this.elapsed = 0;
        this.matchOver = false;
        this.winner = null;

        this.dangerRadius = 385;
        this.targetDangerRadius = 385;
        this.shrinkActive = false;
        this.shrinkRate = mode === 'royale' ? 9.5 : 11;

        this.overclockTimer = 0;
        this.berserkTimer = 0;
        this.hitstopTimer = 0;

        this.totalClashes = 0;
        this.totalHits = 0;
        this.totalKOs = 0;
        this.pickupSpawnTimer = mode === 'royale' ? 4.0 : 6.0;
        this.clashCooldowns.clear();

        if (mode === 'duel') {
            this._setupDuel(options.duelWeapons || ['sword', 'hammer']);
        } else if (mode === 'royale') {
            this._setupRoyale();
        } else if (mode === 'boss') {
            this._setupBoss();
        }
    }

    _createFighter(cfg) {
        const w = WEAPONS[cfg.weaponId] || WEAPONS.sword;
        const hpMult = cfg.hpMult || 1;
        const maxHp = Math.round((cfg.maxHp || w.hp) * hpMult);
        const speed = w.speed * (cfg.speedMult || 1);
        const initAngle = cfg.moveAngle !== undefined ? cfg.moveAngle : Math.random() * Math.PI * 2;
        const radius = cfg.radius || 26;

        return {
            id: this.nextId++,
            name: cfg.name || w.name,
            team: cfg.team || `solo_${this.nextId}`,
            isBoss: Boolean(cfg.isBoss),
            slotIndex: cfg.slotIndex !== undefined ? cfg.slotIndex : -1,
            country: cfg.country || null,
            weaponId: w.id,
            bossWeapons: cfg.bossWeapons || null,
            x: cfg.x,
            y: cfg.y,
            vx: Math.cos(initAngle) * speed,
            vy: Math.sin(initAngle) * speed,
            baseRadius: radius,
            radius,
            hp: maxHp,
            maxHp,
            damage: w.damage * (cfg.dmgMult || 1),
            baseSpeed: speed,
            speedBoost: 1,
            angle: cfg.weaponAngle !== undefined ? cfg.weaponAngle : Math.random() * Math.PI * 2,
            spinDir: cfg.spinDir || (Math.random() < 0.5 ? 1 : -1),
            spinSpeed: w.spinSpeed * (cfg.spinMult || 1),
            reach: w.reach * (cfg.reachMult || 1),
            perkStacks: 0,
            growthBonus: 0,
            stunTimer: 0,
            bleedTimer: 0,
            bleedTick: 0,
            bleedDps: 0,
            bleedSource: null,
            hitFlash: 0,
            furyTimer: 0,
            speedBuffTimer: 0,
            fireTimer: (w.fireInterval || 1.0) * (0.4 + Math.random() * 0.5),
            invulnMap: new Map(),
            kills: 0,
            damageDealt: 0,
            stormTick: 0,
            alive: true,
            trail: []
        };
    }

    _setupDuel(duelWeapons) {
        const w1 = WEAPONS[duelWeapons[0]] ? duelWeapons[0] : 'sword';
        const w2 = WEAPONS[duelWeapons[1]] ? duelWeapons[1] : 'hammer';

        const f1 = this._createFighter({
            name: `P1 ${WEAPONS[w1].name}`,
            team: 'p1',
            slotIndex: 0,
            weaponId: w1,
            x: ARENA_CX - 135,
            y: ARENA_CY + (Math.random() - 0.5) * 60,
            radius: 30,
            hpMult: 1.45,
            reachMult: 1.08,
            moveAngle: -0.25 + Math.random() * 0.5,
            weaponAngle: 0,
            spinDir: 1
        });
        const f2 = this._createFighter({
            name: `P2 ${WEAPONS[w2].name}`,
            team: 'p2',
            slotIndex: 1,
            weaponId: w2,
            x: ARENA_CX + 135,
            y: ARENA_CY + (Math.random() - 0.5) * 60,
            radius: 30,
            hpMult: 1.45,
            reachMult: 1.08,
            moveAngle: Math.PI - 0.25 + Math.random() * 0.5,
            weaponAngle: Math.PI,
            spinDir: -1
        });
        this.fighters.push(f1, f2);
    }

    _setupRoyale() {
        // Shuffle 16 countries & distribute all 6 weapons fairly
        const shuffled = [...COUNTRIES].sort(() => Math.random() - 0.5);
        const weaponsPool = [];
        for (let i = 0; i < 16; i++) {
            weaponsPool.push(WEAPON_ORDER[i % WEAPON_ORDER.length]);
        }
        weaponsPool.sort(() => Math.random() - 0.5);

        // Place in 2 concentric rings (10 outer, 6 inner) so nobody overlaps
        for (let i = 0; i < 16; i++) {
            const c = shuffled[i];
            const isInner = i >= 10;
            const ringIdx = isInner ? i - 10 : i;
            const ringTotal = isInner ? 6 : 10;
            const ringR = isInner ? 96 : 196;
            const theta = (ringIdx / ringTotal) * Math.PI * 2 + (isInner ? 0.35 : 0);

            const f = this._createFighter({
                name: c.name,
                team: `country_${c.code}`,
                country: c,
                weaponId: weaponsPool[i],
                x: ARENA_CX + Math.cos(theta) * ringR,
                y: ARENA_CY + Math.sin(theta) * ringR,
                radius: 17.5,
                hpMult: 0.85,
                reachMult: 0.72,
                speedMult: 0.94,
                moveAngle: theta + Math.PI + (Math.random() - 0.5) * 0.9
            });
            this.fighters.push(f);
        }
        this.shrinkActive = true;
        this.dangerRadius = 355;
    }

    _setupBoss() {
        // 3 armed challenger orbs vs 1 Giant Multi-Blade Boss Orb
        const pool = [...WEAPON_ORDER].sort(() => Math.random() - 0.5).slice(0, 3);
        const angles = [-Math.PI * 0.75, Math.PI * 0.75, Math.PI];
        for (let i = 0; i < 3; i++) {
            const wId = pool[i];
            const a = angles[i];
            const f = this._createFighter({
                name: `${WEAPONS[wId].name}`,
                team: 'challengers',
                slotIndex: i,
                weaponId: wId,
                x: ARENA_CX + Math.cos(a) * 165,
                y: ARENA_CY + Math.sin(a) * 155,
                radius: 23,
                hpMult: 1.25,
                reachMult: 0.96,
                moveAngle: a + Math.PI + (Math.random() - 0.5) * 0.4
            });
            this.fighters.push(f);
        }

        // Giant Multi-Blade Boss Orb
        const boss = this._createFighter({
            name: 'OMEGA TITAN BOSS',
            team: 'boss',
            isBoss: true,
            weaponId: 'sword',
            bossWeapons: ['sword', 'scythe', 'hammer'],
            x: ARENA_CX + 95,
            y: ARENA_CY,
            radius: 44,
            maxHp: 430,
            hpMult: 1,
            dmgMult: 1.3,
            reachMult: 1.38,
            speedMult: 0.76,
            spinMult: 0.74,
            moveAngle: Math.PI,
            spinDir: 1
        });
        this.fighters.push(boss);
    }

    // Active blade segments for a fighter (supports dual scythe & 3-blade Boss)
    getWeaponSegments(f) {
        const segs = [];
        const startR = f.radius * 0.65;
        const tipR = f.radius + f.reach + (f.growthBonus || 0) * 0.6;

        if (f.isBoss && f.bossWeapons) {
            for (let i = 0; i < f.bossWeapons.length; i++) {
                const a = f.angle + (i * Math.PI * 2) / f.bossWeapons.length;
                const wId = f.bossWeapons[i];
                const bTip = f.radius + (WEAPONS[wId].reach * 1.22);
                segs.push({
                    weaponId: wId,
                    angle: a,
                    x1: f.x + Math.cos(a) * startR,
                    y1: f.y + Math.sin(a) * startR,
                    x2: f.x + Math.cos(a) * bTip,
                    y2: f.y + Math.sin(a) * bTip
                });
            }
            return segs;
        }

        if (f.weaponId === 'scythe') {
            [0, Math.PI].forEach((offset) => {
                const a = f.angle + offset;
                segs.push({
                    weaponId: 'scythe',
                    angle: a,
                    x1: f.x + Math.cos(a) * startR,
                    y1: f.y + Math.sin(a) * startR,
                    x2: f.x + Math.cos(a) * tipR,
                    y2: f.y + Math.sin(a) * tipR
                });
            });
            return segs;
        }

        if (f.weaponId === 'shield') {
            // Represent spiked front arc with 2 chord segments
            const arcR = f.radius + Math.max(11, f.reach * 0.45) + (f.growthBonus || 0) * 0.5;
            const span = 0.86;
            const aL = f.angle - span;
            const aM = f.angle;
            const aR = f.angle + span;
            segs.push({
                weaponId: 'shield',
                angle: aM,
                x1: f.x + Math.cos(aL) * arcR,
                y1: f.y + Math.sin(aL) * arcR,
                x2: f.x + Math.cos(aM) * (arcR + 8),
                y2: f.y + Math.sin(aM) * (arcR + 8)
            });
            segs.push({
                weaponId: 'shield',
                angle: aM,
                x1: f.x + Math.cos(aM) * (arcR + 8),
                y1: f.y + Math.sin(aM) * (arcR + 8),
                x2: f.x + Math.cos(aR) * arcR,
                y2: f.y + Math.sin(aR) * arcR
            });
            return segs;
        }

        segs.push({
            weaponId: f.weaponId,
            angle: f.angle,
            x1: f.x + Math.cos(f.angle) * startR,
            y1: f.y + Math.sin(f.angle) * startR,
            x2: f.x + Math.cos(f.angle) * tipR,
            y2: f.y + Math.sin(f.angle) * tipR
        });
        return segs;
    }

    // Tactical Powers [Q / W / E]
    triggerOverclock() {
        this.overclockTimer = 7.5;
        soundFX.playChaos();
        if (this.cb.onBanner) this.cb.onBanner('⚡ OVERCLOCK — 2X SPIN & SPEED!', '#38bdf8');
        if (this.cb.onFeed) this.cb.onFeed('⚡ OVERCLOCK activated! All fighters at 2X velocity!', true);
    }

    spawnHealOrbs(count = 3) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const maxR = Math.max(45, Math.min(185, this.dangerRadius - 35));
            const r = 30 + Math.random() * (maxR - 30);
            this.pickups.push({
                id: this.nextId++,
                type: 'heal',
                x: ARENA_CX + Math.cos(ang) * r,
                y: ARENA_CY + Math.sin(ang) * r,
                radius: 13,
                life: 16,
                pulse: Math.random() * Math.PI * 2
            });
        }
        soundFX.playPickup();
        if (this.cb.onFeed) this.cb.onFeed(`💚 Spawned ${count} Arena Heal Orbs!`, false);
    }

    triggerShockwave(originX = ARENA_CX, originY = ARENA_CY, power = 1.0) {
        soundFX.playShockwave();
        if (this.cb.onShockwave) this.cb.onShockwave(originX, originY, power > 0.7 ? 240 : 120, '#38bdf8');

        for (const f of this.fighters) {
            if (!f.alive) continue;
            const dx = f.x - originX;
            const dy = f.y - originY;
            const d = Math.hypot(dx, dy) || 1;
            const maxRange = power > 0.7 ? 380 : 180;
            if (d < maxRange) {
                const falloff = 1 - d / maxRange;
                const force = (power > 0.7 ? 420 : 250) * (0.4 + falloff * 0.8);
                f.vx += (dx / d) * force;
                f.vy += (dy / d) * force;
                if (power > 0.7) {
                    f.spinDir *= -1;
                    f.hp = Math.max(1, f.hp - Math.round(6 * falloff));
                    f.hitFlash = 0.14;
                }
            }
        }
        if (power > 0.7 && this.cb.onFeed) {
            this.cb.onFeed('💥 ARENA SHOCKWAVE blasted all fighters!', true);
        }
    }

    // Streamer Chaos Deck [1-5]
    triggerChaos(type) {
        soundFX.playChaos();
        switch (type) {
            case 'shrink': {
                this.shrinkActive = true;
                this.dangerRadius = Math.max(this.minDangerRadius + 15, Math.min(this.dangerRadius, 280) - 52);
                this.shrinkRate = Math.max(this.shrinkRate, 15);
                if (this.cb.onBanner) this.cb.onBanner('🔴 SUDDEN DEATH SHRINK! ZONE CLOSING FAST!', '#ef4444');
                if (this.cb.onFeed) this.cb.onFeed('🔴 Chaos: Sudden Death Zone shrunk violently!', true);
                break;
            }
            case 'bombs': {
                const count = 4;
                for (let i = 0; i < count; i++) {
                    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
                    const maxR = Math.max(40, Math.min(180, this.dangerRadius - 30));
                    const r = 35 + Math.random() * (maxR - 35);
                    this.bombs.push({
                        id: this.nextId++,
                        x: ARENA_CX + Math.cos(ang) * r,
                        y: ARENA_CY + Math.sin(ang) * r,
                        radius: 15,
                        fuse: 1.65 + i * 0.18,
                        maxFuse: 1.65 + i * 0.18
                    });
                }
                if (this.cb.onBanner) this.cb.onBanner('💣 ARENA BOMBS INCOMING!', '#f97316');
                if (this.cb.onFeed) this.cb.onFeed('💣 Chaos: 4 ticking bombs dropped into the arena!', true);
                break;
            }
            case 'berserk': {
                this.berserkTimer = 8.0;
                if (this.cb.onBanner) this.cb.onBanner('🔥 2X BERSERK FRENZY! DOUBLE DAMAGE!', '#f43f5e');
                if (this.cb.onFeed) this.cb.onFeed('🔥 Chaos: 2X BERSERK FRENZY active for 8s!', true);
                break;
            }
            case 'reinforce': {
                const wId = WEAPON_ORDER[Math.floor(Math.random() * WEAPON_ORDER.length)];
                const c = COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
                const ang = Math.random() * Math.PI * 2;
                const r = Math.min(130, Math.max(30, this.dangerRadius - 40));
                const isBossMode = this.mode === 'boss';
                const fighter = this._createFighter({
                    name: isBossMode ? `Merc ${WEAPONS[wId].shortName}` : (this.mode === 'royale' ? c.name : `Wild ${WEAPONS[wId].shortName}`),
                    team: isBossMode ? 'challengers' : `wild_${this.nextId}`,
                    country: this.mode === 'royale' ? c : null,
                    weaponId: wId,
                    x: ARENA_CX + Math.cos(ang) * r,
                    y: ARENA_CY + Math.sin(ang) * r,
                    radius: this.mode === 'royale' ? 18 : 24,
                    hpMult: 0.9,
                    reachMult: this.mode === 'royale' ? 0.74 : 0.96
                });
                this.fighters.push(fighter);
                if (this.cb.onShockwave) this.cb.onShockwave(fighter.x, fighter.y, 70, '#a855f7');
                if (this.cb.onBanner) this.cb.onBanner(`⚔️ NEW CHALLENGER: ${fighter.name} (${WEAPONS[wId].name})!`, '#a855f7');
                if (this.cb.onFeed) this.cb.onFeed(`⚔️ Chaos: ${fighter.name} entered with ${WEAPONS[wId].emoji} ${WEAPONS[wId].name}!`, true);
                break;
            }
            case 'swapweapons': {
                for (const f of this.fighters) {
                    if (!f.alive || f.isBoss) continue;
                    const newW = WEAPON_ORDER[Math.floor(Math.random() * WEAPON_ORDER.length)];
                    const spec = WEAPONS[newW];
                    f.weaponId = newW;
                    f.damage = Math.max(spec.damage, f.damage * 0.85);
                    f.spinSpeed = spec.spinSpeed;
                    f.reach = spec.reach * (this.mode === 'royale' ? 0.72 : (this.mode === 'duel' ? 1.08 : 0.96));
                    if (this.mode === 'duel') {
                        f.name = `P${f.slotIndex + 1} ${spec.name}`;
                    }
                    f.hitFlash = 0.2;
                }
                if (this.cb.onBanner) this.cb.onBanner('🎲 WEAPON SCRAMBLE! EVERYONE SWAPPED!', '#facc15');
                if (this.cb.onFeed) this.cb.onFeed('🎲 Chaos: All fighters scrambled weapons!', true);
                break;
            }
        }
    }

    step(dt) {
        if (this.matchOver) return;

        if (this.hitstopTimer > 0) {
            this.hitstopTimer -= dt;
            return;
        }

        this.elapsed += dt;

        // Global modifier countdowns
        if (this.overclockTimer > 0) this.overclockTimer = Math.max(0, this.overclockTimer - dt);
        if (this.berserkTimer > 0) this.berserkTimer = Math.max(0, this.berserkTimer - dt);

        // Auto-activate Sudden Death shrink after 18s in Duel/Boss so matches never stall
        if (!this.shrinkActive && this.elapsed >= 18) {
            this.shrinkActive = true;
            this.dangerRadius = Math.min(this.dangerRadius, 345);
            if (this.cb.onBanner) this.cb.onBanner('⚠️ SUDDEN DEATH ARENA SHRINKING!', '#ef4444');
        }

        if (this.shrinkActive && this.dangerRadius > this.minDangerRadius) {
            const speedBoost = this.mode === 'royale' && this.getAliveCount() <= 4 ? 1.45 : 1.0;
            this.dangerRadius = Math.max(this.minDangerRadius, this.dangerRadius - this.shrinkRate * speedBoost * dt);
        }

        // Periodic arena pickups
        this.pickupSpawnTimer -= dt;
        if (this.pickupSpawnTimer <= 0 && this.pickups.length < 4) {
            this.pickupSpawnTimer = this.mode === 'royale' ? 4.8 : 6.8;
            this._spawnRandomPickup();
        }

        // Decay clash cooldowns
        for (const [k, v] of this.clashCooldowns.entries()) {
            if (v - dt <= 0) this.clashCooldowns.delete(k);
            else this.clashCooldowns.set(k, v - dt);
        }

        const overclockMult = this.overclockTimer > 0 ? 1.78 : 1.0;
        const berserkMult = this.berserkTimer > 0 ? 2.0 : 1.0;

        // 1. Update fighters movement, rotation, status effects & cannon firing
        for (const f of this.fighters) {
            if (!f.alive) continue;

            // Cooldowns & timers
            if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
            if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
            if (f.furyTimer > 0) f.furyTimer = Math.max(0, f.furyTimer - dt);
            if (f.speedBuffTimer > 0) f.speedBuffTimer = Math.max(0, f.speedBuffTimer - dt);

            for (const [atkId, rem] of f.invulnMap.entries()) {
                if (rem - dt <= 0) f.invulnMap.delete(atkId);
                else f.invulnMap.set(atkId, rem - dt);
            }

            // Bleed DoT (Reaper scythe perk)
            if (f.bleedTimer > 0) {
                f.bleedTimer -= dt;
                f.bleedTick -= dt;
                if (f.bleedTick <= 0) {
                    f.bleedTick = 0.45;
                    const bleedAmt = Math.max(1, Math.round(f.bleedDps * 0.45));
                    this._applyRawDamage(f, bleedAmt, f.bleedSource, 'bleed');
                    if (!f.alive) continue;
                }
            }

            // Soft attraction toward nearest enemy so battles stay intense & never stall
            const nearest = this._findNearestEnemy(f);
            const speedMul = f.speedBoost * (f.speedBuffTimer > 0 ? 1.35 : 1) * overclockMult;
            const targetSpeed = f.baseSpeed * speedMul;

            if (nearest && f.stunTimer <= 0) {
                const dx = nearest.x - f.x;
                const dy = nearest.y - f.y;
                const d = Math.hypot(dx, dy) || 1;
                // Gentle steering force toward enemy
                const steer = f.isBoss ? 120 : 155;
                f.vx += (dx / d) * steer * dt;
                f.vy += (dy / d) * steer * dt;
            }

            // Keep velocity lively & clamped
            const curSpeed = Math.hypot(f.vx, f.vy) || 0.01;
            const minSpd = f.stunTimer > 0 ? 25 : targetSpeed * 0.72;
            const maxSpd = targetSpeed * 1.48;
            if (curSpeed < minSpd) {
                f.vx = (f.vx / curSpeed) * minSpd;
                f.vy = (f.vy / curSpeed) * minSpd;
            } else if (curSpeed > maxSpd) {
                const damp = Math.max(maxSpd, curSpeed - 520 * dt);
                f.vx = (f.vx / curSpeed) * damp;
                f.vy = (f.vy / curSpeed) * damp;
            }

            // Integrate position
            f.x += f.vx * dt;
            f.y += f.vy * dt;

            // Elastic arena wall bounces
            const minX = WALL_PAD + f.radius;
            const maxX = ARENA_W - WALL_PAD - f.radius;
            const minY = WALL_PAD + f.radius;
            const maxY = ARENA_H - WALL_PAD - f.radius;
            let bounced = false;
            if (f.x < minX) { f.x = minX; f.vx = Math.abs(f.vx) * 0.98 + 12; bounced = true; }
            else if (f.x > maxX) { f.x = maxX; f.vx = -Math.abs(f.vx) * 0.98 - 12; bounced = true; }
            if (f.y < minY) { f.y = minY; f.vy = Math.abs(f.vy) * 0.98 + 12; bounced = true; }
            else if (f.y > maxY) { f.y = maxY; f.vy = -Math.abs(f.vy) * 0.98 - 12; bounced = true; }
            if (bounced && Math.abs(f.vx) < 35) f.vx += (Math.random() < 0.5 ? -55 : 55);
            if (bounced && Math.abs(f.vy) < 35) f.vy += (Math.random() < 0.5 ? -55 : 55);

            // Sudden Death circular danger zone check
            const distFromCenter = Math.hypot(f.x - ARENA_CX, f.y - ARENA_CY);
            if (distFromCenter + f.radius * 0.4 > this.dangerRadius) {
                // Push gently inward & deal storm burn
                const nx = (ARENA_CX - f.x) / (distFromCenter || 1);
                const ny = (ARENA_CY - f.y) / (distFromCenter || 1);
                f.vx += nx * 240 * dt;
                f.vy += ny * 240 * dt;
                f.stormTick -= dt;
                if (f.stormTick <= 0) {
                    f.stormTick = 0.45;
                    this._applyRawDamage(f, 5, null, 'storm');
                    if (!f.alive) continue;
                }
            }

            // Weapon spin (paused while stunned)
            if (f.stunTimer <= 0) {
                const spinRate = f.spinSpeed * (0.75 + 0.25 * f.speedBoost) * overclockMult;
                f.angle += f.spinDir * spinRate * dt;
            }

            // Record weapon tip trail for silky swing arcs
            const tipDist = f.radius + f.reach + (f.growthBonus || 0) * 0.6;
            f.trail.push({
                x: f.x + Math.cos(f.angle) * tipDist,
                y: f.y + Math.sin(f.angle) * tipDist,
                life: 1.0
            });
            if (f.trail.length > 9) f.trail.shift();
            for (const tr of f.trail) tr.life = Math.max(0, tr.life - dt * 5.2);

            // Plasma Cannon & Boss projectile firing
            if (f.stunTimer <= 0 && (f.weaponId === 'cannon' || f.isBoss)) {
                f.fireTimer -= dt * overclockMult;
                if (f.fireTimer <= 0) {
                    const spec = WEAPONS.cannon;
                    f.fireTimer = f.isBoss ? 1.55 : spec.fireInterval;
                    this._fireCannonProjectile(f, nearest, berserkMult);
                }
            }
        }

        // 2. Orb-vs-Orb elastic body collisions
        const alive = this.fighters.filter((f) => f.alive);
        for (let i = 0; i < alive.length; i++) {
            for (let j = i + 1; j < alive.length; j++) {
                this._resolveOrbCollision(alive[i], alive[j]);
            }
        }

        // 3. Weapon-vs-Weapon Clashes & Weapon-vs-Orb Hits
        for (let i = 0; i < alive.length; i++) {
            const a = alive[i];
            if (!a.alive) continue;
            const segsA = this.getWeaponSegments(a);

            for (let j = i + 1; j < alive.length; j++) {
                const b = alive[j];
                if (!b.alive) continue;
                if (a.team === b.team) continue;

                const segsB = this.getWeaponSegments(b);

                // Check weapon-vs-weapon clash
                const pairKey = `${Math.min(a.id, b.id)}_${Math.max(a.id, b.id)}`;
                if (!this.clashCooldowns.has(pairKey)) {
                    let clashed = false;
                    for (const sa of segsA) {
                        for (const sb of segsB) {
                            const hitPt = segmentsIntersectPoint(sa.x1, sa.y1, sa.x2, sa.y2, sb.x1, sb.y1, sb.x2, sb.y2);
                            if (hitPt) {
                                this._handleWeaponClash(a, b, hitPt.x, hitPt.y);
                                this.clashCooldowns.set(pairKey, 0.16);
                                clashed = true;
                                break;
                            }
                        }
                        if (clashed) break;
                    }
                }

                // A's blades vs B's orb body
                for (const sa of segsA) {
                    this._checkBladeHitsTarget(a, sa, b, berserkMult);
                    if (!b.alive) break;
                }
                if (!a.alive || !b.alive) continue;

                // B's blades vs A's orb body
                for (const sb of segsB) {
                    this._checkBladeHitsTarget(b, sb, a, berserkMult);
                    if (!a.alive) break;
                }
            }
        }

        // 4. Update Plasma Projectiles
        this._updateProjectiles(dt);

        // 5. Update Pickups
        this._updatePickups(dt);

        // 6. Update Chaos Bombs
        this._updateBombs(dt);

        // 7. Check Match Win Condition
        this._checkWinCondition();
    }

    _findNearestEnemy(f) {
        let best = null;
        let bestD = Infinity;
        for (const o of this.fighters) {
            if (!o.alive || o.id === f.id || o.team === f.team) continue;
            const d = distSq(f.x, f.y, o.x, o.y);
            if (d < bestD) {
                bestD = d;
                best = o;
            }
        }
        return best;
    }

    _fireCannonProjectile(f, target, berserkMult) {
        const spec = WEAPONS.cannon;
        // Aim gently toward nearest enemy if within ~60 deg of barrel, else fire along barrel
        let fireAngle = f.angle;
        if (target) {
            const toEnemy = Math.atan2(target.y - f.y, target.x - f.x);
            if (Math.abs(angleDiff(toEnemy, f.angle)) < 1.15 || f.isBoss) {
                fireAngle = toEnemy;
            }
        }

        const muzzleDist = f.radius + (f.isBoss ? 34 : f.reach + 4);
        const px = f.x + Math.cos(fireAngle) * muzzleDist;
        const py = f.y + Math.sin(fireAngle) * muzzleDist;
        const spd = spec.projectileSpeed * (this.overclockTimer > 0 ? 1.25 : 1);
        const dmg = Math.round((f.isBoss ? 10 : spec.projectileDamage) * (f.furyTimer > 0 ? 1.3 : 1) * berserkMult);

        this.projectiles.push({
            id: this.nextId++,
            owner: f,
            team: f.team,
            x: px,
            y: py,
            vx: Math.cos(fireAngle) * spd,
            vy: Math.sin(fireAngle) * spd,
            radius: f.isBoss ? 7.5 : 6,
            damage: dmg,
            color: f.isBoss ? '#facc15' : '#f43f5e',
            life: 2.3
        });

        f.perkStacks++;
        // Recoil kick
        f.vx -= Math.cos(fireAngle) * 35;
        f.vy -= Math.sin(fireAngle) * 35;
        soundFX.playLaserPew();
    }

    _resolveOrbCollision(a, b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const dSq = dx * dx + dy * dy;
        if (dSq >= minDist * minDist || dSq < 0.0001) return;

        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const ny = dy / d;
        const overlap = minDist - d;

        const massA = a.radius * a.radius;
        const massB = b.radius * b.radius;
        const totalMass = massA + massB;

        a.x -= nx * overlap * (massB / totalMass);
        a.y -= ny * overlap * (massB / totalMass);
        b.x += nx * overlap * (massA / totalMass);
        b.y += ny * overlap * (massA / totalMass);

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal > 0) return;

        const restitution = 0.92;
        const j = -(1 + restitution) * velAlongNormal / (1 / massA + 1 / massB);
        const ix = j * nx;
        const iy = j * ny;

        a.vx -= ix / massA;
        a.vy -= iy / massA;
        b.vx += ix / massB;
        b.vy += iy / massB;
    }

    _handleWeaponClash(a, b, cx, cy) {
        this.totalClashes++;
        // Spin reversal on clash!
        a.spinDir *= -1;
        b.spinDir *= -1;

        // Crisp separation impulse
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const nx = dx / d;
        const ny = dy / d;
        a.vx -= nx * 130;
        a.vy -= ny * 130;
        b.vx += nx * 130;
        b.vy += ny * 130;

        this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
        soundFX.playClash();
        if (this.cb.onClash) this.cb.onClash(cx, cy);
    }

    _checkBladeHitsTarget(attacker, seg, target, berserkMult) {
        if (target.invulnMap.has(attacker.id)) return;

        const wSpec = WEAPONS[seg.weaponId] || WEAPONS.sword;
        const hitPad = target.radius + wSpec.bladeWidth * 0.42;
        const info = pointToSegmentInfo(target.x, target.y, seg.x1, seg.y1, seg.x2, seg.y2);
        if (info.distSq > hitPad * hitPad) return;

        // Check if target is Shield and blocking from the front!
        if (target.weaponId === 'shield' && target.stunTimer <= 0) {
            const incomingAngle = Math.atan2(info.y - target.y, info.x - target.x);
            if (Math.abs(angleDiff(incomingAngle, target.angle)) <= 1.0) {
                // Blocked & Reflected!
                target.invulnMap.set(attacker.id, 0.24);
                const rawDmg = attacker.damage * (attacker.furyTimer > 0 ? 1.3 : 1) * berserkMult;
                const chipDmg = Math.max(1, Math.round(rawDmg * 0.25));
                const reflectDmg = Math.max(2, Math.round(rawDmg * WEAPONS.shield.reflectRatio));

                // Shield grows larger!
                target.growthBonus = Math.min(14, (target.growthBonus || 0) + WEAPONS.shield.growPerBlock);
                target.radius = target.baseRadius + target.growthBonus * 0.55;
                target.perkStacks++;

                // Bounce attacker away
                const dx = attacker.x - target.x;
                const dy = attacker.y - target.y;
                const d = Math.hypot(dx, dy) || 1;
                attacker.vx += (dx / d) * 290;
                attacker.vy += (dy / d) * 290;
                attacker.spinDir *= -1;

                soundFX.playShieldClang();
                this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
                if (this.cb.onShieldBlock) this.cb.onShieldBlock(info.x, info.y, reflectDmg);

                this._applyRawDamage(target, chipDmg, attacker, 'chip');
                this._applyRawDamage(attacker, reflectDmg, target, 'reflect');
                return;
            }
        }

        // Standard weapon hit!
        target.invulnMap.set(attacker.id, wSpec.hitCooldown);
        this.totalHits++;

        const dmgMult = (attacker.furyTimer > 0 ? 1.3 : 1) * berserkMult;
        const dmg = Math.max(1, Math.round(attacker.damage * dmgMult));

        // Knockback
        const dx = target.x - attacker.x;
        const dy = target.y - attacker.y;
        const d = Math.hypot(dx, dy) || 1;
        const kb = wSpec.knockback * (target.isBoss ? 0.35 : 1.0);
        target.vx += (dx / d) * kb;
        target.vy += (dy / d) * kb;

        // Weapon-specific scaling perks!
        let perkNote = null;
        if (seg.weaponId === 'sword') {
            attacker.damage += WEAPONS.sword.hitScaleDmg;
            attacker.perkStacks++;
            perkNote = '+2 DMG';
        } else if (seg.weaponId === 'spear') {
            attacker.speedBoost = Math.min(2.6, attacker.speedBoost + WEAPONS.spear.hitScaleSpeed);
            attacker.perkStacks++;
            perkNote = '+15% SPD';
        } else if (seg.weaponId === 'scythe') {
            target.bleedTimer = WEAPONS.scythe.bleedDuration;
            target.bleedDps = Math.min(18, (target.bleedDps || 0) + WEAPONS.scythe.bleedDps);
            target.bleedTick = 0.35;
            target.bleedSource = attacker;
            attacker.perkStacks++;
            perkNote = 'BLEED!';
        } else if (seg.weaponId === 'hammer') {
            if (!target.isBoss) {
                target.stunTimer = Math.max(target.stunTimer, WEAPONS.hammer.stunDuration);
            } else {
                target.stunTimer = Math.max(target.stunTimer, 0.28);
            }
            attacker.perkStacks++;
            perkNote = 'STUN!';
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
        } else if (seg.weaponId === 'shield') {
            target.vx += (dx / d) * 140;
            target.vy += (dy / d) * 140;
        }

        if (dmg >= 14) {
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
        }

        soundFX.playHit(seg.weaponId, dmg);
        if (this.cb.onHit) {
            this.cb.onHit(info.x, info.y, dmg, wSpec.color, perkNote, seg.weaponId === 'hammer');
        }

        this._applyRawDamage(target, dmg, attacker, seg.weaponId);
    }

    _applyRawDamage(target, dmg, attacker, sourceType) {
        if (!target.alive) return;
        target.hp = Math.max(0, target.hp - dmg);
        target.hitFlash = 0.16;
        if (attacker && attacker.alive) {
            attacker.damageDealt += dmg;
        }

        if (sourceType === 'bleed' || sourceType === 'storm' || sourceType === 'bomb' || sourceType === 'reflect') {
            if (this.cb.onDamageText) {
                const col = sourceType === 'bleed' ? '#c084fc' : (sourceType === 'storm' ? '#ef4444' : (sourceType === 'reflect' ? '#4ade80' : '#fb923c'));
                this.cb.onDamageText(target.x, target.y - target.radius - 6, `-${dmg}`, col);
            }
        }

        if (target.hp <= 0) {
            target.alive = false;
            this.totalKOs++;
            if (attacker) attacker.kills++;
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.075);
            soundFX.playKO();
            if (this.cb.onKO) {
                this.cb.onKO(target, attacker, sourceType);
            }
        }
    }

    _updateProjectiles(dt) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;

            // Remove out-of-bounds or expired
            if (p.life <= 0 || p.x < WALL_PAD || p.x > ARENA_W - WALL_PAD || p.y < WALL_PAD || p.y > ARENA_H - WALL_PAD) {
                if (this.cb.onSpark) this.cb.onSpark(p.x, p.y, p.color, 6);
                this.projectiles.splice(i, 1);
                continue;
            }

            // Check hits on enemy orbs
            let hit = false;
            for (const f of this.fighters) {
                if (!f.alive || f.team === p.team) continue;
                const rSum = f.radius + p.radius;
                if (distSq(p.x, p.y, f.x, f.y) <= rSum * rSum) {
                    // Shield reflects plasma bolts too!
                    if (f.weaponId === 'shield' && f.stunTimer <= 0) {
                        const incomingAngle = Math.atan2(p.y - f.y, p.x - f.x);
                        if (Math.abs(angleDiff(incomingAngle, f.angle)) <= 1.05) {
                            p.vx = -p.vx * 1.15;
                            p.vy = -p.vy * 1.15;
                            p.team = f.team;
                            p.owner = f;
                            p.color = '#4ade80';
                            f.growthBonus = Math.min(14, (f.growthBonus || 0) + 1.2);
                            f.radius = f.baseRadius + f.growthBonus * 0.55;
                            f.perkStacks++;
                            soundFX.playShieldClang();
                            if (this.cb.onShieldBlock) this.cb.onShieldBlock(p.x, p.y, 0);
                            break;
                        }
                    }

                    soundFX.playHit('cannon', p.damage);
                    if (this.cb.onHit) this.cb.onHit(p.x, p.y, p.damage, p.color, null, false);
                    this._applyRawDamage(f, p.damage, p.owner, 'cannon');
                    hit = true;
                    break;
                }
            }
            if (hit) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    _spawnRandomPickup() {
        const types = ['heal', 'heal', 'fury', 'speed'];
        const type = types[Math.floor(Math.random() * types.length)];
        const ang = Math.random() * Math.PI * 2;
        const maxR = Math.max(40, Math.min(185, this.dangerRadius - 35));
        const r = 20 + Math.random() * (maxR - 20);
        this.pickups.push({
            id: this.nextId++,
            type,
            x: ARENA_CX + Math.cos(ang) * r,
            y: ARENA_CY + Math.sin(ang) * r,
            radius: 13,
            life: 14,
            pulse: 0
        });
    }

    _updatePickups(dt) {
        for (let i = this.pickups.length - 1; i >= 0; i--) {
            const pk = this.pickups[i];
            pk.life -= dt;
            pk.pulse += dt * 4.5;
            if (pk.life <= 0) {
                this.pickups.splice(i, 1);
                continue;
            }

            for (const f of this.fighters) {
                if (!f.alive) continue;
                const rSum = f.radius + pk.radius;
                if (distSq(pk.x, pk.y, f.x, f.y) <= rSum * rSum) {
                    soundFX.playPickup();
                    if (pk.type === 'heal') {
                        const heal = Math.round(f.maxHp * 0.24);
                        f.hp = Math.min(f.maxHp, f.hp + heal);
                        if (this.cb.onDamageText) this.cb.onDamageText(f.x, f.y - f.radius - 8, `+${heal} HP`, '#4ade80');
                    } else if (pk.type === 'fury') {
                        f.furyTimer = 6.5;
                        if (this.cb.onDamageText) this.cb.onDamageText(f.x, f.y - f.radius - 8, '🔥 FURY!', '#fb923c');
                    } else if (pk.type === 'speed') {
                        f.speedBuffTimer = 6.5;
                        if (this.cb.onDamageText) this.cb.onDamageText(f.x, f.y - f.radius - 8, '⚡ BOOST!', '#38bdf8');
                    }
                    if (this.cb.onSpark) {
                        const c = pk.type === 'heal' ? '#4ade80' : (pk.type === 'fury' ? '#fb923c' : '#38bdf8');
                        this.cb.onSpark(pk.x, pk.y, c, 12);
                    }
                    this.pickups.splice(i, 1);
                    break;
                }
            }
        }
    }

    _updateBombs(dt) {
        for (let i = this.bombs.length - 1; i >= 0; i--) {
            const b = this.bombs[i];
            b.fuse -= dt;
            if (b.fuse <= 0) {
                // Detonate!
                soundFX.playKO();
                if (this.cb.onShockwave) this.cb.onShockwave(b.x, b.y, 125, '#f97316');
                if (this.cb.onSpark) this.cb.onSpark(b.x, b.y, '#fb923c', 26);

                for (const f of this.fighters) {
                    if (!f.alive) continue;
                    const dx = f.x - b.x;
                    const dy = f.y - b.y;
                    const d = Math.hypot(dx, dy) || 1;
                    if (d < 125 + f.radius) {
                        const factor = Math.max(0.35, 1 - d / (135 + f.radius));
                        f.vx += (dx / d) * 380 * factor;
                        f.vy += (dy / d) * 380 * factor;
                        this._applyRawDamage(f, Math.round(24 * factor), null, 'bomb');
                    }
                }
                this.bombs.splice(i, 1);
            }
        }
    }

    getAliveCount() {
        let n = 0;
        for (const f of this.fighters) if (f.alive) n++;
        return n;
    }

    _checkWinCondition() {
        const alive = this.fighters.filter((f) => f.alive);
        if (alive.length === 0) {
            this.matchOver = true;
            this.winner = { name: 'DOUBLE KO — DRAW!', weaponId: null, isDraw: true, emoji: '💥' };
            if (this.cb.onMatchEnd) this.cb.onMatchEnd(this.winner);
            return;
        }

        const teams = new Set(alive.map((f) => f.team));
        if (teams.size <= 1) {
            this.matchOver = true;
            const loneTeam = [...teams][0];
            if (this.mode === 'boss' && loneTeam === 'challengers') {
                const mvp = [...alive].sort((a, b) => b.damageDealt - a.damageDealt)[0];
                this.winner = {
                    name: `CHALLENGERS WIN!`,
                    sub: `MVP: ${mvp.name} (${Math.round(mvp.damageDealt)} DMG)`,
                    weaponId: mvp.weaponId,
                    fighter: mvp,
                    emoji: '🏆'
                };
            } else {
                const champ = alive[0];
                this.winner = {
                    name: champ.isBoss ? 'OMEGA TITAN BOSS' : champ.name,
                    sub: `${WEAPONS[champ.weaponId].emoji} ${WEAPONS[champ.weaponId].name} • ${champ.kills} KOs • ${Math.round(champ.hp)} HP left`,
                    weaponId: champ.weaponId,
                    country: champ.country,
                    fighter: champ,
                    emoji: champ.isBoss ? '👑' : WEAPONS[champ.weaponId].emoji
                };
            }
            soundFX.playVictory();
            if (this.cb.onMatchEnd) this.cb.onMatchEnd(this.winner);
        }
    }
}
