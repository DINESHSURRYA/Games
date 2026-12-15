// Chat Chaos TNT Tower — Main Game Orchestrator, Simulated Live Chat, Hero Powers, Auto Mode & UI

class ChatChaosTNTGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.engine = new TNTTowerEngine();
        this.renderer = new VoxelTowerRenderer(this.canvas);

        // Preferences & persistent stats
        this.themeId = 'overworld';
        this.mode = 'endless'; // 'endless' | 'defense' | 'demolition'
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.muted = false;
        this.autoPlay = false;

        this.bestScores = { endless: 0, defense: 0, demolition: 0 };
        this.totalBlocksBlown = 0;
        this.totalTntsDetonated = 0;
        this.bestSurvival = 0;
        this.castlesCleared = 0;

        // Round state
        this.score = 0;
        this.roundBlocksBlown = 0;
        this.roundTntsDetonated = 0;
        this.elapsedTime = 0;
        this.defenseTimeLeft = 90;
        this.waveNum = 1;
        this.aimX = WORLD_W / 2;
        this.isGameOver = false;
        this.isPaused = false;
        this.isStopped = false;
        this.newRecordHit = false;
        this.demolitionTransitionTimer = 0;

        // Hero Powers [Q/W/E]
        this.powerCharges = { rebuild: 3, shield: 2, freeze: 2 };
        this.powerRefillTimer = 18;

        // Simulated Live Chat Streamer Engine
        this.chatSpawnTimer = 0.7;
        this.chatHypeTimer = 3.2;
        this.viewerCount = 1420;
        this.viewerJitterTimer = 2.0;

        // Full Auto Showcase Director
        this.autoRestartTimer = 0;
        this.autoThemeTimer = 22;
        this.autoModeTimer = 68;
        this.autoPowerTimer = 10;
        this.autoChaosTimer = 7;
        this.autoPowerIdx = 0;
        this.autoChaosIdx = 0;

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
            const raw = localStorage.getItem('chat_chaos_tnt_tower_save_v1');
            if (raw) {
                const d = JSON.parse(raw);
                if (d.themeId && BIOMES[d.themeId]) this.themeId = d.themeId;
                if (['studio', 'wide16x9', 'solo', 'shorts'].includes(d.layout)) this.layout = d.layout;
                if (typeof d.muted === 'boolean') {
                    this.muted = d.muted;
                    soundFX.setMuted(this.muted);
                }
                if (typeof d.autoPlay === 'boolean') this.autoPlay = d.autoPlay;
                if (d.bestScores) this.bestScores = { ...this.bestScores, ...d.bestScores };
                if (typeof d.totalBlocksBlown === 'number') this.totalBlocksBlown = d.totalBlocksBlown;
                if (typeof d.totalTntsDetonated === 'number') this.totalTntsDetonated = d.totalTntsDetonated;
                if (typeof d.bestSurvival === 'number') this.bestSurvival = d.bestSurvival;
                if (typeof d.castlesCleared === 'number') this.castlesCleared = d.castlesCleared;
            }
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem('chat_chaos_tnt_tower_save_v1', JSON.stringify({
                themeId: this.themeId,
                layout: this.layout,
                muted: this.muted,
                autoPlay: this.autoPlay,
                bestScores: this.bestScores,
                totalBlocksBlown: this.totalBlocksBlown,
                totalTntsDetonated: this.totalTntsDetonated,
                bestSurvival: this.bestSurvival,
                castlesCleared: this.castlesCleared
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
            restartTopBtn: document.getElementById('restartTopBtn'),
            soloPauseBtn: document.getElementById('soloPauseBtn'),
            soloStopBtn: document.getElementById('soloStopBtn'),
            soloRestartBtn: document.getElementById('soloRestartBtn'),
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
            soloCoreText: document.getElementById('soloCoreText'),
            soloCoreVal: document.getElementById('soloCoreVal'),
            soloTimeVal: document.getElementById('soloTimeVal'),
            wideToggleBtn: document.getElementById('wideToggleBtn'),
            wideBtnLabel: document.getElementById('wideBtnLabel'),
            shortsToggleBtn: document.getElementById('shortsToggleBtn'),
            shortsBtnLabel: document.getElementById('shortsBtnLabel'),
            muteBtn: document.getElementById('muteBtn'),
            scoreValue: document.getElementById('scoreValue'),
            bestScoreValue: document.getElementById('bestScoreValue'),
            timerLabel: document.getElementById('timerLabel'),
            timerValue: document.getElementById('timerValue'),
            statusBarWrap: document.getElementById('statusBarWrap'),
            statusBarTitle: document.getElementById('statusBarTitle'),
            statusBarSub: document.getElementById('statusBarSub'),
            statusBarFill: document.getElementById('statusBarFill'),
            canvasFrame: document.getElementById('canvasFrame'),
            dangerPill: document.getElementById('dangerPill'),
            waveBadge: document.getElementById('waveBadge'),
            blockCatalogGrid: document.getElementById('blockCatalogGrid'),
            towerBlocksPill: document.getElementById('towerBlocksPill'),
            rebuildBtnTitle: document.getElementById('rebuildBtnTitle'),
            rebuildCount: document.getElementById('rebuildCount'),
            shieldCount: document.getElementById('shieldCount'),
            freezeCount: document.getElementById('freezeCount'),
            sqRebuild: document.getElementById('sqRebuild'),
            sqShield: document.getElementById('sqShield'),
            sqFreeze: document.getElementById('sqFreeze'),
            powerRebuildBtn: document.getElementById('powerRebuildBtn'),
            powerShieldBtn: document.getElementById('powerShieldBtn'),
            powerFreezeBtn: document.getElementById('powerFreezeBtn'),
            statBlocksBlown: document.getElementById('statBlocksBlown'),
            statTntsDetonated: document.getElementById('statTntsDetonated'),
            statBestSurvival: document.getElementById('statBestSurvival'),
            statCastlesCleared: document.getElementById('statCastlesCleared'),
            chainPeakPill: document.getElementById('chainPeakPill'),
            liveChatFeed: document.getElementById('liveChatFeed'),
            viewerCountPill: document.getElementById('viewerCountPill'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            gameOverEmoji: document.getElementById('gameOverEmoji'),
            gameOverTitle: document.getElementById('gameOverTitle'),
            gameOverSubtitle: document.getElementById('gameOverSubtitle'),
            finalScoreVal: document.getElementById('finalScoreVal'),
            finalBlocksVal: document.getElementById('finalBlocksVal'),
            finalTntVal: document.getElementById('finalTntVal'),
            finalChainVal: document.getElementById('finalChainVal'),
            newRecordRibbon: document.getElementById('newRecordRibbon')
        };
    }

    bindEvents() {
        // Canvas pointer move & click to drop live TNT right where clicked!
        this.canvas.addEventListener('pointermove', (e) => {
            const pt = this.renderer.clientToWorld(e.clientX, e.clientY);
            this.aimX = Math.max(GRID_LEFT + 14, Math.min(GRID_RIGHT - 14, pt.x));
        });

        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            soundFX.unlock();
            BackgroundRuntime.unlock();
            if (this.isGameOver || this.isPaused || this.isStopped) return;
            const pt = this.renderer.clientToWorld(e.clientX, e.clientY);
            this.aimX = Math.max(GRID_LEFT + 14, Math.min(GRID_RIGHT - 14, pt.x));
            const spawnY = Math.max(20, Math.min(pt.y - 24, 130));
            this.engine.spawnHazard('tnt', this.aimX, {
                y: spawnY,
                vy: 90,
                viewer: { name: 'YOU', color: '#fde047' }
            });
            this.pushChat('YOU', '#fde047', '!tnt', 'Dropped a live TNT!', false);
        });

        // Mode switcher pills
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playClick();
                this.startNewRun(btn.dataset.mode);
            });
        });

        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playClick();
                this.startNewRun(btn.dataset.soloMode);
            });
        });

        // Biome cycle buttons
        document.getElementById('themeCycleBtn').addEventListener('click', () => this.cycleTheme());
        document.getElementById('sqThemeBtn').addEventListener('click', () => this.cycleTheme());
        document.getElementById('soloThemeBtn').addEventListener('click', () => this.cycleTheme());

        // Auto Mode, Pause, Stop, Restart, Layouts
        this.el.autoPlayBtn.addEventListener('click', () => { soundFX.unlock(); this.toggleAutoPlay(); });
        this.el.soloAutoBtn.addEventListener('click', () => { soundFX.unlock(); this.toggleAutoPlay(); });
        this.el.pauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.soloPauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.stopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.soloStopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.resumeOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.resumeGame(); });
        this.el.restartOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        this.el.stopOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });

        this.el.restartTopBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        this.el.soloRestartBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        document.getElementById('playAgainBtn').addEventListener('click', () => { soundFX.unlock(); this.startNewRun(this.mode); });

        this.el.soloToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true);
        });
        this.el.soloExitBtn.addEventListener('click', () => this.applyLayout('studio', true));
        this.el.wideToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true);
        });
        this.el.shortsToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts', true);
        });

        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());
        document.getElementById('soloFsBtn').addEventListener('click', () => this.toggleFullscreen());

        // Hero Powers [Q/W/E]
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.useHeroPower(btn.dataset.power);
            });
        });

        // Viewer Chaos Deck [1-5]
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.triggerViewerChaos(btn.dataset.chaos);
            });
        });

        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            soundFX.unlock();
            BackgroundRuntime.unlock();

            switch (e.code) {
                case 'Space':
                case 'Enter':
                    e.preventDefault();
                    if (this.isPaused || this.isStopped) this.resumeGame();
                    else if (this.isGameOver) this.startNewRun(this.mode);
                    else {
                        this.engine.spawnHazard('tnt', this.aimX, {
                            y: 22,
                            vy: 90,
                            viewer: { name: 'YOU', color: '#fde047' }
                        });
                    }
                    break;
                case 'KeyQ': this.useHeroPower('rebuild'); break;
                case 'KeyW': this.useHeroPower('shield'); break;
                case 'KeyE': this.useHeroPower('freeze'); break;
                case 'Digit1': this.triggerViewerChaos('tnt'); break;
                case 'Digit2': this.triggerViewerChaos('nuke'); break;
                case 'Digit3': this.triggerViewerChaos('anvil'); break;
                case 'Digit4': this.triggerViewerChaos('meteor'); break;
                case 'Digit5': this.triggerViewerChaos('creeper'); break;
                case 'KeyO': this.toggleAutoPlay(); break;
                case 'KeyK': this.togglePause(); break;
                case 'KeyR': this.restartGame(); break;
                case 'Backspace':
                    e.preventDefault();
                    this.stopGame();
                    break;
                case 'KeyP': this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true); break;
                case 'KeyG': this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true); break;
                case 'KeyV': this.cycleLayout(); break;
                case 'KeyT': this.cycleTheme(); break;
                case 'KeyM': this.toggleMute(); break;
                case 'KeyF': this.toggleFullscreen(); break;
                case 'Escape':
                    if (this.isPaused) this.resumeGame();
                    else if (this.layout === 'solo') this.applyLayout('studio', true);
                    break;
            }
        });

        window.addEventListener('resize', () => this.renderer.resize());
        document.addEventListener('fullscreenchange', () => setTimeout(() => this.renderer.resize(), 60));
    }

    // =========================================================================
    // RUN LIFECYCLE
    // =========================================================================
    startNewRun(mode) {
        this.mode = ['endless', 'defense', 'demolition'].includes(mode) ? mode : 'endless';
        document.querySelectorAll('.mode-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((p) => {
            p.classList.toggle('active', p.dataset.soloMode === this.mode);
        });

        this.engine.reset(this.mode, {
            onExplosion: (info) => this.handleExplosion(info),
            onAnvilSmash: (blockType, viewerName) => this.handleAnvilSmash(blockType, viewerName),
            onHeroRebuild: () => {
                this.addScore(12);
                this.syncHUD();
            }
        });

        this.score = 0;
        this.roundBlocksBlown = 0;
        this.roundTntsDetonated = 0;
        this.elapsedTime = 0;
        this.defenseTimeLeft = 90;
        this.waveNum = 1;
        this.isGameOver = false;
        this.isPaused = false;
        this.isStopped = false;
        this.newRecordHit = false;
        this.demolitionTransitionTimer = 0;

        this.powerCharges = { rebuild: 3, shield: 2, freeze: 2 };
        this.powerRefillTimer = 18;
        this.chatSpawnTimer = 0.55;
        this.chatHypeTimer = 2.8;

        this.el.gameOverOverlay.classList.add('hidden');
        this.el.pauseOverlay.classList.add('hidden');
        this.el.dangerPill.classList.add('hidden');
        this.el.canvasFrame.classList.remove('danger-glow');
        this.el.statusBarWrap.classList.remove('critical');
        this.el.rebuildBtnTitle.textContent = this.mode === 'demolition' ? 'TNT Overcharge' : 'Mega Rebuild';
        this.updatePauseStopUI();

        // Kick off immediately with exciting live chat action!
        this.clearChat();
        const modeIntro =
            this.mode === 'defense' ? '🛡️ 90s CORE DEFENSE STARTED! Protect the Diamond Core!' :
            this.mode === 'demolition' ? '💥 MEGA FORTRESS DEMOLITION! Blast 85%+ of the TNT Castle!' :
            '🔥 ENDLESS TNT CHAOS! Chat is raining explosives — Hero rebuilds nonstop!';
        this.pushChat('SYSTEM', '#38bdf8', 'LIVE', modeIntro, true);

        // Instant opening TNT drop so action starts immediately!
        const opener = pickRandomViewer();
        this.engine.spawnHazard('tnt', WORLD_W * 0.36, { y: 20, viewer: opener });
        this.engine.spawnHazard('tnt', WORLD_W * 0.64, { y: 6, viewer: opener });
        this.pushChat(opener.name, opener.color, '!tnt', 'LET THE CHAOS BEGIN!! 🧨', true);

        this.renderBlockCatalog();
        this.syncHUD();
    }

    handleExplosion(info) {
        this.roundTntsDetonated++;
        this.totalTntsDetonated++;
        this.roundBlocksBlown += info.blocksDestroyed;
        this.totalBlocksBlown += info.blocksDestroyed;

        const chainBonus = info.chainCount > 1 ? Math.round(info.pointsEarned * (info.chainCount - 1) * 0.25) : 0;
        const pts = info.pointsEarned + chainBonus + (info.isNuke ? 150 : 20);
        this.addScore(pts);

        if (info.chainCount >= 4) {
            const v = pickRandomViewer();
            this.pushChat(v.name, v.color, `${info.chainCount}x CHAIN`, 'INSANE CHAIN EXPLOSION!! 🤯🔥', true);
        }

        // Check Demolition Fortress Clear (>= 85% blown!)
        if (this.mode === 'demolition' && this.demolitionTransitionTimer <= 0 && this.engine.getDemolitionPercent() >= 85) {
            this.castlesCleared++;
            this.addScore(1500);
            soundFX.playVictory();
            this.engine.addFlash('#fde047', 0.35);
            this.engine.spawnFloatingText(WORLD_W / 2, 230, `🏆 FORTRESS #${this.engine.demolitionRound} DEMOLISHED! +1,500`, '#fde047', 1.32);
            this.pushChat('SYSTEM', '#fde047', 'CLEARED!', `Fortress #${this.engine.demolitionRound} obliterated! Loading next castle...`, true);
            this.grantRandomHeroPower();
            this.demolitionTransitionTimer = 2.1;
            this.saveStorage();
        }

        // Check Core Destruction (Endless / Defense)
        if (this.mode !== 'demolition' && info.coreHp <= 0 && !this.isGameOver) {
            this.triggerGameOver(false, '💥 DIAMOND CORE SHATTERED!', `Chat chaos broke through on Wave ${this.waveNum}!`);
        }

        this.saveStorage();
        this.syncHUD();
    }

    handleAnvilSmash(blockType, viewerName) {
        const spec = BLOCK_CATALOG[blockType] || BLOCK_CATALOG.stone;
        this.roundBlocksBlown++;
        this.totalBlocksBlown++;
        this.addScore(spec.points);
        this.syncHUD();
    }

    addScore(pts) {
        this.score += pts;
        if (this.score > (this.bestScores[this.mode] || 0)) {
            this.bestScores[this.mode] = this.score;
            if (!this.newRecordHit && this.score > 250) {
                this.newRecordHit = true;
                this.pushChat('SYSTEM', '#fde047', 'RECORD', '🏆 NEW HIGH SCORE RECORD!', true);
            }
            this.saveStorage();
        }
    }

    grantRandomHeroPower() {
        const keys = ['rebuild', 'shield', 'freeze'];
        const pick = keys[Math.floor(Math.random() * keys.length)];
        this.powerCharges[pick] = Math.min(5, (this.powerCharges[pick] || 0) + 1);
        const names = { rebuild: '🛠️ Rebuild', shield: '🛡️ Shield', freeze: '❄️ Freeze' };
        this.engine.spawnFloatingText(WORLD_W / 2, 130, `+1 ${names[pick]}`, '#38bdf8', 1.0);
        this.syncHUD();
    }

    // =========================================================================
    // HERO POWERS [Q / W / E] & VIEWER CHAOS DECK [1-5]
    // =========================================================================
    useHeroPower(power) {
        if (this.isGameOver || this.isPaused || this.isStopped) return;
        if ((this.powerCharges[power] || 0) <= 0) {
            this.engine.spawnFloatingText(WORLD_W / 2, 155, 'Recharging Hero Power...', '#94a3b8', 0.92);
            return;
        }
        this.powerCharges[power]--;
        this.engine.triggerHeroPower(power);
        const labels = {
            rebuild: this.mode === 'demolition' ? 'Activated TNT OVERCHARGE! 🧨' : 'Triggered INSTANT MEGA REBUILD! 🛠️',
            shield: 'Deployed OBSIDIAN DOME SHIELD (8s)! 🛡️',
            freeze: 'FLASH-FROZE all falling hazards (5s)! ❄️'
        };
        this.pushChat('HERO', '#34d399', power.toUpperCase(), labels[power], true);
        this.syncHUD();
    }

    triggerViewerChaos(cmdType, forcedViewer = null) {
        if (this.isGameOver || this.isPaused || this.isStopped) return;
        const spec = CHAT_COMMANDS[cmdType];
        if (!spec) return;
        const viewer = forcedViewer || pickRandomViewer();
        this.engine.spawnChaosCommand(cmdType, viewer);
        this.pushChat(viewer.name, viewer.color, spec.cmd, `${spec.emoji} ${spec.hype}`, cmdType === 'nuke' || cmdType === 'meteor');
        this.syncHUD();
    }

    // =========================================================================
    // MAIN UPDATE LOOP (BackgroundRuntime.Loop)
    // =========================================================================
    renderFrame() {
        this.renderer.render(this.engine, this.themeId, {
            aimX: this.aimX,
            isGameOver: this.isGameOver,
            isPaused: this.isPaused,
            isStopped: this.isStopped
        });
    }

    update(dt) {
        if (this.isPaused || this.isStopped) return;

        if (this.isGameOver) {
            this.engine.step(dt * 0.45); // slow-mo aftermath debris!
            if (this.autoPlay) {
                this.autoRestartTimer -= dt;
                if (this.autoRestartTimer <= 0) {
                    const modes = ['endless', 'defense', 'demolition'];
                    const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
                    this.cycleTheme();
                    this.resetAutoTimers(false);
                    this.startNewRun(nextMode);
                }
            }
            return;
        }

        // Advance simulation
        this.engine.step(dt);

        // Next Demolition Fortress transition
        if (this.demolitionTransitionTimer > 0) {
            this.demolitionTransitionTimer -= dt;
            if (this.demolitionTransitionTimer <= 0) {
                this.engine.nextDemolitionCastle();
                this.syncHUD();
            }
        }

        // Timers & Survival / Defense progression
        this.elapsedTime += dt;
        const survivalSec = Math.floor(this.elapsedTime);
        if (this.mode !== 'demolition' && survivalSec > this.bestSurvival) {
            this.bestSurvival = survivalSec;
        }

        // Escalate waves every 20 seconds
        const newWave = 1 + Math.floor(this.elapsedTime / 20);
        if (newWave !== this.waveNum) {
            this.waveNum = newWave;
            this.engine.spawnFloatingText(WORLD_W / 2, 160, `🔥 WAVE ${this.waveNum} — CHAT ESCALATES!`, '#facc15', 1.2);
            this.grantRandomHeroPower();
        }

        if (this.mode === 'defense') {
            this.defenseTimeLeft = Math.max(0, this.defenseTimeLeft - dt);
            if (this.defenseTimeLeft <= 0) {
                this.addScore(2500);
                this.triggerGameOver(true, '🏆 90s DEFENSE VICTORY!', 'You protected the Diamond Core against the entire live chat!');
                return;
            }
        }

        // Periodic Hero Power auto-refill
        this.powerRefillTimer -= dt;
        if (this.powerRefillTimer <= 0) {
            this.powerRefillTimer = 17;
            this.grantRandomHeroPower();
        }

        // Simulated Live Chat Chaos Spawner!
        this.stepLiveChat(dt);

        // Full Auto Mode Showcase Director
        if (this.autoPlay) {
            this.stepAutoDirector(dt);
        }

        // Viewer count subtle live fluctuation
        this.viewerJitterTimer -= dt;
        if (this.viewerJitterTimer <= 0) {
            this.viewerJitterTimer = 2.4;
            this.viewerCount = Math.max(850, this.viewerCount + Math.floor((Math.random() - 0.45) * 48));
            this.el.viewerCountPill.textContent = `${(this.viewerCount / 1000).toFixed(1)}K`;
        }

        this.syncHUD();
    }

    stepLiveChat(dt) {
        if (this.demolitionTransitionTimer > 0) return;

        // Faster drops as waves escalate or during Demolition / Auto Mode
        const baseInterval = this.mode === 'demolition' ? 2.1 : Math.max(1.35, 3.1 - (this.waveNum - 1) * 0.22);
        this.chatSpawnTimer -= dt;
        if (this.chatSpawnTimer <= 0) {
            this.chatSpawnTimer = baseInterval * (0.75 + Math.random() * 0.5);
            const r = Math.random();
            let cmd = 'tnt';
            if (r < 0.42) cmd = 'tnt';
            else if (r < 0.58) cmd = 'anvil';
            else if (r < 0.74) cmd = 'meteor';
            else if (r < 0.88) cmd = 'creeper';
            else if (r < 0.96 || this.mode === 'demolition') cmd = 'nuke';
            else cmd = 'rebuild';

            this.triggerViewerChaos(cmd);
        }

        // Occasional viewer hype message
        this.chatHypeTimer -= dt;
        if (this.chatHypeTimer <= 0) {
            this.chatHypeTimer = 4.2 + Math.random() * 3.5;
            const v = pickRandomViewer();
            const msg = VIEWER_REACTIONS[Math.floor(Math.random() * VIEWER_REACTIONS.length)];
            this.pushChat(v.name, v.color, '', msg, false);
        }
    }

    // =========================================================================
    // FULL AUTO MODE DIRECTOR (Biomes, Modes, Hero Powers & Viewer Chaos)
    // =========================================================================
    resetAutoTimers(quick = false) {
        this.autoThemeTimer = quick ? 14 : 24 + Math.random() * 6;
        this.autoModeTimer = quick ? 56 : 70 + Math.random() * 14;
        this.autoPowerTimer = quick ? 6 : 11 + Math.random() * 5;
        this.autoChaosTimer = quick ? 4.5 : 7.5 + Math.random() * 3.5;
    }

    toggleAutoPlay(forceState) {
        this.autoPlay = typeof forceState === 'boolean' ? forceState : !this.autoPlay;
        this.autoRestartTimer = 0.6;
        this.updateAutoPlayUI();
        this.saveStorage();

        if (this.autoPlay) {
            if (this.isStopped) this.startNewRun(this.mode);
            else if (this.isPaused) this.resumeGame();
            this.resetAutoTimers(true);
            this.engine.spawnFloatingText(WORLD_W / 2, 145, '🤖 FULL AUTO MODE ON!', '#38bdf8', 1.18);
            this.pushChat('AUTOBOT', '#c084fc', 'AUTO', 'Auto Mode ON — Cycling biomes, modes, powers & TNT chaos!', true);
        } else {
            this.pushChat('SYSTEM', '#94a3b8', 'MANUAL', 'Manual Control Restored!', false);
        }
    }

    stepAutoDirector(dt) {
        // Smart clutch defense when Core HP drops low
        if (this.mode !== 'demolition' && this.engine.coreHp < 45) {
            if (this.powerCharges.shield > 0 && this.engine.shieldTimer <= 0) {
                this.useHeroPower('shield');
                return;
            }
            if (this.powerCharges.rebuild > 0) {
                this.useHeroPower('rebuild');
                return;
            }
            if (this.powerCharges.freeze > 0 && this.engine.freezeTimer <= 0) {
                this.useHeroPower('freeze');
                return;
            }
        }

        // 1. Auto-cycle Biomes
        this.autoThemeTimer -= dt;
        if (this.autoThemeTimer <= 0) {
            this.autoThemeTimer = 22 + Math.random() * 8;
            this.cycleTheme();
            const b = BIOMES[this.themeId];
            this.engine.spawnFloatingText(WORLD_W / 2, 130, `${b.icon} BIOME: ${b.name.toUpperCase()}`, '#38bdf8', 1.12);
        }

        // 2. Auto-trigger Hero Powers
        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0) {
            this.autoPowerTimer = 11 + Math.random() * 5;
            const powers = ['rebuild', 'shield', 'freeze'];
            const p = powers[this.autoPowerIdx % powers.length];
            this.autoPowerIdx++;
            if ((this.powerCharges[p] || 0) > 0) {
                this.useHeroPower(p);
            } else {
                this.grantRandomHeroPower();
            }
        }

        // 3. Auto-trigger extra Viewer Chaos Deck showcases
        this.autoChaosTimer -= dt;
        if (this.autoChaosTimer <= 0 && this.demolitionTransitionTimer <= 0) {
            this.autoChaosTimer = 7.5 + Math.random() * 3.5;
            const chaosSeq = ['tnt', 'meteor', 'anvil', 'creeper', 'nuke'];
            const c = chaosSeq[this.autoChaosIdx % chaosSeq.length];
            this.autoChaosIdx++;
            this.triggerViewerChaos(c);
        }

        // 4. Auto-rotate Game Modes (Endless -> Defense 90s -> Demolition)
        this.autoModeTimer -= dt;
        if (this.autoModeTimer <= 0 && this.demolitionTransitionTimer <= 0) {
            const modes = ['endless', 'defense', 'demolition'];
            const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
            this.cycleTheme();
            this.resetAutoTimers(false);
            this.startNewRun(nextMode);
            this.engine.spawnFloatingText(WORLD_W / 2, 150, `🤖 MODE: ${nextMode.toUpperCase()}!`, '#facc15', 1.18);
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

    // =========================================================================
    // GAME OVER / VICTORY
    // =========================================================================
    triggerGameOver(isVictory, titleText, subText) {
        this.isGameOver = true;
        this.autoRestartTimer = 2.8;
        if (isVictory) soundFX.playVictory();
        else soundFX.playCollapse();

        this.engine.addShake(14);
        this.saveStorage();

        this.el.gameOverEmoji.textContent = isVictory ? '🏆' : '💥';
        this.el.gameOverTitle.textContent = titleText;
        this.el.gameOverSubtitle.textContent = subText;
        this.el.finalScoreVal.textContent = this.score.toLocaleString();
        this.el.finalBlocksVal.textContent = this.roundBlocksBlown.toLocaleString();
        this.el.finalTntVal.textContent = this.roundTntsDetonated.toLocaleString();
        this.el.finalChainVal.textContent = `${Math.max(1, this.engine.maxChainRun)}x`;
        this.el.newRecordRibbon.classList.toggle('hidden', !this.newRecordHit);
        this.el.gameOverOverlay.classList.remove('hidden');
        this.el.dangerPill.classList.add('hidden');
    }

    // =========================================================================
    // PAUSE / RESUME / RESTART / STOP
    // =========================================================================
    pauseGame() {
        if (this.isGameOver || this.isStopped || this.isPaused) return;
        this.isPaused = true;
        this.updatePauseStopUI();
        this.pushChat('SYSTEM', '#facc15', 'PAUSE', 'Game Paused.', false);
    }

    resumeGame() {
        if (this.isStopped) {
            this.startNewRun(this.mode);
            return;
        }
        if (!this.isPaused) return;
        this.isPaused = false;
        this.updatePauseStopUI();
        this.pushChat('SYSTEM', '#34d399', 'PLAY', 'Game Resumed!', false);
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
        if (this.autoPlay) this.toggleAutoPlay(false);
        this.isPaused = false;
        this.isStopped = true;
        this.isGameOver = false;
        this.engine.hazards = [];
        this.engine.chainQueue = [];
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.dangerPill.classList.add('hidden');
        this.el.canvasFrame.classList.remove('danger-glow');
        this.updatePauseStopUI();
        this.pushChat('SYSTEM', '#f87171', 'STOP', 'Session & Auto Mode stopped cleanly.', false);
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
            this.el.soloPauseBtn.title = this.isStopped ? 'Start New Round [K]' : (this.isPaused ? 'Resume [K]' : 'Pause [K]');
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
                this.el.resumeOverlayBtn.innerHTML = '▶️ START NEW ROUND <kbd>Space</kbd>';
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
    // UI SYNC, BIOMES, LAYOUTS & LIVE CHAT FEED
    // =========================================================================
    formatClock(secTotal) {
        const s = Math.max(0, Math.floor(secTotal));
        const m = Math.floor(s / 60);
        const rem = String(s % 60).padStart(2, '0');
        return `${m}:${rem}`;
    }

    syncHUD() {
        this.el.scoreValue.textContent = this.score.toLocaleString();
        this.el.bestScoreValue.textContent = (this.bestScores[this.mode] || 0).toLocaleString();

        const timeDisplay = this.mode === 'defense'
            ? this.formatClock(Math.ceil(this.defenseTimeLeft))
            : this.formatClock(this.elapsedTime);
        this.el.timerLabel.textContent = this.mode === 'defense' ? 'DEFEND TIME' : (this.mode === 'demolition' ? 'CASTLE TIME' : 'SURVIVAL');
        this.el.timerValue.textContent = timeDisplay;

        // Status Gauge (Core HP or Demolition Progress)
        if (this.mode === 'demolition') {
            const pct = this.engine.getDemolitionPercent();
            this.el.statusBarTitle.textContent = `💥 FORTRESS #${this.engine.demolitionRound} DEMOLITION: ${pct}% / 85%`;
            this.el.statusBarSub.textContent = `${this.engine.currentBlockCount} blocks standing — spark chain TNT!`;
            this.el.statusBarFill.style.width = `${pct}%`;
            this.el.statusBarFill.classList.add('demo-mode');
            this.el.statusBarFill.classList.remove('low-hp');
            this.el.statusBarWrap.classList.remove('critical');
            this.el.dangerPill.classList.add('hidden');
            this.el.canvasFrame.classList.remove('danger-glow');
            this.el.waveBadge.textContent = `🏰 CASTLE #${this.engine.demolitionRound}`;
            const soloTxt = `DEMO ${pct}%`;
            if (this._lastSoloCore !== soloTxt) {
                this._lastSoloCore = soloTxt;
                this.el.soloCoreText.innerHTML = `DEMO <b id="soloCoreVal">${pct}%</b>`;
            }
        } else {
            const hp = Math.round(this.engine.coreHp);
            const integrity = this.engine.getTowerIntegrityPercent();
            const critical = hp <= 30;
            this.el.statusBarTitle.textContent = `💎 DIAMOND CORE HP: ${hp}%`;
            this.el.statusBarSub.textContent = `Tower Integrity: ${integrity}% • Click canvas to drop TNT!`;
            this.el.statusBarFill.style.width = `${hp}%`;
            this.el.statusBarFill.classList.remove('demo-mode');
            this.el.statusBarFill.classList.toggle('low-hp', critical);
            this.el.statusBarWrap.classList.toggle('critical', critical);
            this.el.dangerPill.classList.toggle('hidden', !critical || this.isGameOver);
            this.el.canvasFrame.classList.toggle('danger-glow', critical && !this.isGameOver);
            this.el.waveBadge.textContent = `🔥 WAVE ${this.waveNum}`;
            const soloTxt = `CORE ${hp}%`;
            if (this._lastSoloCore !== soloTxt) {
                this._lastSoloCore = soloTxt;
                this.el.soloCoreText.innerHTML = `CORE <b id="soloCoreVal">${hp}%</b>`;
            }
        }

        // Solo HUD sync
        this.el.soloScoreVal.textContent = this.score.toLocaleString();
        this.el.soloTimeVal.textContent = timeDisplay;

        // Power charges
        this.el.rebuildCount.textContent = this.powerCharges.rebuild;
        this.el.shieldCount.textContent = this.powerCharges.shield;
        this.el.freezeCount.textContent = this.powerCharges.freeze;
        this.el.sqRebuild.textContent = this.powerCharges.rebuild;
        this.el.sqShield.textContent = this.powerCharges.shield;
        this.el.sqFreeze.textContent = this.powerCharges.freeze;

        this.el.powerRebuildBtn.disabled = this.powerCharges.rebuild <= 0;
        this.el.powerShieldBtn.disabled = this.powerCharges.shield <= 0;
        this.el.powerFreezeBtn.disabled = this.powerCharges.freeze <= 0;

        // Telemetry stats
        this.el.towerBlocksPill.textContent = `Blocks: ${this.engine.currentBlockCount}`;
        this.el.statBlocksBlown.textContent = this.totalBlocksBlown.toLocaleString();
        this.el.statTntsDetonated.textContent = this.totalTntsDetonated.toLocaleString();
        this.el.statBestSurvival.textContent = `${this.bestSurvival}s`;
        this.el.statCastlesCleared.textContent = this.castlesCleared;
        this.el.chainPeakPill.textContent = `Max ${Math.max(1, this.engine.maxChainRun)}x`;
    }

    renderBlockCatalog() {
        const biome = BIOMES[this.themeId] || BIOMES.overworld;
        this.el.blockCatalogGrid.innerHTML = BLOCK_CATALOG_ORDER.map((id) => {
            const b = BLOCK_CATALOG[id];
            const swatchBg = id === 'grass'
                ? `linear-gradient(180deg, ${biome.grassTop} 0%, ${biome.grassTop} 36%, ${biome.dirtColor} 37%, ${biome.dirtColor} 100%)`
                : `linear-gradient(135deg, ${b.light}, ${b.color}, ${b.dark})`;
            const cls = `block-chip${id === 'core' ? ' core-chip' : ''}${id === 'tnt' ? ' tnt-chip' : ''}`;
            return `
                <div class="${cls}" title="${b.desc}">
                    <span class="block-swatch" style="background: ${swatchBg};">${b.badge}</span>
                    <div class="block-meta">
                        <span class="block-name">${b.short}</span>
                        <span class="block-hp">${id === 'core' ? '100 HP' : `${b.hp} HP • +${b.points}`}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    cycleTheme() {
        const idx = BIOME_ORDER.indexOf(this.themeId);
        const nextId = BIOME_ORDER[(idx + 1) % BIOME_ORDER.length];
        this.applyTheme(nextId, true);
        soundFX.playClick();
    }

    applyTheme(themeId, persist = true) {
        this.themeId = BIOMES[themeId] ? themeId : 'overworld';
        const biome = BIOMES[this.themeId];
        document.body.dataset.theme = this.themeId;

        this.el.brandBadge.textContent = biome.icon;
        this.el.themeTagline.textContent = biome.tagline;
        this.el.themeBtnIcon.textContent = biome.icon;
        this.el.themeBtnName.textContent = biome.shortName;

        this.renderBlockCatalog();
        if (persist) this.saveStorage();
    }

    cycleLayout() {
        const order = ['studio', 'wide16x9', 'solo', 'shorts'];
        const next = order[(order.indexOf(this.layout) + 1) % order.length];
        this.applyLayout(next, true);
    }

    applyLayout(layout, persist = true) {
        this.layout = ['shorts', 'wide16x9', 'solo'].includes(layout) ? layout : 'studio';
        document.body.dataset.layout = this.layout;

        this.el.soloToggleBtn.classList.toggle('active', this.layout === 'solo');
        this.el.soloBtnLabel.textContent = this.layout === 'solo' ? 'Studio' : 'Full Game';
        this.el.wideToggleBtn.classList.toggle('active', this.layout === 'wide16x9');
        this.el.wideBtnLabel.textContent = this.layout === 'wide16x9' ? 'Studio' : '16:9 Full';
        this.el.shortsToggleBtn.classList.toggle('active', this.layout === 'shorts');
        this.el.shortsBtnLabel.textContent = this.layout === 'shorts' ? 'Studio' : '9:16 Shorts';

        this.renderer.resize();
        setTimeout(() => this.renderer.resize(), 60);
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

    clearChat() {
        this.el.liveChatFeed.innerHTML = '';
    }

    pushChat(user, color, cmdTag, msg, isEpic = false) {
        const li = document.createElement('li');
        li.className = isEpic ? 'chat-item cmd-epic' : 'chat-item';

        const userSpan = document.createElement('span');
        userSpan.className = 'chat-user';
        userSpan.style.color = color || '#fde047';
        userSpan.textContent = user;
        li.appendChild(userSpan);

        if (cmdTag) {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'chat-cmd-tag';
            tagSpan.textContent = cmdTag;
            li.appendChild(tagSpan);
        }

        const msgSpan = document.createElement('span');
        msgSpan.className = 'chat-msg';
        msgSpan.textContent = msg;
        li.appendChild(msgSpan);

        this.el.liveChatFeed.prepend(li);
        while (this.el.liveChatFeed.children.length > 14) {
            this.el.liveChatFeed.lastChild.remove();
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.chatChaosTNTGame = new ChatChaosTNTGame();
});
