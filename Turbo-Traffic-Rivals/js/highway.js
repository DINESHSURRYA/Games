// Turbo Traffic Rivals — 4-Lane Highway Simulation, Safe Traffic AI & Near-Miss Engine

let ARENA_W = 440;
const ARENA_H = 640;
let ROAD_LEFT = 46;
let ROAD_RIGHT = 394;
let ROAD_W = ROAD_RIGHT - ROAD_LEFT;
let LANE_COUNT = 4;
let LANE_W = ROAD_W / LANE_COUNT; // 87px
const PLAYER_Y = 508;

function setHighwayViewport(width) {
    const targetW = Math.max(440, Math.round(width || 440));
    ARENA_W = targetW;
    if (ARENA_W <= 460) {
        ROAD_LEFT = 46;
        ROAD_RIGHT = ARENA_W - 46;
        ROAD_W = ROAD_RIGHT - ROAD_LEFT;
        LANE_COUNT = 4;
    } else {
        const shoulder = Math.min(72, Math.max(46, Math.round(ARENA_W * 0.065)));
        ROAD_LEFT = shoulder;
        ROAD_RIGHT = ARENA_W - shoulder;
        ROAD_W = ROAD_RIGHT - ROAD_LEFT;
        LANE_COUNT = Math.max(4, Math.min(10, Math.round(ROAD_W / 110 / 2) * 2));
    }
    LANE_W = ROAD_W / LANE_COUNT;
}

class HighwaySimulation {
    constructor() {
        this.traffic = [];
        this.pickups = [];
        this.props = [];
        this.nextId = 1;
        this.roadScroll = 0;
        this.spawnTimer = 0;
        this.pickupTimer = 0;
        this.policeTimer = 0;
        this.initProps();
    }

    initProps() {
        this.props = [];
        for (let i = 0; i < 10; i++) {
            const y = i * 74;
            this.props.push({ side: -1, y, seed: Math.random() });
            this.props.push({ side: 1, y: y + 36, seed: Math.random() });
        }
    }

    reset() {
        this.traffic = [];
        this.pickups = [];
        this.roadScroll = 0;
        this.spawnTimer = 0.35;
        this.pickupTimer = 1.2;
        this.policeTimer = 4.5;
        this.initProps();
    }

    laneCenter(lane) {
        return ROAD_LEFT + (lane + 0.5) * LANE_W;
    }

    pickTrafficTemplate() {
        const total = TRAFFIC_CATALOG.reduce((a, b) => a + b.weight, 0);
        let r = Math.random() * total;
        for (const t of TRAFFIC_CATALOG) {
            r -= t.weight;
            if (r <= 0) return t;
        }
        return TRAFFIC_CATALOG[0];
    }

    getOpenLanesAtTop(minClearY = 175) {
        const blocked = new Set();
        for (const t of this.traffic) {
            if (!t.smashed && t.y - t.h / 2 < minClearY) {
                blocked.add(t.lane);
            }
        }
        const open = [];
        for (let l = 0; l < LANE_COUNT; l++) {
            if (!blocked.has(l)) open.push(l);
        }
        return open;
    }

    spawnTrafficVehicle(mode, playerSpeedKmh, forceKind = null, forcedLane = null) {
        const open = this.getOpenLanesAtTop(190);
        // Never allow all 4 lanes to be walled simultaneously!
        if (open.length <= 1 && forcedLane === null) return null;

        let lane = forcedLane;
        if (lane === null) {
            lane = open[Math.floor(Math.random() * open.length)];
        } else if (!open.includes(lane)) {
            return null;
        }

        const isPolice = forceKind === 'police';
        const tpl = forceKind === 'truck'
            ? TRAFFIC_CATALOG.find((x) => x.kind === 'truck')
            : (isPolice
                ? { kind: 'police', w: 46, h: 82, colors: ['#0f172a'], speedBase: 165 }
                : this.pickTrafficTemplate());

        const oncoming = mode === 'twoway' && lane < (LANE_COUNT / 2) && !isPolice;
        const color = tpl.colors[Math.floor(Math.random() * tpl.colors.length)];
        const speedKmh = oncoming
            ? tpl.speedBase * 0.95 + Math.random() * 45
            : tpl.speedBase + Math.random() * 35 + Math.min(45, playerSpeedKmh * 0.12);

        const car = {
            id: this.nextId++,
            kind: tpl.kind,
            lane,
            targetLane: lane,
            x: this.laneCenter(lane),
            y: -tpl.h - 20,
            w: tpl.w,
            h: tpl.h,
            color,
            speedKmh,
            oncoming,
            isPolice,
            sirenPhase: Math.random() * Math.PI * 2,
            nearMissed: false,
            smashed: false,
            vx: 0,
            vy: 0,
            rot: 0,
            vrot: 0,
            laneChangeTimer: isPolice ? 1.1 : 99
        };
        this.traffic.push(car);
        return car;
    }

