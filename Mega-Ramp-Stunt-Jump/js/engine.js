// Mega Ramp Stunt Jump — 2D Side-Scrolling Mega Ramp & Stunt Physics Engine

const RAMP_START_X = 0;
const RAMP_VALLEY_X = 760;
const RAMP_END_X = 1240;
const UNITS_PER_METER = 10;
const BASE_GRAVITY = 560;

class StuntEngine {
    constructor(callbacks = {}) {
        this.callbacks = callbacks;

        this.mode = 'distance'; // 'distance' | 'bowling' | 'bullseye'
        this.vehicleId = 'supercar';
        this.worldId = 'sunset';

        // Core jump state: 'ready' | 'ramp' | 'air' | 'landed' | 'summary'
        this.phase = 'ramp';
        this.phaseTimer = 0;
        this.simTime = 0;

        // Vehicle physics body (y >= 0 is altitude above ocean/canyon floor)
        this.car = {
            x: 70,
            y: this.getRampY(70),
            vx: 0,
            vy: 0,
            angle: 0,          // +radians = nose UP (CCW on screen)
            angularVel: 0,
            wheelAngle: 0,
            nitro: 100,
            boosting: false,
            scale: 1,
            targetScale: 1,
            flipAccum: 0,
            flipsCount: 0,
            cleanLandings: 0,
            bounces: 0,
            maxAltitude: 0,
            peakSpeedKmh: 0,
            trail: []
        };

        // Run scoring & stats
        this.score = 0;
        this.distanceMeters = 0;
        this.ringsHit = 0;
        this.ringStreak = 0;
        this.pinsKnocked = 0;
        this.totalPinsInPyramid = 0;
        this.strikeAwarded = false;
        this.barrelsBlown = 0;
        this.bullseyePoints = 0;
        this.bullseyeAwarded = false;

        // Input state
        this.input = {
            boost: false,
            backflip: false,
            frontflip: false
        };

        // Active powers & chaos modifiers
        this.mods = {
            superAfterburner: 0,
            lowG: 0,
            superRamp: false,
            tailwind: 0,
            giant: 0
        };

        // Dynamic cinematic camera
        this.camera = {
            x: 340,
            y: 260,
            zoom: 0.78,
            targetZoom: 0.78,
            shake: 0,
            flashAlpha: 0,
            flashColor: '#ffffff'
        };

        // World entities
        this.boostPads = [];
        this.rings = [];
        this.windmills = [];
        this.barrels = [];
        this.pins = [];
        this.targets = [];
        this.particles = [];
        this.shockwaves = [];
        this.popups = [];

        this.setupCourse(this.mode, this.vehicleId, true);
    }

    // Colossal smooth mega sky ramp curve: high sky drop-in -> valley -> 37.6 deg launch lip
    getRampY(x) {
        if (x <= RAMP_START_X) return 520;
        if (x <= RAMP_VALLEY_X) {
            const t = (x - RAMP_START_X) / (RAMP_VALLEY_X - RAMP_START_X);
            return 65 + 455 * 0.5 * (1 + Math.cos(Math.PI * t));
        }
        if (x <= RAMP_END_X) {
            const u = (x - RAMP_VALLEY_X) / (RAMP_END_X - RAMP_VALLEY_X);
            return 65 + 185 * u * u;
        }
        return 0;
    }

    getRampSlope(x) {
        if (x <= RAMP_START_X) return 0;
        if (x <= RAMP_VALLEY_X) {
            const span = RAMP_VALLEY_X - RAMP_START_X;
            const t = (x - RAMP_START_X) / span;
            return -455 * 0.5 * Math.sin(Math.PI * t) * (Math.PI / span);
        }
        if (x <= RAMP_END_X) {
            const span = RAMP_END_X - RAMP_VALLEY_X;
            const u = (x - RAMP_VALLEY_X) / span;
            return (370 * u) / span;
        }
        return 0;
    }

    getRampAngle(x) {
        return Math.atan(this.getRampSlope(x));
    }

    setupCourse(mode = this.mode, vehicleId = this.vehicleId, autoLaunchNow = true) {
        this.mode = mode;
        this.vehicleId = vehicleId;
        const veh = VEHICLES[vehicleId] || VEHICLES.supercar;

        this.phase = autoLaunchNow ? 'ramp' : 'ready';
        this.phaseTimer = 0;

        const startX = 48;
        this.car = {
            x: startX,
            y: this.getRampY(startX),
            vx: autoLaunchNow ? 190 * veh.rampAccel : 0,
            vy: 0,
            angle: this.getRampAngle(startX),
            angularVel: 0,
            wheelAngle: 0,
            nitro: 100,
            boosting: false,
            scale: this.mods.giant > 0 ? 1.6 : 1,
            targetScale: this.mods.giant > 0 ? 1.6 : 1,
            flipAccum: 0,
            flipsCount: 0,
            cleanLandings: 0,
            bounces: 0,
            maxAltitude: 0,
            peakSpeedKmh: 0,
            trail: []
        };

        this.score = 0;
        this.distanceMeters = 0;
        this.ringsHit = 0;
        this.ringStreak = 0;
        this.pinsKnocked = 0;
        this.strikeAwarded = false;
        this.barrelsBlown = 0;
        this.bullseyePoints = 0;
        this.bullseyeAwarded = false;

        // Reset temporary flight mods except armed superRamp
        this.mods.superAfterburner = 0;
        this.mods.lowG = 0;
        this.mods.tailwind = 0;
        this.mods.giant = 0;

        this.camera.x = startX + 240;
        this.camera.y = this.car.y - 40;
        this.camera.zoom = 0.78;
        this.camera.targetZoom = 0.78;
        this.camera.shake = 0;
        this.camera.flashAlpha = 0;

        this.particles = [];
        this.shockwaves = [];
        this.popups = [];

        this._buildBoostPads();
        this._buildWorldEntities();
    }

    _buildBoostPads() {
        this.boostPads = [
            { x: 250, triggered: false },
            { x: 520, triggered: false },
            { x: 760, triggered: false },
            { x: 960, triggered: false },
            { x: 1140, triggered: false }
        ];
    }

