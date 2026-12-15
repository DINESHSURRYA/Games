// Mega Merge Drop — Core Game State, Combo Engine, Power-Ups & Streamer Chaos Deck

class MegaMergeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.holdCanvas = document.getElementById('holdPreviewCanvas');
        this.nextCanvas = document.getElementById('nextPreviewCanvas');

        this.physics = new MergePhysics();
        this.renderer = new MergeRenderer(this.canvas);

        // Preferences & persistent stats
        this.themeId = 'fruits';
        this.mode = 'classic'; // 'classic' | 'blitz' | 'chaos'
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.muted = false;
        this.bestScores = { classic: 0, blitz: 0, chaos: 0 };
        this.highestTierEver = 0;

        // Run state
        this.score = 0;
        this.aimX = ARENA_W / 2;
        this.keysHeld = { left: false, right: false };
        this.currentTier = 0;
        this.currentIsMystery = false;
        this.nextTier = 1;
        this.holdTier = null;
        this.holdUsedThisTurn = false;
        this.dropCooldown = 0;
        this.isGameOver = false;
        this.isPaused = false;
        this.isStopped = false;
        this.newRecordHit = false;

        // Combo & Fever state
        this.comboCount = 0;
        this.comboTimer = 0;
        this.maxComboRun = 1;
        this.feverCharge = 0; // 0..100
        this.feverTimer = 0;  // seconds remaining
        this.feversTriggered = 0;

        // Run telemetry
        this.mergesCount = 0;
        this.dropsCount = 0;
        this.crownsCreated = 0;
        this.highestTierRun = 0;
        this.unlockedTiersRun = new Set([0]);

        // Power-ups & targeting
        this.powerCharges = { shake: 2, laser: 2, evolve: 1 };
        this.armedPower = null; // null | 'laser' | 'evolve'
        this.hoveredOrb = null;

        // Danger Line & Blitz & Chaos timers
        this.dangerTimer = 0;
        this.dangerMax = 3.5;
        this.lastDangerTickSec = -1;
        this.blitzTimeLeft = 120;
        this.chaosAutoTimer = 25;
        this.modifiers = { zeroG: false, magnet: false, rapid: false, fever: false };
        this.modifierTimers = { zeroG: 0, magnet: 0, rapid: 0 };
        this.activeChaosLabel = '';

        // Fixed timestep + hitstop
        this.lastTime = 0;
        this.accumulator = 0;
        this.hitstopTimer = 0;

        // Auto-Play AI State & Full Showcase Auto-Director
        this.autoPlay = false;
        this.autoTargetX = ARENA_W / 2;
        this.autoHasTarget = false;
        this.autoDelayTimer = 0.25;
        this.autoRestartTimer = 0;
        this.autoThemeTimer = 18;
        this.autoModeTimer = 75;
        this.autoPowerTimer = 11;
        this.autoChaosTimer = 14;
        this.autoPowerCycle = 0;
        this.autoChaosCycle = 0;

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();
        this.applyTheme(this.themeId, false);
        this.applyLayout(this.layout, false);
        this.updateAutoPlayUI();
        this.updateMuteUI();
        this.startNewRun(this.mode);

        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('mega_merge_drop_save_v1');
            if (raw) {
                const data = JSON.parse(raw);
                if (data.themeId && THEMES[data.themeId]) this.themeId = data.themeId;
                if (data.layout === 'studio' || data.layout === 'shorts' || data.layout === 'wide16x9' || data.layout === 'solo') this.layout = data.layout;
                if (typeof data.muted === 'boolean') {
                    this.muted = data.muted;
                    soundFX.setMuted(this.muted);
                }
                if (data.bestScores) this.bestScores = { ...this.bestScores, ...data.bestScores };
                if (typeof data.autoPlay === 'boolean') this.autoPlay = data.autoPlay;
                if (typeof data.highestTierEver === 'number') this.highestTierEver = data.highestTierEver;
            }
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem('mega_merge_drop_save_v1', JSON.stringify({
                themeId: this.themeId,
                layout: this.layout,
                muted: this.muted,
                bestScores: this.bestScores,
                autoPlay: this.autoPlay,
                highestTierEver: this.highestTierEver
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
            soloScoreVal: document.getElementById('soloScoreVal'),
            soloBestVal: document.getElementById('soloBestVal'),
            wideToggleBtn: document.getElementById('wideToggleBtn'),
            wideBtnLabel: document.getElementById('wideBtnLabel'),
            shortsToggleBtn: document.getElementById('shortsToggleBtn'),
            shortsBtnLabel: document.getElementById('shortsBtnLabel'),
            muteBtn: document.getElementById('muteBtn'),
            scoreValue: document.getElementById('scoreValue'),
            bestScoreValue: document.getElementById('bestScoreValue'),
            timerHudBox: document.getElementById('timerHudBox'),
            blitzTimerValue: document.getElementById('blitzTimerValue'),
            holdPocketBtn: document.getElementById('holdPocketBtn'),
            feverWrap: document.getElementById('feverWrap'),
            feverTitle: document.getElementById('feverTitle'),
            feverStatus: document.getElementById('feverStatus'),
            feverFill: document.getElementById('feverFill'),
            feverBadge: document.getElementById('feverBadge'),
            actionBanner: document.getElementById('actionBanner'),
            actionBannerText: document.getElementById('actionBannerText'),
            canvasFrame: document.getElementById('canvasFrame'),
            dangerPill: document.getElementById('dangerPill'),
            dangerCountdown: document.getElementById('dangerCountdown'),
            evolutionGrid: document.getElementById('evolutionGrid'),
            unlockedTierPill: document.getElementById('unlockedTierPill'),
            shakeCount: document.getElementById('shakeCount'),
            laserCount: document.getElementById('laserCount'),
            evolveCount: document.getElementById('evolveCount'),
            sqShake: document.getElementById('sqShake'),
            sqLaser: document.getElementById('sqLaser'),
            sqEvolve: document.getElementById('sqEvolve'),
            powerShakeBtn: document.getElementById('powerShakeBtn'),
            powerLaserBtn: document.getElementById('powerLaserBtn'),
            powerEvolveBtn: document.getElementById('powerEvolveBtn'),
            statMerges: document.getElementById('statMerges'),
            statDrops: document.getElementById('statDrops'),
            statFevers: document.getElementById('statFevers'),
            statCrowns: document.getElementById('statCrowns'),
            comboPeakPill: document.getElementById('comboPeakPill'),
            highlightFeed: document.getElementById('highlightFeed'),
            chaosAutoWrap: document.getElementById('chaosAutoWrap'),
            chaosAutoLabel: document.getElementById('chaosAutoLabel'),
            chaosAutoFill: document.getElementById('chaosAutoFill'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            gameOverEmoji: document.getElementById('gameOverEmoji'),
            gameOverTitle: document.getElementById('gameOverTitle'),
            gameOverSubtitle: document.getElementById('gameOverSubtitle'),
            finalScoreVal: document.getElementById('finalScoreVal'),
            finalBestVal: document.getElementById('finalBestVal'),
            finalComboVal: document.getElementById('finalComboVal'),
            finalTierVal: document.getElementById('finalTierVal'),
            newRecordRibbon: document.getElementById('newRecordRibbon')
        };
    }

    bindEvents() {
        // Pointer / Mouse / Touch aiming & dropping on canvas
        const getCanvasCoords = (clientX, clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            return {
                x: ((clientX - rect.left) / rect.width) * ARENA_W,
                y: ((clientY - rect.top) / rect.height) * ARENA_H
            };
        };

        this.canvas.addEventListener('pointermove', (e) => {
            const pt = getCanvasCoords(e.clientX, e.clientY);
            this.aimX = pt.x;
            if (this.armedPower) {
                this.hoveredOrb = this.physics.findOrbAt(pt.x, pt.y);
            }
        });

        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            soundFX.unlock();
            const pt = getCanvasCoords(e.clientX, e.clientY);
            this.aimX = pt.x;

            if (this.isGameOver || this.isPaused || this.isStopped) return;

            if (this.armedPower) {
                const target = this.physics.findOrbAt(pt.x, pt.y);
                if (target) {
                    this.executeTargetedPower(this.armedPower, target);
                }
                return;
            }
            this.tryDrop();
        });

        // Mode switcher pills
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startNewRun(btn.dataset.mode);
            });
        });

        // Theme cycle buttons
        document.getElementById('themeCycleBtn').addEventListener('click', () => this.cycleTheme());
        document.getElementById('sqThemeBtn').addEventListener('click', () => this.cycleTheme());

        // Auto-Play, Pause/Resume, Stop, Game Only, 16:9 Full & 9:16 Shorts toggles
        this.el.autoPlayBtn.addEventListener('click', () => this.toggleAutoPlay());
        this.el.soloAutoBtn.addEventListener('click', () => this.toggleAutoPlay());
        this.el.pauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.soloPauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.stopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.soloStopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.resumeOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.resumeGame(); });
        this.el.restartOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        this.el.stopOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.soloToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true);
        });
        this.el.soloExitBtn.addEventListener('click', () => {
            this.applyLayout('studio', true);
        });
        document.getElementById('soloRestartBtn').addEventListener('click', () => this.startNewRun(this.mode));
        document.getElementById('soloFsBtn').addEventListener('click', () => this.toggleFullscreen());
        document.getElementById('soloHoldBtn').addEventListener('click', () => this.swapHold());
        document.getElementById('soloThemeBtn').addEventListener('click', () => this.cycleTheme());
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startNewRun(btn.dataset.soloMode);
            });
        });
        this.el.wideToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true);
        });
        this.el.shortsToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts', true);
        });

        // Mute / Restart / Fullscreen
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        document.getElementById('restartTopBtn').addEventListener('click', () => this.startNewRun(this.mode));
        document.getElementById('playAgainBtn').addEventListener('click', () => this.startNewRun(this.mode));
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());

        // Hold pocket
        this.el.holdPocketBtn.addEventListener('click', () => this.swapHold());

        // Power-up buttons (both sidebar & Shorts quick bar)
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.triggerPowerButton(btn.dataset.power);
            });
        });

        // Streamer Chaos Deck buttons
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.triggerChaosEvent(btn.dataset.chaos);
            });
        });

        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            if (e.repeat && !['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return;
            soundFX.unlock();

            switch (e.code) {
                case 'ArrowLeft':
                case 'KeyA':
                    this.keysHeld.left = true;
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    this.keysHeld.right = true;
                    break;
                case 'Space':
                case 'Enter':
                    e.preventDefault();
                    if (this.isPaused || this.isStopped) this.resumeGame();
                    else if (this.isGameOver) this.startNewRun(this.mode);
                    else if (!this.armedPower) this.tryDrop();
                    break;
                case 'KeyK':
                    this.togglePause();
                    break;
                case 'Backspace':
                    e.preventDefault();
                    this.stopGame();
                    break;
                case 'KeyC':
                    this.swapHold();
                    break;
                case 'KeyQ':
                    this.triggerPowerButton('shake');
                    break;
                case 'KeyE':
                    if (this.armedPower === 'laser') this.autoExecutePower('laser');
                    else this.triggerPowerButton('laser');
                    break;
                case 'KeyW':
                    if (this.armedPower === 'evolve') this.autoExecutePower('evolve');
                    else this.triggerPowerButton('evolve');
                    break;
                case 'Escape':
                    if (this.armedPower) this.cancelArmedPower();
                    else if (this.isPaused) this.resumeGame();
                    else if (this.layout === 'solo') this.applyLayout('studio', true);
                    break;
                case 'KeyO':
                    this.toggleAutoPlay();
                    break;
                case 'KeyP':
                    this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true);
                    break;
                case 'KeyR':
                    this.startNewRun(this.mode);
                    break;
                case 'KeyG':
                    this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true);
                    break;
                case 'KeyV':
                    this.cycleLayout();
                    break;
                case 'KeyT':
                    this.cycleTheme();
                    break;
                case 'KeyM':
                    this.toggleMute();
                    break;
                case 'KeyF':
                    this.toggleFullscreen();
                    break;
                case 'Digit1': this.triggerChaosEvent('quake'); break;
                case 'Digit2': this.triggerChaosEvent('zerog'); break;
                case 'Digit3': this.triggerChaosEvent('magnet'); break;
                case 'Digit4': this.triggerChaosEvent('rapid'); break;
                case 'Digit5': this.triggerChaosEvent('mystery'); break;
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keysHeld.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keysHeld.right = false;
        });

        window.addEventListener('blur', () => {
            this.keysHeld.left = false;
            this.keysHeld.right = false;
        });

        window.addEventListener('resize', () => this.syncViewportGeometry());
        document.addEventListener('fullscreenchange', () => setTimeout(() => this.syncViewportGeometry(), 60));
    }

    startNewRun(mode) {
        this.mode = mode || 'classic';
        document.querySelectorAll('.mode-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((p) => {
            p.classList.toggle('active', p.dataset.soloMode === this.mode);
        });

        this.physics.reset();
        this.renderer.clearFX();

        this.score = 0;
        this.aimX = ARENA_W / 2;
        this.currentTier = this.rollSpawnTier(true);
        this.currentIsMystery = false;
        this.nextTier = this.rollSpawnTier(true);
        this.holdTier = null;
        this.holdUsedThisTurn = false;
        this.dropCooldown = 0.12;
        this.isGameOver = false;
        this.isPaused = false;
        this.isStopped = false;
        this.newRecordHit = false;

        this.comboCount = 0;
        this.comboTimer = 0;
        this.maxComboRun = 1;
        this.feverCharge = 0;
        this.feverTimer = 0;
        this.feversTriggered = 0;

        this.mergesCount = 0;
        this.dropsCount = 0;
        this.crownsCreated = 0;
        this.highestTierRun = Math.max(this.currentTier, this.nextTier);
        this.unlockedTiersRun = new Set([0, this.currentTier, this.nextTier]);

        this.powerCharges = { shake: 2, laser: 2, evolve: 1 };
        this.cancelArmedPower();

        this.dangerTimer = 0;
        this.lastDangerTickSec = -1;
        this.blitzTimeLeft = 120;
        this.chaosAutoTimer = 25;
        this.modifiers = { zeroG: false, magnet: false, rapid: false, fever: false };
        this.modifierTimers = { zeroG: 0, magnet: 0, rapid: 0 };
        this.activeChaosLabel = '';

        this.el.timerHudBox.style.display = this.mode === 'blitz' ? 'flex' : 'none';
        this.el.chaosAutoWrap.classList.toggle('hidden', this.mode !== 'chaos');
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
        this.el.dangerPill.classList.add('hidden');
        this.el.feverBadge.classList.add('hidden');
        this.el.canvasFrame.classList.remove('fever-glow', 'danger-glow');
        this.el.feverWrap.classList.remove('fever-active');

        this.clearFeed();
        this.pushFeed(
            this.mode === 'blitz' ? '⚡ BLITZ 120s STARTED — Go fast for maximum score!' :
            this.mode === 'chaos' ? '🌪️ CHAOS LIVE MODE — Random viewer chaos every 25s!' :
            '🏆 CLASSIC ENDLESS — Merge to reach legendary Tier 11!'
        );

        this.syncHUD();
        this.renderEvolutionLadder();
        this.renderPreviewPockets();
    }

    rollSpawnTier(early = false) {
        const maxPool = early || this.dropsCount < 3 ? 2 : (this.highestTierRun >= 5 ? 4 : 3);
        const weights = [34, 30, 21, 10, 5].slice(0, maxPool + 1);
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        for (let i = 0; i < weights.length; i++) {
            r -= weights[i];
            if (r <= 0) return i;
        }
        return 0;
    }

    tryDrop() {
        if (this.isGameOver || this.isPaused || this.isStopped || this.dropCooldown > 0) return;

        const r = TIER_RADII[this.currentTier];
        const dropX = Math.max(WALL_LEFT + r, Math.min(WALL_RIGHT - r, this.aimX));

        this.physics.spawnOrb(this.currentTier, dropX, SPAWN_Y, {
            vy: 95,
            vx: (Math.random() - 0.5) * 14,
            graceTimer: 1.05,
            isMystery: this.currentIsMystery
        });

        soundFX.playDrop(this.currentTier);
        this.dropsCount++;
        this.dropCooldown = this.modifiers.rapid ? 0.11 : 0.36;
        this.holdUsedThisTurn = false;

        this.currentTier = this.nextTier;
        this.currentIsMystery = false;
        this.nextTier = this.rollSpawnTier(false);

        this.renderPreviewPockets();
        this.syncHUD();
    }

    swapHold() {
        if (this.isGameOver || this.isPaused || this.isStopped || this.holdUsedThisTurn) return;
        soundFX.playSwap();
        if (this.holdTier === null) {
            this.holdTier = this.currentTier;
            this.currentTier = this.nextTier;
            this.nextTier = this.rollSpawnTier(false);
        } else {
            const tmp = this.currentTier;
            this.currentTier = this.holdTier;
            this.holdTier = tmp;
        }
        this.currentIsMystery = false;
        this.holdUsedThisTurn = true;
        this.renderPreviewPockets();
    }

    handleMerge(a, b) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const theme = THEMES[this.themeId];
        const newTier = a.tier + 1;

        // Combo escalation
        if (this.comboTimer > 0) {
            this.comboCount++;
        } else {
            this.comboCount = 1;
        }
        this.comboTimer = 1.65;
        this.maxComboRun = Math.max(this.maxComboRun, this.comboCount);
        this.mergesCount++;

        const feverMult = this.feverTimer > 0 ? 2 : 1;
        const comboMult = 1 + (this.comboCount - 1) * 0.5;

        // LEGENDARY DOUBLE TIER-11 SUPERNOVA!!
        if (newTier >= TIER_RADII.length) {
            const bonus = Math.round(5000 * feverMult);
            this.addScore(bonus);
            this.crownsCreated++;
            soundFX.playSupernova();
            this.renderer.spawnMergeFX(mx, my, 120, '#fde047', '#ff5ea8', 10, this.comboCount, bonus, true);
            this.renderer.addShake(16);
            this.physics.applyRadialPush(mx, my, 360, 420);
            this.hitstopTimer = 0.075;
            this.grantRandomPowerUp('🌟 SUPERNOVA BONUS!');
            this.pushFeed(`🌟 DOUBLE TIER 11 SUPERNOVA! +${bonus.toLocaleString()} PTS!`, true);
            this.syncHUD();
            return;
        }

        // Standard tier evolution
        const newSpec = theme.tiers[newTier];
        const basePts = TIER_POINTS[newTier];
        const earned = Math.round(basePts * comboMult * feverMult);
        this.addScore(earned);

        const spawned = this.physics.spawnOrb(newTier, mx, my, {
            vx: (a.vx + b.vx) * 0.28,
            vy: Math.min(0, (a.vy + b.vy) * 0.25) - 38,
            popIn: true,
            graceTimer: 0.72,
            happyTimer: 0.85
        });

        // Radial ripple push to spark juicy chain reactions
        this.physics.applyRadialPush(spawned.x, spawned.y, spawned.r * 2.4 + 45, 110 + newTier * 18);

        // Visual + Audio Juice
        soundFX.playMerge(newTier, this.comboCount, this.feverTimer > 0);
        this.renderer.spawnMergeFX(
            spawned.x, spawned.y, spawned.r,
            newSpec.c1, newSpec.rim,
            newTier, this.comboCount, earned, false
        );

        if (newTier >= 6 || this.comboCount >= 3) {
            this.renderer.addShake(Math.min(12, 3 + newTier * 0.7 + this.comboCount * 1.1));
            this.hitstopTimer = Math.min(0.055, 0.02 + newTier * 0.003);
        }

        // Fever gauge fill
        if (this.feverTimer <= 0) {
            const feverGain = (this.mode === 'blitz' ? 1.45 : 1.0) * (7 + newTier * 2.2 + (this.comboCount - 1) * 7.5);
            this.feverCharge = Math.min(100, this.feverCharge + feverGain);
            if (this.feverCharge >= 100) {
                this.activateFever();
            }
        }

        // Track new tier discoveries & milestones!
        if (!this.unlockedTiersRun.has(newTier)) {
            this.unlockedTiersRun.add(newTier);
            if (newTier > this.highestTierRun) {
                this.highestTierRun = newTier;
                if (newTier > this.highestTierEver) {
                    this.highestTierEver = newTier;
                    this.saveStorage();
                }
                if (newTier >= 5) {
                    this.pushFeed(`✨ Unlocked Tier ${newTier + 1}: ${newSpec.name}!`, newTier >= 8);
                }
            }
            this.renderEvolutionLadder();
        }

        if (newTier === TIER_RADII.length - 1) {
            this.crownsCreated++;
            soundFX.playSupernova();
            this.renderer.addShake(14);
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.38, `👑 ${newSpec.name.toUpperCase()} UNLOCKED!`, '#fde047', 1.38);
            this.grantRandomPowerUp('👑 TIER 11 REWARD!');
            this.pushFeed(`👑 LEGENDARY ${newSpec.name.toUpperCase()} CREATED!`, true);
        } else if (this.comboCount >= 4) {
            this.pushFeed(`🔥 ${this.comboCount}x CHAIN COMBO! (+${earned} pts)`, true);
        }

        this.syncHUD();
    }

    addScore(pts) {
        this.score += pts;
        if (this.score > (this.bestScores[this.mode] || 0)) {
            this.bestScores[this.mode] = this.score;
            if (!this.newRecordHit && this.score > 100) {
                this.newRecordHit = true;
                this.pushFeed('🏆 NEW HIGH SCORE RECORD!', true);
            }
            this.saveStorage();
        }
    }

    activateFever() {
        this.feverCharge = 100;
        this.feverTimer = 12.0;
        this.modifiers.fever = true;
        this.feversTriggered++;

        soundFX.playFeverStart();
        this.renderer.addShake(7);
        this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.34, '⚡ 2X FEVER OVERDRIVE! ⚡', '#fde047', 1.35);
        this.el.feverWrap.classList.add('fever-active');
        this.el.canvasFrame.classList.add('fever-glow');
        this.el.feverBadge.classList.remove('hidden');

        this.grantRandomPowerUp('🔥 FEVER REFILL');
        this.pushFeed('⚡ FEVER OVERDRIVE! 2X Score + Magnetic Assist!', true);
        this.syncHUD();
    }

    grantRandomPowerUp(sourceLabel) {
        const keys = ['shake', 'laser', 'evolve'];
        const pick = keys[Math.floor(Math.random() * keys.length)];
        this.powerCharges[pick] = Math.min(5, this.powerCharges[pick] + 1);
        const names = { shake: '🌋 Jar Quake', laser: '🎯 Laser Snipe', evolve: '✨ Magic Evolve' };
        this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.48, `+1 ${names[pick]}`, '#38bdf8', 1.0);
        this.pushFeed(`${sourceLabel}: +1 ${names[pick]}`);
    }

    // =========================================================================
    // POWER-UPS
    // =========================================================================
    triggerPowerButton(power) {
        if (this.isGameOver || this.isPaused || this.isStopped) return;
        if ((this.powerCharges[power] || 0) <= 0) {
            this.renderer.spawnFloatingText(ARENA_W / 2, 160, 'Fill Fever Bar for more!', '#94a3b8', 0.9);
            return;
        }

        if (power === 'shake') {
            this.cancelArmedPower();
            this.powerCharges.shake--;
            this.physics.applyQuake(1.05);
            soundFX.playPowerUp('quake');
            this.renderer.addShake(14);
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.45, '🌋 JAR QUAKE!', '#fb923c', 1.3);
            this.pushFeed('🌋 Used Jar Quake to shuffle the stack!');
            this.syncHUD();
            return;
        }

        // Toggle targeting mode for Laser or Magic Evolve
        if (this.armedPower === power) {
            this.cancelArmedPower();
            return;
        }

        if (this.physics.orbs.length === 0) {
            this.renderer.spawnFloatingText(ARENA_W / 2, 220, 'Drop some orbs first!', '#94a3b8', 0.95);
            return;
        }

        this.armedPower = power;
        this.el.powerLaserBtn.classList.toggle('armed', power === 'laser');
        this.el.powerEvolveBtn.classList.toggle('armed', power === 'evolve');
        this.el.actionBanner.classList.remove('hidden');
        this.el.actionBannerText.textContent = power === 'laser'
            ? '🎯 CLICK ANY ORB TO VAPORIZE IT! (Press E again for Auto-Snipe, ESC to cancel)'
            : '✨ CLICK ANY ORB TO INSTANTLY EVOLVE IT +1 TIER! (Press W again for Auto-Evolve, ESC to cancel)';
    }

    cancelArmedPower() {
        this.armedPower = null;
        this.hoveredOrb = null;
        if (this.el) {
            this.el.powerLaserBtn.classList.remove('armed');
            this.el.powerEvolveBtn.classList.remove('armed');
            this.el.actionBanner.classList.add('hidden');
        }
    }

    autoExecutePower(power) {
        if ((this.powerCharges[power] || 0) <= 0 || this.physics.orbs.length === 0) return;
        let target = null;
        if (power === 'laser') {
            // Auto-pick smallest orb blocking the stack (or highest orb near danger line)
            target = [...this.physics.orbs].sort((a, b) => a.y - b.y || a.tier - b.tier)[0];
        } else if (power === 'evolve') {
            // Auto-pick highest orb below Tier 10 that matches another orb after evolving!
            const candidates = this.physics.orbs.filter((o) => o.tier < TIER_RADII.length - 1);
            if (candidates.length === 0) return;
            target = candidates.find((o) => this.physics.orbs.some((other) => other.id !== o.id && other.tier === o.tier + 1)) || candidates[0];
        }
        if (target) this.executeTargetedPower(power, target);
    }

    executeTargetedPower(power, orb) {
        const theme = THEMES[this.themeId];
        if (power === 'laser') {
            this.powerCharges.laser--;
            this.physics.removeOrb(orb.id);
            soundFX.playPowerUp('laser');
            this.renderer.spawnLaserFX(orb.x, orb.y, '#f43f5e');
            this.renderer.addShake(8);
            this.renderer.spawnFloatingText(orb.x, orb.y - 12, 'ZAPPED! 🎯', '#f43f5e', 1.15);
            this.pushFeed(`🎯 Laser Sniped a ${theme.tiers[orb.tier].name}!`);
        } else if (power === 'evolve') {
            if (orb.tier >= TIER_RADII.length - 1) {
                this.renderer.spawnFloatingText(orb.x, orb.y, 'Already Max Tier!', '#fde047', 1.0);
                return;
            }
            this.powerCharges.evolve--;
            const nextTier = orb.tier + 1;
            const ox = orb.x;
            const oy = orb.y;
            this.physics.removeOrb(orb.id);
            const evolved = this.physics.spawnOrb(nextTier, ox, oy, { popIn: true, happyTimer: 1.0, graceTimer: 0.9 });
            const spec = theme.tiers[nextTier];
            soundFX.playPowerUp('evolve');
            this.renderer.spawnMergeFX(evolved.x, evolved.y, evolved.r, spec.c1, spec.rim, nextTier, 1, TIER_POINTS[nextTier], false);
            this.addScore(TIER_POINTS[nextTier]);
            if (!this.unlockedTiersRun.has(nextTier)) {
                this.unlockedTiersRun.add(nextTier);
                this.highestTierRun = Math.max(this.highestTierRun, nextTier);
                this.renderEvolutionLadder();
            }
            this.pushFeed(`✨ Magic Evolved into ${spec.name}!`);
        }

        this.cancelArmedPower();
        this.syncHUD();
    }

    // =========================================================================
    // STREAMER CHAOS DECK (Manual [1-5] OR Auto Every 25s in Chaos Mode)
    // =========================================================================
    triggerChaosEvent(type) {
        if (this.isGameOver || this.isPaused || this.isStopped) return;
        const theme = THEMES[this.themeId];

        if (type === 'quake') {
            this.physics.applyQuake(1.15);
            soundFX.playPowerUp('quake');
            this.renderer.addShake(15);
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '🌋 STREAM QUAKE!', '#fb923c', 1.35);
            this.pushFeed('📺 CHAOS: Earthquake shook the arena!', true);
        } else if (type === 'zerog') {
            this.modifiers.zeroG = true;
            this.modifierTimers.zeroG = 4.8;
            this.activeChaosLabel = '🪐 ZERO-G FLOAT ACTIVE!';
            soundFX.playPowerUp('evolve');
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '🪐 ZERO GRAVITY!', '#38bdf8', 1.32);
            this.pushFeed('📺 CHAOS: Zero-G Float for 5 seconds!', true);
        } else if (type === 'magnet') {
            this.modifiers.magnet = true;
            this.modifierTimers.magnet = 5.0;
            this.activeChaosLabel = '🧲 MAGNET SURGE ACTIVE!';
            soundFX.playPowerUp('evolve');
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '🧲 MAGNET SURGE!', '#c084fc', 1.32);
            this.pushFeed('📺 CHAOS: Matching orbs magnetically pulled!', true);
        } else if (type === 'rapid') {
            this.modifiers.rapid = true;
            this.modifierTimers.rapid = 6.5;
            this.activeChaosLabel = '⚡ HYPER RAPID DROP!';
            soundFX.playFeverStart();
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '⚡ RAPID FIRE!', '#facc15', 1.32);
            this.pushFeed('📺 CHAOS: Hyper Rapid Drop for 6.5s!', true);
        } else if (type === 'mystery') {
            const boosted = Math.min(6, Math.max(4, Math.floor(Math.random() * 2) + 5));
            this.currentTier = boosted;
            this.currentIsMystery = true;
            soundFX.playPowerUp('evolve');
            this.renderer.spawnFloatingText(ARENA_W / 2, 130, `🎁 MYSTERY ${theme.tiers[boosted].name.toUpperCase()}!`, '#fde047', 1.25);
            this.pushFeed(`📺 CHAOS: Mystery Mega Orb (${theme.tiers[boosted].name}) ready!`, true);
        }
    }

    // =========================================================================
    // MAIN GAME LOOP (Background-Safe Dual-Clock 60fps Fixed Timestep + Hitstop)
    // =========================================================================
    renderFrame() {
        this.renderer.render({
            themeId: this.themeId,
            orbs: this.physics.orbs,
            aimX: this.aimX,
            currentTier: this.currentTier,
            currentIsMystery: this.currentIsMystery,
            dropCooldown: this.dropCooldown,
            dangerTimer: this.dangerTimer,
            feverTimer: this.feverTimer,
            modifiers: this.modifiers,
            armedPower: this.armedPower,
            hoveredOrb: this.hoveredOrb,
            isGameOver: this.isGameOver,
            activeChaosLabel: this.activeChaosLabel
        });
    }

    update(dt) {
        if (this.isPaused || this.isStopped) return;
        this.renderer.updateFX(dt);

        if (this.isGameOver) {
            if (this.autoPlay) {
                this.autoRestartTimer -= dt;
                if (this.autoRestartTimer <= 0) {
                    const modes = ['classic', 'blitz', 'chaos'];
                    const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
                    this.cycleTheme();
                    this.resetAutoDirectorTimers(false);
                    this.startNewRun(nextMode);
                }
            }
            return;
        }

        // Keyboard smooth aim movement
        const aimSpeed = 370;
        if (this.keysHeld.left) this.aimX = Math.max(WALL_LEFT + 16, this.aimX - aimSpeed * dt);
        if (this.keysHeld.right) this.aimX = Math.min(WALL_RIGHT - 16, this.aimX + aimSpeed * dt);

        // Auto-Play AI (smart column scoring, hold-swapping & clutch power-ups)
        if (this.autoPlay && !this.keysHeld.left && !this.keysHeld.right && !this.armedPower) {
            this.stepAutoPlay(dt);
        }

        // Micro hitstop freeze on huge crunchy merges
        if (this.hitstopTimer > 0) {
            this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
            return;
        }

        // Cooldowns & timers
        if (this.dropCooldown > 0) this.dropCooldown = Math.max(0, this.dropCooldown - dt);

        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.comboCount = 0;
            }
        }

        // Fever countdown
        if (this.feverTimer > 0) {
            this.feverTimer -= dt;
            this.feverCharge = Math.max(0, (this.feverTimer / 12.0) * 100);
            if (this.feverTimer <= 0) {
                this.feverTimer = 0;
                this.feverCharge = 0;
                this.modifiers.fever = false;
                this.el.feverWrap.classList.remove('fever-active');
                this.el.canvasFrame.classList.remove('fever-glow');
                this.el.feverBadge.classList.add('hidden');
            }
            this.updateFeverUI();
        }

        // Chaos modifiers expiration
        let activeLabel = '';
        for (const key of ['zeroG', 'magnet', 'rapid']) {
            if (this.modifierTimers[key] > 0) {
                this.modifierTimers[key] -= dt;
                if (this.modifierTimers[key] <= 0) {
                    this.modifiers[key] = false;
                    this.modifierTimers[key] = 0;
                } else {
                    const sec = Math.ceil(this.modifierTimers[key]);
                    if (key === 'zeroG') activeLabel = `🪐 ZERO-G FLOAT (${sec}s)`;
                    else if (key === 'magnet') activeLabel = `🧲 MAGNET SURGE (${sec}s)`;
                    else if (key === 'rapid') activeLabel = `⚡ RAPID DROP (${sec}s)`;
                }
            }
        }
        this.activeChaosLabel = activeLabel;

        // Blitz Mode 120s Timer
        if (this.mode === 'blitz') {
            const prevSec = Math.ceil(this.blitzTimeLeft);
            this.blitzTimeLeft = Math.max(0, this.blitzTimeLeft - dt);
            const curSec = Math.ceil(this.blitzTimeLeft);
            if (curSec !== prevSec) {
                const m = Math.floor(curSec / 60);
                const s = String(curSec % 60).padStart(2, '0');
                this.el.blitzTimerValue.textContent = `${m}:${s}`;
                if (curSec <= 10 && curSec > 0) {
                    soundFX.playDangerTick((10 - curSec) / 10);
                }
            }
            if (this.blitzTimeLeft <= 0) {
                this.triggerGameOver('⚡ TIME\'S UP — BLITZ COMPLETE!');
                return;
            }
        }

        // Auto Chaos Timer in Chaos Live Mode
        if (this.mode === 'chaos') {
            this.chaosAutoTimer -= dt;
            const pct = Math.max(0, (this.chaosAutoTimer / 25) * 100);
            this.el.chaosAutoFill.style.width = `${pct}%`;
            this.el.chaosAutoLabel.textContent = `Next Auto Chaos: ${Math.max(0, Math.ceil(this.chaosAutoTimer))}s`;
            if (this.chaosAutoTimer <= 0) {
                this.chaosAutoTimer = 25;
                const events = ['quake', 'zerog', 'magnet', 'rapid', 'mystery'];
                this.triggerChaosEvent(events[Math.floor(Math.random() * events.length)]);
            }
        }

        // Fixed-timestep physics simulation
        const fixedDt = 1 / 60;
        this.accumulator += dt;
        while (this.accumulator >= fixedDt) {
            this.physics.step(fixedDt, this.modifiers, {
                onMerge: (a, b) => this.handleMerge(a, b),
                onBump: (intensity) => soundFX.playBump(intensity)
            });
            this.accumulator -= fixedDt;
        }

        // Danger Line evaluation (disabled gently while Zero-G floats orbs)
        const { inDanger } = this.physics.getDangerState();
        if (inDanger && !this.modifiers.zeroG) {
            this.dangerTimer += dt;
            const rem = Math.max(0, this.dangerMax - this.dangerTimer);
            this.el.dangerPill.classList.remove('hidden');
            this.el.canvasFrame.classList.add('danger-glow');
            this.el.dangerCountdown.textContent = `${rem.toFixed(1)}s`;

            const tickStep = Math.floor(this.dangerTimer * 2.5);
            if (tickStep !== this.lastDangerTickSec) {
                this.lastDangerTickSec = tickStep;
                soundFX.playDangerTick(this.dangerTimer / this.dangerMax);
            }

            if (this.dangerTimer >= this.dangerMax) {
                this.triggerGameOver('💥 OVERFLOW — JAR FULL!');
            }
        } else {
            if (this.dangerTimer >= 1.8) {
                // CLUTCH SAVE BONUS!!
                this.addScore(150);
                soundFX.playClutchSave();
                this.renderer.spawnFloatingText(ARENA_W / 2, 145, '🔥 CLUTCH SAVE! +150', '#22c55e', 1.28);
                this.pushFeed('🔥 INSANE CLUTCH SAVE! +150 Bonus!', true);
                this.syncHUD();
            }
            if (this.dangerTimer > 0) {
                this.dangerTimer = 0;
                this.lastDangerTickSec = -1;
                this.el.dangerPill.classList.add('hidden');
                this.el.canvasFrame.classList.remove('danger-glow');
            }
        }
    }

    triggerGameOver(titleText) {
        this.isGameOver = true;
        this.autoRestartTimer = 2.4;
        this.cancelArmedPower();
        soundFX.playGameOver();
        this.renderer.addShake(11);

        const theme = THEMES[this.themeId];
        const topSpec = theme.tiers[this.highestTierRun];

        this.el.gameOverEmoji.textContent = this.crownsCreated > 0 ? '👑' : (this.newRecordHit ? '🏆' : theme.icon);
        this.el.gameOverTitle.textContent = titleText;
        this.el.gameOverSubtitle.textContent = this.crownsCreated > 0
            ? `LEGENDARY! You forged ${this.crownsCreated}× ${theme.tiers[10].name}!`
            : `Highest evolution: Tier ${this.highestTierRun + 1} (${topSpec.name})`;

        this.el.finalScoreVal.textContent = this.score.toLocaleString();
        this.el.finalBestVal.textContent = (this.bestScores[this.mode] || 0).toLocaleString();
        this.el.finalComboVal.textContent = `${this.maxComboRun}x`;
        this.el.finalTierVal.textContent = topSpec.name;
        this.el.newRecordRibbon.classList.toggle('hidden', !this.newRecordHit);
        this.el.gameOverOverlay.classList.remove('hidden');
        this.el.dangerPill.classList.add('hidden');
    }

    // =========================================================================
    // UI SYNC, THEMES & LAYOUT
    // =========================================================================
    syncHUD() {
        this.el.scoreValue.textContent = this.score.toLocaleString();
        this.el.bestScoreValue.textContent = (this.bestScores[this.mode] || 0).toLocaleString();
        if (this.el.soloScoreVal) {
            this.el.soloScoreVal.textContent = this.score.toLocaleString();
            this.el.soloBestVal.textContent = (this.bestScores[this.mode] || 0).toLocaleString();
        }

        this.el.shakeCount.textContent = this.powerCharges.shake;
        this.el.laserCount.textContent = this.powerCharges.laser;
        this.el.evolveCount.textContent = this.powerCharges.evolve;
        this.el.sqShake.textContent = this.powerCharges.shake;
        this.el.sqLaser.textContent = this.powerCharges.laser;
        this.el.sqEvolve.textContent = this.powerCharges.evolve;

        this.el.powerShakeBtn.disabled = this.powerCharges.shake <= 0;
        this.el.powerLaserBtn.disabled = this.powerCharges.laser <= 0;
        this.el.powerEvolveBtn.disabled = this.powerCharges.evolve <= 0;

        this.el.statMerges.textContent = this.mergesCount;
        this.el.statDrops.textContent = this.dropsCount;
        this.el.statFevers.textContent = this.feversTriggered;
        this.el.statCrowns.textContent = this.crownsCreated;
        this.el.comboPeakPill.textContent = `Max ${this.maxComboRun}x`;
        this.el.unlockedTierPill.textContent = `Best: #${Math.max(this.highestTierRun, this.highestTierEver) + 1}`;

        this.updateFeverUI();
    }

    updateFeverUI() {
        this.el.feverFill.style.width = `${Math.round(this.feverCharge)}%`;
        if (this.feverTimer > 0) {
            this.el.feverTitle.textContent = `⚡ 2X FEVER ACTIVE (${this.feverTimer.toFixed(1)}s)`;
            this.el.feverStatus.textContent = 'DOUBLE POINTS + MAGNET BOOST!';
        } else {
            this.el.feverTitle.textContent = `🔥 FEVER GAUGE (${Math.round(this.feverCharge)}%)`;
            this.el.feverStatus.textContent = 'Chain merges for 2X Overdrive!';
        }
    }

    renderPreviewPockets() {
        this.renderer.renderPreviewOrb(this.holdCanvas, this.holdTier, this.themeId);
        this.renderer.renderPreviewOrb(this.nextCanvas, this.nextTier, this.themeId);
        this.el.holdPocketBtn.classList.toggle('locked', this.holdUsedThisTurn);
    }

    renderEvolutionLadder() {
        const theme = THEMES[this.themeId];
        this.el.evolutionGrid.innerHTML = theme.tiers.map((t, idx) => {
            const unlocked = this.unlockedTiersRun.has(idx);
            const isLatest = idx === this.highestTierRun;
            const classes = [
                'evo-chip',
                unlocked ? 'unlocked' : '',
                isLatest ? 'latest' : '',
                t.crown ? 'crown-chip' : ''
            ].filter(Boolean).join(' ');

            return `
                <div class="${classes}">
                    <span class="evo-dot" style="background: radial-gradient(circle at 30% 30%, ${t.rim}, ${t.c1} 45%, ${t.c2});">
                        ${idx + 1}
                    </span>
                    <div class="evo-meta">
                        <span class="evo-name">${t.name}</span>
                        <span class="evo-pts">+${TIER_POINTS[idx]} pts</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    cycleTheme() {
        const idx = THEME_ORDER.indexOf(this.themeId);
        const nextId = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
        this.applyTheme(nextId, true);
        soundFX.playSwap();
    }

    applyTheme(themeId, persist = true) {
        this.themeId = THEMES[themeId] ? themeId : 'fruits';
        const theme = THEMES[this.themeId];
        document.body.dataset.theme = this.themeId;

        this.el.brandBadge.textContent = theme.icon;
        this.el.themeTagline.textContent = theme.tagline;
        this.el.themeBtnIcon.textContent = theme.icon;
        this.el.themeBtnName.textContent = theme.name.split(' ')[0];

        this.renderEvolutionLadder();
        this.renderPreviewPockets();
        if (persist) this.saveStorage();
    }

    // =========================================================================
    // PAUSE / RESUME / RESTART / STOP SESSION CONTROLS
    // =========================================================================
    pauseGame() {
        if (this.isGameOver || this.isStopped || this.isPaused) return;
        this.isPaused = true;
        this.keysHeld.left = false;
        this.keysHeld.right = false;
        this.cancelArmedPower();
        this.updatePauseStopUI();
        this.pushFeed('⏸️ Game Paused.');
    }

    resumeGame() {
        if (this.isStopped) {
            this.startNewRun(this.mode);
            return;
        }
        if (!this.isPaused) return;
        this.isPaused = false;
        this.updatePauseStopUI();
        this.pushFeed('▶️ Game Resumed!');
    }

    togglePause() {
        if (this.isStopped) {
            this.resumeGame();
            return;
        }
        if (this.isGameOver) return;
        if (this.isPaused) this.resumeGame();
        else this.pauseGame();
    }

    restartGame() {
        this.startNewRun(this.mode);
    }

    stopGame() {
        if (this.autoPlay) {
            this.toggleAutoPlay(false);
        }
        this.isPaused = false;
        this.isStopped = true;
        this.isGameOver = false;
        this.keysHeld.left = false;
        this.keysHeld.right = false;
        this.cancelArmedPower();
        this.physics.reset();
        this.renderer.clearFX();
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.dangerPill.classList.add('hidden');
        this.el.feverBadge.classList.add('hidden');
        this.el.canvasFrame.classList.remove('fever-glow', 'danger-glow');
        this.el.feverWrap.classList.remove('fever-active');
        this.updatePauseStopUI();
        this.pushFeed('⏹️ Game Stopped — click Resume/Play or Restart anytime.');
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
            this.el.soloPauseBtn.title = this.isStopped ? 'Start New Run [K]' : (this.isPaused ? 'Resume [K]' : 'Pause [K]');
        }
        if (this.el.stopBtn) {
            this.el.stopBtn.classList.toggle('active', this.isStopped);
        }
        if (this.el.pauseOverlay) {
            this.el.pauseOverlay.classList.toggle('hidden', !frozen);
            if (this.isStopped) {
                this.el.pauseOverlayEmoji.textContent = '⏹️';
                this.el.pauseOverlayTitle.textContent = 'GAME STOPPED';
                this.el.pauseOverlaySub.textContent = 'Session and Auto Mode stopped cleanly.';
                this.el.resumeOverlayBtn.innerHTML = '▶️ START NEW RUN <kbd>Space</kbd>';
                this.el.stopOverlayBtn.style.display = 'none';
            } else if (this.isPaused) {
                this.el.pauseOverlayEmoji.textContent = '⏸️';
                this.el.pauseOverlayTitle.textContent = 'GAME PAUSED';
                this.el.pauseOverlaySub.textContent = 'Take a breather — resume right where you left off!';
                this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME <kbd>K</kbd>';
                this.el.stopOverlayBtn.style.display = '';
            }
        }
    }

    // =========================================================================
    // AUTO-PLAY AI (Full Showcase Director: Themes, Modes, Powers & Chaos!)
    // =========================================================================
    resetAutoDirectorTimers(quickStart = false) {
        this.autoThemeTimer = quickStart ? 12 : 24 + Math.random() * 8;
        this.autoModeTimer = quickStart ? 58 : 75 + Math.random() * 15;
        this.autoPowerTimer = quickStart ? 8 : 13 + Math.random() * 6;
        this.autoChaosTimer = quickStart ? 10 : 16 + Math.random() * 7;
    }

    toggleAutoPlay(forceState) {
        this.autoPlay = typeof forceState === 'boolean' ? forceState : !this.autoPlay;
        this.autoHasTarget = false;
        this.autoDelayTimer = 0.25;
        this.autoRestartTimer = 0.5;
        this.updateAutoPlayUI();
        this.saveStorage();
        if (this.autoPlay) {
            if (this.isStopped) this.startNewRun(this.mode);
            else if (this.isPaused) this.resumeGame();
            this.resetAutoDirectorTimers(true);
            this.pushFeed('🤖 AUTO MODE ON — Auto-cycling themes, modes, powers & chaos!', true);
            this.renderer.spawnFloatingText(ARENA_W / 2, 165, '🤖 FULL AUTO MODE ON!', '#00f5d4', 1.15);
        } else {
            this.pushFeed('🎮 Manual Control Restored!');
        }
    }

    stepAutoDirector(dt) {
        // 1. Auto-cycle visual theme
        this.autoThemeTimer -= dt;
        if (this.autoThemeTimer <= 0) {
            this.autoThemeTimer = 24 + Math.random() * 8;
            this.cycleTheme();
            const t = THEMES[this.themeId];
            this.renderer.spawnFloatingText(ARENA_W / 2, 150, `${t.icon} THEME: ${t.name.toUpperCase()}`, '#38bdf8', 1.12);
            this.pushFeed(`🤖 Auto Theme → ${t.icon} ${t.name}!`);
        }

        // 2. Auto-trigger Tactical Power-Ups (Evolve, Jar Quake, Laser Snipe)
        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0 && this.physics.orbs.length >= 6) {
            this.autoPowerTimer = 14 + Math.random() * 6;
            const order = ['evolve', 'shake', 'laser'];
            let fired = false;
            for (let i = 0; i < order.length; i++) {
                const p = order[(this.autoPowerCycle + i) % order.length];
                if ((this.powerCharges[p] || 0) > 0) {
                    this.autoPowerCycle = (this.autoPowerCycle + i + 1) % order.length;
                    if (p === 'shake') this.triggerPowerButton('shake');
                    else this.autoExecutePower(p);
                    fired = true;
                    break;
                }
            }
            if (!fired) {
                // Keep showcasing powers even during long runs by awarding a periodic auto bonus charge
                this.grantRandomPowerUp('🤖 AUTO BONUS');
            }
        }

        // 3. Auto-trigger Streamer Chaos Deck events across ALL modes
        if (this.mode !== 'chaos') {
            const hasActiveMod = this.modifiers.zeroG || this.modifiers.magnet || this.modifiers.rapid;
            if (!hasActiveMod) {
                this.autoChaosTimer -= dt;
                if (this.autoChaosTimer <= 0 && this.physics.orbs.length >= 4) {
                    this.autoChaosTimer = 16 + Math.random() * 7;
                    const chaosList = ['quake', 'zerog', 'magnet', 'rapid', 'mystery'];
                    const ev = chaosList[this.autoChaosCycle % chaosList.length];
                    this.autoChaosCycle++;
                    this.triggerChaosEvent(ev);
                }
            }
        }

        // 4. Auto-rotate Game Modes (Classic -> Blitz 120s -> Chaos Live)
        this.autoModeTimer -= dt;
        if (this.autoModeTimer <= 0 && this.dangerTimer < 1.2) {
            const modes = ['classic', 'blitz', 'chaos'];
            const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
            this.cycleTheme();
            this.resetAutoDirectorTimers(false);
            this.startNewRun(nextMode);
            this.renderer.spawnFloatingText(ARENA_W / 2, 165, `🤖 AUTO MODE: ${nextMode.toUpperCase()}!`, '#facc15', 1.18);
            return true;
        }
        return false;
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

    evaluateDropTier(tier) {
        const r = TIER_RADII[tier];
        const minX = WALL_LEFT + r + 2;
        const maxX = WALL_RIGHT - r - 2;
        const samples = Math.max(11, Math.min(25, Math.round((maxX - minX) / 28)));
        let bestX = (minX + maxX) / 2;
        let bestScore = -Infinity;

        for (let i = 0; i <= samples; i++) {
            const x = minX + (maxX - minX) * (i / samples);
            let landY = FLOOR_Y - r;
            let contactOrb = null;

            for (const o of this.physics.orbs) {
                const dx = Math.abs(o.x - x);
                const sumR = o.r + r;
                if (dx < sumR) {
                    const dy = Math.sqrt(Math.max(0, sumR * sumR - dx * dx));
                    const candY = o.y - dy;
                    if (candY < landY) {
                        landY = candY;
                        contactOrb = o;
                    }
                }
            }

            // Prefer lower stack heights (higher Y value)
            let score = landY * 0.45;
            if (landY - r < DANGER_Y + 25) score -= 500;

            if (contactOrb) {
                if (contactOrb.tier === tier) score += 220; // direct instant merge!
                else if (contactOrb.tier === tier + 1) score += 75; // chain-merge setup!
                else if (contactOrb.tier === tier - 1) score -= 40;
                else if (contactOrb.tier > tier + 1) score -= 65; // avoid burying small orbs
            }

            // Also reward landing adjacent to same-tier orbs
            for (const o of this.physics.orbs) {
                if (o === contactOrb) continue;
                const d = Math.hypot(o.x - x, o.y - landY);
                if (d < o.r + r + 28) {
                    if (o.tier === tier) score += 130;
                    else if (o.tier === tier + 1) score += 40;
                }
            }

            score += (Math.random() - 0.5) * 6;
            if (score > bestScore) {
                bestScore = score;
                bestX = x;
            }
        }
        return { x: bestX, score: bestScore };
    }

    stepAutoPlay(dt) {
        if (this.stepAutoDirector(dt)) return;

        // Clutch power-up rescue when near overflow
        if (this.dangerTimer > 1.35) {
            if (this.powerCharges.laser > 0) {
                this.autoExecutePower('laser');
                return;
            } else if (this.powerCharges.shake > 0) {
                this.triggerPowerButton('shake');
                return;
            } else if (this.powerCharges.evolve > 0) {
                this.autoExecutePower('evolve');
                return;
            }
        }

        if (this.dropCooldown > 0) {
            this.autoHasTarget = false;
            return;
        }

        if (!this.autoHasTarget) {
            let best = this.evaluateDropTier(this.currentTier);
            // Actively populate or swap Hold pocket for stronger merges!
            if (!this.holdUsedThisTurn) {
                if (this.holdTier === null && this.physics.orbs.length >= 3 && best.score < 320) {
                    this.swapHold();
                    best = this.evaluateDropTier(this.currentTier);
                } else if (this.holdTier !== null && this.holdTier !== this.currentTier) {
                    const holdEval = this.evaluateDropTier(this.holdTier);
                    if (holdEval.score > best.score + 55) {
                        this.swapHold();
                        best = holdEval;
                    }
                }
            }
            this.autoTargetX = best.x;
            this.autoHasTarget = true;
            this.autoDelayTimer = (this.modifiers.rapid || this.mode === 'blitz' || this.feverTimer > 0) ? 0.14 : 0.28;
        }

        const speed = Math.max(440, (WALL_RIGHT - WALL_LEFT) * 1.15);
        const diff = this.autoTargetX - this.aimX;
        if (Math.abs(diff) > 6) {
            this.aimX += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
        } else {
            this.aimX = this.autoTargetX;
            this.autoDelayTimer -= dt;
            if (this.autoDelayTimer <= 0) {
                this.tryDrop();
                this.autoHasTarget = false;
            }
        }
    }

    syncViewportGeometry() {
        const prevW = ARENA_W;
        const targetW = this.layout === 'solo'
            ? Math.max(440, Math.round(ARENA_H * (window.innerWidth / Math.max(1, window.innerHeight))))
            : 440;
        setMergeArenaWidth(targetW);

        if (prevW > 0 && ARENA_W !== prevW) {
            const scaleX = (WALL_RIGHT - WALL_LEFT) / Math.max(1, prevW - WALL_LEFT * 2);
            this.aimX = Math.max(WALL_LEFT + 16, Math.min(WALL_RIGHT - 16, WALL_LEFT + (this.aimX - WALL_LEFT) * scaleX));
            for (const o of this.physics.orbs) {
                const nx = WALL_LEFT + (o.x - WALL_LEFT) * scaleX;
                o.x = Math.max(WALL_LEFT + o.r, Math.min(WALL_RIGHT - o.r, nx));
            }
            for (const st of this.renderer.stars) {
                st.x = Math.random() * ARENA_W;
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
        soundFX.setMuted(this.muted);
        this.updateMuteUI();
        this.saveStorage();
    }

    updateMuteUI() {
        this.el.muteBtn.textContent = this.muted ? '🔇' : '🔊';
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    }

    clearFeed() {
        this.el.highlightFeed.innerHTML = '';
    }

    pushFeed(msg, isEpic = false) {
        const li = document.createElement('li');
        li.className = isEpic ? 'feed-item epic' : 'feed-item';
        li.textContent = msg;
        this.el.highlightFeed.prepend(li);
        while (this.el.highlightFeed.children.length > 8) {
            this.el.highlightFeed.lastChild.remove();
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.megaMergeGame = new MegaMergeGame();
});
