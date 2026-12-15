// Mega Ramp Stunt Jump — Full Game Orchestrator, Auto-Director AI, Garage, Powers & Chaos Deck

const MODE_ORDER = ['distance', 'bowling', 'bullseye'];
const STORAGE_KEY = 'mega_ramp_stunt_jump_save_v1';

class MegaRampGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.renderer = new StuntRenderer(this.canvas);
        this.engine = new StuntEngine({
            onLaunch: () => this.onVehicleLaunch(),
            onStunt: (text, isEpic) => this.onStuntEvent(text, isEpic),
            onRunComplete: (stats) => this.onRunComplete(stats)
        });

        // Preferences & persistent records
        this.mode = 'distance';
        this.vehicleId = 'supercar';
        this.worldId = 'sunset';
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.muted = false;

        this.bestDistance = { distance: 0, bowling: 0, bullseye: 0 };
        this.bestScore = 0;
        this.totalStrikes = 0;
        this.totalRings = 0;
        this.totalPins = 0;

        // Tactical power charges
        this.powerCharges = { afterburner: 3, lowg: 2, superramp: 2 };

        // Pause / Stop / Summary state
        this.isPaused = false;
        this.isStopped = false;
        this.isSummaryOpen = false;
        this.bannerTimer = 0;
        this.stuntPillTimer = 0;

        // Input state (separate manual keys/pointer from AI)
        this.manualInput = {
            boostKey: false,
            boostPointer: false,
            backflipKey: false,
            backflipBtn: false,
            frontflipKey: false,
            frontflipBtn: false
        };

        // Full Auto Mode Director (cycles all 6 vehicles, 4 worlds, 3 modes, powers & chaos!)
        this.autoPlay = false;
        this.autoJumpCount = 0;
        this.autoRestartTimer = 0;
        this.autoPowerCooldown = 3.5;
        this.autoChaosCooldown = 5.0;
        this.autoPowerIdx = 0;
        this.autoChaosIdx = 0;
        this.autoFlipDirection = 1;
        this.autoDesiredFlips = 2;

        this.loadStorage();
        this.cacheDOM();
        this.buildGarageUI();
        this.bindEvents();
        this.applyWorld(this.worldId, false);
        this.applyLayout(this.layout, false);
        this.updateMuteUI();
        this.updateAutoPlayUI();
        this.updatePowerUI();
        this.updateModePills();
        this.updateGarageActive();

        // Start immediately with a thrilling mega ramp launch!
        this.startNewJump(this.mode, true);

        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const d = JSON.parse(raw);
            if (d.worldId && WORLDS[d.worldId]) this.worldId = d.worldId;
            if (d.vehicleId && VEHICLES[d.vehicleId]) this.vehicleId = d.vehicleId;
            if (d.mode && MODE_ORDER.includes(d.mode)) this.mode = d.mode;
            if (['studio', 'wide16x9', 'solo', 'shorts'].includes(d.layout)) this.layout = d.layout;
            if (typeof d.muted === 'boolean') {
                this.muted = d.muted;
                soundFX.setMuted(this.muted);
            }
            if (typeof d.autoPlay === 'boolean') this.autoPlay = d.autoPlay;
            if (d.bestDistance) this.bestDistance = { ...this.bestDistance, ...d.bestDistance };
            if (typeof d.bestScore === 'number') this.bestScore = d.bestScore;
            if (typeof d.totalStrikes === 'number') this.totalStrikes = d.totalStrikes;
            if (typeof d.totalRings === 'number') this.totalRings = d.totalRings;
            if (typeof d.totalPins === 'number') this.totalPins = d.totalPins;
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                worldId: this.worldId,
                vehicleId: this.vehicleId,
                mode: this.mode,
                layout: this.layout,
                muted: this.muted,
                autoPlay: this.autoPlay,
                bestDistance: this.bestDistance,
                bestScore: this.bestScore,
                totalStrikes: this.totalStrikes,
                totalRings: this.totalRings,
                totalPins: this.totalPins
            }));
        } catch (e) {
            // ignore quota errors
        }
    }

    cacheDOM() {
        this.el = {
            brandBadge: document.getElementById('brandBadge'),
            themeTagline: document.getElementById('themeTagline'),
            themeBtnIcon: document.getElementById('themeBtnIcon'),
            themeBtnName: document.getElementById('themeBtnName'),
            autoPlayBtn: document.getElementById('autoPlayBtn'),
            autoBtnLabel: document.getElementById('autoBtnLabel'),
            soloAutoBtn: document.getElementById('soloAutoBtn'),
            soloToggleBtn: document.getElementById('soloToggleBtn'),
            soloBtnLabel: document.getElementById('soloBtnLabel'),
            wideToggleBtn: document.getElementById('wideToggleBtn'),
            wideBtnLabel: document.getElementById('wideBtnLabel'),
            shortsToggleBtn: document.getElementById('shortsToggleBtn'),
            shortsBtnLabel: document.getElementById('shortsBtnLabel'),
            muteBtn: document.getElementById('muteBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            pauseBtnIcon: document.getElementById('pauseBtnIcon'),
            pauseBtnLabel: document.getElementById('pauseBtnLabel'),
            stopBtn: document.getElementById('stopBtn'),
            restartTopBtn: document.getElementById('restartTopBtn'),
            fullscreenBtn: document.getElementById('fullscreenBtn'),
            activeVehiclePill: document.getElementById('activeVehiclePill'),
            vehicleGrid: document.getElementById('vehicleGrid'),
            powerAfterburnerBtn: document.getElementById('powerAfterburnerBtn'),
            afterburnerCount: document.getElementById('afterburnerCount'),
            powerLowgBtn: document.getElementById('powerLowgBtn'),
            lowgCount: document.getElementById('lowgCount'),
            powerSuperrampBtn: document.getElementById('powerSuperrampBtn'),
            superrampCount: document.getElementById('superrampCount'),
            sqAfterburner: document.getElementById('sqAfterburner'),
            sqLowg: document.getElementById('sqLowg'),
            sqSuperramp: document.getElementById('sqSuperramp'),
            distanceValue: document.getElementById('distanceValue'),
            bestDistValue: document.getElementById('bestDistValue'),
            scoreValue: document.getElementById('scoreValue'),
            speedValue: document.getElementById('speedValue'),
            flipsValue: document.getElementById('flipsValue'),
            nitroWrap: document.getElementById('nitroWrap'),
            nitroTitle: document.getElementById('nitroTitle'),
            nitroStatus: document.getElementById('nitroStatus'),
            nitroFill: document.getElementById('nitroFill'),
            actionBanner: document.getElementById('actionBanner'),
            actionBannerText: document.getElementById('actionBannerText'),
            canvasFrame: document.getElementById('canvasFrame'),
            stuntPill: document.getElementById('stuntPill'),
            boostBadge: document.getElementById('boostBadge'),
            touchBackflipBtn: document.getElementById('touchBackflipBtn'),
            touchBoostBtn: document.getElementById('touchBoostBtn'),
            touchFrontflipBtn: document.getElementById('touchFrontflipBtn'),
            soloDistVal: document.getElementById('soloDistVal'),
            soloBestVal: document.getElementById('soloBestVal'),
            soloScoreVal: document.getElementById('soloScoreVal'),
            soloPauseBtn: document.getElementById('soloPauseBtn'),
            soloStopBtn: document.getElementById('soloStopBtn'),
            soloRestartBtn: document.getElementById('soloRestartBtn'),
            soloFsBtn: document.getElementById('soloFsBtn'),
            soloExitBtn: document.getElementById('soloExitBtn'),
            soloVehicleBtn: document.getElementById('soloVehicleBtn'),
            soloThemeBtn: document.getElementById('soloThemeBtn'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            pauseOverlayEmoji: document.getElementById('pauseOverlayEmoji'),
            pauseOverlayTitle: document.getElementById('pauseOverlayTitle'),
            pauseOverlaySub: document.getElementById('pauseOverlaySub'),
            resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
            restartOverlayBtn: document.getElementById('restartOverlayBtn'),
            stopOverlayBtn: document.getElementById('stopOverlayBtn'),
            runSummaryOverlay: document.getElementById('runSummaryOverlay'),
            summaryEmoji: document.getElementById('summaryEmoji'),
            summaryTitle: document.getElementById('summaryTitle'),
            summarySubtitle: document.getElementById('summarySubtitle'),
            finalDistVal: document.getElementById('finalDistVal'),
            finalScoreVal: document.getElementById('finalScoreVal'),
            finalBestDistVal: document.getElementById('finalBestDistVal'),
            finalFlipsVal: document.getElementById('finalFlipsVal'),
            newRecordRibbon: document.getElementById('newRecordRibbon'),
            playAgainBtn: document.getElementById('playAgainBtn'),
            comboPeakPill: document.getElementById('comboPeakPill'),
            statBestScore: document.getElementById('statBestScore'),
            statStrikes: document.getElementById('statStrikes'),
            statRings: document.getElementById('statRings'),
            statPins: document.getElementById('statPins'),
            stuntFeed: document.getElementById('stuntFeed')
        };
    }

    buildGarageUI() {
        const grid = this.el.vehicleGrid;
        grid.innerHTML = '';
        VEHICLE_ORDER.forEach((id) => {
            const v = VEHICLES[id];
            const btn = document.createElement('button');
            btn.className = 'vehicle-card-btn';
            btn.dataset.vehicle = id;
            btn.title = `${v.fullName} — ${v.desc}`;
            btn.innerHTML = `
                <span class="veh-icon">${v.emoji}</span>
                <div class="veh-info">
                    <div class="veh-top">
                        <span class="veh-name">${v.name}</span>
                        <span class="veh-tag">${v.tag}</span>
                    </div>
                    <div class="veh-desc">${v.desc}</div>
                </div>
            `;
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.selectVehicle(id);
            });
            grid.appendChild(btn);
        });
    }

    bindEvents() {
        // Canvas pointer: Click / Hold to launch & fire Rocket Afterburner!
        const pressBoost = (e) => {
            if (e.target.closest('button')) return;
            soundFX.unlock();
            BackgroundRuntime.unlock();
            if (this.isPaused || this.isStopped) return;
            if (this.isSummaryOpen) {
                this.startNewJump(this.mode, true);
                return;
            }
            this.manualInput.boostPointer = true;
            this.engine.triggerLaunch();
        };
        const releaseBoost = () => {
            this.manualInput.boostPointer = false;
        };

        this.canvas.addEventListener('pointerdown', pressBoost);
        window.addEventListener('pointerup', releaseBoost);
        window.addEventListener('pointercancel', releaseBoost);

        // On-Canvas Touch / Mouse Flip & Boost buttons
        const bindHoldBtn = (btn, prop) => {
            const start = (e) => {
                e.preventDefault();
                e.stopPropagation();
                soundFX.unlock();
                if (this.isPaused || this.isStopped) return;
                if (this.isSummaryOpen && prop === 'boostPointer') {
                    this.startNewJump(this.mode, true);
                    return;
                }
                this.manualInput[prop] = true;
                btn.classList.add('pressed');
                if (prop === 'boostPointer') this.engine.triggerLaunch();
            };
            const end = () => {
                this.manualInput[prop] = false;
                btn.classList.remove('pressed');
            };
            btn.addEventListener('pointerdown', start);
            btn.addEventListener('pointerup', end);
            btn.addEventListener('pointerleave', end);
            btn.addEventListener('pointercancel', end);
        };
        bindHoldBtn(this.el.touchBackflipBtn, 'backflipBtn');
        bindHoldBtn(this.el.touchBoostBtn, 'boostPointer');
        bindHoldBtn(this.el.touchFrontflipBtn, 'frontflipBtn');

        // Mode switcher pills (Header + Solo Dock)
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startNewJump(btn.dataset.mode, true);
            });
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startNewJump(btn.dataset.soloMode, true);
            });
        });

        // Header & Solo Utility Buttons
        this.el.autoPlayBtn.addEventListener('click', () => this.toggleAutoPlay());
        this.el.soloAutoBtn.addEventListener('click', () => this.toggleAutoPlay());
        this.el.soloToggleBtn.addEventListener('click', () => this.toggleLayout('solo'));
        this.el.soloExitBtn.addEventListener('click', () => this.applyLayout('studio', true));
        this.el.wideToggleBtn.addEventListener('click', () => this.toggleLayout('wide16x9'));
        this.el.shortsToggleBtn.addEventListener('click', () => this.toggleLayout('shorts'));
        document.getElementById('themeCycleBtn').addEventListener('click', () => this.cycleWorld());
        this.el.soloThemeBtn.addEventListener('click', () => this.cycleWorld());
        document.getElementById('sqThemeBtn').addEventListener('click', () => this.cycleWorld());
        this.el.soloVehicleBtn.addEventListener('click', () => this.cycleVehicle());
        document.getElementById('sqVehicleBtn').addEventListener('click', () => this.cycleVehicle());
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());

        // Pause / Resume / Restart / Stop
        this.el.pauseBtn.addEventListener('click', () => this.togglePause());
        this.el.soloPauseBtn.addEventListener('click', () => this.togglePause());
        this.el.resumeOverlayBtn.addEventListener('click', () => this.resumeGame());
        this.el.stopBtn.addEventListener('click', () => this.stopGame());
        this.el.soloStopBtn.addEventListener('click', () => this.stopGame());
        this.el.stopOverlayBtn.addEventListener('click', () => this.stopGame());
        this.el.restartTopBtn.addEventListener('click', () => this.restartGame());
        this.el.soloRestartBtn.addEventListener('click', () => this.restartGame());
        this.el.restartOverlayBtn.addEventListener('click', () => this.restartGame());
        this.el.playAgainBtn.addEventListener('click', () => this.startNewJump(this.mode, true));

        // Fullscreen buttons
        const toggleFS = () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
        };
        this.el.fullscreenBtn.addEventListener('click', toggleFS);
        this.el.soloFsBtn.addEventListener('click', toggleFS);

        // Tactical Powers [Q/W/E] (Sidebar + Solo Dock + Shorts Bar)
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.usePower(btn.dataset.power);
            });
        });

        // Streamer Chaos Deck [1-5]
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.triggerChaosEvent(btn.dataset.chaos);
            });
        });

        // Keyboard Shortcuts
        window.addEventListener('keydown', (e) => {
            if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
            soundFX.unlock();
            BackgroundRuntime.unlock();
            const k = e.key.toLowerCase();

            if (e.code === 'Space') {
                e.preventDefault();
                if (this.isPaused || this.isStopped) {
                    this.resumeGame();
                    return;
                }
                if (this.isSummaryOpen) {
                    this.startNewJump(this.mode, true);
                    return;
                }
                this.manualInput.boostKey = true;
                this.engine.triggerLaunch();
                return;
            }
            if (k === 'a' || e.key === 'ArrowLeft') {
                e.preventDefault();
                this.manualInput.backflipKey = true;
                return;
            }
            if (k === 'd' || e.key === 'ArrowRight') {
                e.preventDefault();
                this.manualInput.frontflipKey = true;
                return;
            }

            if (e.repeat) return;

            if (k === 'q') this.usePower('afterburner');
            else if (k === 'w') this.usePower('lowg');
            else if (k === 'e') this.usePower('superramp');
            else if (k === '1') this.triggerChaosEvent('barrels');
            else if (k === '2') this.triggerChaosEvent('tailwind');
            else if (k === '3') this.triggerChaosEvent('giant');
            else if (k === '4') this.triggerChaosEvent('multirings');
            else if (k === '5') this.triggerChaosEvent('swapride');
            else if (k === 'c') this.cycleVehicle();
            else if (k === 'o') this.toggleAutoPlay();
            else if (k === 'k') this.togglePause();
            else if (k === 'r') this.restartGame();
            else if (e.key === 'Backspace') {
                e.preventDefault();
                this.stopGame();
            } else if (k === 'p') this.toggleLayout('solo');
            else if (k === 'g') this.toggleLayout('wide16x9');
            else if (k === 'v') this.toggleLayout('shorts');
            else if (k === 't') this.cycleWorld();
            else if (k === 'm') this.toggleMute();
            else if (k === 'f') toggleFS();
            else if (e.key === 'Escape' && this.layout === 'solo') this.applyLayout('studio', true);
        });

        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (e.code === 'Space') this.manualInput.boostKey = false;
            if (k === 'a' || e.key === 'ArrowLeft') this.manualInput.backflipKey = false;
            if (k === 'd' || e.key === 'ArrowRight') this.manualInput.frontflipKey = false;
        });

        window.addEventListener('resize', () => this.renderer.resize());
    }

    selectVehicle(vehicleId) {
        if (!VEHICLES[vehicleId]) return;
        this.vehicleId = vehicleId;
        this.engine.switchVehicle(vehicleId);
        this.updateGarageActive();
        this.addFeedItem(`${VEHICLES[vehicleId].emoji} Switched ride to ${VEHICLES[vehicleId].fullName}!`, false);
        this.saveStorage();
    }

    cycleVehicle() {
        const idx = VEHICLE_ORDER.indexOf(this.vehicleId);
        const next = VEHICLE_ORDER[(idx + 1) % VEHICLE_ORDER.length];
        this.selectVehicle(next);
    }

    updateGarageActive() {
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
        this.el.activeVehiclePill.textContent = veh.name;
        this.el.soloVehicleBtn.textContent = `${veh.emoji} ${veh.name}`;
        document.querySelectorAll('.vehicle-card-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.vehicle === this.vehicleId);
        });
    }

    applyWorld(worldId, save = true) {
        const world = WORLDS[worldId] || WORLDS.sunset;
        this.worldId = world.id;
        this.engine.worldId = world.id;
        document.body.setAttribute('data-theme', world.id);
        this.el.brandBadge.textContent = world.emoji;
        this.el.themeTagline.textContent = world.tagline;
        this.el.themeBtnIcon.textContent = world.emoji;
        this.el.themeBtnName.textContent = world.name;
        if (save) this.saveStorage();
    }

    cycleWorld() {
        const idx = WORLD_ORDER.indexOf(this.worldId);
        const next = WORLD_ORDER[(idx + 1) % WORLD_ORDER.length];
        this.applyWorld(next, true);
        soundFX.playSwitch();
        this.addFeedItem(`${WORLDS[next].emoji} Sky World: ${WORLDS[next].fullName}!`, false);
    }

    toggleLayout(targetLayout) {
        const next = this.layout === targetLayout ? 'studio' : targetLayout;
        this.applyLayout(next, true);
    }

    applyLayout(layout, save = true) {
        this.layout = layout;
        document.body.setAttribute('data-layout', layout);
        this.el.soloToggleBtn.classList.toggle('active', layout === 'solo');
        this.el.wideToggleBtn.classList.toggle('active', layout === 'wide16x9');
        this.el.shortsToggleBtn.classList.toggle('active', layout === 'shorts');
        this.el.soloBtnLabel.textContent = layout === 'solo' ? 'Exit Full' : 'Full Game';
        this.el.wideBtnLabel.textContent = layout === 'wide16x9' ? 'Studio' : '16:9 Full';
        this.el.shortsBtnLabel.textContent = layout === 'shorts' ? 'Studio' : '9:16 Shorts';
        setTimeout(() => this.renderer.resize(), 40);
        if (save) this.saveStorage();
    }

    toggleMute() {
        this.muted = !this.muted;
        soundFX.setMuted(this.muted);
        this.updateMuteUI();
        this.saveStorage();
    }

    updateMuteUI() {
        this.el.muteBtn.textContent = this.muted ? '🔇' : '🔊';
    }

    toggleAutoPlay() {
        this.autoPlay = !this.autoPlay;
        this.updateAutoPlayUI();
        if (this.autoPlay) {
            if (this.isPaused || this.isStopped) this.resumeGame();
            if (this.isSummaryOpen) this.startNewJump(this.mode, true);
            this.showBanner('🤖 FULL AUTO STUNT DIRECTOR ON — Cycling Rides, Worlds, Modes & Chaos!', 3.2);
            this.addFeedItem('🤖 Auto Mode Activated — Nonstop Mega Ramp Showcase!', true);
        } else {
            this.showBanner('🎮 Manual Stunt Control Active — Space to Boost, A/D to Flip!', 2.2);
        }
        this.saveStorage();
    }

    updateAutoPlayUI() {
        this.el.autoPlayBtn.classList.toggle('active', this.autoPlay);
        this.el.autoBtnLabel.textContent = this.autoPlay ? 'Auto: ON' : 'Auto Play';
        this.el.soloAutoBtn.classList.toggle('active', this.autoPlay);
        this.el.soloAutoBtn.textContent = this.autoPlay ? '🤖 Auto: ON' : '🤖 Auto: OFF';
    }

    // Pause / Resume / Restart / Stop
    togglePause() {
        if (this.isStopped) {
            this.resumeGame();
            return;
        }
        if (this.isPaused) this.resumeGame();
        else this.pauseGame();
    }

    pauseGame() {
        this.isPaused = true;
        this.isStopped = false;
        this.el.pauseOverlayEmoji.textContent = '⏸️';
        this.el.pauseOverlayTitle.textContent = 'GAME PAUSED';
        this.el.pauseOverlaySub.textContent = 'Engines idling on the sky ramp — resume right where you left off!';
        this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME <kbd>K</kbd>';
        this.el.pauseOverlay.classList.remove('hidden');
        this.updatePauseStopUI();
    }

    stopGame() {
        this.isStopped = true;
        this.isPaused = true;
        if (this.autoPlay) {
            this.autoPlay = false;
            this.updateAutoPlayUI();
        }
        this.el.pauseOverlayEmoji.textContent = '⏹️';
        this.el.pauseOverlayTitle.textContent = 'RUN STOPPED';
        this.el.pauseOverlaySub.textContent = 'Auto Mode & engines halted. Hit Play or Restart to launch again!';
        this.el.resumeOverlayBtn.innerHTML = '🚀 LAUNCH AGAIN <kbd>K</kbd>';
        this.el.pauseOverlay.classList.remove('hidden');
        this.el.runSummaryOverlay.classList.add('hidden');
        this.isSummaryOpen = false;
        this.updatePauseStopUI();
        this.saveStorage();
    }

    resumeGame() {
        const wasStopped = this.isStopped;
        this.isPaused = false;
        this.isStopped = false;
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
        if (wasStopped) {
            this.startNewJump(this.mode, true);
        }
    }

    restartGame() {
        this.isPaused = false;
        this.isStopped = false;
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
        this.startNewJump(this.mode, true);
    }

    updatePauseStopUI() {
        const paused = this.isPaused && !this.isStopped;
        this.el.pauseBtn.classList.toggle('active', paused);
        this.el.pauseBtnIcon.textContent = paused ? '▶️' : '⏸️';
        this.el.pauseBtnLabel.textContent = paused ? 'Resume' : 'Pause';
        this.el.soloPauseBtn.classList.toggle('active', paused);
        this.el.soloPauseBtn.textContent = paused ? '▶️' : '⏸️';
        this.el.stopBtn.classList.toggle('active', this.isStopped);
    }

    updateModePills() {
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.soloMode === this.mode);
        });
    }

    startNewJump(mode = this.mode, autoLaunch = true) {
        this.mode = mode;
        this.isSummaryOpen = false;
        this.el.runSummaryOverlay.classList.add('hidden');
        this.updateModePills();

        // Top up minimum tactical power charges each jump so gameplay stays thrilling!
        this.powerCharges.afterburner = Math.max(2, this.powerCharges.afterburner);
        this.powerCharges.lowg = Math.max(1, this.powerCharges.lowg);
        this.powerCharges.superramp = Math.max(1, this.powerCharges.superramp);
        this.updatePowerUI();

        this.engine.worldId = this.worldId;
        this.engine.setupCourse(this.mode, this.vehicleId, autoLaunch);
        this.autoDesiredFlips = 2 + Math.floor(Math.random() * 2);
        this.autoFlipDirection = Math.random() > 0.35 ? 1 : -1;
        this.autoRestartTimer = 0;

        this.syncHUD();
        this.saveStorage();
    }

    usePower(powerId, fromAuto = false) {
        if (this.isPaused || this.isStopped || this.isSummaryOpen) return false;
        if (!fromAuto && (this.powerCharges[powerId] || 0) <= 0) return false;
        if (!fromAuto) {
            this.powerCharges[powerId]--;
        }
        const ok = this.engine.activatePower(powerId);
        if (ok) {
            const labels = {
                afterburner: '🔥 SUPER AFTERBURNER ENGAGED — FULL ROCKET THRUST!',
                lowg: '🌙 MOON LOW-GRAVITY FLOAT — SOAR PAST 1000m!',
                superramp: '⚡ 2X SUPER RAMP TURBO LAUNCH ACTIVATED!'
            };
            this.showBanner(labels[powerId] || '⚡ POWER ACTIVATED!', 2.6);
            this.addFeedItem(labels[powerId], true);
            this.updatePowerUI();
        }
        return ok;
    }

    updatePowerUI() {
        this.el.afterburnerCount.textContent = this.powerCharges.afterburner;
        this.el.lowgCount.textContent = this.powerCharges.lowg;
        this.el.superrampCount.textContent = this.powerCharges.superramp;
        this.el.sqAfterburner.textContent = this.powerCharges.afterburner;
        this.el.sqLowg.textContent = this.powerCharges.lowg;
        this.el.sqSuperramp.textContent = this.powerCharges.superramp;

        this.el.powerAfterburnerBtn.disabled = this.powerCharges.afterburner <= 0;
        this.el.powerLowgBtn.disabled = this.powerCharges.lowg <= 0;
        this.el.powerSuperrampBtn.disabled = this.powerCharges.superramp <= 0;
    }

    triggerChaosEvent(chaosId) {
        if (this.isPaused || this.isStopped) return;
        const msg = this.engine.triggerChaos(chaosId);
        if (chaosId === 'swapride') {
            this.vehicleId = this.engine.vehicleId;
            this.updateGarageActive();
        }
        if (msg) {
            this.showBanner(`📺 CHAOS LIVE: ${msg}`, 2.8);
            this.addFeedItem(`📺 ${msg}`, true);
        }
    }

    onVehicleLaunch() {
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
        this.showStuntPill(`🚀 ${veh.name.toUpperCase()} LIFTOFF!`, 1.4);
    }

    onStuntEvent(text, isEpic) {
        this.showStuntPill(text, isEpic ? 2.0 : 1.35);
        this.addFeedItem(text, isEpic);
        if (isEpic) {
            // Reward a bonus tactical charge on epic stunts!
            this.powerCharges.afterburner = Math.min(5, this.powerCharges.afterburner + 1);
            this.updatePowerUI();
        }
    }

    onRunComplete(stats) {
        // Update career records
        let newDistRecord = false;
        if (stats.distance > (this.bestDistance[this.mode] || 0)) {
            this.bestDistance[this.mode] = stats.distance;
            newDistRecord = true;
            soundFX.playTrophyFanfare();
        }
        if (stats.score > this.bestScore) {
            this.bestScore = stats.score;
        }
        if (stats.strike) this.totalStrikes++;
        this.totalRings += stats.rings;
        this.totalPins += stats.pins;
        this.saveStorage();

        // Populate Summary Overlay
        this.isSummaryOpen = true;
        const veh = VEHICLES[this.vehicleId] || VEHICLES.supercar;
        this.el.summaryEmoji.textContent = stats.strike ? '🎳' : (stats.bullseyePoints >= 500 ? '🎯' : (newDistRecord ? '🏆' : veh.emoji));
        this.el.summaryTitle.textContent = stats.strike
            ? 'MEGA BOWLING STRIKE!'
            : stats.bullseyePoints >= 500
                ? `${stats.bullseyePoints}PT BULLSEYE!`
                : newDistRecord
                    ? 'NEW DISTANCE RECORD!'
                    : 'MEGA JUMP COMPLETE!';
        this.el.summarySubtitle.textContent = `${veh.fullName} hit ${stats.peakSpeedKmh} km/h & ${stats.rings} flaming rings!`;
        this.el.finalDistVal.textContent = `${stats.distance}m`;
        this.el.finalScoreVal.textContent = stats.score.toLocaleString();
        this.el.finalBestDistVal.textContent = `${this.bestDistance[this.mode]}m`;
        this.el.finalFlipsVal.textContent = `${stats.flips} / ${stats.pins}`;
        this.el.newRecordRibbon.classList.toggle('hidden', !newDistRecord);
        this.el.runSummaryOverlay.classList.remove('hidden');

        this.addFeedItem(
            `🏁 ${veh.emoji} ${stats.distance}m • ${stats.score.toLocaleString()} pts (${stats.flips} flips, ${stats.pins} pins)`,
            newDistRecord || stats.strike || stats.bullseyePoints >= 500
        );

        // If Auto Mode is active, auto-cycle vehicle/world/mode & launch next jump quickly!
        if (this.autoPlay) {
            this.autoRestartTimer = 2.0;
        }
        this.syncHUD();
    }

    showBanner(text, duration = 2.4) {
        this.el.actionBannerText.textContent = text;
        this.el.actionBanner.classList.remove('hidden');
        this.bannerTimer = duration;
    }

    showStuntPill(text, duration = 1.5) {
        this.el.stuntPill.textContent = text;
        this.el.stuntPill.classList.remove('hidden');
        this.stuntPillTimer = duration;
    }

    addFeedItem(text, isEpic = false) {
        const ul = this.el.stuntFeed;
        const li = document.createElement('li');
        li.className = isEpic ? 'feed-item epic' : 'feed-item';
        li.textContent = text;
        ul.insertBefore(li, ul.firstChild);
        while (ul.children.length > 14) {
            ul.removeChild(ul.lastChild);
        }
    }

    _updateAutoDirector(dt) {
        if (!this.autoPlay) return;

        // Auto-relaunch after jump summary, rotating through all 6 vehicles, 4 worlds & 3 modes!
        if (this.isSummaryOpen) {
            this.autoRestartTimer -= dt;
            if (this.autoRestartTimer <= 0) {
                this.autoJumpCount++;

                // Cycle through all 6 vehicles every jump!
                const nextVeh = VEHICLE_ORDER[this.autoJumpCount % VEHICLE_ORDER.length];
                this.vehicleId = nextVeh;
                this.updateGarageActive();

                // Cycle through all 4 Sky Worlds every 2 jumps!
                if (this.autoJumpCount % 2 === 0) {
                    const nextWorld = WORLD_ORDER[(this.autoJumpCount / 2) % WORLD_ORDER.length];
                    this.applyWorld(nextWorld, false);
                }

                // Cycle through all 3 Modes every 3 jumps!
                if (this.autoJumpCount % 3 === 0) {
                    const nextMode = MODE_ORDER[(this.autoJumpCount / 3) % MODE_ORDER.length];
                    this.mode = nextMode;
                }

                this.startNewJump(this.mode, true);
            }
            return;
        }

        const e = this.engine;
        let aiBoost = false;
        let aiBack = false;
        let aiFront = false;

        if (e.phase === 'ready') {
            e.triggerLaunch();
            aiBoost = true;
        } else if (e.phase === 'ramp') {
            aiBoost = e.car.x > 640;
            // Occasionally trigger Super Ramp 2X!
            this.autoPowerCooldown -= dt;
            if (this.autoPowerCooldown <= 0 && !e.mods.superRamp) {
                this.usePower('superramp', true);
                this.autoPowerCooldown = 7.5;
            }
        } else if (e.phase === 'air') {
            // Smart mode-aware Rocket Afterburner control!
            if (this.mode === 'bullseye' && e.targets.length > 0) {
                // Aim for the 1000pt Mega Bullseye target!
                const desiredTarget = e.targets[1] || e.targets[0];
                const g = e.mods.lowG > 0 ? BASE_GRAVITY * 0.44 : BASE_GRAVITY;
                const timeToGround = Math.max(0.1, (e.car.vy + Math.sqrt(Math.max(0, e.car.vy * e.car.vy + 2 * g * e.car.y))) / g);
                const predictedX = e.car.x + e.car.vx * timeToGround;
                aiBoost = predictedX < desiredTarget.x - 45 && e.car.nitro > 4;
            } else if (this.mode === 'bowling') {
                // Boost hard until near pyramid, then smash through!
                aiBoost = e.car.x < 3250 && e.car.nitro > 10;
            } else {
                // Distance mode: fire jets generously for massive 800m–1200m+ flights!
                aiBoost = (e.car.vy < 320 || e.car.x < 4000) && e.car.nitro > 5;
            }

            // Stylish mid-air flips when high enough, then level out for clean landing!
            if (e.car.y > 190 && e.car.flipsCount < this.autoDesiredFlips) {
                if (this.autoFlipDirection > 0) aiBack = true;
                else aiFront = true;
            } else if (e.car.y < 200) {
                // Stabilize upright for a clean landing!
                const norm = ((e.car.angle + Math.PI) % (Math.PI * 2) + (Math.PI * 2)) % (Math.PI * 2) - Math.PI;
                if (norm > 0.22) aiFront = true;
                else if (norm < -0.22) aiBack = true;
            }

            // Auto-trigger Powers & Chaos events to keep the showcase explosive!
            this.autoPowerCooldown -= dt;
            if (this.autoPowerCooldown <= 0) {
                const powerCycle = ['afterburner', 'lowg', 'superramp'];
                this.usePower(powerCycle[this.autoPowerIdx % powerCycle.length], true);
                this.autoPowerIdx++;
                this.autoPowerCooldown = 6.5;
            }

            this.autoChaosCooldown -= dt;
            if (this.autoChaosCooldown <= 0) {
                const chaosCycle = ['multirings', 'tailwind', 'barrels', 'giant', 'swapride'];
                this.triggerChaosEvent(chaosCycle[this.autoChaosIdx % chaosCycle.length]);
                this.autoChaosIdx++;
                this.autoChaosCooldown = 7.2;
            }
        } else if (e.phase === 'landed') {
            aiBoost = this.mode !== 'bullseye' && e.car.nitro > 15;
        }

        this.engine.input.boost = aiBoost || this.manualInput.boostKey || this.manualInput.boostPointer;
        this.engine.input.backflip = aiBack || this.manualInput.backflipKey || this.manualInput.backflipBtn;
        this.engine.input.frontflip = aiFront || this.manualInput.frontflipKey || this.manualInput.frontflipBtn;
    }

    update(dt) {
        if (this.isPaused || this.isStopped) return;

        // Timers for UI banners & pills
        if (this.bannerTimer > 0) {
            this.bannerTimer -= dt;
            if (this.bannerTimer <= 0) this.el.actionBanner.classList.add('hidden');
        }
        if (this.stuntPillTimer > 0) {
            this.stuntPillTimer -= dt;
            if (this.stuntPillTimer <= 0) this.el.stuntPill.classList.add('hidden');
        }

        if (this.autoPlay) {
            this._updateAutoDirector(dt);
        } else {
            this.engine.input.boost = this.manualInput.boostKey || this.manualInput.boostPointer;
            this.engine.input.backflip = this.manualInput.backflipKey || this.manualInput.backflipBtn;
            this.engine.input.frontflip = this.manualInput.frontflipKey || this.manualInput.frontflipBtn;
        }

        this.engine.update(dt);
        this.syncHUD();
    }

    syncHUD() {
        const e = this.engine;
        const bestModeDist = Math.max(this.bestDistance[this.mode] || 0, e.distanceMeters);
        const speedKmh = e.getSpeedKmh();

        this.el.distanceValue.textContent = `${e.distanceMeters}m`;
        this.el.bestDistValue.textContent = `${bestModeDist}m`;
        this.el.scoreValue.textContent = Math.round(e.score).toLocaleString();
        this.el.speedValue.textContent = `${speedKmh} km/h`;
        this.el.flipsValue.textContent = `${e.car.flipsCount}x`;

        // Solo floating HUD
        this.el.soloDistVal.textContent = `${e.distanceMeters}m`;
        this.el.soloBestVal.textContent = `${bestModeDist}m`;
        this.el.soloScoreVal.textContent = Math.round(e.score).toLocaleString();

        // Nitro gauge
        const nitroPct = e.mods.superAfterburner > 0 ? 100 : Math.round(e.car.nitro);
        this.el.nitroFill.style.width = `${nitroPct}%`;
        const isHot = e.car.boosting || e.mods.superAfterburner > 0;
        this.el.nitroWrap.classList.toggle('boosting', isHot);
        this.el.canvasFrame.classList.toggle('boost-glow', isHot);

        if (e.mods.superAfterburner > 0) {
            this.el.nitroTitle.textContent = `🔥 SUPER AFTERBURNER (${e.mods.superAfterburner.toFixed(1)}s)`;
            this.el.nitroStatus.textContent = 'UNLIMITED 2X ROCKET THRUST!';
        } else {
            this.el.nitroTitle.textContent = `🚀 ROCKET AFTERBURNER (${nitroPct}%)`;
            this.el.nitroStatus.textContent = e.phase === 'air'
                ? 'Hold SPACE / Click to Rocket Boost • A/D to Flip!'
                : 'Hitting Flaming Rings & Flips refills Nitro!';
        }

        // Active boost/modifier badge
        const badges = [];
        if (e.mods.superRamp) badges.push('⚡ 2X SUPER RAMP');
        if (e.mods.lowG > 0) badges.push(`🌙 LOW-G ${e.mods.lowG.toFixed(1)}s`);
        if (e.mods.tailwind > 0) badges.push(`🌪️ TAILWIND ${e.mods.tailwind.toFixed(1)}s`);
        if (e.mods.giant > 0) badges.push(`🦖 GIANT ${e.mods.giant.toFixed(1)}s`);
        if (badges.length > 0) {
            this.el.boostBadge.textContent = badges[0];
            this.el.boostBadge.classList.remove('hidden');
        } else {
            this.el.boostBadge.classList.add('hidden');
        }

        // Right panel telemetry
        this.el.comboPeakPill.textContent = `Rings ${e.ringStreak}`;
        this.el.statBestScore.textContent = Math.max(this.bestScore, Math.round(e.score)).toLocaleString();
        this.el.statStrikes.textContent = this.totalStrikes + (e.strikeAwarded && !this.isSummaryOpen ? 1 : 0);
        this.el.statRings.textContent = this.totalRings + (this.isSummaryOpen ? 0 : e.ringsHit);
        this.el.statPins.textContent = this.totalPins + (this.isSummaryOpen ? 0 : e.pinsKnocked);
    }

    renderFrame() {
        this.renderer.render(this.engine);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.megaRampGame = new MegaRampGame();
});
