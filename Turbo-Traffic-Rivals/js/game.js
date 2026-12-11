// Turbo Traffic Rivals — Main Supercar & Superbike Highway Orchestrator

class TurboTrafficGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.sim = new HighwaySimulation();
        this.renderer = new HighwayRenderer(this.canvas);

        // Persistent preferences
        this.worldId = 'tokyo';
        this.mode = 'endless'; // 'endless' | 'twoway' | 'police'
        this.layout = 'studio'; // 'studio' | 'shorts'
        this.muted = false;
        this.selectedClass = 'car'; // 'car' | 'bike'
        this.selectedCarId = 'apex_gt';
        this.selectedBikeId = 'ninja_r1';
        this.bestScores = { endless: 0, twoway: 0, police: 0 };
        this.totalCoinsBanked = 0;

        // Live Race State
        this.state = 'start'; // 'start' | 'playing' | 'gameover'
        this.playerX = ARENA_W / 2;
        this.playerVx = 0;
        this.leanAngle = 0;
        this.speedKmh = 165;
        this.topSpeedRun = 165;
        this.distanceKm = 0;
        this.nextRefillKm = 1.0;
        this.score = 0;
        this.newRecordHit = false;
        this.coinsRun = 0;
        this.shields = 0;
        this.invulnTimer = 0;

        // Nitro, Wheelie & Combo State
        this.nitro = 55; // 0..100
        this.nitroActive = false;
        this.wheelieActive = false;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.maxComboRun = 0;
        this.nearMissesRun = 0;
        this.smashedRun = 0;

        // Power-Ups & Active Timers
        this.powers = { emp: 2, slowmo: 2 };
        this.slowMoTimer = 0;
        this.magnetTimer = 0;

        // Inputs
        this.keys = { left: false, right: false, up: false, down: false, nitro: false };
        this.pointerSteerX = null;
        this.pointerActive = false;
        this.touchNitro = false;
        this.touchWheelie = false;

        this.lastTs = 0;

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();
        this.applyWorld(this.worldId, false);
        this.applyLayout(this.layout, false);
        this.updateMuteUI();
        this.renderGarage();
        this.syncHUD();

        requestAnimationFrame((ts) => this.loop(ts));
    }

    get vehicle() {
        return VEHICLES[this.selectedClass === 'car' ? this.selectedCarId : this.selectedBikeId];
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('turbo_traffic_rivals_save_v1');
            if (raw) {
                const d = JSON.parse(raw);
                if (d.worldId && WORLDS[d.worldId]) this.worldId = d.worldId;
                if (d.layout === 'studio' || d.layout === 'shorts') this.layout = d.layout;
                if (typeof d.muted === 'boolean') { this.muted = d.muted; sound.setMuted(this.muted); }
                if (d.selectedClass === 'car' || d.selectedClass === 'bike') this.selectedClass = d.selectedClass;
                if (d.selectedCarId && VEHICLES[d.selectedCarId]) this.selectedCarId = d.selectedCarId;
                if (d.selectedBikeId && VEHICLES[d.selectedBikeId]) this.selectedBikeId = d.selectedBikeId;
                if (d.bestScores) this.bestScores = { ...this.bestScores, ...d.bestScores };
                if (typeof d.totalCoinsBanked === 'number') this.totalCoinsBanked = d.totalCoinsBanked;
            }
        } catch (e) { /* ignore */ }
    }

    saveStorage() {
        try {
            localStorage.setItem('turbo_traffic_rivals_save_v1', JSON.stringify({
                worldId: this.worldId,
                layout: this.layout,
                muted: this.muted,
                selectedClass: this.selectedClass,
                selectedCarId: this.selectedCarId,
                selectedBikeId: this.selectedBikeId,
                bestScores: this.bestScores,
                totalCoinsBanked: this.totalCoinsBanked
            }));
        } catch (e) { /* ignore */ }
    }

    cacheDOM() {
        this.el = {
            brandBadge: document.getElementById('brandBadge'),
            worldTagline: document.getElementById('worldTagline'),
            worldBtnIcon: document.getElementById('worldBtnIcon'),
            worldBtnName: document.getElementById('worldBtnName'),
            shortsToggleBtn: document.getElementById('shortsToggleBtn'),
            shortsBtnLabel: document.getElementById('shortsBtnLabel'),
            muteBtn: document.getElementById('muteBtn'),
            carClassTab: document.getElementById('carClassTab'),
            bikeClassTab: document.getElementById('bikeClassTab'),
            vehicleList: document.getElementById('vehicleList'),
            classAbilityBox: document.getElementById('classAbilityBox'),
            speedValue: document.getElementById('speedValue'),
            scoreValue: document.getElementById('scoreValue'),
            bestScoreValue: document.getElementById('bestScoreValue'),
            distValue: document.getElementById('distValue'),
            nitroStrip: document.getElementById('nitroStrip'),
            nitroLabel: document.getElementById('nitroLabel'),
            nitroFill: document.getElementById('nitroFill'),
            shieldIndicator: document.getElementById('shieldIndicator'),
            coinIndicator: document.getElementById('coinIndicator'),
            canvasFrame: document.getElementById('canvasFrame'),
            comboPill: document.getElementById('comboPill'),
            comboVal: document.getElementById('comboVal'),
            wrongWayPill: document.getElementById('wrongWayPill'),
            wheeliePill: document.getElementById('wheeliePill'),
            empBtn: document.getElementById('empBtn'),
            slowmoBtn: document.getElementById('slowmoBtn'),
            empCount: document.getElementById('empCount'),
            slowmoCount: document.getElementById('slowmoCount'),
            sqEmp: document.getElementById('sqEmp'),
            activeRideBadge: document.getElementById('activeRideBadge'),
            statNearMiss: document.getElementById('statNearMiss'),
            statMaxCombo: document.getElementById('statMaxCombo'),
            statSmashed: document.getElementById('statSmashed'),
            statCoins: document.getElementById('statCoins'),
            highlightFeed: document.getElementById('highlightFeed'),
            startOverlay: document.getElementById('startOverlay'),
            startCarBtn: document.getElementById('startCarBtn'),
            startBikeBtn: document.getElementById('startBikeBtn'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            goEmoji: document.getElementById('goEmoji'),
            goTitle: document.getElementById('goTitle'),
            goSub: document.getElementById('goSub'),
            finalScoreVal: document.getElementById('finalScoreVal'),
            finalDistVal: document.getElementById('finalDistVal'),
            finalTopSpeedVal: document.getElementById('finalTopSpeedVal'),
            finalNearMissVal: document.getElementById('finalNearMissVal'),
            newRecordBanner: document.getElementById('newRecordBanner'),
            goSwapClassBtn: document.getElementById('goSwapClassBtn'),
            touchWheelieBtn: document.getElementById('touchWheelieBtn')
        };
    }

    bindEvents() {
        const toCanvasX = (clientX) => {
            const r = this.canvas.getBoundingClientRect();
            return ((clientX - r.left) / r.width) * ARENA_W;
        };

        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            sound.unlock();
            this.pointerActive = true;
            this.pointerSteerX = toCanvasX(e.clientX);
        });

        this.canvas.addEventListener('pointermove', (e) => {
            if (!this.pointerActive) return;
            this.pointerSteerX = toCanvasX(e.clientX);
        });

        window.addEventListener('pointerup', () => {
            this.pointerActive = false;
            this.pointerSteerX = null;
        });

        // Mode switcher
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                this.mode = btn.dataset.mode;
                document.querySelectorAll('.mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.mode === this.mode));
                if (this.state === 'playing' || this.state === 'gameover') this.startRace();
                else this.syncHUD();
            });
        });

        // Start overlay buttons
        this.el.startCarBtn.addEventListener('click', () => this.setVehicleClass('car', false));
        this.el.startBikeBtn.addEventListener('click', () => this.setVehicleClass('bike', false));
        document.getElementById('startRaceBtn').addEventListener('click', () => { sound.unlock(); this.startRace(); });

        // Game Over buttons
        document.getElementById('playAgainBtn').addEventListener('click', () => { sound.unlock(); this.startRace(); });
        this.el.goSwapClassBtn.addEventListener('click', () => {
            sound.unlock();
            this.setVehicleClass(this.selectedClass === 'car' ? 'bike' : 'car', false);
            this.startRace();
        });

        // Garage class tabs & instant swap
        this.el.carClassTab.addEventListener('click', () => this.setVehicleClass('car', true));
        this.el.bikeClassTab.addEventListener('click', () => this.setVehicleClass('bike', true));
        document.getElementById('quickSwapBtn').addEventListener('click', () => this.morphSwapLive());
        document.getElementById('touchSwapBtn').addEventListener('click', () => this.morphSwapLive());

        // Header tools
        this.el.shortsToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'studio' ? 'shorts' : 'studio', true));
        document.getElementById('worldCycleBtn').addEventListener('click', () => this.cycleWorld());
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        document.getElementById('restartTopBtn').addEventListener('click', () => { sound.unlock(); this.startRace(); });
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());

        // Tactical Powers & Streamer Chaos Deck
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => { sound.unlock(); this.usePower(btn.dataset.power); });
        });
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => { sound.unlock(); this.triggerChaos(btn.dataset.chaos); });
        });

        // Holdable Touch Nitro & Wheelie Buttons
        const bindHold = (id, prop) => {
            const b = document.getElementById(id);
            b.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.unlock(); this[prop] = true; });
            b.addEventListener('pointerup', () => { this[prop] = false; });
            b.addEventListener('pointerleave', () => { this[prop] = false; });
        };
        bindHold('touchNitroBtn', 'touchNitro');
        bindHold('touchWheelieBtn', 'touchWheelie');

        // Keyboard
        window.addEventListener('keydown', (e) => {
            sound.unlock();
            switch (e.code) {
                case 'ArrowLeft': case 'KeyA': this.keys.left = true; break;
                case 'ArrowRight': case 'KeyD': this.keys.right = true; break;
                case 'ArrowUp': case 'KeyW': this.keys.up = true; break;
                case 'ArrowDown': case 'KeyS': this.keys.down = true; break;
                case 'Space': case 'ShiftLeft': case 'ShiftRight':
                    e.preventDefault();
                    if (this.state !== 'playing') { if (!e.repeat) this.startRace(); }
                    else this.keys.nitro = true;
                    break;
                case 'KeyX': if (!e.repeat) this.morphSwapLive(); break;
                case 'KeyQ': if (!e.repeat) this.usePower('emp'); break;
                case 'KeyE': if (!e.repeat) this.usePower('slowmo'); break;
                case 'KeyR': if (!e.repeat) this.startRace(); break;
                case 'KeyV': if (!e.repeat) this.applyLayout(this.layout === 'studio' ? 'shorts' : 'studio', true); break;
                case 'KeyT': if (!e.repeat) this.cycleWorld(); break;
                case 'KeyM': if (!e.repeat) this.toggleMute(); break;
                case 'KeyF': if (!e.repeat) this.toggleFullscreen(); break;
                case 'Digit1': if (!e.repeat) this.triggerChaos('police'); break;
                case 'Digit2': if (!e.repeat) this.triggerChaos('trucks'); break;
                case 'Digit3': if (!e.repeat) this.triggerChaos('nitro'); break;
                case 'Digit4': if (!e.repeat) this.triggerChaos('coins'); break;
                case 'Digit5': if (!e.repeat) this.triggerChaos('morph'); break;
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
            if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keys.up = false;
            if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keys.down = false;
            if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.nitro = false;
        });

        window.addEventListener('resize', () => this.renderer.resize());
    }

    setVehicleClass(vClass, allowLiveMorph) {
        const changed = this.selectedClass !== vClass;
        this.selectedClass = vClass === 'bike' ? 'bike' : 'car';
        this.el.startCarBtn.classList.toggle('active', this.selectedClass === 'car');
        this.el.startBikeBtn.classList.toggle('active', this.selectedClass === 'bike');
        this.renderGarage();
        this.saveStorage();

        if (changed && allowLiveMorph && this.state === 'playing') {
            this.onMorphFX();
        }
    }

    morphSwapLive() {
        const nextClass = this.selectedClass === 'car' ? 'bike' : 'car';
        this.setVehicleClass(nextClass, true);
        if (this.state !== 'playing') sound.playPowerUp();
    }

    onMorphFX() {
        sound.playPowerUp();
        this.invulnTimer = Math.max(this.invulnTimer, 0.7);
        this.renderer.spawnShockwave(this.playerX, PLAYER_Y, 95, this.vehicle.glow, 6);
        this.renderer.spawnSparks(this.playerX, PLAYER_Y, this.vehicle.glow, 22, true);
        this.renderer.spawnFloatingText(
            this.playerX, PLAYER_Y - 52,
            `${this.vehicle.icon} MORPHED: ${this.vehicle.name.toUpperCase()}!`,
            this.vehicle.glow, 1.15
        );
        this.pushFeed(`⚡ Live Morphed into ${this.vehicle.icon} ${this.vehicle.name}!`, true);
        this.syncHUD();
    }

    renderGarage() {
        const isCar = this.selectedClass === 'car';
        this.el.carClassTab.classList.toggle('active', isCar);
        this.el.bikeClassTab.classList.toggle('active', !isCar);
        this.el.brandBadge.textContent = isCar ? '🏎️' : '🏍️';

        const ids = isCar ? CAR_IDS : BIKE_IDS;
        const activeId = isCar ? this.selectedCarId : this.selectedBikeId;

        this.el.vehicleList.innerHTML = ids.map((id) => {
            const v = VEHICLES[id];
            const sel = id === activeId ? 'selected' : '';
            return `
                <button class="veh-card ${sel}" data-vid="${id}" style="--veh-col: ${v.glow}">
                    <div class="veh-swatch">${v.icon}</div>
                    <div class="veh-info">
                        <div class="veh-top">
                            <strong>${v.name}</strong>
                            <span class="veh-tag">${v.tag}</span>
                        </div>
                        <small>${v.perkDesc}</small>
                    </div>
                </button>
            `;
        }).join('');

        this.el.vehicleList.querySelectorAll('.veh-card').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                if (isCar) this.selectedCarId = btn.dataset.vid;
                else this.selectedBikeId = btn.dataset.vid;
                this.renderGarage();
                this.saveStorage();
                if (this.state === 'playing') this.onMorphFX();
                else sound.playCoin();
            });
        });

        this.el.classAbilityBox.innerHTML = isCar
            ? '<strong>🏎️ CAR PERK:</strong> Hold <kbd>Space</kbd> Nitro to <b>SMASH</b> right through traffic cars for +250 pts!'
            : '<strong>🏍️ BIKE PERK:</strong> Razor-slim hitbox for <b>LANE-SPLITTING (+300)</b> + hold <kbd>W</kbd>/<kbd>↑</kbd> for <b>2X WHEELIE!</b>';

        this.el.touchWheelieBtn.textContent = isCar ? '⚡ SLOW-MO' : '🏍️ WHEELIE';
        this.el.activeRideBadge.textContent = this.vehicle.name;
    }

    startRace() {
        this.sim.reset();
        this.renderer.clearFX();

        this.state = 'playing';
        this.playerX = this.sim.laneCenter(2);
        this.playerVx = 0;
        this.leanAngle = 0;
        this.speedKmh = 165;
        this.topSpeedRun = 165;
        this.distanceKm = 0;
        this.nextRefillKm = 1.0;
        this.score = 0;
        this.newRecordHit = false;
        this.coinsRun = 0;
        this.shields = this.vehicle.startShield;
        this.invulnTimer = 0.8;

        this.nitro = 60;
        this.nitroActive = false;
        this.wheelieActive = false;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.maxComboRun = 0;
        this.nearMissesRun = 0;
        this.smashedRun = 0;
        this.powers = { emp: 2, slowmo: 2 };
        this.slowMoTimer = 0;
        this.magnetTimer = 0;

        this.el.startOverlay.classList.add('hidden');
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.comboPill.classList.add('hidden');
        this.el.wrongWayPill.classList.add('hidden');
        this.el.wheeliePill.classList.add('hidden');
        this.el.canvasFrame.classList.toggle('police-glow', this.mode === 'police');

        this.clearFeed();
        this.pushFeed(
            this.mode === 'twoway' ? '⚠️ TWO-WAY HIGHWAY — Left 2 lanes give 2X WRONG-WAY score!' :
            this.mode === 'police' ? '🚨 POLICE PURSUIT — Dodge Interceptors & survive the chase!' :
            `${this.vehicle.icon} ${this.vehicle.name} launched! Graze traffic for Near-Miss combos!`
        );
        this.syncHUD();
    }

    // =========================================================================
    // TACTICAL POWERS [Q/E] & STREAMER CHAOS DECK [1-5]
    // =========================================================================
    usePower(type) {
        if (this.state !== 'playing') return;
        if ((this.powers[type] || 0) <= 0) {
            this.renderer.spawnFloatingText(ARENA_W / 2, 240, 'Refills every 1.0 km!', '#94a3b8', 0.9);
            return;
        }

        if (type === 'emp') {
            this.powers.emp--;
            sound.playSmash();
            this.renderer.addShake(14);
            this.renderer.spawnShockwave(this.playerX, PLAYER_Y, 270, '#00f5d4', 9);
            let cleared = 0;
            for (const t of this.sim.traffic) {
                if (!t.smashed && Math.hypot(t.x - this.playerX, t.y - PLAYER_Y) < 285) {
                    this.sim.smashTraffic(t, t.x - this.playerX);
                    this.smashedRun++;
                    cleared++;
                }
            }
            if (cleared > 0) this.addScore(cleared * 150);
            this.renderer.spawnFloatingText(this.playerX, PLAYER_Y - 56, `⚡ EMP BLAST! (${cleared} CLEARED)`, '#00f5d4', 1.25);
            this.pushFeed(`⚡ EMP Shockwave launched ${cleared} vehicles off the highway!`, true);
        } else if (type === 'slowmo') {
            this.powers.slowmo--;
            this.slowMoTimer = 5.0;
            sound.playPowerUp();
            this.renderer.spawnShockwave(this.playerX, PLAYER_Y, 180, '#38bdf8', 5);
            this.renderer.spawnFloatingText(ARENA_W / 2, 240, '⏱️ BULLET TIME!', '#38bdf8', 1.3);
            this.pushFeed('⏱️ Activated 5s Bullet Time slow-motion weave!');
        }
        this.syncHUD();
    }

    triggerChaos(type) {
        if (this.state !== 'playing') return;
        if (type === 'police') {
            sound.playSirenBlip();
            this.sim.spawnTrafficVehicle(this.mode, this.speedKmh, 'police');
            this.sim.spawnTrafficVehicle(this.mode, this.speedKmh, 'police');
            this.renderer.spawnFloatingText(ARENA_W / 2, 180, '🚨 POLICE SWARM!', '#ef4444', 1.32);
            this.pushFeed('📺 STREAM CHAOS: Police Interceptors dispatched!', true);
        } else if (type === 'trucks') {
            sound.playSmash();
            this.sim.spawnTrafficVehicle(this.mode, this.speedKmh, 'truck');
            this.sim.spawnTrafficVehicle(this.mode, this.speedKmh, 'truck');
            this.renderer.spawnFloatingText(ARENA_W / 2, 180, '🚛 HEAVY TRUCK CONVOY!', '#f59e0b', 1.28);
            this.pushFeed('📺 STREAM CHAOS: Heavy Semi-Truck convoy rolling in!', true);
        } else if (type === 'nitro') {
            this.nitro = 100;
            sound.playNitroStart();
            this.renderer.spawnShockwave(this.playerX, PLAYER_Y, 120, '#38bdf8', 6);
            this.renderer.spawnFloatingText(ARENA_W / 2, 220, '🚀 100% SUPER NITRO!', '#38bdf8', 1.3);
            this.pushFeed('📺 STREAM CHAOS: Instant 100% Nitro tank refilled!', true);
        } else if (type === 'coins') {
            this.sim.spawnCoinRain();
            sound.playCoin();
            this.renderer.spawnFloatingText(ARENA_W / 2, 200, '🪙 GOLDEN COIN RAIN!', '#fde047', 1.3);
            this.pushFeed('📺 STREAM CHAOS: Golden Coin Rain dropped on the highway!', true);
        } else if (type === 'morph') {
            this.morphSwapLive();
        }
        this.syncHUD();
    }

    // =========================================================================
    // MAIN GAME LOOP
    // =========================================================================
    loop(ts) {
        if (!this.lastTs) this.lastTs = ts;
        const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000);
        this.lastTs = ts;

        this.update(rawDt);

        this.renderer.render({
            worldId: this.worldId,
            mode: this.mode,
            running: this.state === 'playing',
            roadScroll: this.sim.roadScroll,
            props: this.sim.props,
            traffic: this.sim.traffic,
            pickups: this.sim.pickups,
            vehicle: this.vehicle,
            playerX: this.playerX,
            leanAngle: this.leanAngle,
            speedKmh: this.speedKmh,
            nitroActive: this.nitroActive,
            wheelieActive: this.wheelieActive,
            shields: this.shields,
            magnetTimer: this.magnetTimer,
            slowMoTimer: this.slowMoTimer
        });

        requestAnimationFrame((next) => this.loop(next));
    }

    update(rawDt) {
        if (this.state !== 'playing') {
            // Subtle idle showcase road scroll behind Start/Game Over screen
            this.sim.roadScroll = (this.sim.roadScroll + 160 * rawDt) % 100;
            for (const p of this.sim.props) {
                p.y += 160 * rawDt;
                if (p.y > ARENA_H + 60) p.y -= ARENA_H + 120;
            }
            this.renderer.updateFX(rawDt, { running: false });
            sound.updateEngine(0, false, false, false);
            return;
        }

        // Bullet Time slows traffic/world dt to 0.45x while keeping steering snappy!
        if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
        if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - rawDt);
        if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - rawDt);

        const simDt = this.slowMoTimer > 0 ? rawDt * 0.45 : rawDt;
        const v = this.vehicle;

        // 1. Nitro Overdrive & Bike Wheelie
        const wantsNitro = (this.keys.nitro || this.touchNitro) && this.nitro > 4;
        if (wantsNitro && !this.nitroActive && this.nitro > 14) {
            this.nitroActive = true;
            sound.playNitroStart();
        } else if (!wantsNitro || this.nitro <= 0.5) {
            this.nitroActive = false;
        }

        if (this.nitroActive) {
            this.nitro = Math.max(0, this.nitro - 25 * rawDt);
        } else {
            this.nitro = Math.min(100, this.nitro + 3.2 * v.nitroRate * rawDt);
        }

        const wantsWheelie = v.type === 'bike' && (this.keys.up || this.touchWheelie) && this.speedKmh > 140;
        this.wheelieActive = wantsWheelie;
        if (this.wheelieActive) {
            this.nitro = Math.min(100, this.nitro + 5.5 * rawDt);
        }

        // Car Touch secondary button triggers Slow-Mo when riding a Car!
        if (v.type === 'car' && this.touchWheelie) {
            this.touchWheelie = false;
            this.usePower('slowmo');
        }

        // 2. Speed Curve (scales naturally with distance + throttle + Nitro!)
        const cruiseSpeed = Math.min(v.maxSpeed, 175 + this.distanceKm * 18);
        const targetSpeed = this.nitroActive ? v.nitroMax
            : (this.keys.down ? 110 : (this.keys.up ? Math.min(v.maxSpeed + 28, cruiseSpeed + 48) : cruiseSpeed));
        this.speedKmh += (targetSpeed - this.speedKmh) * Math.min(1, rawDt * 4.5);
        this.topSpeedRun = Math.max(this.topSpeedRun, Math.round(this.speedKmh));

        // 3. Smooth Steering (Keyboard OR Pointer/Touch)
        let steerInput = 0;
        if (this.keys.left) steerInput -= 1;
        if (this.keys.right) steerInput += 1;

        if (this.pointerActive && this.pointerSteerX !== null) {
            const diff = this.pointerSteerX - this.playerX;
            steerInput = Math.max(-1, Math.min(1, diff / 28));
        }

        const steerSpeed = v.handling * (this.wheelieActive ? 0.85 : 1.0);
        this.playerVx = steerInput * steerSpeed;
        this.playerX += this.playerVx * rawDt;

        const minX = ROAD_LEFT + v.w / 2 + 4;
        const maxX = ROAD_RIGHT - v.w / 2 - 4;
        this.playerX = Math.max(minX, Math.min(maxX, this.playerX));

        const targetLean = steerInput * (v.type === 'bike' ? 0.24 : 0.12);
        this.leanAngle += (targetLean - this.leanAngle) * Math.min(1, rawDt * 14);

        // 4. Distance, Passive Score, Wrong-Way Bonus & 1.0km Power Refills
        const kmStep = (this.speedKmh / 3600) * simDt * 3.2; // arcade scaled km
        this.distanceKm += kmStep;

        const inWrongWay = this.mode === 'twoway' && this.playerX < ROAD_LEFT + ROAD_W / 2;
        const wheelieMult = this.wheelieActive ? (v.id === 'ducati_pulse' ? 2.5 : 2.0) : 1.0;
        const wrongWayMult = inWrongWay ? 2.0 : 1.0;
        const nitroMult = this.nitroActive ? 1.5 : 1.0;

        this.addScore(Math.round(this.speedKmh * simDt * 0.45 * wheelieMult * wrongWayMult * nitroMult));
        if (inWrongWay) this.nitro = Math.min(100, this.nitro + 6.5 * rawDt);

        if (this.distanceKm >= this.nextRefillKm) {
            this.nextRefillKm += 1.0;
            this.powers.emp = Math.min(4, this.powers.emp + 1);
            this.powers.slowmo = Math.min(4, this.powers.slowmo + 1);
            if (v.id === 'titan_muscle') this.shields = Math.min(2, this.shields + 1);
            sound.playPowerUp();
            this.renderer.spawnFloatingText(ARENA_W / 2, 160, `🏁 ${Math.round(this.distanceKm)} KM MILESTONE! +POWERS`, '#4ade80', 1.15);
            this.pushFeed(`🏁 Reached ${Math.round(this.distanceKm)}.0 KM — Tactical powers refilled!`, true);
        }

        // Combo decay
        if (this.comboTimer > 0) {
            this.comboTimer -= rawDt;
            if (this.comboTimer <= 0) {
                this.comboCount = 0;
                this.el.comboPill.classList.add('hidden');
            }
        }

        // 5. Step Highway Traffic & Pickups
        this.sim.step(simDt, {
            mode: this.mode,
            speedKmh: this.speedKmh,
            distanceKm: this.distanceKm,
            playerX: this.playerX,
            vehicle: v,
            nitroActive: this.nitroActive,
            magnetTimer: this.magnetTimer
        }, {
            onNearMiss: (car, isLaneSplit) => this.handleNearMiss(car, isLaneSplit),
            onTrafficHit: (car) => this.handleTrafficCollision(car),
            onPickup: (pk) => this.handlePickup(pk),
            onPoliceSpawn: () => sound.playSirenBlip()
        });

        // 6. Audio & FX update
        sound.updateEngine(this.speedKmh, v.type === 'bike', this.nitroActive, true);
        this.renderer.updateFX(rawDt, {
            running: true,
            playerX: this.playerX,
            vehicle: v,
            speedKmh: this.speedKmh,
            wheelieActive: this.wheelieActive
        });

        // Visual indicator classes
        this.el.nitroStrip.classList.toggle('boosting', this.nitroActive);
        this.el.canvasFrame.classList.toggle('nitro-glow', this.nitroActive);
        this.el.wrongWayPill.classList.toggle('hidden', !inWrongWay);
        this.el.wheeliePill.classList.toggle('hidden', !this.wheelieActive);

        this.syncHUD();
    }

    handleNearMiss(car, isLaneSplit) {
        this.nearMissesRun++;
        this.comboCount++;
        this.comboTimer = this.vehicle.id === 'phantom_tron' ? 3.2 : 2.3;
        this.maxComboRun = Math.max(this.maxComboRun, this.comboCount);

        const base = isLaneSplit ? 300 : 120;
        const mult = (this.wheelieActive ? 2 : 1) * (car.oncoming ? 1.5 : 1);
        const pts = Math.round(base * (1 + (this.comboCount - 1) * 0.35) * mult);
        this.addScore(pts);
        this.nitro = Math.min(100, this.nitro + (isLaneSplit ? 24 : 14) * this.vehicle.nitroRate);

        sound.playNearMiss(this.comboCount, isLaneSplit);
        this.renderer.spawnSparks((this.playerX + car.x) / 2, PLAYER_Y - 12, isLaneSplit ? '#00f5d4' : '#fde047', 12);
        this.renderer.spawnFloatingText(
            this.playerX, PLAYER_Y - 48,
            isLaneSplit ? `⚡ LANE SPLIT! +${pts}` : `🔥 NEAR MISS ×${this.comboCount} +${pts}`,
            isLaneSplit ? '#00f5d4' : '#fde047',
            isLaneSplit ? 1.18 : 1.02
        );

        this.el.comboPill.classList.remove('hidden');
        this.el.comboVal.textContent = `×${this.comboCount}`;

        if (isLaneSplit) this.pushFeed(`⚡ INSANE BIKE LANE-SPLIT! (+${pts} pts)`, true);
        else if (this.comboCount >= 5 && this.comboCount % 5 === 0) {
            this.pushFeed(`🔥 ${this.comboCount}x NEAR-MISS STREAK!`, true);
        }
    }

    handleTrafficCollision(car) {
        if (this.invulnTimer > 0) {
            this.sim.smashTraffic(car, car.x - this.playerX);
            return;
        }

        // SUPERCAR NITRO SMASH!!
        if (this.vehicle.type === 'car' && this.nitroActive && car.kind !== 'truck') {
            this.sim.smashTraffic(car, car.x - this.playerX);
            this.smashedRun++;
            this.addScore(250);
            sound.playSmash();
            this.renderer.addShake(11);
            this.renderer.spawnSparks(car.x, car.y, '#f97316', 24, true);
            this.renderer.spawnShockwave(car.x, car.y, 78, '#fde047', 5);
            this.renderer.spawnFloatingText(car.x, car.y - 20, '💥 NITRO SMASH! +250', '#fb923c', 1.2);
            this.pushFeed(`💥 ${this.vehicle.name} NITRO-SMASHED a ${car.kind}! (+250)`, true);
            return;
        }

        // SHIELD ABSORPTION!
        if (this.shields > 0) {
            this.shields--;
            this.invulnTimer = 1.1;
            this.sim.smashTraffic(car, car.x - this.playerX);
            sound.playSmash();
            this.renderer.addShake(12);
            this.renderer.spawnShockwave(this.playerX, PLAYER_Y, 150, '#38bdf8', 7);
            this.renderer.spawnSparks(car.x, car.y, '#38bdf8', 24, true);
            this.renderer.spawnFloatingText(this.playerX, PLAYER_Y - 50, '🛡️ SHIELD SAVED YOU!', '#38bdf8', 1.22);
            this.pushFeed('🛡️ Energy Shield absorbed a fatal crash!');
            return;
        }

        // FATAL CRASH -> GAME OVER
        this.sim.smashTraffic(car, car.x - this.playerX);
        this.triggerGameOver(car);
    }

    handlePickup(pk) {
        if (pk.kind === 'coin') {
            this.coinsRun++;
            this.totalCoinsBanked++;
            this.addScore(50);
            sound.playCoin();
            this.renderer.spawnSparks(pk.x, pk.y, '#fde047', 8);
            this.saveStorage();
        } else if (pk.kind === 'shield') {
            this.shields = Math.min(2, this.shields + 1);
            sound.playPowerUp();
            this.renderer.spawnFloatingText(pk.x, pk.y, '🛡️ +1 SHIELD!', '#38bdf8', 1.1);
            this.pushFeed('🛡️ Picked up Energy Shield!');
        } else if (pk.kind === 'magnet') {
            this.magnetTimer = 9.0;
            sound.playPowerUp();
            this.renderer.spawnFloatingText(pk.x, pk.y, '🧲 COIN MAGNET!', '#f472b6', 1.1);
            this.pushFeed('🧲 Coin Magnet pulling all lanes!');
        } else if (pk.kind === 'nitro') {
            this.nitro = Math.min(100, this.nitro + 50);
            sound.playNitroStart();
            this.renderer.spawnFloatingText(pk.x, pk.y, '⚡ +50% NITRO!', '#00f5d4', 1.1);
        }
    }

    addScore(pts) {
        this.score += pts;
        if (this.score > (this.bestScores[this.mode] || 0)) {
            this.bestScores[this.mode] = this.score;
            if (!this.newRecordHit && this.score > 250) {
                this.newRecordHit = true;
                this.pushFeed('🏆 NEW HIGHWAY RECORD!', true);
            }
            this.saveStorage();
        }
    }

    triggerGameOver(car) {
        this.state = 'gameover';
        this.nitroActive = false;
        this.wheelieActive = false;
        sound.playCrash();
        this.renderer.addShake(18);
        this.renderer.spawnSparks(this.playerX, PLAYER_Y, '#f97316', 45, true);
        this.renderer.spawnShockwave(this.playerX, PLAYER_Y, 150, '#ef4444', 8);

        this.el.goEmoji.textContent = this.newRecordHit ? '🏆' : '💥';
        this.el.goTitle.textContent = car && car.isPolice ? '🚨 BUSTED!' : '💥 WRECKED!';
        this.el.goSub.textContent = `Rode ${this.vehicle.name} at ${this.topSpeedRun} km/h top speed!`;
        this.el.finalScoreVal.textContent = this.score.toLocaleString();
        this.el.finalDistVal.textContent = `${this.distanceKm.toFixed(2)} km`;
        this.el.finalTopSpeedVal.textContent = `${this.topSpeedRun} km/h`;
        this.el.finalNearMissVal.textContent = `${this.nearMissesRun} (max ${this.maxComboRun}x)`;
        this.el.newRecordBanner.classList.toggle('hidden', !this.newRecordHit);
        this.el.goSwapClassBtn.textContent = this.selectedClass === 'car'
            ? '🏍️ Try Superbike Next Run!'
            : '🏎️ Try Supercar Next Run!';

        this.el.gameOverOverlay.classList.remove('hidden');
        this.el.wrongWayPill.classList.add('hidden');
        this.el.wheeliePill.classList.add('hidden');
        this.el.comboPill.classList.add('hidden');
    }

    // =========================================================================
    // UI SYNC, WORLDS & LAYOUT
    // =========================================================================
    syncHUD() {
        this.el.speedValue.innerHTML = `${Math.round(this.speedKmh)} <small>km/h</small>`;
        this.el.scoreValue.textContent = this.score.toLocaleString();
        this.el.bestScoreValue.textContent = (this.bestScores[this.mode] || 0).toLocaleString();
        this.el.distValue.innerHTML = `${this.distanceKm.toFixed(2)} <small>km</small>`;

        this.el.nitroFill.style.width = `${Math.round(this.nitro)}%`;
        this.el.nitroLabel.innerHTML = this.nitroActive
            ? '🔥 HYPER NITRO BOOSTING!!'
            : `🚀 NITRO (${Math.round(this.nitro)}%) — Hold <kbd>Space</kbd>`;
        this.el.shieldIndicator.textContent = `🛡️ ${this.shields}`;
        this.el.coinIndicator.textContent = `🪙 ${this.coinsRun}`;

        this.el.empCount.textContent = this.powers.emp;
        this.el.slowmoCount.textContent = this.powers.slowmo;
        this.el.sqEmp.textContent = this.powers.emp;
        this.el.empBtn.disabled = this.powers.emp <= 0 || this.state !== 'playing';
        this.el.slowmoBtn.disabled = this.powers.slowmo <= 0 || this.state !== 'playing';

        this.el.statNearMiss.textContent = this.nearMissesRun;
        this.el.statMaxCombo.textContent = `${this.maxComboRun}x`;
        this.el.statSmashed.textContent = this.smashedRun;
        this.el.statCoins.textContent = this.totalCoinsBanked.toLocaleString();
    }

    cycleWorld() {
        const idx = WORLD_ORDER.indexOf(this.worldId);
        this.applyWorld(WORLD_ORDER[(idx + 1) % WORLD_ORDER.length], true);
        sound.playCoin();
    }

    applyWorld(id, persist = true) {
        this.worldId = WORLDS[id] ? id : 'tokyo';
        const w = WORLDS[this.worldId];
        document.body.dataset.world = this.worldId;
        this.el.worldTagline.textContent = w.tagline;
        this.el.worldBtnIcon.textContent = w.icon;
        this.el.worldBtnName.textContent = w.name.split(' ')[0];
        if (persist) this.saveStorage();
    }

    applyLayout(layout, persist = true) {
        this.layout = layout === 'shorts' ? 'shorts' : 'studio';
        document.body.dataset.layout = this.layout;
        this.el.shortsToggleBtn.classList.toggle('active', this.layout === 'shorts');
        this.el.shortsBtnLabel.textContent = this.layout === 'shorts' ? '16:9 Studio' : '9:16 Shorts';
        setTimeout(() => this.renderer.resize(), 40);
        if (persist) this.saveStorage();
    }

    toggleMute() {
        this.muted = !this.muted;
        sound.setMuted(this.muted);
        this.updateMuteUI();
        this.saveStorage();
    }

    updateMuteUI() {
        this.el.muteBtn.textContent = this.muted ? '🔇' : '🔊';
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
    }

    clearFeed() { this.el.highlightFeed.innerHTML = ''; }

    pushFeed(msg, isEpic = false) {
        const li = document.createElement('li');
        li.className = isEpic ? 'feed-item epic' : 'feed-item';
        li.textContent = msg;
        this.el.highlightFeed.prepend(li);
        while (this.el.highlightFeed.children.length > 8) this.el.highlightFeed.lastChild.remove();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.turboTrafficGame = new TurboTrafficGame();
});
