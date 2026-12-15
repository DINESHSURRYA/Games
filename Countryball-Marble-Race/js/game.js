// Countryball Marble Race — Game Orchestrator, Auto Mode, Modes, Powers, Chaos & Leaderboard

const MODE_ORDER = ['worldcup', 'elimination', 'lava'];
const MODE_META = {
    worldcup:    { title: '🏆 WORLD CUP GRAND PRIX', sub: '32-Nation Championship Mega-Course!' },
    elimination: { title: '⚔️ ELIMINATION KNOCKOUT', sub: '4-Round Knockout Tournament (32 → 16 → 8 → 4 → 1)!' },
    lava:        { title: '🌋 RISING LAVA SURVIVAL', sub: 'Outrun the Molten Lava Wall or get vaporized!' }
};

class CountryballMarbleGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.renderer = new MarbleRaceRenderer(this.canvas);
        this.engine = new MarbleRaceEngine({
            onEvent: (type, payload) => this.handleEngineEvent(type, payload)
        });

        // Persistent Preferences & All-Time Leaderboard
        this.themeId = 'stadium';
        this.mode = 'worldcup';
        this.layout = 'studio';
        this.muted = false;
        this.autoMode = false;
        this.countryWins = {}; // { IND: 3, BRA: 2, ... }
        this.totalRaces = 0;

        // Session State
        this.raceNumber = 0;
        this.isPaused = false;
        this.isStopped = false;
        this.powerCharges = { boost: 3, shake: 3, slowmo: 2 };
        this.uiRefreshTimer = 0;
        this.bannerTimer = 0;
        this.lastLeadFeedTime = 0;

        // Auto Mode Director Timers
        this.autoNextTimer = 0;
        this.autoPowerTimer = 7.5;
        this.autoChaosTimer = 10.5;
        this.autoThemeTimer = 18;
        this.autoPowerIdx = 0;
        this.autoChaosIdx = 0;

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();

        this.applyTheme(this.themeId, false);
        this.applyLayout(this.layout, false);
        this.updateAutoModeUI();
        this.updateMuteUI();
        this.renderLeaderboard();

        // Start immediately into an active live race!
        this.startNewRace(this.mode);

        // Background-safe 60fps loop (runs smoothly even in background/occluded tabs!)
        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('countryball_marble_race_save_v1');
            if (!raw) return;
            const data = JSON.parse(raw);
            if (data.themeId && THEMES[data.themeId]) this.themeId = data.themeId;
            if (['studio', 'wide16x9', 'solo', 'shorts'].includes(data.layout)) this.layout = data.layout;
            if (MODE_META[data.mode]) this.mode = data.mode;
            if (typeof data.muted === 'boolean') {
                this.muted = data.muted;
                soundFX.setMuted(this.muted);
            }
            if (typeof data.autoMode === 'boolean') this.autoMode = data.autoMode;
            if (data.countryWins && typeof data.countryWins === 'object') this.countryWins = data.countryWins;
            if (typeof data.totalRaces === 'number') this.totalRaces = data.totalRaces;
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem('countryball_marble_race_save_v1', JSON.stringify({
                themeId: this.themeId,
                layout: this.layout,
                mode: this.mode,
                muted: this.muted,
                autoMode: this.autoMode,
                countryWins: this.countryWins,
                totalRaces: this.totalRaces
            }));
        } catch (e) {
            // ignore quota errors
        }
    }

    cacheDOM() {
        this.el = {
            brandBadge: document.getElementById('brandBadge'),
            themeTagline: document.getElementById('themeTagline'),
            themeCycleBtn: document.getElementById('themeCycleBtn'),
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

            liveCountPill: document.getElementById('liveCountPill'),
            standingsList: document.getElementById('standingsList'),
            powerBoostBtn: document.getElementById('powerBoostBtn'),
            powerShakeBtn: document.getElementById('powerShakeBtn'),
            powerSlowmoBtn: document.getElementById('powerSlowmoBtn'),
            boostCount: document.getElementById('boostCount'),
            shakeCount: document.getElementById('shakeCount'),
            slowmoCount: document.getElementById('slowmoCount'),
            sqBoost: document.getElementById('sqBoost'),
            sqShake: document.getElementById('sqShake'),
            sqSlowmo: document.getElementById('sqSlowmo'),
            sqThemeBtn: document.getElementById('sqThemeBtn'),

            leaderFlagImg: document.getElementById('leaderFlagImg'),
            leaderCodeVal: document.getElementById('leaderCodeVal'),
            aliveCountVal: document.getElementById('aliveCountVal'),
            raceTimerVal: document.getElementById('raceTimerVal'),
            raceNumVal: document.getElementById('raceNumVal'),
            progressWrap: document.getElementById('progressWrap'),
            progressTitle: document.getElementById('progressTitle'),
            progressStatus: document.getElementById('progressStatus'),
            progressFill: document.getElementById('progressFill'),
            actionBanner: document.getElementById('actionBanner'),
            actionBannerText: document.getElementById('actionBannerText'),
            canvasFrame: document.getElementById('canvasFrame'),
            modifierBadge: document.getElementById('modifierBadge'),

            soloFloatHud: document.getElementById('soloFloatHud'),
            soloLeaderVal: document.getElementById('soloLeaderVal'),
            soloAliveVal: document.getElementById('soloAliveVal'),
            soloTimeVal: document.getElementById('soloTimeVal'),
            soloPauseBtn: document.getElementById('soloPauseBtn'),
            soloStopBtn: document.getElementById('soloStopBtn'),
            soloRestartBtn: document.getElementById('soloRestartBtn'),
            soloFsBtn: document.getElementById('soloFsBtn'),
            soloExitBtn: document.getElementById('soloExitBtn'),
            soloThemeBtn: document.getElementById('soloThemeBtn'),

            pauseOverlay: document.getElementById('pauseOverlay'),
            pauseOverlayEmoji: document.getElementById('pauseOverlayEmoji'),
            pauseOverlayTitle: document.getElementById('pauseOverlayTitle'),
            pauseOverlaySub: document.getElementById('pauseOverlaySub'),
            resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
            restartOverlayBtn: document.getElementById('restartOverlayBtn'),
            stopOverlayBtn: document.getElementById('stopOverlayBtn'),

            victoryOverlay: document.getElementById('victoryOverlay'),
            winnerFlagCanvas: document.getElementById('winnerFlagCanvas'),
            winnerCountryTitle: document.getElementById('winnerCountryTitle'),
            victorySubtitle: document.getElementById('victorySubtitle'),
            podiumList: document.getElementById('podiumList'),
            finalTimeVal: document.getElementById('finalTimeVal'),
            finalLeadsVal: document.getElementById('finalLeadsVal'),
            finalWinsVal: document.getElementById('finalWinsVal'),
            autoNextNotice: document.getElementById('autoNextNotice'),
            playAgainBtn: document.getElementById('playAgainBtn'),

            totalRacesPill: document.getElementById('totalRacesPill'),
            leaderboardList: document.getElementById('leaderboardList'),
            resetLeaderboardBtn: document.getElementById('resetLeaderboardBtn'),
            commentaryFeed: document.getElementById('commentaryFeed')
        };
    }

    bindEvents() {
        // Canvas click to cheer a marble or nudge track
        this.canvas.addEventListener('pointerdown', (e) => {
            soundFX.unlock();
            BackgroundRuntime.unlock();
            if (this.isPaused || this.isStopped) return;
            const world = this.renderer.screenToWorld(e.clientX, e.clientY, this.engine.cameraY);
            this.engine.handleCanvasClick(world.x, world.y);
            this.renderStandings();
        });

        // Mode switcher pills (top bar + solo bottom dock)
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startNewRace(btn.dataset.mode);
            });
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startNewRace(btn.dataset.soloMode);
            });
        });

        // Theme cycle buttons
        this.el.themeCycleBtn.addEventListener('click', () => this.cycleTheme());
        this.el.sqThemeBtn.addEventListener('click', () => this.cycleTheme());
        this.el.soloThemeBtn.addEventListener('click', () => this.cycleTheme());

        // Auto Mode toggles
        this.el.autoPlayBtn.addEventListener('click', () => {
            soundFX.unlock();
            this.toggleAutoMode();
        });
        this.el.soloAutoBtn.addEventListener('click', () => {
            soundFX.unlock();
            this.toggleAutoMode();
        });

        // Layout toggles
        this.el.soloToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true);
        });
        this.el.soloExitBtn.addEventListener('click', () => {
            this.applyLayout('studio', true);
        });
        this.el.wideToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true);
        });
        this.el.shortsToggleBtn.addEventListener('click', () => {
            this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts', true);
        });

        // Pause / Resume / Stop / Restart / Fullscreen / Mute
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        this.el.pauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.soloPauseBtn.addEventListener('click', () => { soundFX.unlock(); this.togglePause(); });
        this.el.stopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopRace(); });
        this.el.soloStopBtn.addEventListener('click', () => { soundFX.unlock(); this.stopRace(); });
        this.el.resumeOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.resumeRace(); });
        this.el.restartOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.startNewRace(this.mode); });
        this.el.stopOverlayBtn.addEventListener('click', () => { soundFX.unlock(); this.stopRace(); });
        this.el.restartTopBtn.addEventListener('click', () => { soundFX.unlock(); this.startNewRace(this.mode); });
        this.el.soloRestartBtn.addEventListener('click', () => { soundFX.unlock(); this.startNewRace(this.mode); });
        this.el.playAgainBtn.addEventListener('click', () => { soundFX.unlock(); this.startNewRace(this.mode); });
        this.el.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.el.soloFsBtn.addEventListener('click', () => this.toggleFullscreen());

        // Reset Leaderboard
        this.el.resetLeaderboardBtn.addEventListener('click', () => {
            this.countryWins = {};
            this.totalRaces = 0;
            this.saveStorage();
            this.renderLeaderboard();
            this.addCommentary('🔄 All-Time Country Wins Leaderboard reset!');
        });

        // Tactical Powers [Q / W / E]
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.usePower(btn.dataset.power);
            });
        });

        // Streamer Chaos Deck [1 - 5]
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.useChaos(btn.dataset.chaos);
            });
        });

        // Keyboard Shortcuts
        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            soundFX.unlock();
            BackgroundRuntime.unlock();

            switch (e.code) {
                case 'KeyQ':
                    this.usePower('boost');
                    break;
                case 'KeyW':
                    this.usePower('shake');
                    break;
                case 'KeyE':
                    this.usePower('slowmo');
                    break;
                case 'Digit1':
                    this.useChaos('gravity');
                    break;
                case 'Digit2':
                    this.useChaos('vortex');
                    break;
                case 'Digit3':
                    this.useChaos('bombs');
                    break;
                case 'Digit4':
                    this.useChaos('giant');
                    break;
                case 'Digit5':
                    this.useChaos('turbo');
                    break;
                case 'KeyO':
                    this.toggleAutoMode();
                    break;
                case 'KeyK':
                    this.togglePause();
                    break;
                case 'KeyR':
                    this.startNewRace(this.mode);
                    break;
                case 'Backspace':
                    e.preventDefault();
                    this.stopRace();
                    break;
                case 'KeyP':
                    this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo', true);
                    break;
                case 'KeyG':
                    this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9', true);
                    break;
                case 'KeyV':
                    this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts', true);
                    break;
                case 'Escape':
                    if (this.layout === 'solo') this.applyLayout('studio', true);
                    else if (this.isPaused) this.resumeRace();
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
                case 'Space':
                case 'Enter':
                    e.preventDefault();
                    if (this.isPaused || this.isStopped) {
                        this.resumeRace();
                    } else if (this.engine.phase === 'finished') {
                        this.startNewRace(this.mode);
                    }
                    break;
            }
        });
    }

    startNewRace(mode = this.mode) {
        this.mode = MODE_META[mode] ? mode : 'worldcup';
        this.raceNumber++;
        this.isPaused = false;
        this.isStopped = false;
        this.autoNextTimer = 0;
        this.powerCharges = { boost: 3, shake: 3, slowmo: 2 };
        this.autoPowerTimer = 6.5;
        this.autoChaosTimer = 9.5;

        this.el.victoryOverlay.classList.add('hidden');
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
        this.updateModePillsUI();
        this.updatePowerUI();

        this.engine.startRace(this.mode, null, 1);
        this.el.raceNumVal.textContent = `#${this.raceNumber}`;
        this.el.progressTitle.textContent = MODE_META[this.mode].title;
        this.saveStorage();

        this.addCommentary(`🏁 Race #${this.raceNumber} (${MODE_META[this.mode].title}) — 32 Nations Ready!`, 'epic');
        this.renderStandings();
        this.updateHUD();
    }

    usePower(type) {
        if (this.isPaused || this.isStopped || this.engine.phase === 'finished') return;
        if ((this.powerCharges[type] || 0) <= 0) return;

        if (this.engine.triggerPower(type)) {
            this.powerCharges[type]--;
            this.updatePowerUI();
            soundFX.playPowerUp(type);

            const labels = {
                boost: '⚡ TURBO SURGE ACTIVATED!',
                shake: '🌋 EARTHQUAKE UNSTICK TRIGGERED!',
                slowmo: '⏱️ PHOTO-FINISH SLOW-MO ACTIVE!'
            };
            this.showBanner(labels[type] || 'POWER ACTIVATED!', 3.0);
            this.addCommentary(labels[type] || 'Power activated!');
        }
    }

    useChaos(type) {
        if (this.isPaused || this.isStopped || this.engine.phase === 'finished') return;
        if (this.engine.triggerChaos(type)) {
            soundFX.playChaosHorn();
            const labels = {
                gravity: '🪐 CHAOS: LOW-G SUPER BOUNCE!',
                vortex: '🌪️ CHAOS: SPINNING VORTEX ON TRACK!',
                bombs: '💣 CHAOS: TRACK BOMBS DEPLOYED!',
                giant: '🦍 CHAOS: GIANT BOWLING MARBLES!',
                turbo: '🚀 CHAOS: 2X HYPER SPEED!'
            };
            this.showBanner(labels[type] || 'CHAOS EVENT!', 3.8);
            this.addCommentary(labels[type] || 'Chaos event!', 'epic');
        }
    }

    handleEngineEvent(type, payload) {
        switch (type) {
            case 'countdown':
                soundFX.playCountdownBeep(false);
                break;
            case 'countdown_go':
                soundFX.playCountdownBeep(true);
                this.addCommentary('🚦 GATES OPEN! They are off!');
                break;
            case 'peg_hit':
                soundFX.playPegClink(payload.intensity || 0.5);
                break;
            case 'bumper_hit':
                soundFX.playBumperBoing();
                break;
            case 'boost_pad':
                soundFX.playBoostWhoosh();
                break;
            case 'bomb_blast':
                soundFX.playBombBlast();
                break;
            case 'lead_change': {
                const now = performance.now();
                if (now - this.lastLeadFeedTime > 1600) {
                    this.lastLeadFeedTime = now;
                    this.addCommentary(`🔥 ${payload.leader.name} (${payload.leader.code}) surges into 1st place!`);
                }
                break;
            }
            case 'marble_eliminated':
                soundFX.playEliminationBuzz();
                this.addCommentary(`💀 ${payload.marble.name} (${payload.marble.code}) ${payload.reason.toLowerCase()}!`, 'danger');
                break;
            case 'round_complete':
                soundFX.playEliminationBuzz();
                this.showBanner(`⚔️ ROUND ${payload.round} DONE — TOP ${payload.qualifyCount} ADVANCE!`, 2.4);
                this.addCommentary(`⚔️ Round ${payload.round} finished! ${payload.eliminatedCount} nations eliminated; Top ${payload.qualifyCount} advance!`, 'epic');
                break;
            case 'marble_finished':
                soundFX.playFinishCross(payload.rank);
                if (payload.rank <= 3) {
                    const medals = ['🥇', '🥈', '🥉'];
                    this.addCommentary(`${medals[payload.rank - 1]} ${payload.marble.name} crosses #${payload.rank} in ${payload.marble.finishTime.toFixed(2)}s!`, payload.rank === 1 ? 'epic' : '');
                }
                break;
            case 'cheer':
                this.addCommentary(`⭐ Cheering for ${payload.name} (${payload.code})!`);
                break;
            case 'race_finished':
                this.onRaceFinished(payload);
                break;
        }
    }

    onRaceFinished(data) {
        soundFX.playVictoryFanfare();

        const winner = data.winner;
        if (winner) {
            this.countryWins[winner.code] = (this.countryWins[winner.code] || 0) + 1;
            this.totalRaces++;
            this.saveStorage();
            this.renderLeaderboard();
        }

        // Render Winner Flag on crisp overlay canvas
        const wCanvas = this.el.winnerFlagCanvas;
        const wCtx = wCanvas.getContext('2d');
        wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
        if (winner) {
            wCtx.save();
            wCtx.translate(wCanvas.width / 2, wCanvas.height / 2);
            drawFlag(wCtx, winner.code, wCanvas.width / 2 - 2);
            wCtx.restore();
            this.el.winnerCountryTitle.textContent = `${winner.name.toUpperCase()} WINS!`;
            this.el.finalWinsVal.textContent = `${this.countryWins[winner.code] || 1} 🏆`;
        }

        this.el.victorySubtitle.textContent = MODE_META[this.mode].sub;
        this.el.finalTimeVal.textContent = `${data.raceTime.toFixed(2)}s`;
        this.el.finalLeadsVal.textContent = String(data.leadChanges);

        // Podium rows
        const medals = ['🥇', '🥈', '🥉'];
        this.el.podiumList.innerHTML = '';
        (data.podium || []).forEach((m, idx) => {
            const row = document.createElement('div');
            row.className = `podium-item p${idx + 1}`;
            const timeTxt = m.finished ? `${m.finishTime.toFixed(2)}s` : (m.alive ? 'Survivor' : 'Out');
            row.innerHTML = `
                <span class="podium-medal">${medals[idx] || `#${idx + 1}`}</span>
                <img class="flag-icon" src="${getFlagDataUrl(m.code)}" alt="${m.code}" width="22" height="22">
                <span class="podium-name">${m.name} (${m.code})</span>
                <span class="podium-time">${timeTxt}</span>
            `;
            this.el.podiumList.appendChild(row);
        });

        if (this.autoMode) {
            this.autoNextTimer = 4.0;
            this.el.autoNextNotice.textContent = '4.0s';
        } else {
            this.el.autoNextNotice.textContent = 'Manual';
        }

        this.el.victoryOverlay.classList.remove('hidden');
        this.addCommentary(`🏆 CHAMPION: ${winner ? winner.name : 'Unknown'} takes the crown in ${data.raceTime.toFixed(2)}s!`, 'epic');
    }

    update(dt) {
        if (this.isPaused || this.isStopped) return;

        // Banner timer
        if (this.bannerTimer > 0) {
            this.bannerTimer -= dt;
            if (this.bannerTimer <= 0) {
                this.el.actionBanner.classList.add('hidden');
            }
        }

        // Auto Mode Director
        if (this.autoMode) {
            this._updateAutoDirector(dt);
        }

        // Step physics & game simulation
        this.engine.step(dt);

        // Throttled HUD & Standings DOM refresh
        this.uiRefreshTimer += dt;
        if (this.uiRefreshTimer >= 0.14) {
            this.uiRefreshTimer = 0;
            this.updateHUD();
            this.renderStandings();
        }
    }

    _updateAutoDirector(dt) {
        // Auto launch next race & cycle mode/theme after victory celebration
        if (this.engine.phase === 'finished') {
            this.autoNextTimer -= dt;
            this.el.autoNextNotice.textContent = `${Math.max(0, this.autoNextTimer).toFixed(1)}s`;
            if (this.autoNextTimer <= 0) {
                // Rotate theme & mode smoothly for endless variety!
                this.cycleTheme(true);
                const nextModeIdx = (MODE_ORDER.indexOf(this.mode) + 1) % MODE_ORDER.length;
                this.startNewRace(MODE_ORDER[nextModeIdx]);
            }
            return;
        }

        if (this.engine.phase !== 'racing') return;

        // Periodically cycle visual theme mid-race if long
        this.autoThemeTimer -= dt;
        if (this.autoThemeTimer <= 0) {
            this.autoThemeTimer = 22;
            this.cycleTheme(true);
        }

        // Periodically fire tactical powers
        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0) {
            this.autoPowerTimer = 8.5 + Math.random() * 3.5;
            const powers = ['boost', 'shake', 'slowmo'];
            const pick = powers[this.autoPowerIdx % powers.length];
            this.autoPowerIdx++;
            if ((this.powerCharges[pick] || 0) <= 0) {
                this.powerCharges[pick] = 1; // Recharge in Auto Mode so show never stops
            }
            this.usePower(pick);
        }

        // Periodically fire Streamer Chaos Deck events
        this.autoChaosTimer -= dt;
        if (this.autoChaosTimer <= 0) {
            this.autoChaosTimer = 10.5 + Math.random() * 4.0;
            const chaosPool = ['gravity', 'vortex', 'bombs', 'giant', 'turbo'];
            const pick = chaosPool[this.autoChaosIdx % chaosPool.length];
            this.autoChaosIdx++;
            this.useChaos(pick);
        }
    }

    renderFrame() {
        this.renderer.render(this.engine, this.themeId);
    }

    updateHUD() {
        const standings = this.engine.getStandings();
        const leader = standings[0];
        const aliveCount = this.engine.marbles.filter((m) => m.alive).length;
        const totalCount = this.engine.marbles.length;

        if (leader) {
            this.el.leaderCodeVal.textContent = leader.code;
            const url = getFlagDataUrl(leader.code);
            if (this.el.leaderFlagImg.src !== url) {
                this.el.leaderFlagImg.src = url;
            }
            this.el.soloLeaderVal.textContent = leader.code;
        }

        const aliveStr = `${aliveCount}/${totalCount}`;
        this.el.aliveCountVal.textContent = aliveStr;
        this.el.soloAliveVal.textContent = aliveStr;
        this.el.liveCountPill.textContent = `${aliveCount} Active`;

        const timeStr = `${this.engine.raceTime.toFixed(1)}s`;
        this.el.raceTimerVal.textContent = timeStr;
        this.el.soloTimeVal.textContent = timeStr;

        const pct = Math.round(this.engine.getLeaderProgress() * 100);
        this.el.progressFill.style.width = `${pct}%`;
        if (this.mode === 'elimination') {
            this.el.progressTitle.textContent = `⚔️ ROUND ${this.engine.round}/${this.engine.maxRounds} — TOP ${this.engine.qualifyCount} QUALIFY`;
        } else {
            this.el.progressTitle.textContent = MODE_META[this.mode].title;
        }
        this.el.progressStatus.textContent = `${pct}% Complete`;

        // Active modifier badge on canvas
        const activeMod = this._getActiveModifierText();
        if (activeMod) {
            this.el.modifierBadge.textContent = activeMod;
            this.el.modifierBadge.classList.remove('hidden');
        } else {
            this.el.modifierBadge.classList.add('hidden');
        }
    }

    _getActiveModifierText() {
        const tm = this.engine.timers;
        if (tm.turbo > 0) return `🚀 2X SPEED ${tm.turbo.toFixed(1)}s`;
        if (tm.slowmo > 0) return `⏱️ SLOW-MO ${tm.slowmo.toFixed(1)}s`;
        if (tm.vortex > 0) return `🌪️ VORTEX ${tm.vortex.toFixed(1)}s`;
        if (tm.gravity > 0) return `🪐 LOW-G ${tm.gravity.toFixed(1)}s`;
        if (tm.giant > 0) return `🦍 GIANT ${tm.giant.toFixed(1)}s`;
        if (tm.boost > 0) return `⚡ TURBO ${tm.boost.toFixed(1)}s`;
        return '';
    }

    renderStandings() {
        const standings = this.engine.getStandings();
        const frag = document.createDocumentFragment();
        const span = Math.max(1, this.engine.finishY - this.engine.startGateY);

        standings.forEach((m, idx) => {
            const row = document.createElement('div');
            const topCls = idx < 3 ? ` top-${idx + 1}` : '';
            const cheerCls = this.engine.cheeredCode === m.code ? ' cheered' : '';
            const outCls = !m.alive ? ' eliminated' : '';
            row.className = `rank-row${topCls}${cheerCls}${outCls}`;

            let metaText = '';
            let metaCls = '';
            if (m.finished) {
                metaText = `${m.finishTime.toFixed(1)}s`;
                metaCls = 'done';
            } else if (!m.alive) {
                metaText = 'OUT';
                metaCls = 'out';
            } else {
                const pct = Math.max(0, Math.min(99, Math.round(((m.y - this.engine.startGateY) / span) * 100)));
                metaText = `${pct}%`;
            }

            row.innerHTML = `
                <span class="rank-num">${idx + 1}</span>
                <img class="flag-icon" src="${getFlagDataUrl(m.code)}" alt="${m.code}" width="22" height="22">
                <span class="rank-name">${m.name}${this.engine.cheeredCode === m.code ? ' ⭐' : ''}</span>
                <span class="rank-meta ${metaCls}">${metaText}</span>
            `;
            row.addEventListener('click', () => {
                this.engine.cheeredCode = this.engine.cheeredCode === m.code ? null : m.code;
                if (this.engine.cheeredCode) {
                    this.addCommentary(`⭐ Following ${m.name} (${m.code})!`);
                }
                this.renderStandings();
            });
            frag.appendChild(row);
        });

        this.el.standingsList.innerHTML = '';
        this.el.standingsList.appendChild(frag);
    }

    renderLeaderboard() {
        this.el.totalRacesPill.textContent = `${this.totalRaces} Race${this.totalRaces === 1 ? '' : 's'}`;
        const entries = Object.entries(this.countryWins)
            .filter(([, w]) => w > 0)
            .sort((a, b) => b[1] - a[1]);

        this.el.leaderboardList.innerHTML = '';
        if (entries.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'mini-hint';
            empty.style.padding = '8px 4px';
            empty.textContent = 'Finish a race to crown the first champion!';
            this.el.leaderboardList.appendChild(empty);
            return;
        }

        const frag = document.createDocumentFragment();
        entries.slice(0, 12).forEach(([code, wins], idx) => {
            const c = COUNTRY_MAP[code] || { code, name: code };
            const row = document.createElement('div');
            row.className = `rank-row${idx < 3 ? ` top-${idx + 1}` : ''}`;
            row.innerHTML = `
                <span class="rank-num">${idx + 1}</span>
                <img class="flag-icon" src="${getFlagDataUrl(c.code)}" alt="${c.code}" width="22" height="22">
                <span class="rank-name">${c.name}</span>
                <span class="rank-meta gold">${wins} 🏆</span>
            `;
            frag.appendChild(row);
        });
        this.el.leaderboardList.appendChild(frag);
    }

    updatePowerUI() {
        this.el.boostCount.textContent = String(this.powerCharges.boost);
        this.el.shakeCount.textContent = String(this.powerCharges.shake);
        this.el.slowmoCount.textContent = String(this.powerCharges.slowmo);
        this.el.sqBoost.textContent = String(this.powerCharges.boost);
        this.el.sqShake.textContent = String(this.powerCharges.shake);
        this.el.sqSlowmo.textContent = String(this.powerCharges.slowmo);

        this.el.powerBoostBtn.disabled = this.powerCharges.boost <= 0;
        this.el.powerShakeBtn.disabled = this.powerCharges.shake <= 0;
        this.el.powerSlowmoBtn.disabled = this.powerCharges.slowmo <= 0;
    }

    updateModePillsUI() {
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.soloMode === this.mode);
        });
    }

    cycleTheme(silent = false) {
        const idx = THEME_ORDER.indexOf(this.themeId);
        const nextId = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
        this.applyTheme(nextId, true);
        if (!silent) {
            this.addCommentary(`🎨 Switched arena theme to ${THEMES[nextId].name}!`);
        }
    }

    applyTheme(themeId, save = true) {
        const theme = THEMES[themeId] || THEMES.stadium;
        this.themeId = theme.id;
        document.body.dataset.theme = theme.id;
        this.el.brandBadge.textContent = theme.icon;
        this.el.themeTagline.textContent = theme.tagline;
        this.el.themeBtnIcon.textContent = theme.icon;
        this.el.themeBtnName.textContent = theme.name;
        if (save) this.saveStorage();
    }

    applyLayout(layout, save = true) {
        this.layout = ['studio', 'wide16x9', 'solo', 'shorts'].includes(layout) ? layout : 'studio';
        document.body.dataset.layout = this.layout;

        this.el.soloToggleBtn.classList.toggle('active', this.layout === 'solo');
        this.el.wideToggleBtn.classList.toggle('active', this.layout === 'wide16x9');
        this.el.shortsToggleBtn.classList.toggle('active', this.layout === 'shorts');

        if (save) this.saveStorage();
        // Immediately sync canvas dimensions for new layout
        requestAnimationFrame(() => this.renderer.syncSize());
    }

    toggleAutoMode() {
        this.autoMode = !this.autoMode;
        if (this.autoMode && (this.isPaused || this.isStopped)) {
            this.resumeRace();
        }
        if (this.autoMode && this.engine.phase === 'finished') {
            this.autoNextTimer = 2.0;
        }
        this.updateAutoModeUI();
        this.saveStorage();
        this.addCommentary(
            this.autoMode
                ? '🤖 FULL AUTO MODE ON — Nonstop races, themes, powers & chaos!'
                : '🤖 Auto Mode OFF — Manual control active.',
            this.autoMode ? 'epic' : ''
        );
    }

    updateAutoModeUI() {
        this.el.autoPlayBtn.classList.toggle('active', this.autoMode);
        this.el.autoBtnLabel.textContent = this.autoMode ? 'Auto: ON' : 'Auto Mode';
        this.el.soloAutoBtn.classList.toggle('active', this.autoMode);
        this.el.soloAutoBtn.textContent = this.autoMode ? '🤖 Auto: ON' : '🤖 Auto: OFF';
    }

    togglePause() {
        if (this.isStopped) {
            this.startNewRace(this.mode);
            return;
        }
        if (this.isPaused) {
            this.resumeRace();
        } else {
            this.pauseRace();
        }
    }

    pauseRace() {
        if (this.isPaused) return;
        this.isPaused = true;
        this.el.pauseOverlayEmoji.textContent = '⏸️';
        this.el.pauseOverlayTitle.textContent = 'RACE PAUSED';
        this.el.pauseOverlaySub.textContent = 'Take a breather — resume right where the marbles froze!';
        this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME <kbd>K</kbd>';
        this.el.pauseOverlay.classList.remove('hidden');
        this.updatePauseStopUI();
    }

    resumeRace() {
        if (this.isStopped) {
            this.startNewRace(this.mode);
            return;
        }
        this.isPaused = false;
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseStopUI();
    }

    stopRace() {
        this.isStopped = true;
        this.isPaused = false;
        if (this.autoMode) {
            this.autoMode = false;
            this.updateAutoModeUI();
            this.saveStorage();
        }
        this.el.victoryOverlay.classList.add('hidden');
        this.el.pauseOverlayEmoji.textContent = '⏹️';
        this.el.pauseOverlayTitle.textContent = 'RACE STOPPED';
        this.el.pauseOverlaySub.textContent = 'Race and Auto Mode stopped. Start a fresh race anytime!';
        this.el.resumeOverlayBtn.innerHTML = '🏁 START FRESH RACE <kbd>Space</kbd>';
        this.el.pauseOverlay.classList.remove('hidden');
        this.updatePauseStopUI();
        this.addCommentary('⏹️ Race stopped by user.');
    }

    updatePauseStopUI() {
        this.el.pauseBtn.classList.toggle('active', this.isPaused);
        this.el.pauseBtnIcon.textContent = this.isPaused ? '▶️' : '⏸️';
        this.el.pauseBtnLabel.textContent = this.isPaused ? 'Resume' : 'Pause';
        this.el.soloPauseBtn.classList.toggle('active', this.isPaused);
        this.el.soloPauseBtn.textContent = this.isPaused ? '▶️' : '⏸️';
        this.el.stopBtn.classList.toggle('active', this.isStopped);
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

    showBanner(text, duration = 3.0) {
        this.el.actionBannerText.textContent = text;
        this.el.actionBanner.classList.remove('hidden');
        this.bannerTimer = duration;
    }

    addCommentary(text, style = '') {
        const li = document.createElement('li');
        li.className = `feed-item${style ? ` ${style}` : ''}`;
        li.textContent = text;
        this.el.commentaryFeed.prepend(li);
        while (this.el.commentaryFeed.children.length > 16) {
            this.el.commentaryFeed.lastChild.remove();
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.countryballGame = new CountryballMarbleGame();
});