    _buildWorldEntities() {
        this.rings = [];
        this.windmills = [];
        this.barrels = [];
        this.pins = [];
        this.targets = [];

        if (this.mode === 'distance') {
            // Soaring arc of flaming stunt rings stretching past 1200m!
            const ringPositions = [
                [1680, 470, 74],
                [2240, 610, 74],
                [2880, 660, 76],
                [3560, 560, 76],
                [4280, 690, 78],
                [5120, 760, 80],
                [6050, 630, 80],
                [7050, 720, 82],
                [8200, 640, 84],
                [9500, 720, 86],
                [11000, 660, 88],
                [12600, 740, 90]
            ];
            ringPositions.forEach(([x, y, r], i) => {
                this.rings.push({ x, y, radius: r, hit: false, pulse: i * 0.6, bonus: false });
            });

            // Spinning stunt windmills along the skyway
            this.windmills.push(
                { x: 2560, y: 310, bladeLen: 115, angle: 0.4, speed: 2.1, cooldown: 0 },
                { x: 4700, y: 380, bladeLen: 125, angle: 1.2, speed: -2.4, cooldown: 0 },
                { x: 7600, y: 360, bladeLen: 130, angle: 0.9, speed: 2.6, cooldown: 0 }
            );

            // Explosive barrel clusters along ocean platforms / launch corridor
            const barrelSpots = [1950, 3250, 4550, 5850, 7400, 9100, 11400];
            barrelSpots.forEach((bx) => {
                for (let k = 0; k < 3; k++) {
                    this.barrels.push({
                        x: bx + k * 34,
                        y: 18,
                        vx: 0,
                        vy: 0,
                        exploded: false,
                        floating: false
                    });
                }
            });
            // Mid-air explosive barrel balloon pods!
            [3180, 5550, 8750].forEach((bx, idx) => {
                this.barrels.push({
                    x: bx,
                    y: 440 + idx * 55,
                    vx: 0,
                    vy: 0,
                    exploded: false,
                    floating: true
                });
            });

            // Milestone bonus bowling pin clusters at 250m, 500m, 800m
            this._spawnPinStack(3740, 6);
            this._spawnPinStack(6240, 6);
            this._spawnPinStack(9240, 6);
            this.totalPinsInPyramid = this.pins.length;
        } else if (this.mode === 'bowling') {
            // Guide flaming rings leading straight into the GIANT BOWLING PIN PYRAMID!
            const ringPositions = [
                [1650, 460, 76],
                [2220, 520, 76],
                [2820, 420, 78],
                [4650, 520, 80],
                [5650, 440, 80]
            ];
            ringPositions.forEach(([x, y, r], i) => {
                this.rings.push({ x, y, radius: r, hit: false, pulse: i * 0.7, bonus: false });
            });

            // Colossal 21-pin (6 rows: 6+5+4+3+2+1) giant neon bowling pyramid!
            this._spawnPinPyramid(3380, 6);
            // Second bonus 10-pin pyramid farther out for mega-mass vehicles!
            this._spawnPinPyramid(5050, 4);
            this.totalPinsInPyramid = 21;

            // Explosive red barrels tucked right in front & inside the pyramid for nuclear strikes!
            [3310, 3345, 3560, 3740, 4990, 5140].forEach((bx, idx) => {
                this.barrels.push({
                    x: bx,
                    y: idx % 2 === 0 ? 20 : 88,
                    vx: 0,
                    vy: 0,
                    exploded: false,
                    floating: false
                });
            });

            this.windmills.push(
                { x: 2520, y: 240, bladeLen: 105, angle: 0.3, speed: 1.9, cooldown: 0 }
            );
        } else if (this.mode === 'bullseye') {
            // Floating Ocean Bullseye Target Platforms (100 - 1000pt concentric rings!)
            this.targets = [
                {
                    x: 3650,
                    baseX: 3650,
                    width: 680,
                    maxPts: 500,
                    label: '500PT ZONE',
                    phase: 0,
                    bobAmp: 12,
                    driftAmp: 60
                },
                {
                    x: 5750,
                    baseX: 5750,
                    width: 620,
                    maxPts: 1000,
                    label: '1000PT MEGA BULLSEYE',
                    phase: 1.4,
                    bobAmp: 14,
                    driftAmp: 95
                },
                {
                    x: 8200,
                    baseX: 8200,
                    width: 580,
                    maxPts: 1000,
                    label: '1000PT LEGEND RING',
                    phase: 2.7,
                    bobAmp: 14,
                    driftAmp: 110
                }
            ];

            // Precision guiding rings
            const ringPositions = [
                [1720, 480, 76],
                [2450, 620, 76],
                [3150, 520, 76],
                [4550, 660, 78],
                [6900, 680, 80]
            ];
            ringPositions.forEach(([x, y, r], i) => {
                this.rings.push({ x, y, radius: r, hit: false, pulse: i * 0.5, bonus: false });
            });

            this.windmills.push(
                { x: 4450, y: 340, bladeLen: 110, angle: 0.7, speed: 2.0, cooldown: 0 }
            );

            // Some floating boost barrels
            [2900, 4900, 7200].forEach((bx) => {
                this.barrels.push({ x: bx, y: 420, vx: 0, vy: 0, exploded: false, floating: true });
            });
            this.totalPinsInPyramid = 0;
        }
    }

    _spawnPinPyramid(startX, rows) {
        const pinW = 28;
        const pinH = 74;
        const spacingX = 46;
        for (let row = 0; row < rows; row++) {
            const count = rows - row;
            const rowOffset = row * (spacingX * 0.5);
            for (let i = 0; i < count; i++) {
                this.pins.push({
                    x: startX + rowOffset + i * spacingX,
                    y: row * (pinH * 0.94),
                    vx: 0,
                    vy: 0,
                    angle: 0,
                    angularVel: 0,
                    w: pinW,
                    h: pinH,
                    knocked: false,
                    stripeColor: row % 2 === 0 ? '#ef4444' : '#38bdf8'
                });
            }
        }
    }

    _spawnPinStack(startX, count) {
        const pinH = 70;
        for (let i = 0; i < count; i++) {
            this.pins.push({
                x: startX + i * 38,
                y: 0,
                vx: 0,
                vy: 0,
                angle: 0,
                angularVel: 0,
                w: 26,
                h: pinH,
                knocked: false,
                stripeColor: '#f43f5e'
            });
        }
    }

