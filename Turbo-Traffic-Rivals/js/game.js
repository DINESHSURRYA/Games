// Turbo Traffic Rivals — Main Supercar & Superbike Highway Orchestrator

class TurboTrafficGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.sim = new HighwaySimulation();
        this.renderer = new HighwayRenderer(this.canvas);

        // Persistent preferences
        this.worldId = 'tokyo';
        this.mode = 'endless'; // 'endless' | 'twoway' | 'police'
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.muted = false;
        this.selectedClass = 'car'; // 'car' | 'bike'
        this.selectedCarId = 'apex_gt';
        this.selectedBikeId = 'ninja_r1';
        this.bestScores = { endless: 0, twoway: 0, police: 0 };
        this.totalCoinsBanked = 0;

        // Live Race State
        this.state = 'start'; // 'start' | 'playing' | 'gameover'
        this.isPaused = false;
        this.isStopped = false;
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

        // Auto-Play AI State & Full Showcase Auto-Director
        this.autoPlay = false;
        this.autoTargetX = ARENA_W / 2;
        this.autoRestartTimer = 0;
        this.autoNitroLatch = false;
        this.autoSideBiasTimer = 0;
        this.autoSideBias = 1; // alternates left/right side exploration naturally
        this.autoWorldTimer = 18;
        this.autoModeTimer = 42;
        this.autoVehicleTimer = 15;
        this.autoPowerTimer = 12;
        this.autoChaosTimer = 13;
        this.autoVehicleCycle = 0;
        this.autoPowerCycle = 0;
        this.autoChaosCycle = 0;

        this.lastTs = 0;

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();
        this.applyWorld(this.worldId, false);
        this.applyLayout(this.layout, false);
        this.updateAutoPlayUI();
        this.updateMuteUI();
        this.renderGarage();
        this.syncHUD();

        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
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
                if (d.layout === 'studio' || d.layout === 'shorts' || d.layout === 'wide16x9' || d.layout === 'solo') this.layout = d.layout;
                if (typeof d.muted === 'boolean') { this.muted = d.muted; sound.setMuted(this.muted); }
                if (d.selectedClass === 'car' || d.selectedClass === 'bike') this.selectedClass = d.selectedClass;
                if (d.selectedCarId && VEHICLES[d.selectedCarId]) this.selectedCarId = d.selectedCarId;
                if (d.selectedBikeId && VEHICLES[d.selectedBikeId]) this.selectedBikeId = d.selectedBikeId;
                if (d.bestScores) this.bestScores = { ...this.bestScores, ...d.bestScores };
                if (typeof d.autoPlay === 'boolean') this.autoPlay = d.autoPlay;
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
                autoPlay: this.autoPlay,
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
            autoPlayBtn: document.getElementById('autoPlayBtn'),
            autoBtnLabel: document.getElementById('autoBtnLabel'),
            soloAutoBtn: document.getElementById('soloAutoBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            pauseBtnIcon: document.getElementById('pauseBtnIcon'),
            pauseBtnLabel: document.getElementById('pauseBtnLabel'),
            stopBtn: document.getElementById('stopBtn'),
            soloPauseBtn: document.getElementById('soloPauseBtn'),
            soloStopBtn: document.getElementById('soloStopBtn'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            pauseOverlayEmoji: document.getElementById('pauseOverlayEmoji'),
            pauseOverlayTitle: document.getElementById('pauseOverlayTitle'),
            pauseOverlaySub: document.getElementById('pauseOverlaySub'),
            resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
            restartOverlayBtn: document.getElementById('restartOverlayBtn'),
            stopOverlayBtn: document.getElementById('stopOverlayBtn'),
            soloToggleBtn: document.getElementById('soloToggleBtn'),
            soloBtnLabel: document.getElementById('soloBtnLabel'),
            soloExitBtn: document.getElementById('soloExitBtn'),
            soloSpeedVal: document.getElementById('soloSpeedVal'),
            soloScoreVal: document.getElementById('soloScoreVal'),
            soloNitroVal: document.getElementById('soloNitroVal'),
            wideToggleBtn: document.getElementById('wideToggleBtn'),
            wideBtnLabel: document.getElementById('wideBtnLabel'),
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
                document.querySelectorAll('[data-solo-mode]').forEach((p) => p.classList.toggle('active', p.dataset.soloMode === this.mode));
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
        this.el.autoPlayBtn.addEventListener('click', () => this.toggleAutoPlay());
        this.el.soloAutoBtn.addEventListener('click', () => this.toggleAutoPlay());
        this.el.pauseBtn.addEventListener('click', () => { sound.unlock(); this.togglePause(); });
        this.el.soloPauseBtn.addEventListener('click', () => { sound.unlock(); this.togglePause(); });
        this.el.stopBtn.addEventListener('click', () => { sound.unlock(); this.stopGame(); });
        this.el.soloStopBtn.addEventListener('click', () => { sound.unlock(); this.stopGame(); });
        this.el.resumeOverlayBtn.addEventListener('click', () => { sound.unlock(); this.resumeGame(); });
        this.el.restartOverlayBtn.addEventListener('click', () => { sound.unlock(); this.restartGame(); });
        this.el.stopOverlayBtn.addEventListener('click', () => { sound.unlock(); this.stopGame(); });
        this.el.soloToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true));
        this.el.soloExitBtn.addEventListener('click', () => this.applyLayout('studio', true));
        document.getElementById('soloRestartBtn').addEventListener('click', () => { sound.unlock(); this.startRace(); });
        document.getElementById('soloFsBtn').addEventListener('click', () => this.toggleFullscreen());
        document.getElementById('soloSwapBtn').addEventListener('click', () => this.morphSwapLive());
        document.getElementById('soloWorldBtn').addEventListener('click', () => this.cycleWorld());
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                this.mode = btn.dataset.soloMode;
                document.querySelectorAll('.mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.mode === this.mode));
                document.querySelectorAll('[data-solo-mode]').forEach((p) => p.classList.toggle('active', p.dataset.soloMode === this.mode));
                if (this.state === 'playing' || this.state === 'gameover') this.startRace();
                else this.syncHUD();
            });
        });
        this.el.wideToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true));
        this.el.shortsToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts', true));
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
                    if (this.isPaused || this.isStopped) { if (!e.repeat) this.resumeGame(); }
                    else if (this.state !== 'playing') { if (!e.repeat) this.startRace(); }
                    else this.keys.nitro = true;
                    break;
                case 'KeyK': if (!e.repeat) this.togglePause(); break;
                case 'Backspace': e.preventDefault(); if (!e.repeat) this.stopGame(); break;
                case 'KeyX': if (!e.repeat) this.morphSwapLive(); break;
                case 'KeyQ': if (!e.repeat) this.usePower('emp'); break;
                case 'KeyE': if (!e.repeat) this.usePower('slowmo'); break;
                case 'KeyR': if (!e.repeat) this.startRace(); break;
                case 'KeyO': if (!e.repeat) this.toggleAutoPlay(); break;
                case 'KeyP': if (!e.repeat) this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true); break;
                case 'Escape':
                    if (this.isPaused) this.resumeGame();
                    else if (this.layout === 'solo') this.applyLayout('studio', true);
                    break;
                case 'KeyG': if (!e.repeat) this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true); break;
                case 'KeyV': if (!e.repeat) this.cycleLayout(); break;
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

        window.addEventListener('blur', () => {
            // Release held inputs on window switch so keys don't stick, while the race keeps running
            this.keys.left = false;
            this.keys.right = false;
            this.keys.up = false;
            this.keys.down = false;
            this.keys.nitro = false;
            this.pointerActive = false;
            this.pointerSteerX = null;
            this.touchNitro = false;
            this.touchWheelie = false;
        });

        window.addEventListener('resize', () => this.syncViewportGeometry());
        document.addEventListener('fullscreenchange', () => setTimeout(() => this.syncViewportGeometry(), 60));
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
        this.isPaused = false;
        this.isStopped = false;
        this.playerX = this.sim.laneCenter(Math.floor(LANE_COUNT / 2));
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
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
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
        if (this.state !== 'playing' || this.isPaused || this.isStopped) return;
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
        if (this.state !== 'playing' || this.isPaused || this.isStopped) return;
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
    // MAIN GAME LOOP (Background-Safe Dual-Clock)
    // =========================================================================
    renderFrame() {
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
    }

    update(rawDt) {
        if (this.isPaused || this.isStopped) {
            sound.updateEngine(0, false, false, false);
            return;
        }
        if (this.state !== 'playing') {
            // Subtle idle showcase road scroll behind Start/Game Over screen
            this.sim.roadScroll = (this.sim.roadScroll + 160 * rawDt) % 100;
            for (const p of this.sim.props) {
                p.y += 160 * rawDt;
                if (p.y > ARENA_H + 60) p.y -= ARENA_H + 120;
            }
            this.renderer.updateFX(rawDt, { running: false });
            sound.updateEngine(0, false, false, false);

            // Auto-Play automatically launches from Start or rematches with new mode/world/ride after Game Over
            if (this.autoPlay) {
                this.autoRestartTimer -= rawDt;
                if (this.autoRestartTimer <= 0) {
                    if (this.state === 'gameover') {
                        const modes = ['endless', 'twoway', 'police'];
                        const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
                        this.cycleWorld();
                        this.cycleAutoVehicle(false);
                        this.setHighwayModeLive(nextMode, true);
                        this.resetAutoDirectorTimers(false);
                    } else {
                        this.resetAutoDirectorTimers(true);
                        this.startRace();
                    }
                }
            }
            return;
        }

        // Full Showcase Auto-Director (Worlds, Modes, Vehicles, Powers & Chaos)
        if (this.autoPlay) {
            this.stepAutoDirector(rawDt);
        }

        // Bullet Time slows traffic/world dt to 0.45x while keeping steering snappy!
        if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
        if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - rawDt);
        if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - rawDt);

        const simDt = this.slowMoTimer > 0 ? rawDt * 0.45 : rawDt;
        const v = this.vehicle;

        // Auto-Play AI decision (manual inputs always take priority if pressed)
        const manualControl = this.keys.left || this.keys.right || this.keys.up || this.keys.down || this.keys.nitro || this.pointerActive || this.touchNitro || this.touchWheelie;
        let aiDecision = null;
        if (this.autoPlay && !manualControl) {
            aiDecision = this.computeAutoPlay(rawDt, v);
        }

        // 1. Nitro Overdrive & Bike Wheelie
        const wantsNitro = (this.keys.nitro || this.touchNitro || (aiDecision && aiDecision.nitro)) && this.nitro > 4;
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

        const wantsWheelie = v.type === 'bike' && (this.keys.up || this.touchWheelie || (aiDecision && aiDecision.wheelie)) && this.speedKmh > 140;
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
        const aiThrottle = aiDecision && aiDecision.throttle;
        const aiBrake = aiDecision && aiDecision.brake;
        const targetSpeed = this.nitroActive ? v.nitroMax
            : ((this.keys.down || aiBrake) ? 110 : ((this.keys.up || aiThrottle) ? Math.min(v.maxSpeed + 28, cruiseSpeed + 48) : cruiseSpeed));
        this.speedKmh += (targetSpeed - this.speedKmh) * Math.min(1, rawDt * 4.5);
        this.topSpeedRun = Math.max(this.topSpeedRun, Math.round(this.speedKmh));

        // 3. Smooth Steering (Keyboard, Pointer/Touch, or Auto-Play AI)
        let steerInput = 0;
        if (this.keys.left) steerInput -= 1;
        if (this.keys.right) steerInput += 1;

        if (this.pointerActive && this.pointerSteerX !== null) {
            const diff = this.pointerSteerX - this.playerX;
            steerInput = Math.max(-1, Math.min(1, diff / 28));
        } else if (aiDecision) {
            const diff = aiDecision.targetX - this.playerX;
            steerInput = Math.abs(diff) < 3 ? 0 : Math.max(-1, Math.min(1, diff / 24));
        }

        const wideSteerBoost = Math.max(1, (ROAD_W / 348) * 0.72);
        const steerSpeed = v.handling * wideSteerBoost * (this.wheelieActive ? 0.85 : 1.0);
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
        this.autoRestartTimer = 2.2;
    }

    // =========================================================================
    // PAUSE / RESUME / RESTART / STOP SESSION CONTROLS
    // =========================================================================
    pauseGame() {
        if (this.state !== 'playing' || this.isPaused || this.isStopped) return;
        this.isPaused = true;
        this.keys.left = this.keys.right = this.keys.up = this.keys.down = this.keys.nitro = false;
        this.pointerActive = false;
        this.touchNitro = false;
        this.touchWheelie = false;
        sound.updateEngine(0, false, false, false);
        this.updatePauseStopUI();
        this.pushFeed('⏸️ Race Paused.');
    }

    resumeGame() {
        if (this.isStopped || this.state !== 'playing') {
            this.startRace();
            return;
        }
        if (!this.isPaused) return;
        this.isPaused = false;
        this.updatePauseStopUI();
        this.pushFeed('▶️ Race Resumed!');
    }

    togglePause() {
        if (this.isStopped || this.state === 'start') {
            this.resumeGame();
            return;
        }
        if (this.state === 'gameover') return;
        if (this.isPaused) this.resumeGame();
        else this.pauseGame();
    }

    restartGame() {
        this.startRace();
    }

    stopGame() {
        if (this.autoPlay) {
            this.toggleAutoPlay(false);
        }
        this.isPaused = false;
        this.isStopped = true;
        this.state = 'start';
        this.nitroActive = false;
        this.wheelieActive = false;
        this.keys.left = this.keys.right = this.keys.up = this.keys.down = this.keys.nitro = false;
        this.pointerActive = false;
        this.touchNitro = false;
        this.touchWheelie = false;
        sound.updateEngine(0, false, false, false);
        this.sim.reset();
        this.renderer.clearFX();
        this.el.startOverlay.classList.add('hidden');
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.comboPill.classList.add('hidden');
        this.el.wrongWayPill.classList.add('hidden');
        this.el.wheeliePill.classList.add('hidden');
        this.el.canvasFrame.classList.remove('nitro-glow', 'police-glow');
        this.updatePauseStopUI();
        this.pushFeed('⏹️ Race Stopped — click Play or Restart anytime.');
    }

    updatePauseStopUI() {
        const frozen = this.isPaused || this.isStopped;
        if (this.el.pauseBtn) {
            this.el.pauseBtn.classList.toggle('active', frozen);
            this.el.pauseBtnIcon.textContent = frozen ? '▶️' : '⏸️';
            this.el.pauseBtnLabel.textContent = this.isStopped ? 'Play' : (this.isPaused ? 'Resume' : 'Pause');
        }
        if (this.el.soloPauseBtn) {
            this.el.soloPauseBtn.classList.toggle('active', frozen);
            this.el.soloPauseBtn.textContent = frozen ? '▶️' : '⏸️';
            this.el.soloPauseBtn.title = this.isStopped ? 'Start New Race [K]' : (this.isPaused ? 'Resume [K]' : 'Pause [K]');
        }
        if (this.el.stopBtn) {
            this.el.stopBtn.classList.toggle('active', this.isStopped);
        }
        if (this.el.pauseOverlay) {
            this.el.pauseOverlay.classList.toggle('hidden', !frozen);
            if (this.isStopped) {
                this.el.pauseOverlayEmoji.textContent = '⏹️';
                this.el.pauseOverlayTitle.textContent = 'RACE STOPPED';
                this.el.pauseOverlaySub.textContent = 'Highway run and Auto Mode stopped cleanly.';
                this.el.resumeOverlayBtn.innerHTML = '▶️ START NEW RACE <kbd>Space</kbd>';
                this.el.stopOverlayBtn.style.display = 'none';
            } else if (this.isPaused) {
                this.el.pauseOverlayEmoji.textContent = '⏸️';
                this.el.pauseOverlayTitle.textContent = 'RACE PAUSED';
                this.el.pauseOverlaySub.textContent = 'Engine idling — hit Resume to get back on the highway!';
                this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME RACE <kbd>K</kbd>';
                this.el.stopOverlayBtn.style.display = '';
            }
        }
    }

    // =========================================================================
    // AUTO-PLAY AI (Full Showcase Director: Worlds, Modes, Rides, Powers & Chaos!)
    // =========================================================================
    resetAutoDirectorTimers(quickStart = false) {
        this.autoWorldTimer = quickStart ? 11 : 20 + Math.random() * 8;
        this.autoModeTimer = quickStart ? 30 : 42 + Math.random() * 12;
        this.autoVehicleTimer = quickStart ? 9 : 16 + Math.random() * 6;
        this.autoPowerTimer = quickStart ? 7 : 13 + Math.random() * 6;
        this.autoChaosTimer = quickStart ? 10 : 15 + Math.random() * 7;
    }

    setHighwayModeLive(newMode, restartRun = false) {
        this.mode = newMode;
        document.querySelectorAll('.mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.mode === this.mode));
        document.querySelectorAll('[data-solo-mode]').forEach((p) => p.classList.toggle('active', p.dataset.soloMode === this.mode));
        this.el.canvasFrame.classList.toggle('police-glow', this.mode === 'police');
        if (restartRun) {
            this.startRace();
            return;
        }
        const modeLabels = {
            endless: '🏁 HIGHWAY MODE!',
            twoway: '⚠️ TWO-WAY 2X MODE!',
            police: '🚨 POLICE CHASE MODE!'
        };
        this.renderer.spawnFloatingText(ARENA_W / 2, 165, modeLabels[this.mode] || this.mode.toUpperCase(), '#facc15', 1.2);
        this.pushFeed(`🤖 Auto Mode → ${modeLabels[this.mode] || this.mode}`, true);
        if (this.mode === 'police') {
            sound.playSirenBlip();
            this.sim.spawnTrafficVehicle(this.mode, this.speedKmh, 'police');
        }
        this.syncHUD();
    }

    cycleAutoVehicle(withFX = true) {
        // Alternates Supercar ↔ Superbike while rotating through all 6 rides in the garage!
        const roster = [
            { cls: 'car', id: 'apex_gt' },
            { cls: 'bike', id: 'ninja_r1' },
            { cls: 'car', id: 'cyber_lambo' },
            { cls: 'bike', id: 'ducati_pulse' },
            { cls: 'car', id: 'titan_muscle' },
            { cls: 'bike', id: 'phantom_tron' }
        ];
        const next = roster[this.autoVehicleCycle % roster.length];
        this.autoVehicleCycle++;
        this.selectedClass = next.cls;
        if (next.cls === 'car') this.selectedCarId = next.id;
        else this.selectedBikeId = next.id;
        this.el.startCarBtn.classList.toggle('active', this.selectedClass === 'car');
        this.el.startBikeBtn.classList.toggle('active', this.selectedClass === 'bike');
        this.renderGarage();
        this.saveStorage();
        if (withFX && this.state === 'playing') {
            this.onMorphFX();
        }
    }

    stepAutoDirector(dt) {
        // 1. Auto-cycle Highway World (Tokyo -> Miami -> Canyon -> Alpine)
        this.autoWorldTimer -= dt;
        if (this.autoWorldTimer <= 0) {
            this.autoWorldTimer = 20 + Math.random() * 8;
            this.cycleWorld();
            const w = WORLDS[this.worldId];
            this.renderer.spawnFloatingText(ARENA_W / 2, 145, `${w.icon} WORLD: ${w.name.toUpperCase()}`, '#38bdf8', 1.15);
            this.pushFeed(`🤖 Auto World → ${w.icon} ${w.name}!`);
        }

        // 2. Auto-cycle Vehicles & Car ↔ Bike Morph across all 6 rides
        this.autoVehicleTimer -= dt;
        if (this.autoVehicleTimer <= 0) {
            this.autoVehicleTimer = 16 + Math.random() * 6;
            this.cycleAutoVehicle(true);
        }

        // 3. Auto-trigger Tactical Powers (EMP Shockwave & Bullet Time Slow-Mo)
        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0) {
            this.autoPowerTimer = 13 + Math.random() * 6;
            const order = ['emp', 'slowmo'];
            let fired = false;
            for (let i = 0; i < order.length; i++) {
                const p = order[(this.autoPowerCycle + i) % order.length];
                if ((this.powers[p] || 0) <= 0) continue;
                if (p === 'slowmo' && this.slowMoTimer > 0) continue;
                if (p === 'emp') {
                    const hasNearTraffic = this.sim.traffic.some((t) => !t.smashed && Math.hypot(t.x - this.playerX, t.y - PLAYER_Y) < 285);
                    if (!hasNearTraffic) continue;
                }
                this.autoPowerCycle = (this.autoPowerCycle + i + 1) % order.length;
                this.usePower(p);
                fired = true;
                break;
            }
            if (!fired && this.powers.emp <= 0 && this.powers.slowmo <= 0) {
                this.powers.emp = 1;
                this.powers.slowmo = 1;
                this.syncHUD();
            }
        }

        // 4. Auto-trigger Streamer Chaos Deck (Coins, Nitro, Police, Trucks, Morph)
        this.autoChaosTimer -= dt;
        if (this.autoChaosTimer <= 0) {
            this.autoChaosTimer = 15 + Math.random() * 7;
            const chaosList = ['coins', 'nitro', 'police', 'trucks', 'morph'];
            const pick = chaosList[this.autoChaosCycle % chaosList.length];
            this.autoChaosCycle++;
            this.triggerChaos(pick);
        }

        // 5. Auto-switch Highway Mode live (Highway -> Two-Way 2X -> Police Chase)
        this.autoModeTimer -= dt;
        if (this.autoModeTimer <= 0) {
            this.autoModeTimer = 42 + Math.random() * 12;
            const modes = ['endless', 'twoway', 'police'];
            const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
            this.setHighwayModeLive(nextMode, false);
        }
    }

    toggleAutoPlay(forceState) {
        this.autoPlay = typeof forceState === 'boolean' ? forceState : !this.autoPlay;
        this.autoRestartTimer = 0.45;
        this.autoNitroLatch = false;
        this.updateAutoPlayUI();
        this.saveStorage();
        if (this.autoPlay) {
            this.resetAutoDirectorTimers(true);
            this.pushFeed('🤖 AUTO MODE ON — Auto-cycling worlds, modes, cars/bikes, powers & chaos!', true);
            if (this.isStopped || this.state !== 'playing') this.startRace();
            else if (this.isPaused) this.resumeGame();
            else this.renderer.spawnFloatingText(ARENA_W / 2, 165, '🤖 FULL AUTO MODE ON!', '#00f5d4', 1.15);
        } else {
            this.pushFeed('🎮 Manual Control Restored!');
        }
    }

    updateAutoPlayUI() {
        if (this.el.autoPlayBtn) {
            this.el.autoPlayBtn.classList.toggle('active', this.autoPlay);
            this.el.autoBtnLabel.textContent = this.autoPlay ? 'Auto: ON' : 'Auto Play';
        }
        if (this.el.soloAutoBtn) {
            this.el.soloAutoBtn.classList.toggle('active', this.autoPlay);
            this.el.soloAutoBtn.textContent = this.autoPlay ? '🤖 Auto: ON' : '🤖 Auto: OFF';
        }
    }

    computeAutoPlay(dt, v) {
        this.autoSideBiasTimer -= dt;
        if (this.autoSideBiasTimer <= 0) {
            this.autoSideBiasTimer = 3.0 + Math.random() * 2.5;
            this.autoSideBias = -this.autoSideBias; // smoothly explore both left & right sides
        }

        const curLane = Math.max(0, Math.min(LANE_COUNT - 1, Math.floor((this.playerX - ROAD_LEFT) / LANE_W)));
        const safeMarginX = (v.hitW / 2) + 12;
        const canNitroSmash = v.type === 'car' && this.nitroActive;

        const scoreLaneX = (candX, laneIdx) => {
            let score = 0;
            let nearestAhead = 999;
            let blockedImmediate = false;

            for (const t of this.sim.traffic) {
                if (t.smashed) continue;
                const dx = Math.abs(t.x - candX);
                const overlapX = dx < (t.w / 2 + safeMarginX);
                if (!overlapX) continue;

                const distAhead = PLAYER_Y - t.y; // > 0 means traffic is ahead
                const lookAhead = t.oncoming ? 470 : 350;
                const smashable = canNitroSmash && t.kind !== 'truck';

                if (distAhead > -95 && distAhead < lookAhead) {
                    if (smashable) {
                        score += 65; // Cars love Nitro-Smashing traffic!
                        continue;
                    }
                    nearestAhead = Math.min(nearestAhead, distAhead);
                    if (distAhead < 115 && distAhead > -85) {
                        score -= 9000;
                        blockedImmediate = true;
                    } else {
                        const urgency = 1 - Math.max(0, distAhead) / lookAhead;
                        score -= (t.oncoming ? 2600 : 1800) * urgency * urgency;
                    }
                }
            }

            // Penalize crossing through a car sitting beside us on the way from playerX to candX
            if (Math.abs(candX - this.playerX) > LANE_W * 0.45) {
                const minPath = Math.min(this.playerX, candX);
                const maxPath = Math.max(this.playerX, candX);
                for (const t of this.sim.traffic) {
                    if (t.smashed) continue;
                    if (t.x > minPath - 18 && t.x < maxPath + 18 && t.y > PLAYER_Y - 125 && t.y < PLAYER_Y + 95) {
                        if (!(canNitroSmash && t.kind !== 'truck')) {
                            score -= 5500;
                        }
                    }
                }
            }

            // Reward collecting nearby coins & power-ups in safe lanes
            for (const pk of this.sim.pickups) {
                if (pk.collected) continue;
                if (pk.y > 140 && pk.y < PLAYER_Y + 20 && Math.abs(pk.x - candX) < LANE_W * 0.55) {
                    score += pk.kind === 'coin' ? 55 : 140;
                }
            }

            // Two-Way 2X wrong-way risk/reward on left side when clear
            if (this.mode === 'twoway' && laneIdx < LANE_COUNT / 2 && nearestAhead > 280) {
                score += 48;
            }

            // Natural left/right side weaving & gentle hysteresis so steering stays silky smooth
            const sideNorm = (laneIdx / Math.max(1, LANE_COUNT - 1)) * 2 - 1;
            score += sideNorm * this.autoSideBias * 18;
            score -= Math.abs(candX - this.playerX) * 0.14;
            if (laneIdx === curLane && !blockedImmediate) score += 26;

            return { score, nearestAhead, blockedImmediate };
        };

        let bestX = this.sim.laneCenter(curLane);
        let bestEval = { score: -Infinity, nearestAhead: 0, blockedImmediate: true };

        for (let l = 0; l < LANE_COUNT; l++) {
            const cx = this.sim.laneCenter(l);
            const ev = scoreLaneX(cx, l);
            if (ev.score > bestEval.score) {
                bestEval = ev;
                bestX = cx;
            }
        }

        // Emergency Tactical Power Save when boxed in!
        if (bestEval.blockedImmediate && this.invulnTimer <= 0) {
            if (this.powers.emp > 0) this.usePower('emp');
            else if (this.powers.slowmo > 0 && this.slowMoTimer <= 0) this.usePower('slowmo');
        }

        // Nitro Overdrive hysteresis
        if (this.nitro >= 72 && bestEval.nearestAhead > 190) this.autoNitroLatch = true;
        else if (this.nitro <= 15 || (bestEval.nearestAhead < 140 && v.type === 'bike')) this.autoNitroLatch = false;

        const clearAhead = bestEval.nearestAhead > 230;
        return {
            targetX: bestX,
            nitro: this.autoNitroLatch,
            wheelie: v.type === 'bike' && clearAhead && this.speedKmh > 165,
            throttle: clearAhead && !bestEval.blockedImmediate,
            brake: bestEval.blockedImmediate && !this.autoNitroLatch
        };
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
        if (this.el.soloSpeedVal) {
            this.el.soloSpeedVal.textContent = `${Math.round(this.speedKmh)} km/h`;
            this.el.soloScoreVal.textContent = this.score.toLocaleString();
            this.el.soloNitroVal.textContent = `🚀 ${Math.round(this.nitro)}%`;
        }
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

    syncViewportGeometry() {
        const prevLeft = ROAD_LEFT;
        const prevRoadW = ROAD_W;
        const targetW = this.layout === 'solo'
            ? Math.max(440, Math.round(ARENA_H * (window.innerWidth / Math.max(1, window.innerHeight))))
            : 440;
        setHighwayViewport(targetW);

        if (prevRoadW > 0 && ROAD_W !== prevRoadW) {
            const normPlayer = (this.playerX - prevLeft) / prevRoadW;
            this.playerX = ROAD_LEFT + Math.max(0.05, Math.min(0.95, normPlayer)) * ROAD_W;
            for (const t of this.sim.traffic) {
                t.lane = Math.min(LANE_COUNT - 1, Math.max(0, t.lane));
                t.targetLane = Math.min(LANE_COUNT - 1, Math.max(0, t.targetLane));
                const normX = (t.x - prevLeft) / prevRoadW;
                t.x = ROAD_LEFT + Math.max(0.05, Math.min(0.95, normX)) * ROAD_W;
            }
            for (const pk of this.sim.pickups) {
                const normX = (pk.x - prevLeft) / prevRoadW;
                pk.x = ROAD_LEFT + Math.max(0.05, Math.min(0.95, normX)) * ROAD_W;
            }
            for (const fl of this.renderer.snowflakes) {
                fl.x = Math.random() * ARENA_W;
            }
        }
        this.renderer.resize();
    }

    cycleLayout() {
        const order = ['studio', 'wide16x9', 'solo', 'shorts'];
        const next = order[(order.indexOf(this.layout) + 1) % order.length];
        this.applyLayout(next, true);
    }

    applyLayout(layout, persist = true) {
        this.layout = (layout === 'shorts' || layout === 'wide16x9' || layout === 'solo') ? layout : 'studio';
        document.body.dataset.layout = this.layout;
        this.el.soloToggleBtn.classList.toggle('active', this.layout === 'solo');
        this.el.soloBtnLabel.textContent = this.layout === 'solo' ? 'Studio' : 'Full Game';
        document.querySelectorAll('[data-solo-mode]').forEach((p) => p.classList.toggle('active', p.dataset.soloMode === this.mode));
        this.el.wideToggleBtn.classList.toggle('active', this.layout === 'wide16x9');
        this.el.wideBtnLabel.textContent = this.layout === 'wide16x9' ? 'Studio' : '16:9 Full';
        this.el.shortsToggleBtn.classList.toggle('active', this.layout === 'shorts');
        this.el.shortsBtnLabel.textContent = this.layout === 'shorts' ? 'Studio' : '9:16 Shorts';
        this.syncViewportGeometry();
        setTimeout(() => this.syncViewportGeometry(), 50);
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
