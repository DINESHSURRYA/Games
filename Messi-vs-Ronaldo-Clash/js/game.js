// Messi vs Ronaldo Clash — Full-Screen Game Orchestrator, Modes, Auto-Play & Broadcast HUD

class MessiVsRonaldoGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.sim = new MatchSimulation();
        this.renderer = new StadiumRenderer(this.canvas);

        // Persistent Preferences
        this.stadiumId = 'clasico';
        this.mode = 'match'; // 'match' | 'shootout' | 'versus' | 'auto'
        this.muted = false;
        this.playerLegend = 'messi'; // Left side Legend ('messi' | 'ronaldo')
        this.difficulty = 'pro';     // 'rookie' | 'pro' | 'goat'
        this.cpuVsCpu = false;
        this.tally = { messi: 0, ronaldo: 0 };

        // Live Match State
        this.state = 'start'; // 'start' | 'playing' | 'gameover'
        this.isPaused = false;
        this.isStopped = false;
        this.shieldCharges = 2;
        this.shieldRefillTimer = 0;

        // Full Showcase Auto-Director State (Stadiums, Modes, Chaos, Shields, Sides & Difficulty)
        this.autoStadiumTimer = 18;
        this.autoChaosTimer = 12;
        this.autoShieldTimer = 10;
        this.autoChaosCycle = 0;
        this.autoRematchTimer = 0;
        this.autoLastRematchSec = -1;
        this.autoMatchCount = 0;

        // Input States
        this.keys = {
            w: false, a: false, s: false, d: false,
            up: false, down: false, left: false, right: false
        };
        this.pendingP1Shoot = false;
        this.pendingP1Dash = false;
        this.pendingP1Power = false;
        this.pendingP2Shoot = false;
        this.pendingP2Dash = false;
        this.pendingP2Power = false;

        this.pointerDown = false;
        this.pointerX = null;
        this.pointerY = null;

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();
        this.applyStadium(this.stadiumId, false);
        this.applyLegendSelection(this.playerLegend, false);
        this.updateMuteUI();
        this.updateDifficultyUI();
        this.updateCpuBattleUI();
        this.updateTallyUI();
        this.resetMatchPreview();
        this.syncHUD();

        this.pushFeed('🏟️ Full-Screen Messi vs Ronaldo Clash ready! Hit Kick Off or Auto Both!', true);

        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
    }

    get rivalLegend() {
        return this.playerLegend === 'messi' ? 'ronaldo' : 'messi';
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('messi_vs_ronaldo_clash_v1');
            if (raw) {
                const d = JSON.parse(raw);
                if (d.stadiumId && STADIUMS[d.stadiumId]) this.stadiumId = d.stadiumId;
                if (typeof d.muted === 'boolean') { this.muted = d.muted; sound.setMuted(this.muted); }
                if (d.playerLegend === 'messi' || d.playerLegend === 'ronaldo') this.playerLegend = d.playerLegend;
                if (d.difficulty && AI_PRESETS[d.difficulty]) this.difficulty = d.difficulty;
                if (d.tally) this.tally = { messi: Number(d.tally.messi) || 0, ronaldo: Number(d.tally.ronaldo) || 0 };
            }
        } catch (e) { /* ignore */ }
    }

    saveStorage() {
        try {
            localStorage.setItem('messi_vs_ronaldo_clash_v1', JSON.stringify({
                stadiumId: this.stadiumId,
                muted: this.muted,
                playerLegend: this.playerLegend,
                difficulty: this.difficulty,
                tally: this.tally
            }));
        } catch (e) { /* ignore */ }
    }

    cacheDOM() {
        this.el = {
            stadiumBtnIcon: document.getElementById('stadiumBtnIcon'),
            stadiumBtnName: document.getElementById('stadiumBtnName'),
            muteBtn: document.getElementById('muteBtn'),
            pauseTopBtn: document.getElementById('pauseTopBtn'),
            pauseBtnIcon: document.getElementById('pauseBtnIcon'),
            pauseBtnLabel: document.getElementById('pauseBtnLabel'),
            stopTopBtn: document.getElementById('stopTopBtn'),
            restartTopBtn: document.getElementById('restartTopBtn'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            pauseOverlayEmoji: document.getElementById('pauseOverlayEmoji'),
            pauseOverlayTitle: document.getElementById('pauseOverlayTitle'),
            pauseOverlaySub: document.getElementById('pauseOverlaySub'),
            resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
            restartOverlayBtn: document.getElementById('restartOverlayBtn'),
            stopOverlayBtn: document.getElementById('stopOverlayBtn'),
            fullscreenBtn: document.getElementById('fullscreenBtn'),
            stadiumCycleBtn: document.getElementById('stadiumCycleBtn'),
            menuToggleBtn: document.getElementById('menuToggleBtn'),
            menuDrawer: document.getElementById('menuDrawer'),
            drawerCloseBtn: document.getElementById('drawerCloseBtn'),

            pickMessiCard: document.getElementById('pickMessiCard'),
            pickRonaldoCard: document.getElementById('pickRonaldoCard'),
            modalPickMessi: document.getElementById('modalPickMessi'),
            modalPickRonaldo: document.getElementById('modalPickRonaldo'),
            swapLegendBtn: document.getElementById('swapLegendBtn'),
            signatureBox: document.getElementById('signatureBox'),
            cpuBattleBtn: document.getElementById('cpuBattleBtn'),
            cpuBattleState: document.getElementById('cpuBattleState'),
            autoDockBtn: document.getElementById('autoDockBtn'),

            shootDockBtn: document.getElementById('shootDockBtn'),
            dashSkillBtn: document.getElementById('dashSkillBtn'),
            shieldSkillBtn: document.getElementById('shieldSkillBtn'),
            dashStatusBadge: document.getElementById('dashStatusBadge'),
            shieldStatusBadge: document.getElementById('shieldStatusBadge'),

            sbLeftBox: document.getElementById('sbLeftBox'),
            sbRightBox: document.getElementById('sbRightBox'),
            sbLeftImg: document.getElementById('sbLeftImg'),
            sbRightImg: document.getElementById('sbRightImg'),
            sbLeftName: document.getElementById('sbLeftName'),
            sbRightName: document.getElementById('sbRightName'),
            sbLeftRole: document.getElementById('sbLeftRole'),
            sbRightRole: document.getElementById('sbRightRole'),
            sbLeftScore: document.getElementById('sbLeftScore'),
            sbRightScore: document.getElementById('sbRightScore'),
            sbModeTag: document.getElementById('sbModeTag'),
            sbClock: document.getElementById('sbClock'),

            leftUltBox: document.getElementById('leftUltBox'),
            rightUltBox: document.getElementById('rightUltBox'),
            leftUltFill: document.getElementById('leftUltFill'),
            rightUltFill: document.getElementById('rightUltFill'),
            leftUltLabel: document.getElementById('leftUltLabel'),
            rightUltLabel: document.getElementById('rightUltLabel'),
            chaosActivePill: document.getElementById('chaosActivePill'),

            startOverlay: document.getElementById('startOverlay'),
            startModalSub: document.getElementById('startModalSub'),
            kickoffBtn: document.getElementById('kickoffBtn'),
            startCpuLiveBtn: document.getElementById('startCpuLiveBtn'),

            gameOverOverlay: document.getElementById('gameOverOverlay'),
            winnerPortraitImg: document.getElementById('winnerPortraitImg'),
            goTitle: document.getElementById('goTitle'),
            goSub: document.getElementById('goSub'),
            fsLeftName: document.getElementById('fsLeftName'),
            fsScoreText: document.getElementById('fsScoreText'),
            fsRightName: document.getElementById('fsRightName'),
            finalShotsVal: document.getElementById('finalShotsVal'),
            finalSavesVal: document.getElementById('finalSavesVal'),
            finalUltsVal: document.getElementById('finalUltsVal'),
            finalTrophyVal: document.getElementById('finalTrophyVal'),
            playAgainBtn: document.getElementById('playAgainBtn'),
            goSwapLegendBtn: document.getElementById('goSwapLegendBtn'),

            tallyMessi: document.getElementById('tallyMessi'),
            tallyRonaldo: document.getElementById('tallyRonaldo'),
            tallyMessiMini: document.getElementById('tallyMessiMini'),
            tallyRonaldoMini: document.getElementById('tallyRonaldoMini'),
            resetTallyBtn: document.getElementById('resetTallyBtn'),
            statShots: document.getElementById('statShots'),
            statSaves: document.getElementById('statSaves'),
            highlightFeed: document.getElementById('highlightFeed')
        };
    }

    bindEvents() {
        // Responsive full-screen canvas resize
        window.addEventListener('resize', () => this.renderer.resize());

        // Mode pills
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                this.setMode(btn.dataset.mode);
            });
        });

        // Legend pickers
        [this.el.pickMessiCard, this.el.pickRonaldoCard, this.el.modalPickMessi, this.el.modalPickRonaldo].forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                this.applyLegendSelection(btn.dataset.legend, true);
            });
        });

        this.el.swapLegendBtn.addEventListener('click', () => { sound.unlock(); this.swapLegend(); });
        this.el.goSwapLegendBtn.addEventListener('click', () => {
            sound.unlock();
            this.swapLegend();
            this.startGame();
        });

        // Menu drawer toggle
        this.el.menuToggleBtn.addEventListener('click', () => {
            this.el.menuDrawer.classList.toggle('hidden');
        });
        this.el.drawerCloseBtn.addEventListener('click', () => {
            this.el.menuDrawer.classList.add('hidden');
        });

        // Difficulty pills
        document.querySelectorAll('.diff-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                this.difficulty = btn.dataset.diff;
                this.updateDifficultyUI();
                this.syncScoreboardIdentities();
                this.saveStorage();
                this.pushFeed(`🎯 AI skill set to ${AI_PRESETS[this.difficulty].label.toUpperCase()}!`);
            });
        });

        // Auto-Play Both Sides triggers
        this.el.cpuBattleBtn.addEventListener('click', () => { sound.unlock(); this.toggleAutoBoth(); });
        this.el.autoDockBtn.addEventListener('click', () => { sound.unlock(); this.toggleAutoBoth(); });
        this.el.startCpuLiveBtn.addEventListener('click', () => { sound.unlock(); this.setMode('auto'); });

        // Header Tools
        this.el.stadiumCycleBtn.addEventListener('click', () => this.cycleStadium());
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        this.el.pauseTopBtn.addEventListener('click', () => { sound.unlock(); this.togglePause(); });
        this.el.stopTopBtn.addEventListener('click', () => { sound.unlock(); this.stopGame(); });
        this.el.resumeOverlayBtn.addEventListener('click', () => { sound.unlock(); this.resumeGame(); });
        this.el.restartOverlayBtn.addEventListener('click', () => { sound.unlock(); this.startGame(); });
        this.el.stopOverlayBtn.addEventListener('click', () => { sound.unlock(); this.stopGame(); });
        this.el.restartTopBtn.addEventListener('click', () => { sound.unlock(); this.startGame(); });
        this.el.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());

        // Start & Rematch
        this.el.kickoffBtn.addEventListener('click', () => { sound.unlock(); this.startGame(); });
        this.el.playAgainBtn.addEventListener('click', () => { sound.unlock(); this.startGame(); });

        // Bottom Dock Skill Triggers
        this.el.shootDockBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            sound.unlock();
            if (this.mode === 'shootout' && !this.cpuVsCpu && this.state === 'playing') {
                if (this.sim.shootout.turn === 'left' && this.sim.shootout.phase === 'aim') {
                    this.sim.shootout.charging = true;
                }
            } else {
                this.pendingP1Shoot = true;
            }
        });
        this.el.shootDockBtn.addEventListener('pointerup', () => {
            if (this.mode === 'shootout' && !this.cpuVsCpu && this.state === 'playing' && this.sim.shootout.charging) {
                this.sim.fireLeftShootoutKick(this.difficulty, this._simCallbacks());
            }
        });
        this.el.dashSkillBtn.addEventListener('click', () => { sound.unlock(); this.triggerP1Dash(); });
        this.el.shieldSkillBtn.addEventListener('click', () => { sound.unlock(); this.triggerP1ShieldOrPower(); });

        // Reset Tally
        this.el.resetTallyBtn.addEventListener('click', () => {
            this.tally = { messi: 0, ronaldo: 0 };
            this.updateTallyUI();
            this.saveStorage();
            this.pushFeed('🏆 All-Time GOAT Tally reset to 0 - 0!');
        });

        // Chaos Deck buttons
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                this.fireChaos(btn.dataset.chaos);
            });
        });

        // Full-Screen Canvas Pointer / Touch Controls
        this.canvas.addEventListener('pointerdown', (e) => {
            sound.unlock();
            if (this.state !== 'playing' || this.isPaused || this.isStopped) return;
            const pt = this.renderer.clientToArena(e.clientX, e.clientY);
            this.pointerDown = true;
            this.pointerX = pt.x;
            this.pointerY = pt.y;

            if (this.mode === 'shootout') {
                if (this.cpuVsCpu) return;
                const s = this.sim.shootout;
                if (s.turn === 'left' && s.phase === 'aim') {
                    this._updateShootoutAimFromPointer(pt);
                    s.charging = true;
                } else if (s.turn === 'right') {
                    const dir = pt.y < ARENA_H * 0.4 ? -1 : pt.y > ARENA_H * 0.6 ? 1 : 0;
                    this.sim.setPlayerKeeperDive(dir);
                }
            } else if (!this.cpuVsCpu) {
                const b = this.sim._nearestBallTo(this.sim.pLeft.x, this.sim.pLeft.y);
                if (b && Math.hypot(b.x - this.sim.pLeft.x, b.y - this.sim.pLeft.y) < 110) {
                    this.pendingP1Shoot = true;
                }
            }
        });

        window.addEventListener('pointermove', (e) => {
            if (this.state !== 'playing') return;
            if (!this.pointerDown && this.mode !== 'shootout') return;
            const pt = this.renderer.clientToArena(e.clientX, e.clientY);
            this.pointerX = pt.x;
            this.pointerY = pt.y;

            if (this.mode === 'shootout' && !this.cpuVsCpu && this.sim.shootout.turn === 'left' && this.sim.shootout.phase === 'aim') {
                this._updateShootoutAimFromPointer(pt);
            }
        });

        window.addEventListener('pointerup', () => {
            if (this.mode === 'shootout' && !this.cpuVsCpu && this.state === 'playing' && this.sim.shootout.charging) {
                this.sim.fireLeftShootoutKick(this.difficulty, this._simCallbacks());
            }
            this.pointerDown = false;
        });

        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            const k = e.key.toLowerCase();
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
                e.preventDefault();
            }
            sound.unlock();

            if (k === 'escape') {
                if (this.isPaused) { this.resumeGame(); return; }
                this.el.menuDrawer.classList.add('hidden');
                return;
            }
            if (k === 'k') { this.togglePause(); return; }
            if (k === 'backspace') { e.preventDefault(); this.stopGame(); return; }
            if (k === 't') { this.cycleStadium(); return; }
            if (k === 'm') { this.toggleMute(); return; }
            if (k === 'r') { this.startGame(); return; }
            if (k === 'f') { this.toggleFullscreen(); return; }
            if (k === 'x') { this.swapLegend(); return; }
            if (k === 'b') { this.toggleAutoBoth(); return; }

            if (this.isPaused || this.isStopped) {
                if (k === ' ' || k === 'enter') this.resumeGame();
                return;
            }

            const chaosMap = { '1': 'multiball', '2': 'giant_goals', '3': 'tornado', '4': 'full_ult', '5': 'ice_pitch' };
            if (chaosMap[k]) { this.fireChaos(chaosMap[k]); return; }

            if (this.state !== 'playing' && (k === ' ' || k === 'enter')) {
                this.startGame();
                return;
            }

            if (k === 'w') this.keys.w = true;
            if (k === 'a') this.keys.a = true;
            if (k === 's') this.keys.s = true;
            if (k === 'd') this.keys.d = true;
            if (k === 'arrowup') this.keys.up = true;
            if (k === 'arrowdown') this.keys.down = true;
            if (k === 'arrowleft') this.keys.left = true;
            if (k === 'arrowright') this.keys.right = true;

            if (this.state !== 'playing') return;

            if (this.mode === 'shootout') {
                if (this.cpuVsCpu) return;
                const s = this.sim.shootout;
                if (s.turn === 'left' && s.phase === 'aim') {
                    if (k === ' ') s.charging = true;
                    if (k === 'q') s.curve = Math.max(-1, s.curve - 0.28);
                    if (k === 'e') s.curve = Math.min(1, s.curve + 0.28);
                } else if (s.turn === 'right') {
                    if (k === 'w' || k === 'arrowup') this.sim.setPlayerKeeperDive(-1);
                    if (k === ' ' || k === 'a' || k === 'd') this.sim.setPlayerKeeperDive(0);
                    if (k === 's' || k === 'arrowdown') this.sim.setPlayerKeeperDive(1);
                }
                return;
            }

            if (k === ' ') this.pendingP1Shoot = true;
            if (k === 'q' || k === 'shift') this.triggerP1Dash();
            if (k === 'e') this.triggerP1ShieldOrPower();

            if (this.mode === 'versus' && !this.cpuVsCpu) {
                if (k === 'enter') this.pendingP2Shoot = true;
                if (k === '/') this.pendingP2Dash = true;
                if (k === '.') this.pendingP2Power = true;
            }
        });

        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'w') this.keys.w = false;
            if (k === 'a') this.keys.a = false;
            if (k === 's') this.keys.s = false;
            if (k === 'd') this.keys.d = false;
            if (k === 'arrowup') this.keys.up = false;
            if (k === 'arrowdown') this.keys.down = false;
            if (k === 'arrowleft') this.keys.left = false;
            if (k === 'arrowright') this.keys.right = false;

            if (k === ' ' && this.mode === 'shootout' && !this.cpuVsCpu && this.state === 'playing' && this.sim.shootout.charging) {
                this.sim.fireLeftShootoutKick(this.difficulty, this._simCallbacks());
            }
        });
    }

    _updateShootoutAimFromPointer(pt) {
        const s = this.sim.shootout;
        const gHalf = BASE_GOAL_H * 0.48;
        s.aimY = Math.max(ARENA_H / 2 - gHalf - 18, Math.min(ARENA_H / 2 + gHalf + 18, pt.y));
        const vertRatio = (pt.y - ARENA_H / 2) / 160;
        s.curve = Math.max(-1, Math.min(1, vertRatio * 0.95));
    }

    // =========================================================================
    // MODES, STADIUMS & LEGEND SELECTION
    // =========================================================================
    resetAutoDirectorTimers(quickStart = false) {
        this.autoStadiumTimer = quickStart ? 11 : 20 + Math.random() * 8;
        this.autoChaosTimer = quickStart ? 8 : 13 + Math.random() * 6;
        this.autoShieldTimer = quickStart ? 7 : 11 + Math.random() * 6;
    }

    stepAutoDirector(dt) {
        // 1. Auto-cycle Stadium theme (El Clásico -> World Cup -> Cyber Cage -> UCL Rain)
        this.autoStadiumTimer -= dt;
        if (this.autoStadiumTimer <= 0) {
            this.autoStadiumTimer = 20 + Math.random() * 8;
            this.cycleStadium();
            const st = STADIUMS[this.stadiumId];
            this.renderer.showBanner(`${st.icon} ${st.name.toUpperCase()}!`, st.tagline, st.glowLeft, 1.25);
        }

        if (this.mode === 'shootout') return;

        // 2. Auto-trigger Streamer Chaos Deck (3-Ball, Giant Goals, Tornado, 100% Ults, Ice Pitch)
        this.autoChaosTimer -= dt;
        if (this.autoChaosTimer <= 0) {
            this.autoChaosTimer = 13 + Math.random() * 6;
            const chaosOrder = ['multiball', 'giant_goals', 'tornado', 'full_ult', 'ice_pitch'];
            const pick = chaosOrder[this.autoChaosCycle % chaosOrder.length];
            this.autoChaosCycle++;
            this.fireChaos(pick);
        }

        // 3. Auto-deploy Energy Goal Shields for both AI sides during dangerous attacks or periodically
        this.autoShieldTimer -= dt;
        const leftThreat = this.sim.balls.some((b) => b.vx < -280 && b.x < ARENA_W * 0.42);
        const rightThreat = this.sim.balls.some((b) => b.vx > 280 && b.x > ARENA_W * 0.58);

        if (this.shieldCharges > 0 && this.sim.pLeft.shieldTimer <= 0 && (leftThreat || this.autoShieldTimer <= 0)) {
            this.shieldCharges--;
            this.sim.pLeft.shieldTimer = 3.4;
            sound.playPickup();
            this.renderer.spawnShockwave(PITCH_LEFT + 18, ARENA_H / 2, LEGENDS[this.sim.pLeft.legendId].primary, 130);
            this.pushFeed(`🛡️ ${LEGENDS[this.sim.pLeft.legendId].shortName} AI deployed Energy Goal Shield!`);
            this.autoShieldTimer = 11 + Math.random() * 6;
        } else if (this.sim.pRight.shieldTimer <= 0 && (rightThreat || this.autoShieldTimer <= 0)) {
            this.sim.pRight.shieldTimer = 3.4;
            sound.playPickup();
            this.renderer.spawnShockwave(PITCH_RIGHT - 18, ARENA_H / 2, LEGENDS[this.sim.pRight.legendId].primary, 130);
            this.pushFeed(`🛡️ ${LEGENDS[this.sim.pRight.legendId].shortName} AI deployed Energy Goal Shield!`);
            this.autoShieldTimer = 11 + Math.random() * 6;
        }
    }

    advanceAutoNextMatch() {
        this.autoMatchCount++;
        // Rotate between Full Auto Match and Auto Penalty/Free-Kick Shootout
        this.mode = (this.mode === 'shootout') ? 'auto' : 'shootout';
        this.cpuVsCpu = true;

        // Auto-cycle Stadium, AI Difficulty, and Swap Messi ↔ Ronaldo sides!
        this.cycleStadium();
        const diffs = ['pro', 'goat', 'rookie'];
        this.difficulty = diffs[(diffs.indexOf(this.difficulty) + 1) % diffs.length];
        this.updateDifficultyUI();
        this.playerLegend = this.playerLegend === 'messi' ? 'ronaldo' : 'messi';
        this.applyLegendSelection(this.playerLegend, false);

        this.updateModePillsUI();
        this.updateCpuBattleUI();
        this.resetAutoDirectorTimers(false);
        this.startGame();
    }

    toggleAutoBoth() {
        this.cpuVsCpu = !this.cpuVsCpu;
        this._clearAutoRematch();
        if (this.cpuVsCpu && this.mode === 'versus') {
            this.mode = 'auto';
        } else if (!this.cpuVsCpu && this.mode === 'auto') {
            this.mode = 'match';
        }
        this.updateModePillsUI();
        this.updateCpuBattleUI();
        this.syncScoreboardIdentities();
        this.syncHUD();

        if (this.cpuVsCpu) {
            this.resetAutoDirectorTimers(true);
            const modeLabel = this.mode === 'shootout' ? 'SHOOTOUT' : 'MATCH';
            this.renderer.showBanner('🤖 FULL AUTO MODE ON!', `Auto Stadiums, Modes, Chaos & Powers (${modeLabel})`, '#00f5d4', 1.45);
            this.pushFeed(`🤖 FULL AUTO MODE ON! Auto-cycling stadiums, modes, chaos, shields & sides!`, true);
            if (this.isStopped || this.state !== 'playing') this.startGame();
            else if (this.isPaused) this.resumeGame();
        } else {
            this.renderer.showBanner('🎮 MANUAL CONTROL!', 'You are back on the pitch!', '#facc15', 1.1);
            this.pushFeed('🎮 Auto-Play OFF — you are back in control!');
        }
    }

    updateModePillsUI() {
        const visualMode = (this.mode === 'auto' || (this.mode === 'match' && this.cpuVsCpu)) ? 'auto' : this.mode;
        document.querySelectorAll('.mode-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.mode === visualMode);
        });
    }

    setMode(newMode) {
        this._clearAutoRematch();
        if (newMode === 'auto') {
            this.mode = 'auto';
            this.cpuVsCpu = true;
            this.resetAutoDirectorTimers(true);
            this.el.startModalSub.innerHTML = '<b>🤖 FULL AUTO MODE:</b> Auto-cycling <b>Stadiums, Match/Shootout, Chaos Deck, Shields &amp; Sides</b> live!';
            this.updateModePillsUI();
            this.updateCpuBattleUI();
            this.startGame();
            return;
        }

        this.mode = newMode;
        if (newMode === 'match' || newMode === 'versus') {
            this.cpuVsCpu = false;
        }
        this.updateModePillsUI();
        this.updateCpuBattleUI();

        if (newMode === 'shootout') {
            this.el.startModalSub.innerHTML = 'Aim with <b>Mouse / W-S</b> • Curve <kbd>Q</kbd>/<kbd>E</kbd> • Fire <kbd>Space</kbd>/Click • Or press <kbd>B</kbd> for <b>Auto Shootout</b>!';
        } else if (newMode === 'versus') {
            this.el.startModalSub.innerHTML = '<b>P1 (Left):</b> <kbd>WASD</kbd>+<kbd>Space</kbd> • <b>P2 (Right):</b> <kbd>Arrows</kbd>+<kbd>Enter</kbd>!';
        } else {
            this.el.startModalSub.innerHTML = 'Move with <b>WASD / Arrows / Mouse Drag</b> • Shoot &amp; fire <b>Super Shots</b> with <kbd>Space</kbd> or Click!';
        }

        if (this.state === 'playing') {
            this.startGame();
        } else {
            this.resetMatchPreview();
            this.syncHUD();
        }
    }

    applyLegendSelection(legendId, resetIfIdle = true) {
        this.playerLegend = legendId === 'ronaldo' ? 'ronaldo' : 'messi';
        const isMessi = this.playerLegend === 'messi';

        this.el.pickMessiCard.classList.toggle('active', isMessi);
        this.el.pickRonaldoCard.classList.toggle('active', !isMessi);
        this.el.modalPickMessi.classList.toggle('active', isMessi);
        this.el.modalPickRonaldo.classList.toggle('active', !isMessi);

        const leg = LEGENDS[this.playerLegend];
        this.el.signatureBox.innerHTML = `<strong>${leg.ultimate.icon} ${leg.ultimate.name.toUpperCase()}:</strong> ${leg.ultimate.sub}`;
        this.el.goSwapLegendBtn.textContent = `⇄ Switch to ${LEGENDS[this.rivalLegend].shortName}`;

        if (this.state === 'playing') {
            this.sim.pLeft.legendId = this.playerLegend;
            this.sim.pRight.legendId = this.rivalLegend;
            this.sim.shootout.leftLegend = this.playerLegend;
            this.sim.shootout.rightLegend = this.rivalLegend;
            this.renderer.showBanner(`⇄ PLAYING AS ${leg.shortName}!`, leg.ultimate.name, leg.primary, 1.1);
            this.pushFeed(`⇄ Switched sides — now controlling ${leg.name} (${leg.tag})!`);
        } else if (resetIfIdle) {
            this.resetMatchPreview();
        }

        this.syncScoreboardIdentities();
        this.saveStorage();
    }

    swapLegend() {
        this.applyLegendSelection(this.playerLegend === 'messi' ? 'ronaldo' : 'messi', true);
    }

    applyStadium(id, save = true) {
        this.stadiumId = STADIUMS[id] ? id : 'clasico';
        const st = STADIUMS[this.stadiumId];
        document.body.setAttribute('data-stadium', this.stadiumId);
        this.el.stadiumBtnIcon.textContent = st.icon;
        this.el.stadiumBtnName.textContent = st.name;
        if (save) {
            this.saveStorage();
            this.pushFeed(`${st.icon} Stadium switched to ${st.name}!`);
        }
    }

    cycleStadium() {
        const idx = STADIUM_ORDER.indexOf(this.stadiumId);
        this.applyStadium(STADIUM_ORDER[(idx + 1) % STADIUM_ORDER.length], true);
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

    updateDifficultyUI() {
        document.querySelectorAll('.diff-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.diff === this.difficulty);
        });
    }

    updateCpuBattleUI() {
        this.el.cpuBattleBtn.classList.toggle('active', this.cpuVsCpu);
        this.el.cpuBattleState.textContent = this.cpuVsCpu ? 'ON' : 'OFF';
        this.el.autoDockBtn.classList.toggle('active', this.cpuVsCpu);
        this.el.autoDockBtn.innerHTML = this.cpuVsCpu ? '🤖 Auto ON <kbd>B</kbd>' : '🤖 Auto <kbd>B</kbd>';
    }

    updateTallyUI() {
        this.el.tallyMessi.textContent = this.tally.messi;
        this.el.tallyRonaldo.textContent = this.tally.ronaldo;
        this.el.tallyMessiMini.textContent = this.tally.messi;
        this.el.tallyRonaldoMini.textContent = this.tally.ronaldo;
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    }

    syncScoreboardIdentities() {
        const lLeg = LEGENDS[this.playerLegend];
        const rLeg = LEGENDS[this.rivalLegend];

        this.el.sbLeftImg.src = lLeg.imgSrc;
        this.el.sbRightImg.src = rLeg.imgSrc;
        this.el.sbLeftName.textContent = lLeg.shortName;
        this.el.sbRightName.textContent = rLeg.shortName;

        this.el.sbLeftBox.classList.toggle('messi-side', lLeg.id === 'messi');
        this.el.sbLeftBox.classList.toggle('ronaldo-side', lLeg.id === 'ronaldo');
        this.el.sbRightBox.classList.toggle('messi-side', rLeg.id === 'messi');
        this.el.sbRightBox.classList.toggle('ronaldo-side', rLeg.id === 'ronaldo');

        if (this.cpuVsCpu) {
            this.el.sbLeftRole.textContent = `AI ${AI_PRESETS[this.difficulty].label.toUpperCase()}`;
            this.el.sbRightRole.textContent = `AI ${AI_PRESETS[this.difficulty].label.toUpperCase()}`;
        } else if (this.mode === 'versus') {
            this.el.sbLeftRole.textContent = 'P1 WASD';
            this.el.sbRightRole.textContent = 'P2 ARROWS';
        } else {
            this.el.sbLeftRole.textContent = 'YOU';
            this.el.sbRightRole.textContent = `AI ${AI_PRESETS[this.difficulty].label.toUpperCase()}`;
        }
    }

    // =========================================================================
    // MATCH LIFECYCLE
    // =========================================================================
    _clearAutoRematch() {
        clearTimeout(this._autoRematchTimer);
        clearInterval(this._autoRematchInterval);
        this._autoRematchTimer = null;
        this._autoRematchInterval = null;
        this.autoRematchTimer = 0;
        this.autoLastRematchSec = -1;
    }

    resetMatchPreview() {
        this.sim.resetArena(this.playerLegend, this.rivalLegend);
        this.shieldCharges = 2;
        this.shieldRefillTimer = 0;
        this.syncScoreboardIdentities();
    }

    // =========================================================================
    // PAUSE / RESUME / RESTART / STOP SESSION CONTROLS
    // =========================================================================
    pauseGame() {
        if (this.state !== 'playing' || this.isPaused || this.isStopped) return;
        this.isPaused = true;
        Object.keys(this.keys).forEach((key) => { this.keys[key] = false; });
        this.pointerDown = false;
        this.updatePauseStopUI();
        this.pushFeed('⏸️ Match Paused.');
    }

    resumeGame() {
        if (this.isStopped || this.state !== 'playing') {
            this.startGame();
            return;
        }
        if (!this.isPaused) return;
        this.isPaused = false;
        this.updatePauseStopUI();
        this.pushFeed('▶️ Match Resumed!');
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

    stopGame() {
        this._clearAutoRematch();
        if (this.cpuVsCpu) {
            this.cpuVsCpu = false;
            if (this.mode === 'auto') this.mode = 'match';
            this.updateModePillsUI();
            this.updateCpuBattleUI();
        }
        this.isPaused = false;
        this.isStopped = true;
        this.state = 'start';
        Object.keys(this.keys).forEach((key) => { this.keys[key] = false; });
        this.pointerDown = false;
        this.resetMatchPreview();
        this.el.startOverlay.classList.add('hidden');
        this.el.gameOverOverlay.classList.add('hidden');
        this.syncHUD();
        this.updatePauseStopUI();
        this.pushFeed('⏹️ Match Stopped — click Play or Restart anytime.');
    }

    updatePauseStopUI() {
        const frozen = this.isPaused || this.isStopped;
        if (this.el.pauseTopBtn) {
            this.el.pauseTopBtn.classList.toggle('active', frozen);
            this.el.pauseBtnIcon.textContent = frozen ? '▶️' : '⏸️';
            this.el.pauseBtnLabel.textContent = this.isStopped ? 'Play' : (this.isPaused ? 'Resume' : 'Pause');
        }
        if (this.el.stopTopBtn) {
            this.el.stopTopBtn.classList.toggle('active', this.isStopped);
        }
        if (this.el.pauseOverlay) {
            this.el.pauseOverlay.classList.toggle('hidden', !frozen);
            if (this.isStopped) {
                this.el.pauseOverlayEmoji.textContent = '⏹️';
                this.el.pauseOverlayTitle.textContent = 'MATCH STOPPED';
                this.el.pauseOverlaySub.textContent = 'Match and Auto Mode stopped cleanly.';
                this.el.resumeOverlayBtn.innerHTML = '▶️ KICK OFF NEW MATCH <kbd>Space</kbd>';
                this.el.stopOverlayBtn.style.display = 'none';
            } else if (this.isPaused) {
                this.el.pauseOverlayEmoji.textContent = '⏸️';
                this.el.pauseOverlayTitle.textContent = 'MATCH PAUSED';
                this.el.pauseOverlaySub.textContent = 'Half-time breather — resume the GOAT clash right where you left off!';
                this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME MATCH <kbd>K</kbd>';
                this.el.stopOverlayBtn.style.display = '';
            }
        }
    }

    startGame() {
        this._clearAutoRematch();
        this.sim.resetArena(this.playerLegend, this.rivalLegend);
        this.shieldCharges = 2;
        this.shieldRefillTimer = 0;
        this.state = 'playing';
        this.isPaused = false;
        this.isStopped = false;
        this.el.startOverlay.classList.add('hidden');
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
        this.el.playAgainBtn.innerHTML = '🔄 REMATCH! <kbd>Space</kbd>';
        this.syncScoreboardIdentities();
        this.syncHUD();

        sound.playWhistle('start');
        const label = this.mode === 'shootout'
            ? (this.cpuVsCpu ? '🤖 AUTO SHOOTOUT!' : '🎯 PENALTY & FREE-KICK DUEL!')
            : this.cpuVsCpu
                ? '🤖 AUTO BATTLE: MESSI vs RONALDO!'
                : '⚽ KICK OFF! EL CLÁSICO!';
        this.renderer.showBanner(label, this.cpuVsCpu ? 'Both sides playing automatically!' : 'First whistle — show who is the GOAT!', '#facc15', 1.35);
        this.pushFeed(label, true);
    }

    triggerP1Dash() {
        if (this.state !== 'playing' || this.mode === 'shootout' || this.cpuVsCpu) return;
        this.pendingP1Dash = true;
    }

    triggerP1ShieldOrPower() {
        if (this.state !== 'playing' || this.mode === 'shootout' || this.cpuVsCpu) return;
        if (this.shieldCharges <= 0) return;

        const p = this.sim.pLeft;
        const b = this.sim._nearestBallTo(p.x, p.y);
        if (b && Math.hypot(b.x - p.x, b.y - p.y) < p.radius + BALL_RADIUS + 44) {
            this.shieldCharges--;
            this.pendingP1Power = true;
        } else if (p.shieldTimer <= 0) {
            this.shieldCharges--;
            p.shieldTimer = 3.2;
            sound.playPickup();
            this.renderer.spawnShockwave(PITCH_LEFT + 18, ARENA_H / 2, LEGENDS[p.legendId].primary, 130);
            this.pushFeed(`🛡️ ${LEGENDS[p.legendId].shortName} deployed Energy Goal Shield!`);
        }
    }

    fireChaos(type) {
        if (this.state !== 'playing') this.startGame();
        if (this.mode === 'shootout') this.setMode('match');
        sound.playChaos();
        this.renderer.addShake(12);
        this.sim.triggerChaos(type, {
            onBanner: (title, sub, color) => {
                this.renderer.showBanner(title, sub, color, 1.55);
                this.pushFeed(`📺 CHAOS DECK: ${title} — ${sub}`, true);
            }
        });
    }

    // =========================================================================
    // SIMULATION CALLBACKS & MAIN UPDATE LOOP
    // =========================================================================
    _simCallbacks() {
        return {
            onKick: (p, ball, isPower) => {
                sound.playKick(isPower ? 1.15 : 0.72, isPower);
                const leg = LEGENDS[p.legendId];
                this.renderer.spawnBurst(ball.x, ball.y, [leg.primary, '#ffffff'], isPower ? 22 : 10, isPower ? 300 : 180);
                if (isPower) this.renderer.addShake(9);
            },
            onSuperShot: (p, ball) => {
                const leg = LEGENDS[p.legendId];
                sound.playSuperShot(p.legendId);
                this.renderer.addShake(15);
                this.renderer.spawnShockwave(ball.x, ball.y, leg.primary, 175);
                this.renderer.spawnBurst(ball.x, ball.y, leg.trailColors, 40, 440);
                this.renderer.showBanner(leg.ultimate.callout, leg.ultimate.name.toUpperCase() + '!', leg.primary, 1.2);
                this.pushFeed(`🔥 ${leg.shortName} unleashed ${leg.ultimate.name}!`, true);
            },
            onTouch: (p, ball, intensity) => {
                if (intensity > 0.16) sound.playKick(intensity * 0.7, false);
            },
            onDash: (p) => {
                sound.playDash();
                this.renderer.spawnBurst(p.x, p.y, [LEGENDS[p.legendId].primary, '#fff'], 12, 180);
            },
            onPickup: (p, pk) => {
                sound.playPickup();
                this.renderer.spawnShockwave(pk.x, pk.y, '#facc15', 85);
                const names = { ult: '⚡ +38% GOAT Charge', speed: '🔥 Turbo Boots', shield: '🛡️ Goal Shield' };
                this.pushFeed(`${LEGENDS[p.legendId].shortName} grabbed ${names[pk.type]}!`);
            },
            onSave: (p, ball) => {
                sound.playSave();
                this.renderer.addShake(9);
                this.renderer.spawnShockwave(ball.x, ball.y, '#38bdf8', 110);
                this.renderer.showBanner('🧤 HERO SAVE!', `${LEGENDS[p.legendId].shortName} denies the shot!`, '#38bdf8', 1.0);
                this.pushFeed(`🧤 INSANE SAVE by ${LEGENDS[p.legendId].shortName}!`);
            },
            onPostClang: (x, y) => {
                sound.playPostClang();
                this.renderer.addShake(10);
                this.renderer.spawnBurst(x, y, ['#facc15', '#ffffff'], 20, 260);
            },
            onGoal: (scorerSide, legendId, ball, isExtraBall) => {
                const leg = LEGENDS[legendId];
                sound.playGoal(legendId);
                const goalX = scorerSide === 'left' ? PITCH_RIGHT : PITCH_LEFT;
                this.renderer.spawnGoalConfetti(goalX, legendId);
                const callout = leg.goalCallouts[Math.floor(Math.random() * leg.goalCallouts.length)];
                const sub = isExtraBall
                    ? `MULTI-BALL GOAL! ${this.sim.pLeft.goals} - ${this.sim.pRight.goals}`
                    : `${LEGENDS[this.playerLegend].shortName} ${this.sim.pLeft.goals} - ${this.sim.pRight.goals} ${LEGENDS[this.rivalLegend].shortName}`;
                this.renderer.showBanner(callout, sub, leg.primary, 1.45);
                this.pushFeed(`⚽ GOOOAL! ${leg.shortName} scores! (${this.sim.pLeft.goals}–${this.sim.pRight.goals})`, true);
                this.shieldCharges = Math.min(3, this.shieldCharges + 1);
            },
            onOvertime: () => {
                sound.playWhistle('start');
                this.renderer.showBanner('⚡ GOLDEN GOAL!', 'Next goal wins the GOAT Crown!', '#facc15', 1.7);
                this.pushFeed('⚡ TIED AT FULL TIME! GOLDEN GOAL OVERTIME!', true);
            },
            onMatchEnd: () => {
                this.finishMatch();
            },
            onShootoutKick: (legendId, isPower) => {
                if (isPower) sound.playSuperShot(legendId);
                else sound.playKick(0.95, false);
            },
            onShootoutResult: (scored, turn, title, sub, color, isSave, hitPost) => {
                if (scored) {
                    const legId = turn === 'left' ? this.playerLegend : this.rivalLegend;
                    sound.playGoal(legId);
                    this.renderer.spawnGoalConfetti(turn === 'left' ? PITCH_RIGHT : PITCH_LEFT, legId);
                } else if (isSave) {
                    sound.playSave();
                    this.renderer.addShake(10);
                } else if (hitPost) {
                    sound.playPostClang();
                    this.renderer.addShake(11);
                } else {
                    sound.playKick(0.5, false);
                }
                this.renderer.showBanner(title, sub, color, 1.38);
                this.pushFeed(`${title} (${this.sim.shootout.leftScore}–${this.sim.shootout.rightScore})`, scored);
            },
            onShootoutEnd: (winnerSide) => {
                this.finishMatch(winnerSide);
            }
        };
    }

    update(dt) {
        if (this.isPaused || this.isStopped) return;
        const stadium = STADIUMS[this.stadiumId];
        this.renderer.updateFX(dt, stadium);

        if (this.state !== 'playing') {
            if (this.state === 'gameover' && this.cpuVsCpu && this.autoRematchTimer > 0) {
                this.autoRematchTimer -= dt;
                const sec = Math.max(1, Math.ceil(this.autoRematchTimer));
                if (sec !== this.autoLastRematchSec) {
                    this.autoLastRematchSec = sec;
                    const nextLabel = this.mode === 'shootout' ? 'AUTO MATCH' : 'AUTO SHOOTOUT';
                    this.el.playAgainBtn.innerHTML = `🤖 NEXT ${nextLabel} IN ${sec}s...`;
                }
                if (this.autoRematchTimer <= 0) {
                    this.advanceAutoNextMatch();
                }
            }
            return;
        }

        if (this.cpuVsCpu) {
            this.stepAutoDirector(dt);
        }

        if (this.shieldCharges < 2) {
            this.shieldRefillTimer += dt;
            if (this.shieldRefillTimer >= 14) {
                this.shieldRefillTimer = 0;
                this.shieldCharges++;
            }
        }

        if (this.mode === 'shootout') {
            const s = this.sim.shootout;
            if (!this.cpuVsCpu && s.turn === 'left' && s.phase === 'aim') {
                const moveDir = (this.keys.s || this.keys.down ? 1 : 0) - (this.keys.w || this.keys.up ? 1 : 0);
                if (moveDir !== 0) {
                    const gHalf = BASE_GOAL_H * 0.48;
                    s.aimY = Math.max(ARENA_H / 2 - gHalf - 16, Math.min(ARENA_H / 2 + gHalf + 16, s.aimY + moveDir * 320 * dt));
                }
            }
            this.sim.stepShootout(dt, this.difficulty, this._simCallbacks(), this.cpuVsCpu);
            this.syncHUD();
            return;
        }

        let leftCtrl;
        let rightCtrl;

        if (this.cpuVsCpu || this.mode === 'auto') {
            const autoDiff = this.difficulty === 'rookie' ? 'pro' : this.difficulty;
            leftCtrl = this.sim.computeAIControls(this.sim.pLeft, autoDiff);
            rightCtrl = this.sim.computeAIControls(this.sim.pRight, autoDiff);
        } else if (this.mode === 'versus') {
            leftCtrl = {
                mx: (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0),
                my: (this.keys.s ? 1 : 0) - (this.keys.w ? 1 : 0),
                targetX: this.pointerDown ? this.pointerX : null,
                targetY: this.pointerDown ? this.pointerY : null,
                shoot: this.pendingP1Shoot,
                dash: this.pendingP1Dash,
                powerKick: this.pendingP1Power
            };
            rightCtrl = {
                mx: (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0),
                my: (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0),
                targetX: null,
                targetY: null,
                shoot: this.pendingP2Shoot,
                dash: this.pendingP2Dash,
                powerKick: this.pendingP2Power
            };
        } else {
            const mx = (this.keys.d || this.keys.right ? 1 : 0) - (this.keys.a || this.keys.left ? 1 : 0);
            const my = (this.keys.s || this.keys.down ? 1 : 0) - (this.keys.w || this.keys.up ? 1 : 0);
            leftCtrl = {
                mx,
                my,
                targetX: (mx === 0 && my === 0 && this.pointerDown) ? this.pointerX : null,
                targetY: (mx === 0 && my === 0 && this.pointerDown) ? this.pointerY : null,
                shoot: this.pendingP1Shoot,
                dash: this.pendingP1Dash,
                powerKick: this.pendingP1Power
            };
            rightCtrl = this.sim.computeAIControls(this.sim.pRight, this.difficulty);
        }

        this.pendingP1Shoot = false;
        this.pendingP1Dash = false;
        this.pendingP1Power = false;
        this.pendingP2Shoot = false;
        this.pendingP2Dash = false;
        this.pendingP2Power = false;

        this.sim.stepMatch(dt, { left: leftCtrl, right: rightCtrl }, this._simCallbacks());
        this.syncHUD();
    }

    finishMatch(forcedWinnerSide = null) {
        this.state = 'gameover';
        sound.playWhistle('fulltime');

        const isShootout = this.mode === 'shootout';
        const lScore = isShootout ? this.sim.shootout.leftScore : this.sim.pLeft.goals;
        const rScore = isShootout ? this.sim.shootout.rightScore : this.sim.pRight.goals;
        const winnerSide = forcedWinnerSide || (lScore >= rScore ? 'left' : 'right');
        const winnerLegendId = winnerSide === 'left' ? this.playerLegend : this.rivalLegend;
        const winLeg = LEGENDS[winnerLegendId];

        this.tally[winnerLegendId]++;
        this.updateTallyUI();
        this.saveStorage();

        sound.playGoal(winnerLegendId);
        this.renderer.spawnGoalConfetti(ARENA_W / 2, winnerLegendId);

        this.el.winnerPortraitImg.src = winLeg.imgSrc;
        this.el.goTitle.textContent = `${winLeg.shortName} IS THE GOAT! 👑`;
        this.el.goSub.textContent = winnerSide === 'left'
            ? (this.cpuVsCpu ? `${winLeg.name} wins the Auto Battle!` : `Victory! You dominated with ${winLeg.name}!`)
            : `${winLeg.name} takes the crown — demand an instant rematch!`;

        this.el.fsLeftName.textContent = LEGENDS[this.playerLegend].shortName;
        this.el.fsRightName.textContent = LEGENDS[this.rivalLegend].shortName;
        this.el.fsScoreText.textContent = `${lScore} - ${rScore}`;

        this.el.finalShotsVal.textContent = isShootout ? this.sim.shootout.leftHistory.length : this.sim.pLeft.shots;
        this.el.finalSavesVal.textContent = isShootout ? this.sim.shootout.rightHistory.filter((x) => x === 'miss').length : this.sim.pLeft.saves;
        this.el.finalUltsVal.textContent = this.sim.pLeft.ultsUsed;
        this.el.finalTrophyVal.textContent = `LM10 ${this.tally.messi} - ${this.tally.ronaldo} CR7`;

        this.el.gameOverOverlay.classList.remove('hidden');
        this.pushFeed(`👑 FULL TIME! ${winLeg.shortName} wins ${lScore}–${rScore}!`, true);

        if (this.cpuVsCpu) {
            this._clearAutoRematch();
            this.autoRematchTimer = 3.8;
            this.autoLastRematchSec = 4;
            const nextLabel = this.mode === 'shootout' ? 'AUTO MATCH' : 'AUTO SHOOTOUT';
            this.el.playAgainBtn.innerHTML = `🤖 NEXT ${nextLabel} IN 4s...`;
        }
    }

    syncHUD() {
        const isShootout = this.mode === 'shootout';
        if (isShootout) {
            const s = this.sim.shootout;
            this.el.sbLeftScore.textContent = s.leftScore;
            this.el.sbRightScore.textContent = s.rightScore;
            this.el.sbModeTag.textContent = s.hasWall ? 'FREE KICK' : 'PENALTY';
            this.el.sbClock.textContent = `R${s.round}`;
            this.el.sbClock.classList.remove('urgent');

            const pct = Math.round(s.power * 100);
            this.el.leftUltFill.style.width = `${s.turn === 'left' ? pct : 0}%`;
            this.el.rightUltFill.style.width = `${s.turn === 'right' ? 100 : 0}%`;
            this.el.leftUltLabel.textContent = s.turn === 'left' ? `🎯 ${pct}%` : '🧤 KEEP';
            this.el.rightUltLabel.textContent = s.turn === 'right' ? '🎯 SHOOT' : '🧤 KEEP';
            this.el.leftUltBox.classList.toggle('ready', s.turn === 'left' && s.power > 0.82);
            this.el.rightUltBox.classList.toggle('ready', s.turn === 'right');
            this.el.chaosActivePill.classList.add('hidden');
            return;
        }

        // Match / 2P / Auto HUD
        this.el.sbLeftScore.textContent = this.sim.pLeft.goals;
        this.el.sbRightScore.textContent = this.sim.pRight.goals;
        this.el.sbModeTag.textContent = this.sim.overtime ? 'GOLDEN' : (this.cpuVsCpu ? 'AUTO LIVE' : (this.mode === 'versus' ? '2P VS' : '1v1'));

        if (this.sim.overtime) {
            this.el.sbClock.textContent = 'OT';
            this.el.sbClock.classList.add('urgent');
        } else {
            const sec = Math.ceil(this.sim.timeLeft);
            const m = Math.floor(sec / 60);
            const s = sec % 60;
            this.el.sbClock.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            this.el.sbClock.classList.toggle('urgent', sec <= 15 && this.state === 'playing');
        }

        // Dual Ultimate Meters
        const lP = this.sim.pLeft;
        const rP = this.sim.pRight;
        const lPct = Math.floor(lP.ult);
        const rPct = Math.floor(rP.ult);
        const lIcon = LEGENDS[lP.legendId].ultimate.icon;
        const rIcon = LEGENDS[rP.legendId].ultimate.icon;

        this.el.leftUltFill.style.width = `${lPct}%`;
        this.el.rightUltFill.style.width = `${rPct}%`;
        this.el.leftUltLabel.textContent = lPct >= 100 ? `${lIcon} READY!` : `${lIcon} ${lPct}%`;
        this.el.rightUltLabel.textContent = rPct >= 100 ? `${rIcon} READY!` : `${rIcon} ${rPct}%`;
        this.el.leftUltBox.classList.toggle('ready', lPct >= 100);
        this.el.rightUltBox.classList.toggle('ready', rPct >= 100);

        // Skill Badges
        if (lP.dashCooldown > 0.05) {
            this.el.dashStatusBadge.textContent = lP.dashCooldown.toFixed(1) + 's';
            this.el.dashStatusBadge.classList.add('cooling');
        } else {
            this.el.dashStatusBadge.textContent = 'RDY';
            this.el.dashStatusBadge.classList.remove('cooling');
        }
        this.el.shieldStatusBadge.textContent = this.shieldCharges;
        this.el.shieldStatusBadge.classList.toggle('cooling', this.shieldCharges <= 0);

        this.el.statShots.textContent = lP.shots;
        this.el.statSaves.textContent = lP.saves;

        // Active Chaos Pill
        const c = this.sim.chaos;
        const activeChaos = [];
        if (c.multiballTimer > 0) activeChaos.push(`⚽ 3-BALL ${Math.ceil(c.multiballTimer)}s`);
        if (c.giantGoalTimer > 0) activeChaos.push(`🥅 BIG GOALS ${Math.ceil(c.giantGoalTimer)}s`);
        if (c.tornadoTimer > 0) activeChaos.push(`🌪️ TORNADO ${Math.ceil(c.tornadoTimer)}s`);
        if (c.iceTimer > 0) activeChaos.push(`❄️ ICE PITCH ${Math.ceil(c.iceTimer)}s`);

        if (activeChaos.length > 0) {
            this.el.chaosActivePill.textContent = activeChaos.join(' • ');
            this.el.chaosActivePill.classList.remove('hidden');
        } else {
            this.el.chaosActivePill.classList.add('hidden');
        }
    }

    pushFeed(text, isEpic = false) {
        const li = document.createElement('li');
        li.className = 'feed-item' + (isEpic ? ' epic' : '');
        li.textContent = text;
        this.el.highlightFeed.prepend(li);
        while (this.el.highlightFeed.children.length > 16) {
            this.el.highlightFeed.removeChild(this.el.highlightFeed.lastChild);
        }
    }

    renderFrame() {
        this.renderer.render(this.sim, this.mode, this.stadiumId, this.playerLegend, this.rivalLegend);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.messiRonaldoGame = new MessiVsRonaldoGame();
});