    switchVehicle(vehicleId) {
        if (!VEHICLES[vehicleId]) return;
        this.vehicleId = vehicleId;
        this.spawnBurst(this.car.x, this.car.y + 24, '#38bdf8', 22, 260);
        this.addPopup(this.car.x, this.car.y + 80, `${VEHICLES[vehicleId].emoji} ${VEHICLES[vehicleId].name.toUpperCase()}!`, '#fde047');
        soundFX.playSwitch();
    }

    triggerLaunch() {
        if (this.phase === 'ready') {
            const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
            this.phase = 'ramp';
            this.car.vx = 240 * veh.rampAccel;
            soundFX.playEngineRev(0.8, true);
        }
    }

    // Tactical Powers [Q/W/E]
    activatePower(powerId) {
        if (powerId === 'afterburner') {
            this.car.nitro = 100;
            this.mods.superAfterburner = 4.5;
            if (this.phase === 'air' || this.phase === 'ramp') {
                this.car.vx += 260;
                this.car.vy += 120;
            }
            this.camera.shake = Math.max(this.camera.shake, 12);
            this.spawnShockwave(this.car.x, this.car.y + 20, '#38bdf8', 180);
            this.addPopup(this.car.x, this.car.y + 85, '🔥 SUPER AFTERBURNER!', '#38bdf8');
            soundFX.playPowerUp();
            return true;
        }
        if (powerId === 'lowg') {
            this.mods.lowG = 8.0;
            if (this.phase === 'air') {
                this.car.vy = Math.max(this.car.vy + 140, 260);
            }
            this.spawnShockwave(this.car.x, this.car.y + 20, '#a855f7', 160);
            this.addPopup(this.car.x, this.car.y + 85, '🌙 MOON LOW-G FLOAT!', '#c084fc');
            soundFX.playPowerUp();
            return true;
        }
        if (powerId === 'superramp') {
            this.mods.superRamp = true;
            if (this.phase === 'ramp') {
                this.car.vx *= 1.35;
            } else if (this.phase === 'air') {
                this.car.vx += 340;
                this.car.vy += 180;
                this.mods.superRamp = false;
            }
            this.camera.shake = Math.max(this.camera.shake, 14);
            this.spawnShockwave(this.car.x, this.car.y + 20, '#fde047', 190);
            this.addPopup(this.car.x, this.car.y + 85, '⚡ 2X SUPER RAMP BOOST!', '#fde047');
            soundFX.playPowerUp();
            return true;
        }
        return false;
    }

    // Streamer Chaos Deck [1-5]
    triggerChaos(chaosId) {
        soundFX.playChaos();
        if (chaosId === 'barrels') {
            // Spawn explosive red barrel storm right ahead of the vehicle!
            const aheadX = Math.max(RAMP_END_X + 260, this.car.x + 360);
            for (let i = 0; i < 8; i++) {
                const isAir = i % 2 === 0 && this.car.y > 140;
                this.barrels.push({
                    x: aheadX + i * 115 + (Math.random() * 40 - 20),
                    y: isAir ? Math.max(120, this.car.y + (Math.random() * 140 - 70)) : 20,
                    vx: 0,
                    vy: 0,
                    exploded: false,
                    floating: isAir
                });
            }
            this.addPopup(this.car.x, this.car.y + 95, '💥 BARREL STORM SPAWNED!', '#ef4444');
            return '💥 Explosive Barrel Storm ahead!';
        }
        if (chaosId === 'tailwind') {
            this.mods.tailwind = 6.5;
            this.car.vx += 240;
            this.spawnShockwave(this.car.x, this.car.y + 20, '#22d3ee', 200);
            this.addPopup(this.car.x, this.car.y + 95, '🌪️ MEGA JET TAILWIND!', '#22d3ee');
            return '🌪️ Mega Jet Tailwind pushing you farther!';
        }
        if (chaosId === 'giant') {
            this.mods.giant = 10.0;
            this.car.targetScale = 1.65;
            this.spawnShockwave(this.car.x, this.car.y + 25, '#facc15', 200);
            this.addPopup(this.car.x, this.car.y + 100, '🦖 GIANT RIDE MODE!', '#facc15');
            return '🦖 Giant Vehicle Scale — Massive Smash Power!';
        }
        if (chaosId === 'multirings') {
            // Spawn 5 bonus flaming rings along projected trajectory!
            const baseX = Math.max(RAMP_END_X + 350, this.car.x + 340);
            const baseY = Math.max(280, this.car.y + 60);
            for (let i = 0; i < 5; i++) {
                this.rings.push({
                    x: baseX + i * 320,
                    y: Math.max(180, baseY + Math.sin(i * 0.9) * 140),
                    radius: 86,
                    hit: false,
                    pulse: i * 0.5,
                    bonus: true
                });
            }
            this.addPopup(this.car.x, this.car.y + 95, '🔥 BONUS FLAMING RINGS!', '#fb923c');
            return '🔥 Bonus Flaming Stunt Rings deployed!';
        }
        if (chaosId === 'swapride') {
            const others = VEHICLE_ORDER.filter((id) => id !== this.vehicleId);
            const pick = others[Math.floor(Math.random() * others.length)];
            this.switchVehicle(pick);
            return `🔀 Morphed mid-flight into ${VEHICLES[pick].fullName}!`;
        }
        return '';
    }