    spawnPickupRow(forceCoins = false) {
        const lane = Math.floor(Math.random() * LANE_COUNT);
        const cx = this.laneCenter(lane);

        if (forceCoins || Math.random() < 0.72) {
            const count = forceCoins ? 5 : (3 + Math.floor(Math.random() * 3));
            for (let i = 0; i < count; i++) {
                this.pickups.push({
                    id: this.nextId++,
                    kind: 'coin',
                    x: cx,
                    y: -35 - i * 44,
                    r: 12,
                    pulse: i * 0.4,
                    collected: false
                });
            }
        } else {
            const roll = Math.random();
            const kind = roll < 0.38 ? 'nitro' : (roll < 0.72 ? 'magnet' : 'shield');
            this.pickups.push({
                id: this.nextId++,
                kind,
                x: cx,
                y: -35,
                r: 16,
                pulse: 0,
                collected: false
            });
        }
    }

    spawnCoinRain() {
        for (let i = 0; i < 16; i++) {
            const lane = i % LANE_COUNT;
            this.pickups.push({
                id: this.nextId++,
                kind: 'coin',
                x: this.laneCenter(lane),
                y: -30 - Math.floor(i / 2) * 52,
                r: 12,
                pulse: i * 0.3,
                collected: false
            });
        }
    }

    smashTraffic(car, impulseX = 0) {
        if (car.smashed) return;
        car.smashed = true;
        const dir = impulseX !== 0 ? Math.sign(impulseX) : (car.x < ARENA_W / 2 ? -1 : 1);
        car.vx = dir * (280 + Math.random() * 190);
        car.vy = -(320 + Math.random() * 240);
        car.vrot = dir * (8 + Math.random() * 7);
    }

    step(dt, state, callbacks) {
        const pxPerKmh = 2.65;
        const worldScrollSpeed = state.speedKmh * pxPerKmh;
        this.roadScroll = (this.roadScroll + worldScrollSpeed * dt) % 100;

        // Scroll roadside props
        for (const p of this.props) {
            p.y += worldScrollSpeed * dt;
            if (p.y > ARENA_H + 60) {
                p.y -= ARENA_H + 120;
                p.seed = Math.random();
            }
        }

        // Traffic spawning cadence (scales smoothly with speed & distance!)
        const difficulty = Math.min(1, state.distanceKm / 6.0);
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnTrafficVehicle(state.mode, state.speedKmh);
            // Occasional double-lane stagger at higher speed
            if (Math.random() < 0.25 + difficulty * 0.3) {
                this.spawnTrafficVehicle(state.mode, state.speedKmh);
            }
            const baseInterval = Math.max(0.36, 0.92 - difficulty * 0.35 - (state.nitroActive ? 0.14 : 0));
            const laneDensity = 4 / LANE_COUNT;
            this.spawnTimer = baseInterval * laneDensity * (0.75 + Math.random() * 0.45);
        }

        // Police Pursuit spawner
        if (state.mode === 'police') {
            this.policeTimer -= dt;
            if (this.policeTimer <= 0) {
                const cop = this.spawnTrafficVehicle(state.mode, state.speedKmh, 'police');
                if (cop && callbacks.onPoliceSpawn) callbacks.onPoliceSpawn();
                this.policeTimer = Math.max(3.0, 5.8 - difficulty * 2.0);
            }
        }

        // Pickup spawning
        this.pickupTimer -= dt;
        if (this.pickupTimer <= 0) {
            this.spawnPickupRow(false);
            this.pickupTimer = 1.6 + Math.random() * 1.4;
        }

        const pHalfW = state.vehicle.hitW / 2;
        const pHalfH = state.vehicle.hitH / 2;

