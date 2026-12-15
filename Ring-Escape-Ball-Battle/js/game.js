// Ring Escape Ball Battle — Core Game Orchestrator, Modes, Auto Director & Controls

class RingEscapeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.engine = new RingEscapeEngine();
        this.renderer = new RingEscapeRenderer(this.canvas);

        // Preferences & persistent stats
        this.mode = 'escape'; // 'escape' | 'grow' | 'multiply' | 'duel'
        this.themeId = 'cyber';
        this.scaleId = 'pentatonic';
        this.rivalryId = 'messi_ronaldo';
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.muted = false;

        this.totalRingsShattered = 0;
        this.totalEscapes = 0;
        this.bestScore = 0;
        this.duelScores = {};
        for (const id of RIVALRY_ORDER) {
            this.duelScores[id] = { a: 0, b: 0 };
        }

        // Round state
        this.score = 0;
        this.peakSpeed = 0;
        this.lastNoteName = 'READY';
        this.isPaused = false;
        this.isStopped = false;
        this.isRoundOver = false;
        this.victoryCelebrationTimer = 0;
        this.newRecordHit = false;

        // Tactical power charges [Q / W / E]
        this.powerCharges = { split: 3, shatter: 2, boost: 3 };

        // Timed modifiers (Boost + Chaos Deck)
        this.modifierTimers = {
            boost: 0,
            hyperspeed: 0,
            widegaps: 0,
            rainbow: 0
        };
        this.activeChaosLabel = '';

        // Full Auto Mode showcase director
        this.autoPlay = false;
        this.autoNextRoundTimer = 0;
        this.autoThemeTimer = 18;
        this.autoScaleTimer = 22;
        this.autoPowerTimer = 9;
        this.autoChaosTimer = 11;
        this.autoKickTimer = 5.5;
        this.autoPowerCycle = 0;
        this.autoChaosCycle = 0;
        this.autoRoundCount = 0;

        this.loadStorage();
        this.cacheDOM();
        this.wireEngineCallbacks();
        this.bindEvents();

        this.applyTheme(this.themeId, false);
        this.applyScale(this.scaleId, false);
        this.renderRivalryGrid();
        this.syncDuelScoreboard();
        this.applyLayout(this.layout, false);
        this.updateAutoPlayUI();
        this.updateMuteUI();
        this.startNewRound(this.mode);

        // BackgroundRuntime keeps simulation, auto mode & timers ticking even in background tabs
        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('ring_escape_ball_battle_save_v1');
            if (raw) {
                const data = JSON.parse(raw);
                if (data.themeId && THEMES[data.themeId]) this.themeId = data.themeId;
                if (data.scaleId && MUSICAL_SCALES[data.scaleId]) this.scaleId = data.scaleId;
                if (data.rivalryId && DUEL_RIVALRIES[data.rivalryId]) this.rivalryId = data.rivalryId;
                if (['studio', 'wide16x9', 'solo', 'shorts'].includes(data.layout)) this.layout = data.layout;
                if (typeof data.muted === 'boolean') {
                    this.muted = data.muted;
                    soundFX.setMuted(this.muted);
                }
                if (typeof data.totalRingsShattered === 'number') this.totalRingsShattered = data.totalRingsShattered;
                if (typeof data.totalEscapes === 'number') this.totalEscapes = data.totalEscapes;
                if (typeof data.bestScore === 'number') this.bestScore = data.bestScore;
                if (data.duelScores && typeof data.duelScores === 'object') {
                    for (const id of RIVALRY_ORDER) {
                        if (data.duelScores[id]) {
                            this.duelScores[id] = {
                                a: Number(data.duelScores[id].a) || 0,
                                b: Number(data.duelScores[id].b) || 0
                            };
                        }
                    }
                }
                if (typeof data.autoPlay === 'boolean') this.autoPlay = data.autoPlay;
            }
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem('ring_escape_ball_battle_save_v1', JSON.stringify({
                themeId: this.themeId,
                scaleId: this.scaleId,
                rivalryId: this.rivalryId,
                layout: this.layout,
                muted: this.muted,
                totalRingsShattered: this.totalRingsShattered,
                totalEscapes: this.totalEscapes,
                bestScore: this.bestScore,
                duelScores: this.duelScores,
                autoPlay: this.autoPlay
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
            scaleBtnIcon: document.getElementById('scaleBtnIcon'),
            scaleBtnName: document.getElementById('scaleBtnName'),
            scaleCycleBtn: document.getElementById('scaleCycleBtn'),
            themeCycleBtn: document.getElementById('themeCycleBtn'),
            autoPlayBtn: document.getElementById('autoPlayBtn'),
            autoBtnLabel: document.getElementById('autoBtnLabel'),
            soloAutoBtn: document.getElementById('soloAutoBtn'),
            soloToggleBtn: document.getElementById('soloToggleBtn'),
            soloBtnLabel: document.getElementById('soloBtnLabel'),
            soloExitBtn: document.getElementById('soloExitBtn'),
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
            soloPauseBtn: document.getElementById('soloPauseBtn'),
            soloStopBtn: document.getElementById('soloStopBtn'),
            soloRestartBtn: document.getElementById('soloRestartBtn'),
            soloFsBtn: document.getElementById('soloFsBtn'),
            soloScaleBtn: document.getElementById('soloScaleBtn'),
            soloThemeBtn: document.getElementById('soloThemeBtn'),
            soloRingsVal: document.getElementById('soloRingsVal'),
            soloScoreVal: document.getElementById('soloScoreVal'),
            soloEscapesVal: document.getElementById('soloEscapesVal'),
            rivalryCard: document.getElementById('rivalryCard'),
            rivalryModePill: document.getElementById('rivalryModePill'),
            rivalryGrid: document.getElementById('rivalryGrid'),
            duelEmojiA: document.getElementById('duelEmojiA'),
            duelNameA: document.getElementById('duelNameA'),
            duelScoreA: document.getElementById('duelScoreA'),
            duelEmojiB: document.getElementById('duelEmojiB'),
            duelNameB: document.getElementById('duelNameB'),
            duelScoreB: document.getElementById('duelScoreB'),
            lastNotePill: document.getElementById('lastNotePill'),
            splitCount: document.getElementById('splitCount'),
            shatterCount: document.getElementById('shatterCount'),
            boostCount: document.getElementById('boostCount'),
            sqSplit: document.getElementById('sqSplit'),
            sqShatter: document.getElementById('sqShatter'),
            sqBoost: document.getElementById('sqBoost'),
            sqScaleBtn: document.getElementById('sqScaleBtn'),
            sqThemeBtn: document.getElementById('sqThemeBtn'),
            powerSplitBtn: document.getElementById('powerSplitBtn'),
            powerShatterBtn: document.getElementById('powerShatterBtn'),
            powerBoostBtn: document.getElementById('powerBoostBtn'),
            scoreValue: document.getElementById('scoreValue'),
            ringsLeftValue: document.getElementById('ringsLeftValue'),
            timerValue: document.getElementById('timerValue'),
            modeMetricLabel: document.getElementById('modeMetricLabel'),
            modeMetricValue: document.getElementById('modeMetricValue'),
            escapeProgressWrap: document.getElementById('escapeProgressWrap'),
            escapeProgressTitle: document.getElementById('escapeProgressTitle'),
            escapeProgressStatus: document.getElementById('escapeProgressStatus'),
            escapeProgressFill: document.getElementById('escapeProgressFill'),
            canvasFrame: document.getElementById('canvasFrame'),
            chaosBadge: document.getElementById('chaosBadge'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            pauseOverlayEmoji: document.getElementById('pauseOverlayEmoji'),
            pauseOverlayTitle: document.getElementById('pauseOverlayTitle'),
            pauseOverlaySub: document.getElementById('pauseOverlaySub'),
            resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
            restartOverlayBtn: document.getElementById('restartOverlayBtn'),
            stopOverlayBtn: document.getElementById('stopOverlayBtn'),
            roundOverOverlay: document.getElementById('roundOverOverlay'),
            roundOverEmoji: document.getElementById('roundOverEmoji'),
            roundOverTitle: document.getElementById('roundOverTitle'),
            roundOverSubtitle: document.getElementById('roundOverSubtitle'),
            finalScoreVal: document.getElementById('finalScoreVal'),
            finalTimeVal: document.getElementById('finalTimeVal'),
            finalBouncesVal: document.getElementById('finalBouncesVal'),
            finalEscapesVal: document.getElementById('finalEscapesVal'),
            newRecordRibbon: document.getElementById('newRecordRibbon'),
            playAgainBtn: document.getElementById('playAgainBtn'),
            speedPeakPill: document.getElementById('speedPeakPill'),
            statRingsShattered: document.getElementById('statRingsShattered'),
            statEscapes: document.getElementById('statEscapes'),
            statBounces: document.getElementById('statBounces'),
            statBestScore: document.getElementById('statBestScore'),
            highlightFeed: document.getElementById('highlightFeed')
        };
    }

    wireEngineCallbacks() {
        this.engine.onBounce = (ball, ring, hitX, hitY, intensity) => {
            const theme = THEMES[this.themeId] || THEMES.cyber;
            const ringColor = this.renderer.getRingColor(ring, theme, this.engine.modifiers.rainbow);
            const note = soundFX.playBounce(intensity, this.engine.balls.length, ring.index);
            const showNote = this.engine.balls.length <= 12 || Math.random() < 0.3;

            this.lastNoteName = note.name;
            this.renderer.spawnBounceFX(hitX, hitY, ringColor, note.name, showNote);

            const scoreMult = this.engine.modifiers.rainbow ? 2 : 1;
            this.addScore(Math.round((15 + ring.index * 5) * scoreMult));

            if (this.mode === 'grow' && ball.bounces % 4 === 0) {
                this.renderer.spawnFloatingText(ball.x, ball.y - ball.r - 12, `SIZE ${Math.round(ball.r)}px!`, '#fde047', 0.95);
            }
        };

        this.engine.onRingShatter = (ring, ball, reason, ringsRemaining, spawnedCount) => {
            const theme = THEMES[this.themeId] || THEMES.cyber;
            const { cx, cy } = this.engine.getCenter();
            const color = this.renderer.getRingColor(ring, theme, this.engine.modifiers.rainbow);
            const gapMult = this.engine.modifiers.widegaps ? 1.85 : 1.0;
            const isFinal = ringsRemaining === 0;

            soundFX.playRingShatter(ring.index, this.engine.totalRings);
            this.renderer.spawnRingShatterFX(cx, cy, ring, color, gapMult, isFinal);

            this.totalRingsShattered++;
            const scoreMult = this.engine.modifiers.rainbow ? 2 : 1;
            const pts = Math.round((250 + ring.index * 80) * scoreMult);
            this.addScore(pts);
            this.saveStorage();

            if (reason === 'overfill') {
                this.renderer.spawnFloatingText(cx, cy - 30, `🎈 OVERFILL SHATTER! +${pts}`, '#fde047', 1.25);
                this.pushFeed(`🎈 Giant ball overfilled & shattered Ring #${ring.index + 1}!`, true);
            } else if (spawnedCount > 0) {
                this.renderer.spawnFloatingText(
                    ball ? ball.x : cx,
                    (ball ? ball.y : cy) - 18,
                    `✨ 2X MULTIPLY! (${this.engine.balls.length} BALLS)`,
                    '#f472b6',
                    1.15
                );
                this.pushFeed(`✨ Ring #${ring.index + 1} shattered → ${this.engine.balls.length} musical balls!`);
            } else if (this.mode === 'duel' && ball) {
                this.renderer.spawnFloatingText(
                    ball.x,
                    ball.y - 22,
                    `${ball.emoji} ${ball.name} BROKE RING #${ring.index + 1}!`,
                    ball.color,
                    1.08
                );
                this.pushFeed(`${ball.emoji} ${ball.name} shattered Ring #${ring.index + 1}!`);
            } else if (isFinal) {
                this.renderer.spawnFloatingText(cx, cy - 20, `🏆 FINAL RING SHATTERED!`, '#fde047', 1.38);
            } else {
                this.renderer.spawnFloatingText(cx, cy - ring.radius * 0.45, `💥 RING SHATTERED! +${pts}`, color, 1.05);
            }

            this.syncHUD();
        };

        this.engine.onBallCollide = (mx, my, a, b) => {
            this.renderer.spawnClickKickFX(mx, my, a.team ? '#fde047' : a.color);
        };

        this.engine.onRoundComplete = (winnerBall, reason) => {
            this.totalEscapes++;
            const bonus = this.engine.modifiers.rainbow ? 2000 : 1000;
            this.addScore(bonus);
            soundFX.playVictory();

            if (this.mode === 'duel' && winnerBall && winnerBall.team) {
                const tally = this.duelScores[this.rivalryId] || { a: 0, b: 0 };
                if (winnerBall.team === 'a') tally.a++;
                else tally.b++;
                this.duelScores[this.rivalryId] = tally;
                this.syncDuelScoreboard();
                const rival = DUEL_RIVALRIES[this.rivalryId];
                this.pushFeed(`🏆 ${winnerBall.emoji} ${winnerBall.name} WINS THE DUEL! (${rival.a.emoji} ${tally.a} - ${tally.b} ${rival.b.emoji})`, true);
            } else {
                this.pushFeed(`🏆 ALL ${this.engine.totalRings} RINGS ESCAPED in ${this.engine.roundElapsed.toFixed(1)}s! (+${bonus} pts)`, true);
            }

            this.saveStorage();
            this.victoryCelebrationTimer = this.autoPlay ? 1.55 : 1.35;
            this.syncHUD();
        };
    }

    bindEvents() {
        const getCanvasCoords = (clientX, clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            return {
                x: ((clientX - rect.left) / Math.max(1, rect.width)) * ARENA_W,
                y: ((clientY - rect.top) / Math.max(1, rect.height)) * ARENA_H
            };
        };

        // Interactive click/tap on canvas gives ball(s) a crisp impulse kick toward cursor!
        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            soundFX.unlock();
            if (this.isPaused || this.isStopped) return;
            if (this.isRoundOver) {
                this.startNewRound(this.mode);
                return;
            }
            const pt = getCanvasCoords(e.clientX, e.clientY);
            this.engine.applyImpulseKick(pt.x, pt.y);
            soundFX.playKick();
            const theme = THEMES[this.themeId] || THEMES.cyber;
            this.renderer.spawnClickKickFX(pt.x, pt.y, theme.accent);
        });

        // 4 Game Mode pills (header & solo dock)
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playUI();
                this.startNewRound(btn.dataset.mode);
            });
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playUI();
                this.startNewRound(btn.dataset.soloMode);
            });
        });

        // Theme & Scale cycling
        this.el.themeCycleBtn.addEventListener('click', () => { soundFX.unlock(); this.cycleTheme(); });
        this.el.sqThemeBtn.addEventListener('click', () => { soundFX.unlock(); this.cycleTheme(); });
        this.el.soloThemeBtn.addEventListener('click', () => { soundFX.unlock(); this.cycleTheme(); });

        this.el.scaleCycleBtn.addEventListener('click', () => { soundFX.unlock(); this.cycleScale(); });
        this.el.sqScaleBtn.addEventListener('click', () => { soundFX.unlock(); this.cycleScale(); });
        this.el.soloScaleBtn.addEventListener('click', () => { soundFX.unlock(); this.cycleScale(); });

        document.querySelectorAll('[data-scale]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.applyScale(btn.dataset.scale, true);
                soundFX.playUI();
            });
        });

        // Auto Mode toggle
        this.el.autoPlayBtn.addEventListener('click', () => { soundFX.unlock(); this.toggleAutoPlay(); });
        this.el.soloAutoBtn.addEventListener('click', () => { soundFX.unlock(); this.toggleAutoPlay(); });

        // Pause / Resume / Restart / Stop
        this.el.pauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.soloPauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.stopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.soloStopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.resumeOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.resumeGame(); });
        this.el.restartOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        this.el.stopOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.stopGame(); });
        this.el.restartTopBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        this.el.soloRestartBtn.addEventListener('click', () => { soundFX.unlock(); this.restartGame(); });
        this.el.playAgainBtn.addEventListener('click', () => { soundFX.unlock(); this.startNewRound(this.mode); });

        // Layout toggles (Studio, 16:9 Full, Solo 100vw×100vh, 9:16 Shorts)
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

        // Mute & Browser Fullscreen
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        this.el.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.el.soloFsBtn.addEventListener('click', () => this.toggleFullscreen());

        // Tactical Powers [Q / W / E]
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.triggerPower(btn.dataset.power);
            });
        });

        // Streamer Chaos Deck [1-5]
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.triggerChaos(btn.dataset.chaos);
            });
        });

        // Keyboard hotkeys
        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            soundFX.unlock();

            switch (e.code) {
                case 'Space':
                case 'Enter':
                    e.preventDefault();
                    if (this.isPaused || this.isStopped) this.resumeGame();
                    else if (this.isRoundOver) this.startNewRound(this.mode);
                    else {
                        this.engine.applyImpulseKick(null, null);
                        soundFX.playKick();
                        const { cx, cy } = this.engine.getCenter();
                        this.renderer.spawnClickKickFX(cx, cy, (THEMES[this.themeId] || THEMES.cyber).accent);
                    }
                    break;
                case 'KeyQ': this.triggerPower('split'); break;
                case 'KeyW': this.triggerPower('shatter'); break;
                case 'KeyE': this.triggerPower('boost'); break;
                case 'Digit1': this.triggerChaos('reverse'); break;
                case 'Digit2': this.triggerChaos('hyperspeed'); break;
                case 'Digit3': this.triggerChaos('swarm'); break;
                case 'Digit4': this.triggerChaos('widegaps'); break;
                case 'Digit5': this.triggerChaos('rainbow'); break;
                case 'KeyS': this.cycleScale(); break;
                case 'KeyT': this.cycleTheme(); break;
                case 'KeyO': this.toggleAutoPlay(); break;
                case 'KeyK': this.togglePause(); break;
                case 'KeyR': this.restartGame(); break;
                case 'Backspace':
                    e.preventDefault();
                    this.stopGame();
                    break;
                case 'KeyP':
                    this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true);
                    break;
                case 'KeyG':
                    this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true);
                    break;
                case 'KeyV':
                    this.cycleLayout();
                    break;
                case 'KeyM': this.toggleMute(); break;
                case 'KeyF': this.toggleFullscreen(); break;
                case 'Escape':
                    if (this.isPaused) this.resumeGame();
                    else if (this.layout === 'solo') this.applyLayout('studio', true);
                    break;
            }
        });

        window.addEventListener('resize', () => this.syncViewportGeometry());
        document.addEventListener('fullscreenchange', () => setTimeout(() => this.syncViewportGeometry(), 60));
    }

    startNewRound(mode) {
        this.mode = GAME_MODES[mode] ? mode : 'escape';

        document.querySelectorAll('.mode-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((p) => {
            p.classList.toggle('active', p.dataset.soloMode === this.mode);
        });

        this.el.rivalryCard.classList.toggle('duel-highlight', this.mode === 'duel');
        this.el.rivalryModePill.textContent = this.mode === 'duel' ? 'ACTIVE DUEL' : '1v1 ARENA';

        this.score = 0;
        this.peakSpeed = 0;
        this.lastNoteName = 'READY';
        this.isPaused = false;
        this.isStopped = false;
        this.isRoundOver = false;
        this.victoryCelebrationTimer = 0;
        this.newRecordHit = false;
        this.powerCharges = { split: 3, shatter: 2, boost: 3 };
        this.modifierTimers = { boost: 0, hyperspeed: 0, widegaps: 0, rainbow: 0 };
        this.engine.modifiers = { boost: false, hyperspeed: false, widegaps: false, rainbow: false };
        this.activeChaosLabel = '';

        this.el.roundOverOverlay.classList.add('hidden');
        this.el.chaosBadge.classList.add('hidden');
        this.el.canvasFrame.classList.remove('rainbow-glow');
        this.el.escapeProgressWrap.classList.remove('overdrive-active');

        soundFX.resetMelody();
        this.renderer.clearFX();
        this.engine.reset(this.mode, this.themeId, this.rivalryId);

        const modeSpec = GAME_MODES[this.mode];
        this.el.escapeProgressTitle.textContent = `${modeSpec.icon} ${modeSpec.name.toUpperCase()}`;
        this.el.escapeProgressStatus.textContent = modeSpec.subtitle;

        this.updatePauseStopUI();
        this.syncHUD();
    }

    addScore(pts) {
        this.score += pts;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            if (!this.newRecordHit && this.score >= 500) {
                this.newRecordHit = true;
            }
            this.saveStorage();
        }
    }

    // =========================================================================
    // TACTICAL POWERS [Q / W / E]
    // =========================================================================
    triggerPower(power, fromAuto = false) {
        if (this.isPaused || this.isStopped || this.isRoundOver) return;
        if ((this.powerCharges[power] || 0) <= 0) {
            if (!fromAuto) {
                const { cx, cy } = this.engine.getCenter();
                this.renderer.spawnFloatingText(cx, cy - 40, 'No charges left this round!', '#94a3b8', 0.9);
            }
            return;
        }

        const { cx, cy } = this.engine.getCenter();

        if (power === 'split') {
            const spawned = this.engine.splitBall();
            if (!spawned) return;
            this.powerCharges.split--;
            soundFX.playPower('split');
            this.renderer.spawnClickKickFX(spawned.x, spawned.y, spawned.color);
            this.renderer.spawnFloatingText(spawned.x, spawned.y - 20, '🪩 SPLIT BALL +1!', '#00f5d4', 1.12);
            this.pushFeed(`🪩 Split Ball +1! (${this.engine.balls.length} active balls)`);
        } else if (power === 'shatter') {
            const shattered = this.engine.shatterInnermostRing('power');
            if (!shattered) return;
            this.powerCharges.shatter--;
            soundFX.playPower('shatter');
            this.pushFeed(`💥 Shattered Inner Ring #${shattered.index + 1} with Power!`);
        } else if (power === 'boost') {
            this.powerCharges.boost--;
            this.modifierTimers.boost = 6.0;
            this.engine.modifiers.boost = true;
            this.engine.applyImpulseKick(null, null);
            soundFX.playPower('boost');
            this.renderer.addShake(6);
            this.renderer.spawnFloatingText(cx, cy - 35, '🚀 TURBO GRAVITY (6s)!', '#fde047', 1.2);
            this.pushFeed('🚀 Turbo Gravity activated — hyper-charged bounces!');
        }

        this.syncHUD();
    }

    // =========================================================================
    // STREAMER CHAOS DECK [1 - 5]
    // =========================================================================
    triggerChaos(eventType) {
        if (this.isPaused || this.isStopped || this.isRoundOver) return;
        const { cx, cy } = this.engine.getCenter();

        if (eventType === 'reverse') {
            this.engine.reverseRingSpin();
            soundFX.playPower('reverse');
            this.renderer.addShake(5);
            this.renderer.spawnFloatingText(cx, cy - 42, '🔄 REVERSE RING SPIN!', '#38bdf8', 1.22);
            this.pushFeed('🔄 Streamer Chaos: Reversed all ring spin directions!', true);
        } else if (eventType === 'hyperspeed') {
            this.modifierTimers.hyperspeed = 8.0;
            this.engine.modifiers.hyperspeed = true;
            soundFX.playPower('boost');
            this.renderer.addShake(8);
            this.renderer.spawnFloatingText(cx, cy - 42, '⚡ 2X HYPER SPEED!', '#facc15', 1.28);
            this.pushFeed('⚡ Streamer Chaos: 2X Hyper Speed for 8 seconds!', true);
        } else if (eventType === 'swarm') {
            const spawned = this.engine.spawnSwarm(5);
            soundFX.playPower('split');
            this.renderer.addShake(7);
            this.renderer.spawnFloatingText(cx, cy - 42, `💥 +${spawned.length} BONUS BALLS!`, '#f472b6', 1.25);
            this.pushFeed(`💥 Streamer Chaos: +${spawned.length} Bonus Balls unleashed! (${this.engine.balls.length} total)`, true);
        } else if (eventType === 'widegaps') {
            this.modifierTimers.widegaps = 8.0;
            this.engine.modifiers.widegaps = true;
            soundFX.playPower('shatter');
            this.renderer.spawnFloatingText(cx, cy - 42, '🕳️ GIANT GAPS (8s)!', '#34d399', 1.25);
            this.pushFeed('🕳️ Streamer Chaos: Giant Escape Gaps unlocked!', true);
        } else if (eventType === 'rainbow') {
            this.modifierTimers.rainbow = 10.0;
            this.engine.modifiers.rainbow = true;
            soundFX.playPower('rainbow');
            this.renderer.addShake(6);
            this.renderer.spawnFloatingText(cx, cy - 42, '🌈 RAINBOW OVERDRIVE 2X!', '#fde047', 1.3);
            this.pushFeed('🌈 Streamer Chaos: Rainbow Overdrive + 2X Score!', true);
        }

        this.syncChaosUI();
        this.syncHUD();
    }

    syncChaosUI() {
        const labels = [];
        if (this.modifierTimers.rainbow > 0) labels.push(`🌈 RAINBOW ${Math.ceil(this.modifierTimers.rainbow)}s`);
        if (this.modifierTimers.hyperspeed > 0) labels.push(`⚡ 2X SPEED ${Math.ceil(this.modifierTimers.hyperspeed)}s`);
        if (this.modifierTimers.widegaps > 0) labels.push(`🕳️ GIANT GAPS ${Math.ceil(this.modifierTimers.widegaps)}s`);
        if (this.modifierTimers.boost > 0) labels.push(`🚀 TURBO ${Math.ceil(this.modifierTimers.boost)}s`);

        this.activeChaosLabel = labels.join('  •  ');
        const hasAny = labels.length > 0;
        this.el.chaosBadge.classList.toggle('hidden', !hasAny);
        if (hasAny) {
            this.el.chaosBadge.textContent = labels[0];
        }
        this.el.canvasFrame.classList.toggle('rainbow-glow', this.modifierTimers.rainbow > 0);
        this.el.escapeProgressWrap.classList.toggle('overdrive-active', hasAny);
    }

    // =========================================================================
    // MAIN SIMULATION UPDATE & RENDER LOOP
    // =========================================================================
    update(dt) {
        if (this.isPaused || this.isStopped) return;

        // Tick active timers (Boost + Chaos Deck)
        let modChanged = false;
        for (const key of ['boost', 'hyperspeed', 'widegaps', 'rainbow']) {
            if (this.modifierTimers[key] > 0) {
                this.modifierTimers[key] = Math.max(0, this.modifierTimers[key] - dt);
                this.engine.modifiers[key] = this.modifierTimers[key] > 0;
                modChanged = true;
            }
        }
        if (modChanged) this.syncChaosUI();

        // Step physics & visual particle FX
        this.engine.step(dt);
        this.renderer.updateFX(dt, this.engine, THEMES[this.themeId] || THEMES.cyber);

        const avgSpd = this.engine.getAverageBallSpeed();
        if (avgSpd > this.peakSpeed) this.peakSpeed = avgSpd;

        // Handle post-escape celebratory free-flight before showing summary / auto next round
        if (this.engine.roundWon && !this.isRoundOver) {
            this.victoryCelebrationTimer -= dt;
            if (this.victoryCelebrationTimer <= 0) {
                this.showRoundComplete();
            }
        } else if (this.isRoundOver) {
            if (this.autoPlay) {
                this.autoNextRoundTimer -= dt;
                if (this.autoNextRoundTimer <= 0) {
                    this.advanceAutoNextRound();
                }
            }
        } else if (this.autoPlay) {
            this.stepAutoDirector(dt);
        }

        this.syncHUD();
    }

    showRoundComplete() {
        this.isRoundOver = true;
        const winner = this.engine.winnerBall;

        if (this.mode === 'duel' && winner && winner.team) {
            const rival = DUEL_RIVALRIES[this.rivalryId];
            this.el.roundOverEmoji.textContent = winner.emoji || '🏆';
            this.el.roundOverTitle.textContent = `${winner.name} WINS!`;
            const tally = this.duelScores[this.rivalryId] || { a: 0, b: 0 };
            this.el.roundOverSubtitle.textContent = `${rival.title} Series: ${rival.a.emoji} ${tally.a} – ${tally.b} ${rival.b.emoji}`;
        } else if (this.engine.winReason === 'overfill') {
            this.el.roundOverEmoji.textContent = '🎈';
            this.el.roundOverTitle.textContent = 'MEGA OVERFILL!';
            this.el.roundOverSubtitle.textContent = `Ball grew to ${Math.round(this.engine.getMaxBallRadius())}px & shattered every ring!`;
        } else {
            this.el.roundOverEmoji.textContent = '🏆';
            this.el.roundOverTitle.textContent = 'ALL RINGS ESCAPED!';
            this.el.roundOverSubtitle.textContent = `Cleared all ${this.engine.totalRings} neon rings with ${this.engine.balls.length} glowing ball${this.engine.balls.length > 1 ? 's' : ''}!`;
        }

        this.el.finalScoreVal.textContent = this.score.toLocaleString();
        this.el.finalTimeVal.textContent = `${this.engine.roundElapsed.toFixed(1)}s`;
        this.el.finalBouncesVal.textContent = this.engine.bouncesTotal.toLocaleString();
        this.el.finalEscapesVal.textContent = this.totalEscapes.toLocaleString();
        this.el.newRecordRibbon.classList.toggle('hidden', !this.newRecordHit);

        this.el.roundOverOverlay.classList.remove('hidden');
        this.autoNextRoundTimer = 2.0;
    }

    renderFrame() {
        this.renderer.render(this.engine, {
            themeId: this.themeId,
            rivalryId: this.rivalryId,
            duelScores: this.duelScores,
            activeChaosLabel: this.activeChaosLabel
        });
    }

    syncHUD() {
        const ringsLeft = this.engine.getAliveRingCount();
        const total = Math.max(1, this.engine.totalRings);
        const pct = Math.round(((total - ringsLeft) / total) * 100);

        this.el.scoreValue.textContent = this.score.toLocaleString();
        this.el.ringsLeftValue.textContent = `${ringsLeft}/${total}`;
        this.el.timerValue.textContent = `${this.engine.roundElapsed.toFixed(1)}s`;

        if (this.mode === 'grow') {
            this.el.modeMetricLabel.textContent = 'BALL SIZE';
            this.el.modeMetricValue.textContent = `${Math.round(this.engine.getMaxBallRadius())}px`;
        } else if (this.mode === 'duel') {
            const tally = this.duelScores[this.rivalryId] || { a: 0, b: 0 };
            this.el.modeMetricLabel.textContent = 'DUEL';
            this.el.modeMetricValue.textContent = `${tally.a}-${tally.b}`;
        } else {
            this.el.modeMetricLabel.textContent = 'BALLS';
            this.el.modeMetricValue.textContent = `${this.engine.balls.length}`;
        }

        this.el.escapeProgressFill.style.width = `${pct}%`;
        this.el.lastNotePill.textContent = `♪ ${this.lastNoteName}`;

        // Solo floating HUD
        this.el.soloRingsVal.textContent = `${ringsLeft}`;
        this.el.soloScoreVal.textContent = this.score.toLocaleString();
        this.el.soloEscapesVal.textContent = this.totalEscapes.toLocaleString();

        // Power charges
        this.el.splitCount.textContent = this.powerCharges.split;
        this.el.shatterCount.textContent = this.powerCharges.shatter;
        this.el.boostCount.textContent = this.powerCharges.boost;
        this.el.sqSplit.textContent = this.powerCharges.split;
        this.el.sqShatter.textContent = this.powerCharges.shatter;
        this.el.sqBoost.textContent = this.powerCharges.boost;
        this.el.powerSplitBtn.disabled = this.powerCharges.split <= 0;
        this.el.powerShatterBtn.disabled = this.powerCharges.shatter <= 0;
        this.el.powerBoostBtn.disabled = this.powerCharges.boost <= 0;

        // Telemetry
        this.el.statRingsShattered.textContent = this.totalRingsShattered.toLocaleString();
        this.el.statEscapes.textContent = this.totalEscapes.toLocaleString();
        this.el.statBounces.textContent = this.engine.bouncesTotal.toLocaleString();
        this.el.statBestScore.textContent = this.bestScore.toLocaleString();
        this.el.speedPeakPill.textContent = `Peak ${this.peakSpeed} px/s`;
    }

    // =========================================================================
    // FULL AUTO MODE SHOWCASE DIRECTOR [O]
    // =========================================================================
    resetAutoDirectorTimers(quickStart = false) {
        this.autoThemeTimer = quickStart ? 11 : 19 + Math.random() * 6;
        this.autoScaleTimer = quickStart ? 15 : 23 + Math.random() * 6;
        this.autoPowerTimer = quickStart ? 5.5 : 8.5 + Math.random() * 4;
        this.autoChaosTimer = quickStart ? 7.5 : 11 + Math.random() * 5;
        this.autoKickTimer = 4.2 + Math.random() * 2;
    }

    toggleAutoPlay(forceState) {
        this.autoPlay = typeof forceState === 'boolean' ? forceState : !this.autoPlay;
        this.updateAutoPlayUI();
        this.saveStorage();

        if (this.autoPlay) {
            if (this.isStopped || this.isRoundOver) this.startNewRound(this.mode);
            else if (this.isPaused) this.resumeGame();
            this.resetAutoDirectorTimers(true);
            const { cx, cy } = this.engine.getCenter();
            this.renderer.spawnFloatingText(cx, cy - 60, '🤖 FULL AUTO MODE ON!', '#00f5d4', 1.2);
            this.pushFeed('🤖 AUTO MODE ON — Cycling modes, themes, scales, duels, powers & chaos!', true);
        } else {
            this.pushFeed('🎮 Manual Control Restored!');
        }
    }

    stepAutoDirector(dt) {
        // 1. Periodic smart impulse kick keeps action lively & high-energy
        this.autoKickTimer -= dt;
        if (this.autoKickTimer <= 0) {
            this.autoKickTimer = 4.5 + Math.random() * 2.5;
            const inner = this.engine.getInnermostAliveRing();
            if (inner) {
                const { cx, cy } = this.engine.getCenter();
                const gx = cx + Math.cos(inner.angle) * inner.radius;
                const gy = cy + Math.sin(inner.angle) * inner.radius;
                this.engine.applyImpulseKick(gx, gy);
            }
        }

        // 2. Auto-cycle visual themes
        this.autoThemeTimer -= dt;
        if (this.autoThemeTimer <= 0) {
            this.autoThemeTimer = 20 + Math.random() * 6;
            this.cycleTheme();
            const t = THEMES[this.themeId];
            const { cx, cy } = this.engine.getCenter();
            this.renderer.spawnFloatingText(cx, cy - 75, `${t.icon} THEME: ${t.name.toUpperCase()}`, '#38bdf8', 1.08);
            this.pushFeed(`🤖 Auto Theme → ${t.icon} ${t.name}`);
        }

        // 3. Auto-cycle musical synth scales
        this.autoScaleTimer -= dt;
        if (this.autoScaleTimer <= 0) {
            this.autoScaleTimer = 24 + Math.random() * 6;
            this.cycleScale();
            const s = MUSICAL_SCALES[this.scaleId];
            this.pushFeed(`🤖 Auto Scale → ${s.icon} ${s.name}`);
        }

        // 4. Auto-trigger tactical powers [split / shatter / boost]
        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0) {
            this.autoPowerTimer = 8 + Math.random() * 4;
            const order = ['boost', 'split', 'shatter'];
            const p = order[this.autoPowerCycle % order.length];
            this.autoPowerCycle++;
            if ((this.powerCharges[p] || 0) <= 0) {
                this.powerCharges[p] = 1; // keep auto showcase energetic
            }
            // Don't split balls in 1v1 Duel or Grow mode unless intended; favor boost/shatter there
            if (p === 'split' && (this.mode === 'duel' || this.mode === 'grow')) {
                this.triggerPower('boost', true);
            } else {
                this.triggerPower(p, true);
            }
        }

        // 5. Auto-trigger Streamer Chaos Deck events
        this.autoChaosTimer -= dt;
        if (this.autoChaosTimer <= 0) {
            this.autoChaosTimer = 11 + Math.random() * 5;
            const chaosOrder = this.mode === 'duel'
                ? ['reverse', 'hyperspeed', 'widegaps', 'rainbow']
                : ['reverse', 'hyperspeed', 'swarm', 'widegaps', 'rainbow'];
            const ev = chaosOrder[this.autoChaosCycle % chaosOrder.length];
            this.autoChaosCycle++;
            this.triggerChaos(ev);
        }
    }

    advanceAutoNextRound() {
        this.autoRoundCount++;
        const modes = ['escape', 'grow', 'multiply', 'duel'];
        const nextMode = modes[(modes.indexOf(this.mode) + 1) % modes.length];

        // Cycle theme, scale & rivalry automatically between rounds!
        this.cycleTheme();
        this.cycleScale();
        if (nextMode === 'duel') {
            const nextRival = RIVALRY_ORDER[(RIVALRY_ORDER.indexOf(this.rivalryId) + 1) % RIVALRY_ORDER.length];
            this.selectRivalry(nextRival, false);
        }

        this.resetAutoDirectorTimers(false);
        this.startNewRound(nextMode);
        const { cx, cy } = this.engine.getCenter();
        this.renderer.spawnFloatingText(cx, cy - 55, `🤖 AUTO NEXT: ${GAME_MODES[nextMode].name.toUpperCase()}!`, '#fde047', 1.15);
    }

    updateAutoPlayUI() {
        if (this.el.autoPlayBtn) {
            this.el.autoPlayBtn.classList.toggle('active', this.autoPlay);
            this.el.autoBtnLabel.textContent = this.autoPlay ? 'Auto: ON' : 'Auto Mode';
        }
        if (this.el.soloAutoBtn) {
            this.el.soloAutoBtn.classList.toggle('active', this.autoPlay);
            this.el.soloAutoBtn.textContent = this.autoPlay ? '🤖 Auto: ON' : '🤖 Auto: OFF';
        }
    }

    // =========================================================================
    // PAUSE / RESUME / RESTART / STOP CONTROLS
    // =========================================================================
    pauseGame() {
        if (this.isRoundOver || this.isStopped || this.isPaused) return;
        this.isPaused = true;
        this.updatePauseStopUI();
        this.pushFeed('⏸️ Game Paused.');
    }

    resumeGame() {
        if (this.isStopped) {
            this.startNewRound(this.mode);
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
        if (this.isRoundOver) return;
        if (this.isPaused) this.resumeGame();
        else this.pauseGame();
    }

    restartGame() {
        this.startNewRound(this.mode);
    }

    stopGame() {
        if (this.autoPlay) {
            this.toggleAutoPlay(false);
        }
        this.isPaused = false;
        this.isStopped = true;
        this.isRoundOver = false;
        this.el.roundOverOverlay.classList.add('hidden');
        this.el.chaosBadge.classList.add('hidden');
        this.el.canvasFrame.classList.remove('rainbow-glow');
        this.el.escapeProgressWrap.classList.remove('overdrive-active');
        this.renderer.clearFX();
        this.updatePauseStopUI();
        this.pushFeed('⏹️ Game Stopped — press Play or Restart anytime.');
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
        }
        if (this.el.stopBtn) {
            this.el.stopBtn.classList.toggle('active', this.isStopped);
        }
        if (this.el.pauseOverlay) {
            this.el.pauseOverlay.classList.toggle('hidden', !frozen);
            if (this.isStopped) {
                this.el.pauseOverlayEmoji.textContent = '⏹️';
                this.el.pauseOverlayTitle.textContent = 'GAME STOPPED';
                this.el.pauseOverlaySub.textContent = 'Simulation & Auto Mode stopped cleanly.';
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
    // THEMES, MUSICAL SCALES, RIVALRIES & LAYOUTS
    // =========================================================================
    cycleTheme() {
        const nextId = THEME_ORDER[(THEME_ORDER.indexOf(this.themeId) + 1) % THEME_ORDER.length];
        this.applyTheme(nextId, true);
        soundFX.playUI();
    }

    applyTheme(themeId, persist = true) {
        this.themeId = THEMES[themeId] ? themeId : 'cyber';
        const theme = THEMES[this.themeId];
        document.body.dataset.theme = this.themeId;
        this.engine.themeId = this.themeId;

        this.el.brandBadge.textContent = theme.icon;
        this.el.themeTagline.textContent = theme.tagline;
        this.el.themeBtnIcon.textContent = theme.icon;
        this.el.themeBtnName.textContent = theme.shortName;

        // Re-tint non-duel balls smoothly to the new theme
        if (this.mode !== 'duel') {
            this.engine.balls.forEach((b, i) => {
                const c = theme.ballColors[i % theme.ballColors.length];
                b.color = c;
                b.glow = c;
            });
        }

        if (persist) this.saveStorage();
    }

    cycleScale() {
        const nextId = SCALE_ORDER[(SCALE_ORDER.indexOf(this.scaleId) + 1) % SCALE_ORDER.length];
        this.applyScale(nextId, true);
        soundFX.playUI();
    }

    applyScale(scaleId, persist = true) {
        this.scaleId = MUSICAL_SCALES[scaleId] ? scaleId : 'pentatonic';
        const scale = MUSICAL_SCALES[this.scaleId];
        soundFX.setScale(this.scaleId);

        this.el.scaleBtnIcon.textContent = scale.icon;
        this.el.scaleBtnName.textContent = scale.shortName;

        document.querySelectorAll('[data-scale]').forEach((chip) => {
            chip.classList.toggle('active', chip.dataset.scale === this.scaleId);
        });

        if (persist) this.saveStorage();
    }

    renderRivalryGrid() {
        this.el.rivalryGrid.innerHTML = RIVALRY_ORDER.map((id) => {
            const r = DUEL_RIVALRIES[id];
            const active = id === this.rivalryId ? 'active' : '';
            return `<button class="rivalry-chip ${active}" data-rivalry="${id}">${r.title}</button>`;
        }).join('');

        this.el.rivalryGrid.querySelectorAll('[data-rivalry]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playUI();
                this.selectRivalry(btn.dataset.rivalry, true);
            });
        });
    }

    selectRivalry(rivalryId, startDuelNow = true) {
        if (!DUEL_RIVALRIES[rivalryId]) return;
        this.rivalryId = rivalryId;
        this.engine.rivalryId = rivalryId;
        this.el.rivalryGrid.querySelectorAll('[data-rivalry]').forEach((b) => {
            b.classList.toggle('active', b.dataset.rivalry === this.rivalryId);
        });
        this.syncDuelScoreboard();
        this.saveStorage();
        if (startDuelNow) {
            this.startNewRound('duel');
            this.pushFeed(`⚔️ Duel Rivalry: ${DUEL_RIVALRIES[rivalryId].title}!`, true);
        }
    }

    syncDuelScoreboard() {
        const rival = DUEL_RIVALRIES[this.rivalryId] || DUEL_RIVALRIES.messi_ronaldo;
        const tally = this.duelScores[this.rivalryId] || { a: 0, b: 0 };

        this.el.duelEmojiA.textContent = rival.a.emoji;
        this.el.duelNameA.textContent = rival.a.name;
        this.el.duelScoreA.textContent = tally.a;
        this.el.duelScoreA.style.color = rival.a.color;

        this.el.duelEmojiB.textContent = rival.b.emoji;
        this.el.duelNameB.textContent = rival.b.name;
        this.el.duelScoreB.textContent = tally.b;
        this.el.duelScoreB.style.color = rival.b.color;
    }

    syncViewportGeometry() {
        const prevW = ARENA_W;
        const targetW = this.layout === 'solo'
            ? Math.max(540, Math.round(ARENA_H * (window.innerWidth / Math.max(1, window.innerHeight))))
            : 540;
        setRingArenaWidth(targetW);

        if (prevW !== ARENA_W) {
            this.engine.recenterAfterResize(prevW);
            this.renderer.reseedStars();
        }
        this.renderer.resize();
    }

    cycleLayout() {
        const order = ['studio', 'wide16x9', 'solo', 'shorts'];
        const next = order[(order.indexOf(this.layout) + 1) % order.length];
        this.applyLayout(next, true);
    }

    applyLayout(layout, persist = true) {
        this.layout = ['studio', 'wide16x9', 'solo', 'shorts'].includes(layout) ? layout : 'studio';
        document.body.dataset.layout = this.layout;

        this.el.soloToggleBtn.classList.toggle('active', this.layout === 'solo');
        this.el.soloBtnLabel.textContent = this.layout === 'solo' ? 'Studio' : 'Full Game';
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

    pushFeed(msg, isEpic = false) {
        const li = document.createElement('li');
        li.className = isEpic ? 'feed-item epic' : 'feed-item';
        li.textContent = msg;
        this.el.highlightFeed.prepend(li);
        while (this.el.highlightFeed.children.length > 9) {
            this.el.highlightFeed.lastChild.remove();
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.ringEscapeGame = new RingEscapeGame();
});