    update(dt) {
        this.simTime += dt;
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;

        // Timers for modifiers
        if (this.mods.superAfterburner > 0) this.mods.superAfterburner = Math.max(0, this.mods.superAfterburner - dt);
        if (this.mods.lowG > 0) this.mods.lowG = Math.max(0, this.mods.lowG - dt);
        if (this.mods.tailwind > 0) this.mods.tailwind = Math.max(0, this.mods.tailwind - dt);
        if (this.mods.giant > 0) {
            this.mods.giant = Math.max(0, this.mods.giant - dt);
            this.car.targetScale = this.mods.giant > 0 ? 1.65 : 1.0;
        } else {
            this.car.targetScale = 1.0;
        }
        this.car.scale += (this.car.targetScale - this.car.scale) * Math.min(1, dt * 8);

        // Update moving bullseye targets & windmills
        for (const t of this.targets) {
            t.x = t.baseX + Math.sin(this.simTime * 0.9 + t.phase) * t.driftAmp;
        }
        for (const wm of this.windmills) {
            wm.angle += wm.speed * dt;
            if (wm.cooldown > 0) wm.cooldown -= dt;
        }

        // Phase simulation
        this.phaseTimer += dt;
        this.car.boosting = false;

        if (this.phase === 'ready') {
            // Revving on top of sky ramp
            this.car.wheelAngle += 10 * dt;
            if (this.input.boost) {
                this.triggerLaunch();
            }
        } else if (this.phase === 'ramp') {
            this._updateRampPhase(dt, veh);
        } else if (this.phase === 'air') {
            this._updateAirPhase(dt, veh);
        } else if (this.phase === 'landed') {
            this._updateLandedPhase(dt, veh);
        }

        // Update dynamic pins, particles, shockwaves, popups
        this._updatePins(dt);
        this._updateEffects(dt);
        this._updateCamera(dt);

        // Update live telemetry
        const speedPx = Math.hypot(this.car.vx, this.car.vy);
        const speedKmh = Math.round(speedPx * 0.31);
        if (speedKmh > this.car.peakSpeedKmh) this.car.peakSpeedKmh = speedKmh;
        if (this.car.y > this.car.maxAltitude) this.car.maxAltitude = this.car.y;
        const meters = Math.max(0, Math.round((this.car.x - RAMP_END_X) / UNITS_PER_METER));
        if (meters > this.distanceMeters) this.distanceMeters = meters;

        // Motion trail
        if (this.phase === 'ramp' || this.phase === 'air' || (this.phase === 'landed' && speedPx > 140)) {
            this.car.trail.push({
                x: this.car.x,
                y: this.car.y + 16 * this.car.scale,
                boost: this.car.boosting || this.mods.superAfterburner > 0,
                superBoost: this.mods.superAfterburner > 0,
                life: 0.45
            });
            if (this.car.trail.length > 34) this.car.trail.shift();
        }
        for (let i = this.car.trail.length - 1; i >= 0; i--) {
            this.car.trail[i].life -= dt;
            if (this.car.trail[i].life <= 0) this.car.trail.splice(i, 1);
        }
    }

    _updateRampPhase(dt, veh) {
        const slope = this.getRampSlope(this.car.x);
        const slopeAngle = Math.atan(slope);
        // Gravity pull down the steep sky ramp + strong engine thrust!
        const gravityAlongRamp = -BASE_GRAVITY * Math.sin(slopeAngle);
        let thrust = 760 * veh.rampAccel;

        if (this.input.boost || this.mods.superAfterburner > 0) {
            this.car.boosting = true;
            thrust += 520 * veh.boostPower;
            if (this.mods.superAfterburner <= 0) {
                this.car.nitro = Math.max(20, this.car.nitro - 14 * dt);
            }
            soundFX.playAfterburnerRoar(this.mods.superAfterburner > 0);
            this._emitExhaustParticles(true);
        } else {
            this._emitExhaustParticles(false);
        }

        if (this.mods.superRamp) {
            thrust *= 1.55;
        }

        let speed = Math.hypot(this.car.vx, this.car.vy);
        speed += (thrust + gravityAlongRamp) * dt;
        const maxRampSpeed = (this.mods.superRamp ? 1950 : 1420) * veh.topSpeed;
        speed = Math.min(maxRampSpeed, Math.max(160, speed));

        this.car.vx = speed * Math.cos(slopeAngle);
        this.car.vy = speed * Math.sin(slopeAngle);
        this.car.x += this.car.vx * dt;
        this.car.y = this.getRampY(this.car.x);
        this.car.angle = slopeAngle;
        this.car.wheelAngle += (speed / Math.max(10, veh.wheelRadius)) * dt;

        soundFX.playEngineRev(speed / 1200, this.car.boosting);

        // Check Ramp Turbo Boost Pads
        this.boostPads.forEach((pad, idx) => {
            if (!pad.triggered && this.car.x >= pad.x) {
                pad.triggered = true;
                const boostKick = this.mods.superRamp ? 250 : 165;
                speed += boostKick;
                this.car.vx = speed * Math.cos(slopeAngle);
                this.car.vy = speed * Math.sin(slopeAngle);
                this.car.nitro = Math.min(100, this.car.nitro + 12);
                this.camera.shake = Math.max(this.camera.shake, 7);
                this.spawnBurst(pad.x, this.getRampY(pad.x) + 12, '#38bdf8', 14, 240);
                soundFX.playBoostPad(idx);
            }
        });

        // Launch off the mega ramp lip!
        if (this.car.x >= RAMP_END_X) {
            this.phase = 'air';
            this.phaseTimer = 0;

            const launchMult = this.mods.superRamp ? 1.24 : 1.04;
            this.car.vx *= launchMult;
            this.car.vy = Math.max(this.car.vy * launchMult, 620 * veh.topSpeed);
            if (this.mods.superRamp) {
                this.mods.superRamp = false;
                this.addPopup(this.car.x, this.car.y + 90, '⚡ 2X MEGA LAUNCH!', '#fde047');
            } else {
                this.addPopup(this.car.x, this.car.y + 85, '🚀 LIFTOFF!', '#38bdf8');
            }

            this.camera.shake = 14;
            this.spawnShockwave(RAMP_END_X, this.car.y + 10, '#f97316', 170);
            this.spawnBurst(RAMP_END_X, this.car.y + 10, '#fde047', 28, 340);
            soundFX.playLaunchBoom();
            if (this.callbacks.onLaunch) this.callbacks.onLaunch();
        }
    }