        // Update traffic & check collisions / near-misses
        for (const t of this.traffic) {
            t.sirenPhase += dt * 14;
            if (t.smashed) {
                t.x += t.vx * dt;
                t.y += t.vy * dt;
                t.rot += t.vrot * dt;
                continue;
            }

            // Relative vertical speed on screen
            const relKmh = t.oncoming
                ? state.speedKmh + t.speedKmh
                : Math.max(32, state.speedKmh - t.speedKmh);
            t.y += relKmh * pxPerKmh * dt;

            // Police gentle tactical lane weave when well ahead of player
            if (t.isPolice && t.y > 40 && t.y < PLAYER_Y - 190) {
                t.laneChangeTimer -= dt;
                if (t.laneChangeTimer <= 0) {
                    t.laneChangeTimer = 1.4;
                    const pLane = Math.max(0, Math.min(LANE_COUNT - 1, Math.floor((state.playerX - ROAD_LEFT) / LANE_W)));
                    if (pLane !== t.lane) {
                        const nextL = t.lane + Math.sign(pLane - t.lane);
                        const clear = !this.traffic.some(
                            (o) => o.id !== t.id && !o.smashed && o.lane === nextL && Math.abs(o.y - t.y) < 130
                        );
                        if (clear) t.targetLane = nextL;
                    }
                }
                const targetX = this.laneCenter(t.targetLane);
                const dx = targetX - t.x;
                if (Math.abs(dx) > 2) {
                    t.x += Math.sign(dx) * Math.min(Math.abs(dx), 135 * dt);
                } else {
                    t.lane = t.targetLane;
                }
            }

            const tHalfW = (t.w * 0.86) / 2;
            const tHalfH = (t.h * 0.88) / 2;
            const dx = Math.abs(state.playerX - t.x);
            const dy = Math.abs(PLAYER_Y - t.y);

            // 1. Direct Collision check!
            if (dx < pHalfW + tHalfW && dy < pHalfH + tHalfH) {
                if (callbacks.onTrafficHit) callbacks.onTrafficHit(t);
                continue;
            }

            // 2. Near-Miss & Bike Lane-Split Detection!
            if (!t.nearMissed && state.speedKmh >= 125 && dy < pHalfH + tHalfH + 14) {
                const nearMargin = state.vehicle.type === 'bike' ? 38 : 34;
                if (dx < pHalfW + tHalfW + nearMargin) {
                    t.nearMissed = true;
                    // Check if a Bike is threading right between TWO vehicles (Lane Split!)
                    let isLaneSplit = false;
                    if (state.vehicle.type === 'bike') {
                        const mySide = Math.sign(t.x - state.playerX);
                        isLaneSplit = this.traffic.some((other) =>
                            other.id !== t.id && !other.smashed &&
                            Math.sign(other.x - state.playerX) === -mySide &&
                            Math.abs(other.y - PLAYER_Y) < 95 &&
                            Math.abs(other.x - state.playerX) < 88
                        );
                    }
                    if (callbacks.onNearMiss) callbacks.onNearMiss(t, isLaneSplit);
                }
            }
        }

        // Update pickups (with Magnet pull!)
        for (const pk of this.pickups) {
            pk.pulse += dt * 6;
            pk.y += worldScrollSpeed * 0.82 * dt;

            if (pk.kind === 'coin' && state.magnetTimer > 0) {
                const dx = state.playerX - pk.x;
                const dy = PLAYER_Y - pk.y;
                const d = Math.hypot(dx, dy);
                if (d < 230 && d > 1) {
                    pk.x += (dx / d) * 480 * dt;
                    pk.y += (dy / d) * 480 * dt;
                }
            }

            const d = Math.hypot(state.playerX - pk.x, PLAYER_Y - pk.y);
            if (d < pk.r + pHalfW + 10) {
                pk.collected = true;
                if (callbacks.onPickup) callbacks.onPickup(pk);
            }
        }

        // Cleanup off-screen entities
        this.traffic = this.traffic.filter(
            (t) => t.y < ARENA_H + 180 && t.y > -280 && t.x > -160 && t.x < ARENA_W + 160
        );
        this.pickups = this.pickups.filter((pk) => !pk.collected && pk.y < ARENA_H + 60);
    }
}