    _updateAirPhase(dt, veh) {
        const g = this.mods.lowG > 0 ? BASE_GRAVITY * 0.44 : BASE_GRAVITY;

        // Subtle aerodynamic glide lift at high forward speed
        const aeroLift = Math.min(130, Math.max(0, this.car.vx * veh.aeroLift * 0.12));
        this.car.vy -= (g - aeroLift) * dt;

        // Tailwind chaos boost
        if (this.mods.tailwind > 0) {
            this.car.vx += 340 * dt;
            this.car.vy += 70 * dt;
            if (Math.random() < 0.45) {
                this.particles.push({
                    x: this.car.x - 160,
                    y: this.car.y + (Math.random() * 140 - 70),
                    vx: this.car.vx + 700,
                    vy: (Math.random() - 0.5) * 30,
                    life: 0.32,
                    maxLife: 0.32,
                    size: 3.5,
                    color: '#67e8f9',
                    type: 'streak'
                });
            }
        }

        // Rocket Afterburner mid-air thrust!
        const wantsBoost = this.input.boost || this.mods.superAfterburner > 0;
        if (wantsBoost && (this.car.nitro > 0 || this.mods.superAfterburner > 0)) {
            this.car.boosting = true;
            const superMult = this.mods.superAfterburner > 0 ? 1.7 : 1.0;
            const thrustMag = 690 * veh.boostPower * superMult;

            // Blend nose direction with forward-up glide vector so boosting mid-flip still rockets you forward!
            const noseX = Math.cos(this.car.angle);
            const noseY = Math.sin(this.car.angle);
            const dirX = Math.max(0.55, noseX * 0.45 + 0.78);
            const dirY = noseY * 0.35 + 0.34;
            const len = Math.hypot(dirX, dirY) || 1;

            this.car.vx += (dirX / len) * thrustMag * dt;
            this.car.vy += (dirY / len) * thrustMag * dt;

            if (this.mods.superAfterburner <= 0) {
                this.car.nitro = Math.max(0, this.car.nitro - 27 * dt);
            }
            this.camera.shake = Math.max(this.camera.shake, superMult > 1 ? 4.5 : 2.2);
            soundFX.playAfterburnerRoar(superMult > 1);
            this._emitExhaustParticles(true);
        }

        // Mid-air Flip Torque controls (A / Left = Backflip, D / Right = Frontflip)
        const flipAccel = 14.5 * veh.flipTorque;
        if (this.input.backflip) {
            this.car.angularVel += flipAccel * dt;
        } else if (this.input.frontflip) {
            this.car.angularVel -= flipAccel * dt;
        } else {
            // Gentle aerodynamic damping when keys released
            this.car.angularVel *= Math.pow(0.18, dt);
        }
        const maxSpin = 10.5 * Math.min(1.5, veh.flipTorque);
        this.car.angularVel = Math.max(-maxSpin, Math.min(maxSpin, this.car.angularVel));

        const prevAngle = this.car.angle;
        this.car.angle += this.car.angularVel * dt;
        const deltaAngle = this.car.angle - prevAngle;

        // Track completed 360-degree flips
        this.car.flipAccum += deltaAngle;
        if (Math.abs(this.car.flipAccum) >= Math.PI * 1.88) {
            const isBackflip = this.car.flipAccum > 0;
            this.car.flipAccum -= Math.sign(this.car.flipAccum) * Math.PI * 2;
            this.car.flipsCount++;
            this.car.nitro = Math.min(100, this.car.nitro + 18);

            const flipPts = 350 * this.car.flipsCount;
            this.score += flipPts;

            const prefix = this.car.flipsCount === 1
                ? ''
                : this.car.flipsCount === 2
                    ? 'DOUBLE '
                    : this.car.flipsCount === 3
                        ? 'TRIPLE '
                        : `${this.car.flipsCount}X MEGA `;
            const label = `${prefix}${isBackflip ? 'BACKFLIP' : 'FRONTFLIP'}! +${flipPts}`;
            this.addPopup(this.car.x, this.car.y + 92, `🔄 ${label}`, '#f472b6');
            this.spawnBurst(this.car.x, this.car.y + 20, '#f472b6', 16, 220);
            soundFX.playFlipChime(this.car.flipsCount);
            if (this.callbacks.onStunt) this.callbacks.onStunt(label, this.car.flipsCount >= 2);
        }

        // Integrate position
        this.car.x += this.car.vx * dt;
        this.car.y += this.car.vy * dt;
        this.car.wheelAngle += (Math.abs(this.car.vx) * 0.035) * dt;

        // Check interactive collisions in sky
        this._checkRings();
        this._checkWindmills();
        this._checkBarrels();
        this._checkPins();

        // Check ground / ocean / target touchdown!
        if (this.car.y <= 0) {
            this.car.y = 0;
            this._handleTouchdown(veh);
        }
    }

    _handleTouchdown(veh) {
        const impactSpeed = Math.abs(this.car.vy);
        this.car.bounces++;

        // Normalize angle to [-PI, PI] to judge clean landing vs tumble crash
        let normAngle = ((this.car.angle + Math.PI) % (Math.PI * 2) + (Math.PI * 2)) % (Math.PI * 2) - Math.PI;
        const cleanLanding = Math.abs(normAngle) < 0.72;

        // Check Bullseye Target Landing!
        if (this.mode === 'bullseye' && !this.bullseyeAwarded) {
            for (const target of this.targets) {
                const distFromCenter = Math.abs(this.car.x - target.x);
                const halfW = target.width * 0.5;
                if (distFromCenter <= halfW) {
                    const ratio = distFromCenter / halfW;
                    let pts = 100;
                    let title = '🎯 TARGET HIT! +100';
                    let epic = false;
                    if (ratio < 0.16) {
                        pts = target.maxPts;
                        title = `🎯 ${pts}PT BULLSEYE!!`;
                        epic = true;
                        soundFX.playTrophyFanfare();
                        this.spawnConfetti(this.car.x, 40, 48);
                    } else if (ratio < 0.4) {
                        pts = Math.round(target.maxPts * 0.5);
                        title = `🎯 INNER RING! +${pts}`;
                        epic = true;
                        soundFX.playTrophyFanfare();
                    } else if (ratio < 0.7) {
                        pts = Math.round(target.maxPts * 0.25);
                        title = `🎯 OUTER RING! +${pts}`;
                        soundFX.playRingWhoosh(2);
                    } else {
                        soundFX.playLandingImpact(0.9);
                    }
                    this.bullseyeAwarded = true;
                    this.bullseyePoints = pts;
                    this.score += pts;
                    this.addPopup(this.car.x, 110, title, '#fde047');
                    this.spawnShockwave(this.car.x, 12, '#fde047', 220);
                    if (this.callbacks.onStunt) this.callbacks.onStunt(title, epic);
                    // Stick the landing nicely on bullseye platform!
                    this.car.vx *= 0.25;
                    this.car.vy = 0;
                    this.car.angle = 0;
                    this.car.angularVel = 0;
                    this.phase = 'landed';
                    this.phaseTimer = 1.4;
                    return;
                }
            }
        }

        // Cyber Tank Explosive Landing Shockwave!
        if (veh.explosiveLanding && impactSpeed > 180) {
            this._triggerExplosion(this.car.x, 20, 230, false);
            this.addPopup(this.car.x, 95, '🪖 TANK SHOCKWAVE!', '#00f5d4');
        }

        // Surface splash / lava / ice sparks
        const world = WORLDS[this.worldId] || WORLDS.sunset;
        const splashColor = world.isLava ? '#f97316' : world.isIce ? '#e0f2fe' : '#67e8f9';
        this.spawnBurst(this.car.x, 8, splashColor, Math.min(34, 12 + Math.round(impactSpeed * 0.04)), 290);
        this.camera.shake = Math.max(this.camera.shake, Math.min(18, impactSpeed * 0.025));
        soundFX.playLandingImpact(impactSpeed / 450);

        if (cleanLanding && this.car.bounces === 1) {
            this.car.cleanLandings++;
            const bonus = 250 + this.car.flipsCount * 150;
            this.score += bonus;
            this.addPopup(this.car.x, 82, `✨ CLEAN LANDING! +${bonus}`, '#4ade80');
            if (this.callbacks.onStunt) this.callbacks.onStunt(`Clean Landing! +${bonus}`, false);
        }

        // Juicy bounce & tumble!
        if (impactSpeed > 145 && this.car.bounces <= 4) {
            this.car.vy = impactSpeed * veh.bounce;
            this.car.vx *= cleanLanding ? 0.86 : 0.72;
            if (!cleanLanding) {
                this.car.angularVel = (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 4);
                this.spawnBurst(this.car.x, 14, '#fde047', 14, 240);
            } else {
                this.car.angle = 0;
                this.car.angularVel *= 0.25;
            }
            // Keep smashing in air/bounce if still fast!
            if (this.car.vy < 120) {
                this.phase = 'landed';
                this.phaseTimer = 0;
            }
        } else {
            this.car.vy = 0;
            this.phase = 'landed';
            this.phaseTimer = 0;
        }
    }

    _updateLandedPhase(dt, veh) {
        // Still allow sliding, tumbling, and smashing through bowling pins & barrels!
        if (this.car.y > 0) {
            this.car.vy -= BASE_GRAVITY * dt;
            this.car.y += this.car.vy * dt;
            if (this.car.y <= 0) {
                this.car.y = 0;
                this.car.vy = Math.abs(this.car.vy) > 90 ? Math.abs(this.car.vy) * 0.35 : 0;
            }
        }

        // Rocket boost can even push you across the bowling alley!
        if ((this.input.boost || this.mods.superAfterburner > 0) && this.car.nitro > 0 && this.phaseTimer < 1.8) {
            this.car.boosting = true;
            this.car.vx += 460 * veh.boostPower * dt;
            if (this.mods.superAfterburner <= 0) {
                this.car.nitro = Math.max(0, this.car.nitro - 30 * dt);
            }
            this._emitExhaustParticles(true);
            soundFX.playAfterburnerRoar(false);
        }

        // Ground drag
        const drag = this.mode === 'bullseye' ? 2.6 : 1.05;
        this.car.vx *= Math.max(0, 1 - drag * dt);
        this.car.x += this.car.vx * dt;
        this.car.wheelAngle += (this.car.vx * 0.05) * dt;

        // Settle rotation smoothly
        this.car.angle += this.car.angularVel * dt;
        this.car.angularVel *= Math.pow(0.08, dt);
        if (Math.abs(this.car.angularVel) < 0.4) {
            const nearestFlat = Math.round(this.car.angle / (Math.PI * 2)) * Math.PI * 2;
            this.car.angle += (nearestFlat - this.car.angle) * Math.min(1, dt * 6);
        }

        // Splash spray while skimming fast
        if (Math.abs(this.car.vx) > 120 && Math.random() < 0.65) {
            const world = WORLDS[this.worldId] || WORLDS.sunset;
            const c = world.isLava ? '#fb923c' : world.isIce ? '#e0f2fe' : '#38bdf8';
            this.particles.push({
                x: this.car.x - 20,
                y: 6,
                vx: -this.car.vx * 0.25 + (Math.random() - 0.5) * 80,
                vy: 90 + Math.random() * 140,
                life: 0.45,
                maxLife: 0.45,
                size: 5 + Math.random() * 4,
                color: c,
                type: 'spark'
            });
        }

        // Keep checking barrels & bowling pins while sliding!
        this._checkBarrels();
        this._checkPins();

        // Finish jump once settled or post-landing smash window completes
        if ((Math.abs(this.car.vx) < 42 && this.phaseTimer > 0.75) || this.phaseTimer > 3.1) {
            this.phase = 'summary';
            this.phaseTimer = 0;

            // Award distance score bonus!
            const distBonus = this.distanceMeters * 5;
            this.score += distBonus;

            if (this.callbacks.onRunComplete) {
                this.callbacks.onRunComplete({
                    distance: this.distanceMeters,
                    score: Math.round(this.score),
                    flips: this.car.flipsCount,
                    rings: this.ringsHit,
                    pins: this.pinsKnocked,
                    strike: this.strikeAwarded,
                    bullseyePoints: this.bullseyePoints,
                    peakSpeedKmh: this.car.peakSpeedKmh
                });
            }
        }
    }

    _checkRings() {
        for (const ring of this.rings) {
            if (ring.hit) continue;
            const dx = this.car.x - ring.x;
            const dy = (this.car.y + 20 * this.car.scale) - ring.y;
            const hitR = ring.radius + 26 * this.car.scale;
            if (dx * dx + dy * dy <= hitR * hitR) {
                ring.hit = true;
                this.ringsHit++;
                this.ringStreak++;
                const pts = (ring.bonus ? 500 : 400) * this.ringStreak;
                this.score += pts;

                // Speed kick + Nitro refill!
                this.car.vx += 195;
                this.car.vy = Math.max(this.car.vy + 135, 220);
                this.car.nitro = Math.min(100, this.car.nitro + 28);

                this.camera.shake = Math.max(this.camera.shake, 9);
                this.spawnShockwave(ring.x, ring.y, '#fb923c', ring.radius * 1.9);
                this.spawnBurst(ring.x, ring.y, '#fde047', 26, 300);
                this.addPopup(ring.x, ring.y + 65, `🔥 RING x${this.ringStreak}! +${pts}`, '#fb923c');
                soundFX.playRingWhoosh(this.ringStreak);
                if (this.callbacks.onStunt) {
                    this.callbacks.onStunt(`Flaming Ring x${this.ringStreak}! +${pts}`, this.ringStreak >= 3);
                }
            }
        }
    }

    _checkWindmills() {
        for (const wm of this.windmills) {
            if (wm.cooldown > 0) continue;
            const cx = this.car.x;
            const cy = this.car.y + 20 * this.car.scale;
            const dx = cx - wm.x;
            const dy = cy - wm.y;
            const dist = Math.hypot(dx, dy);
            if (dist < wm.bladeLen + 22 * this.car.scale) {
                // Check proximity to any of the 4 blades
                for (let b = 0; b < 4; b++) {
                    const a = wm.angle + (b * Math.PI) / 2;
                    const bx = Math.cos(a);
                    const by = Math.sin(a);
                    const proj = dx * bx + dy * by;
                    if (proj > 0 && proj < wm.bladeLen) {
                        const perp = Math.abs(-dx * by + dy * bx);
                        if (perp < 26 * this.car.scale) {
                            wm.cooldown = 0.55;
                            // Vault the vehicle dramatically with sparks!
                            this.car.vy = Math.max(this.car.vy + 260, 340);
                            this.car.vx += 140;
                            this.car.angularVel += (wm.speed > 0 ? 5.5 : -5.5);
                            this.score += 300;
                            this.camera.shake = 11;
                            this.spawnBurst(cx, cy, '#38bdf8', 22, 320);
                            this.addPopup(cx, cy + 75, '🌀 WINDMILL VAULT! +300', '#38bdf8');
                            soundFX.playWindmillClank();
                            if (this.callbacks.onStunt) this.callbacks.onStunt('Windmill Blade Vault! +300', false);
                            break;
                        }
                    }
                }
            }
        }
    }

    _checkBarrels() {
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
        const hitDist = 48 * veh.smashRadius * this.car.scale;
        for (const b of this.barrels) {
            if (b.exploded) continue;
            const dx = this.car.x - b.x;
            const dy = (this.car.y + 18 * this.car.scale) - b.y;
            if (dx * dx + dy * dy <= hitDist * hitDist) {
                this._triggerExplosion(b.x, b.y, 240, true);
                b.exploded = true;
            }
        }
    }

    _triggerExplosion(ex, ey, radius, boostCar = true) {
        this.barrelsBlown++;
        this.score += 350;
        this.camera.shake = Math.max(this.camera.shake, 16);
        this.camera.flashAlpha = 0.28;
        this.camera.flashColor = '#fb923c';

        this.spawnShockwave(ex, ey, '#ef4444', radius);
        this.spawnBurst(ex, ey, '#f97316', 36, 460);
        this.spawnBurst(ex, ey, '#fde047', 22, 320);
        this.addPopup(ex, ey + 70, '💥 MEGA BOOM! +350', '#ef4444');
        soundFX.playBarrelBoom();

        if (boostCar) {
            // Propel the stunt vehicle forward & upward from the blast!
            this.car.vx += 230;
            this.car.vy = Math.max(this.car.vy + 240, 290);
            this.car.nitro = Math.min(100, this.car.nitro + 15);
            if (this.phase === 'landed') {
                this.phase = 'air';
                this.car.y = Math.max(this.car.y, 14);
            }
        }

        // Chain-react nearby barrels!
        for (const other of this.barrels) {
            if (other.exploded) continue;
            const d = Math.hypot(other.x - ex, other.y - ey);
            if (d < radius) {
                other.exploded = true;
                this.barrelsBlown++;
                this.score += 250;
                this.spawnBurst(other.x, other.y, '#fb923c', 22, 360);
                this.spawnShockwave(other.x, other.y, '#fde047', 160);
            }
        }

        // Blast nearby bowling pins sky-high!
        for (const pin of this.pins) {
            const dx = pin.x - ex;
            const dy = (pin.y + pin.h * 0.5) - ey;
            const d = Math.hypot(dx, dy);
            if (d < radius * 1.45) {
                const force = (1 - d / (radius * 1.45)) * 780 + 220;
                pin.vx += ((dx >= 0 ? 1 : -1) * 0.7 + Math.random() * 0.5) * force;
                pin.vy += (0.65 + Math.random() * 0.6) * force;
                pin.angularVel += (Math.random() - 0.5) * 18;
                this._markPinKnocked(pin);
            }
        }
    }

    _checkPins() {
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
        const carRadius = 46 * veh.smashRadius * this.car.scale;
        const carSpeed = Math.hypot(this.car.vx, this.car.vy);

        for (const pin of this.pins) {
            const dx = pin.x - this.car.x;
            const dy = (pin.y + pin.h * 0.5) - (this.car.y + 20 * this.car.scale);
            const hitR = carRadius + 24;
            if (dx * dx + dy * dy <= hitR * hitR) {
                const smashMult = (0.75 + veh.mass * 0.45) * this.car.scale;
                pin.vx = Math.max(pin.vx, Math.max(260, this.car.vx * 0.85) * smashMult + Math.random() * 180);
                pin.vy = Math.max(pin.vy, (220 + carSpeed * 0.32 + Math.random() * 240) * Math.min(1.6, smashMult));
                pin.angularVel = (Math.random() > 0.35 ? -1 : 1) * (8 + Math.random() * 12);
                this._markPinKnocked(pin);
                // Heavy vehicles barely slow down!
                const slowFactor = Math.max(0.96, 1 - 0.045 / Math.max(0.6, veh.mass * this.car.scale));
                this.car.vx *= slowFactor;
                this.camera.shake = Math.max(this.camera.shake, 5);
                this.spawnBurst(pin.x, pin.y + 30, '#ffffff', 6, 180);
                soundFX.playPinCrash(smashMult);
            }
        }
    }

    _markPinKnocked(pin) {
        if (pin.knocked) return;
        pin.knocked = true;
        this.pinsKnocked++;
        this.score += 120;

        // Check Giant Bowling STRIKE! (18+ pins smashed in Bowling mode!)
        if (!this.strikeAwarded && this.pinsKnocked >= 18) {
            this.strikeAwarded = true;
            this.score += 2500;
            this.addPopup(this.car.x, this.car.y + 120, '🎳 MEGA BOWLING STRIKE! +2500', '#fde047');
            this.spawnConfetti(this.car.x, this.car.y + 90, 52);
            soundFX.playTrophyFanfare();
            if (this.callbacks.onStunt) this.callbacks.onStunt('🎳 GIANT BOWLING STRIKE! +2500', true);
        }
    }

    _updatePins(dt) {
        for (let i = 0; i < this.pins.length; i++) {
            const p = this.pins[i];
            if (!p.knocked && Math.abs(p.vx) < 1 && Math.abs(p.vy) < 1) continue;

            p.vy -= BASE_GRAVITY * 0.9 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.angle += p.angularVel * dt;

            if (p.y < 0) {
                p.y = 0;
                if (Math.abs(p.vy) > 90) {
                    p.vy = Math.abs(p.vy) * 0.42;
                    p.vx *= 0.82;
                    p.angularVel *= 0.8;
                } else {
                    p.vy = 0;
                    p.vx *= Math.max(0, 1 - 3.5 * dt);
                    p.angularVel *= Math.max(0, 1 - 4.5 * dt);
                }
            }

            // Pin-to-pin domino cascade collisions!
            if (Math.hypot(p.vx, p.vy) > 120) {
                for (let j = 0; j < this.pins.length; j++) {
                    if (i === j) continue;
                    const o = this.pins[j];
                    if (o.knocked) continue;
                    const dx = o.x - p.x;
                    const dy = o.y - p.y;
                    if (dx * dx + dy * dy < 38 * 38) {
                        o.vx = p.vx * 0.72 + (Math.random() - 0.2) * 140;
                        o.vy = Math.abs(p.vy) * 0.55 + 180 + Math.random() * 140;
                        o.angularVel = (Math.random() - 0.5) * 16;
                        this._markPinKnocked(o);
                        soundFX.playPinCrash(0.75);
                    }
                }
            }
        }
    }

    _emitExhaustParticles(isBoost) {
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
        const cos = Math.cos(this.car.angle);
        const sin = Math.sin(this.car.angle);
        const ex = this.car.x + (veh.exhaustX * cos - (-veh.exhaustY) * sin) * this.car.scale;
        const ey = this.car.y + (veh.exhaustX * sin + (-veh.exhaustY) * cos) * this.car.scale;

        const count = isBoost ? 2 : 1;
        for (let i = 0; i < count; i++) {
            const color = this.mods.superAfterburner > 0
                ? (Math.random() > 0.4 ? '#38bdf8' : '#e879f9')
                : isBoost
                    ? (Math.random() > 0.4 ? '#f97316' : '#fde047')
                    : 'rgba(203, 213, 225, 0.55)';
            this.particles.push({
                x: ex,
                y: ey,
                vx: this.car.vx * 0.2 - cos * (isBoost ? 380 : 120) + (Math.random() - 0.5) * 60,
                vy: this.car.vy * 0.2 - sin * (isBoost ? 380 : 120) + (Math.random() - 0.5) * 60,
                life: isBoost ? 0.34 : 0.28,
                maxLife: isBoost ? 0.34 : 0.28,
                size: (isBoost ? 9 : 5) * this.car.scale,
                color,
                type: 'flame'
            });
        }
    }

    spawnBurst(x, y, color, count = 16, speed = 260) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = (0.3 + Math.random() * 0.7) * speed;
            this.particles.push({
                x,
                y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp + 60,
                life: 0.45 + Math.random() * 0.45,
                maxLife: 0.9,
                size: 4 + Math.random() * 5,
                color,
                type: 'spark'
            });
        }
    }

    spawnConfetti(x, y, count = 40) {
        const colors = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#fb923c', '#a855f7'];
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 140 + Math.random() * 340;
            this.particles.push({
                x,
                y,
                vx: Math.cos(a) * sp,
                vy: Math.abs(Math.sin(a)) * sp + 120,
                life: 1.2 + Math.random() * 0.8,
                maxLife: 2.0,
                size: 6 + Math.random() * 5,
                color: colors[i % colors.length],
                type: 'confetti'
            });
        }
    }

    spawnShockwave(x, y, color, maxRadius = 180) {
        this.shockwaves.push({
            x,
            y,
            radius: 14,
            maxRadius,
            color,
            life: 0.42,
            maxLife: 0.42
        });
    }

    addPopup(x, y, text, color = '#fde047') {
        this.popups.push({
            x,
            y,
            text,
            color,
            life: 1.35,
            maxLife: 1.35
        });
    }

    _updateEffects(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }
            if (p.type === 'spark' || p.type === 'confetti') {
                p.vy -= (p.type === 'confetti' ? 220 : 480) * dt;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.life -= dt;
            if (s.life <= 0) {
                this.shockwaves.splice(i, 1);
                continue;
            }
            const progress = 1 - s.life / s.maxLife;
            s.radius = 16 + progress * s.maxRadius;
        }

        for (let i = this.popups.length - 1; i >= 0; i--) {
            const pop = this.popups[i];
            pop.life -= dt;
            pop.y += 65 * dt;
            if (pop.life <= 0) this.popups.splice(i, 1);
        }
    }

    _updateCamera(dt) {
        const speed = Math.hypot(this.car.vx, this.car.vy);

        // Smooth dynamic zoom-out as the vehicle climbs high into the sky!
        let desiredZoom = 0.78;
        if (this.phase === 'ramp' || this.phase === 'ready') {
            desiredZoom = 0.72 - Math.min(0.18, speed / 7000);
        } else if (this.phase === 'air') {
            const altZoom = 0.74 - (this.car.y / 1450) * 0.42 - (speed / 6500) * 0.14;
            desiredZoom = Math.max(0.28, Math.min(0.72, altZoom));
        } else {
            desiredZoom = 0.62;
        }

        this.camera.zoom += (desiredZoom - this.camera.zoom) * Math.min(1, dt * 3.2);

        // Look ahead of vehicle so incoming rings, windmills, bowling pins, and targets are clearly visible!
        const lookAheadX = Math.max(180, Math.min(440, this.car.vx * 0.34));
        const targetX = this.car.x + lookAheadX;
        const targetY = Math.max(150, this.car.y * 0.62 + 120);

        this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 6.5);
        this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 5.2);

        this.camera.shake = Math.max(0, this.camera.shake - 34 * dt);
        this.camera.flashAlpha = Math.max(0, this.camera.flashAlpha - 1.4 * dt);
    }

    getSpeedKmh() {
        return Math.round(Math.hypot(this.car.vx, this.car.vy) * 0.31);
    }
}
