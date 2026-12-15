// World Cup Knockout Live — Full 16-Team Tournament Orchestrator, Bracket UI, Auto Director & Trophy Cabinet

const ROUND_NAMES = ['ROUND OF 16', 'QUARTER-FINAL', 'SEMI-FINAL', 'GRAND FINAL'];
const ROUND_SHORT = ['R16', 'QF', 'SF', 'FINAL'];
const MODE_ORDER = ['worldcup', 'ucl', 'penaltycup'];
const MODE_META = {
    worldcup: { label: 'World Cup', short: 'World Cup', icon: '🌍' },
    ucl: { label: 'Champions League', short: 'UCL', icon: '⭐' },
    penaltycup: { label: 'Penalty Cup', short: 'Penalty Cup', icon: '🎯' }
};
const CHAOS_LIST = ['multiball', 'giantgoals', 'iceturf', 'tornado', 'goldengoal'];

class WorldCupKnockoutGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.champBadgeCanvas = document.getElementById('champBadgeCanvas');

        this.allTeamsMap = getAllTeamsMap();

        // Preferences & persistent stats
        this.stadiumId = 'lusail';
        this.mode = 'worldcup'; // 'worldcup' | 'ucl' | 'penaltycup'
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.muted = false;
        this.autoPlay = false;
        this.speed2x = false;

        this.stats = {
            tournaments: 0,
            totalGoals: 0,
            totalShootouts: 0,
            totalSaves: 0,
            trophiesByTeam: {} // { teamId: count }
        };

        // Tournament Bracket State (4 rounds: 8 -> 4 -> 2 -> 1 = 15 matches)
        this.bracket = [[], [], [], []];
        this.currentRound = 0;
        this.currentMatchIdx = 0;
        this.matchNumberInTourn = 1; // 1..15
        this.tournGoals = 0;
        this.tournShootouts = 0;
        this.penaltyRosterToggle = false;

        // Match & overlay state
        this.isPaused = false;
        this.isStopped = false;
        this.champion = null;
        this.matchTransitionTimer = 0;
        this.matchTransitionBanner = null;
        this.bracketFilterTab = '0'; // '0' | '1' | '2' | '3' | 'all'
        this.actionBannerTimer = 0;

        // Auto Mode Director Timers
        this.autoChaosTimer = 11;
        this.autoChaosInterval = 11;
        this.autoPowerTimer = 8.5;
        this.autoStadiumTimer = 26;
        this.autoNextTournTimer = 0;
        this.autoChaosCycle = 0;
        this.autoPowerCycle = 0;

        // Engine & Renderer
        this.renderer = new PitchRenderer(this.canvas);
        this.engine = new MatchEngine({
            onGoal: (info) => this._handleGoal(info),
            onEvent: (type, payload) => this._handleEngineEvent(type, payload),
            onMatchEnd: (result) => this._handleMatchEnd(result)
        });

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();

        this.applyStadium(this.stadiumId, false);
        this.applyLayout(this.layout, false);
        this.updateAutoModeUI();
        this.updateMuteUI();
        this.updateTrophyCabinetUI();

        // Launch right into Round of 16 action!
        this.startNewTournament(this.mode);

        // BackgroundRuntime dual-clock loop (keeps running in background tabs!)
        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.25 }
        );
        this.bgLoop.start();
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('world_cup_knockout_live_v1');
            if (!raw) return;
            const d = JSON.parse(raw);
            if (d.stadiumId && STADIUMS[d.stadiumId]) this.stadiumId = d.stadiumId;
            if (d.mode && MODE_META[d.mode]) this.mode = d.mode;
            if (['studio', 'wide16x9', 'solo', 'shorts'].includes(d.layout)) this.layout = d.layout;
            if (typeof d.muted === 'boolean') {
                this.muted = d.muted;
                soundFX.setMuted(this.muted);
            }
            if (typeof d.autoPlay === 'boolean') this.autoPlay = d.autoPlay;
            if (d.stats && typeof d.stats === 'object') {
                this.stats = {
                    tournaments: Number(d.stats.tournaments) || 0,
                    totalGoals: Number(d.stats.totalGoals) || 0,
                    totalShootouts: Number(d.stats.totalShootouts) || 0,
                    totalSaves: Number(d.stats.totalSaves) || 0,
                    trophiesByTeam: d.stats.trophiesByTeam && typeof d.stats.trophiesByTeam === 'object'
                        ? d.stats.trophiesByTeam
                        : {}
                };
            }
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem('world_cup_knockout_live_v1', JSON.stringify({
                stadiumId: this.stadiumId,
                mode: this.mode,
                layout: this.layout,
                muted: this.muted,
                autoPlay: this.autoPlay,
                stats: this.stats
            }));
        } catch (e) {
            // ignore storage errors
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
            soloExitBtn: document.getElementById('soloExitBtn'),
            soloFsBtn: document.getElementById('soloFsBtn'),
            soloScoreVal: document.getElementById('soloScoreVal'),
            soloBestVal: document.getElementById('soloBestVal'),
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
            soloThemeBtn: document.getElementById('soloThemeBtn'),
            sqThemeBtn: document.getElementById('sqThemeBtn'),

            // Pause & Champion Overlays
            pauseOverlay: document.getElementById('pauseOverlay'),
            pauseOverlayEmoji: document.getElementById('pauseOverlayEmoji'),
            pauseOverlayTitle: document.getElementById('pauseOverlayTitle'),
            pauseOverlaySub: document.getElementById('pauseOverlaySub'),
            resumeOverlayBtn: document.getElementById('resumeOverlayBtn'),
            restartOverlayBtn: document.getElementById('restartOverlayBtn'),
            stopOverlayBtn: document.getElementById('stopOverlayBtn'),

            championOverlay: document.getElementById('championOverlay'),
            champTitle: document.getElementById('champTitle'),
            champSubtitle: document.getElementById('champSubtitle'),
            champModeVal: document.getElementById('champModeVal'),
            champGoalsVal: document.getElementById('champGoalsVal'),
            champShootoutsVal: document.getElementById('champShootoutsVal'),
            champTotalTitlesVal: document.getElementById('champTotalTitlesVal'),
            autoNextRibbon: document.getElementById('autoNextRibbon'),
            autoNextSec: document.getElementById('autoNextSec'),
            nextTournamentBtn: document.getElementById('nextTournamentBtn'),

            // Left Panel: Bracket & Powers
            bracketRoundPill: document.getElementById('bracketRoundPill'),
            bracketRoundTabs: document.getElementById('bracketRoundTabs'),
            bracketContainer: document.getElementById('bracketContainer'),
            powerSpeedBtn: document.getElementById('powerSpeedBtn'),
            powerSuperBtn: document.getElementById('powerSuperBtn'),
            powerExtraBtn: document.getElementById('powerExtraBtn'),
            speedBadgeState: document.getElementById('speedBadgeState'),

            // Center HUD
            hudRoundVal: document.getElementById('hudRoundVal'),
            hudMatchNum: document.getElementById('hudMatchNum'),
            hudGoalsVal: document.getElementById('hudGoalsVal'),
            hudTournamentsVal: document.getElementById('hudTournamentsVal'),
            momentumTitle: document.getElementById('momentumTitle'),
            momentumStatus: document.getElementById('momentumStatus'),
            momentumFillA: document.getElementById('momentumFillA'),
            momentumFillB: document.getElementById('momentumFillB'),
            actionBanner: document.getElementById('actionBanner'),
            actionBannerText: document.getElementById('actionBannerText'),
            canvasFrame: document.getElementById('canvasFrame'),

            // Right Panel: Trophy Cabinet, Chaos, Commentary
            totalTournamentsPill: document.getElementById('totalTournamentsPill'),
            statTournaments: document.getElementById('statTournaments'),
            statGoals: document.getElementById('statGoals'),
            statShootouts: document.getElementById('statShootouts'),
            statSaves: document.getElementById('statSaves'),
            trophyCabinetList: document.getElementById('trophyCabinetList'),
            chaosAutoWrap: document.getElementById('chaosAutoWrap'),
            chaosAutoLabel: document.getElementById('chaosAutoLabel'),
            chaosAutoFill: document.getElementById('chaosAutoFill'),
            commentaryFeed: document.getElementById('commentaryFeed')
        };
    }

    bindEvents() {
        // Click / tap on pitch fires interactive Crowd Shockwave near the ball!
        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            soundFX.unlock();
            BackgroundRuntime.unlock();
            if (this.isPaused || this.isStopped || this.champion) return;
            const pt = this.renderer.screenToWorld(e.clientX, e.clientY);
            this.engine.triggerInteractivePulse(pt.x, pt.y);
        });

        // Mode switcher pills (header & solo dock)
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playClick();
                this.startNewTournament(btn.dataset.mode);
            });
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                soundFX.playClick();
                this.startNewTournament(btn.dataset.soloMode);
            });
        });

        // Bracket round filter tabs
        this.el.bracketRoundTabs.querySelectorAll('.b-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                soundFX.unlock();
                this.bracketFilterTab = tab.dataset.round;
                this._syncBracketTabClasses();
                this.renderBracketUI();
            });
        });

        // Tactical Powers [Q/W/E] (left panel, solo dock, shorts bar)
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.activatePower(btn.dataset.power);
            });
        });

        // Streamer Chaos Deck [1-5]
        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.activateChaos(btn.dataset.chaos);
            });
        });

        // Stadium Theme Cycle
        this.el.themeCycleBtn.addEventListener('click', () => this.cycleStadium());
        this.el.sqThemeBtn.addEventListener('click', () => this.cycleStadium());
        this.el.soloThemeBtn.addEventListener('click', () => this.cycleStadium());

        // Auto Mode Toggle
        this.el.autoPlayBtn.addEventListener('click', () => this.toggleAutoMode());
        this.el.soloAutoBtn.addEventListener('click', () => this.toggleAutoMode());

        // Layouts
        this.el.soloToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo'));
        this.el.soloExitBtn.addEventListener('click', () => this.applyLayout('studio'));
        this.el.wideToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9'));
        this.el.shortsToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts'));

        // Mute & Fullscreen
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        this.el.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.el.soloFsBtn.addEventListener('click', () => this.toggleFullscreen());

        // Pause / Resume / Restart / Stop
        this.el.pauseBtn.addEventListener('click', () => this.togglePause());
        this.el.soloPauseBtn.addEventListener('click', () => this.togglePause());
        this.el.resumeOverlayBtn.addEventListener('click', () => this.resumeGame());
        this.el.stopBtn.addEventListener('click', () => this.stopGame());
        this.el.soloStopBtn.addEventListener('click', () => this.stopGame());
        this.el.stopOverlayBtn.addEventListener('click', () => this.stopGame());
        this.el.restartTopBtn.addEventListener('click', () => this.restartTournament());
        this.el.soloRestartBtn.addEventListener('click', () => this.restartTournament());
        this.el.restartOverlayBtn.addEventListener('click', () => this.restartTournament());
        this.el.nextTournamentBtn.addEventListener('click', () => {
            soundFX.unlock();
            this.startNewTournament(this.mode);
        });

        // Keyboard Shortcuts
        window.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
            soundFX.unlock();
            BackgroundRuntime.unlock();

            const k = e.key.toLowerCase();
            if (k === 'q') { e.preventDefault(); this.activatePower('speed2x'); }
            else if (k === 'w') { e.preventDefault(); this.activatePower('superkick'); }
            else if (k === 'e') { e.preventDefault(); this.activatePower('extratime'); }
            else if (k === '1') this.activateChaos('multiball');
            else if (k === '2') this.activateChaos('giantgoals');
            else if (k === '3') this.activateChaos('iceturf');
            else if (k === '4') this.activateChaos('tornado');
            else if (k === '5') this.activateChaos('goldengoal');
            else if (k === 'o') this.toggleAutoMode();
            else if (k === 'k') { e.preventDefault(); this.togglePause(); }
            else if (k === 'r') this.restartTournament();
            else if (e.key === 'Backspace') { e.preventDefault(); this.stopGame(); }
            else if (k === 'p') this.applyLayout(this.layout === 'solo' ? 'studio' : 'solo');
            else if (k === 'g') this.applyLayout(this.layout === 'wide16x9' ? 'studio' : 'wide16x9');
            else if (k === 'v') this.applyLayout(this.layout === 'shorts' ? 'studio' : 'shorts');
            else if (k === 't') this.cycleStadium();
            else if (k === 'm') this.toggleMute();
            else if (k === 'f') this.toggleFullscreen();
            else if (e.key === 'Escape' && this.layout === 'solo') this.applyLayout('studio');
            else if (e.key === ' ' && this.champion) {
                e.preventDefault();
                this.startNewTournament(this.mode);
            }
        });

        // Responsive Canvas Resize Observer
        window.addEventListener('resize', () => this.renderer.resize());
        if (typeof ResizeObserver !== 'undefined') {
            this._ro = new ResizeObserver(() => this.renderer.resize());
            this._ro.observe(this.el.canvasFrame);
        }
    }

    // ==================== TOURNAMENT & BRACKET MANAGEMENT ====================
    startNewTournament(mode = this.mode) {
        this.mode = MODE_META[mode] ? mode : 'worldcup';
        this.isPaused = false;
        this.isStopped = false;
        this.champion = null;
        this.matchTransitionTimer = 0;
        this.matchTransitionBanner = null;
        this.autoNextTournTimer = 0;
        this.tournGoals = 0;
        this.tournShootouts = 0;

        this.el.pauseOverlay.classList.add('hidden');
        this.el.championOverlay.classList.add('hidden');
        this.updatePauseUI();
        this.updateModePillsUI();
        this.saveStorage();

        // Build randomized 16-team roster for this tournament
        let pool;
        if (this.mode === 'worldcup') {
            pool = [...WORLDCUP_TEAMS];
        } else if (this.mode === 'ucl') {
            pool = [...UCL_TEAMS];
        } else {
            // Penalty Cup alternates Nations & Clubs each cup!
            pool = this.penaltyRosterToggle ? [...UCL_TEAMS] : [...WORLDCUP_TEAMS];
            this.penaltyRosterToggle = !this.penaltyRosterToggle;
        }
        this._shuffle(pool);

        // Initialize 4 rounds: R16 (8), QF (4), SF (2), FINAL (1)
        this.bracket = [
            Array.from({ length: 8 }, (_, i) => ({
                id: `R0_${i}`, round: 0, idx: i,
                teamA: pool[i * 2], teamB: pool[i * 2 + 1],
                scoreA: null, scoreB: null, penA: 0, penB: 0, wentToPen: false,
                winner: null, status: 'pending'
            })),
            Array.from({ length: 4 }, (_, i) => ({
                id: `R1_${i}`, round: 1, idx: i,
                teamA: null, teamB: null,
                scoreA: null, scoreB: null, penA: 0, penB: 0, wentToPen: false,
                winner: null, status: 'pending'
            })),
            Array.from({ length: 2 }, (_, i) => ({
                id: `R2_${i}`, round: 2, idx: i,
                teamA: null, teamB: null,
                scoreA: null, scoreB: null, penA: 0, penB: 0, wentToPen: false,
                winner: null, status: 'pending'
            })),
            [{
                id: 'R3_0', round: 3, idx: 0,
                teamA: null, teamB: null,
                scoreA: null, scoreB: null, penA: 0, penB: 0, wentToPen: false,
                winner: null, status: 'pending'
            }]
        ];

        this.currentRound = 0;
        this.currentMatchIdx = 0;
        this.matchNumberInTourn = 1;
        if (this.bracketFilterTab !== 'all') {
            this.bracketFilterTab = '0';
            this._syncBracketTabClasses();
        }

        this.addCommentary(`🏆 NEW ${MODE_META[this.mode].label.toUpperCase()} KNOCKOUT DRAW LIVE! 16 TEAMS ENTER!`, true);
        this.launchCurrentMatch();
    }

    launchCurrentMatch() {
        const match = this.bracket[this.currentRound][this.currentMatchIdx];
        if (!match || !match.teamA || !match.teamB) return;

        match.status = 'live';
        match.scoreA = 0;
        match.scoreB = 0;
        this.matchTransitionBanner = null;
        this.renderer.clearFX();

        if (this.bracketFilterTab !== 'all') {
            this.bracketFilterTab = String(this.currentRound);
            this._syncBracketTabClasses();
        }

        const isFinal = this.currentRound === 3;
        const duration = this.mode === 'penaltycup' ? 28 : (isFinal ? 32 : 28);

        this.engine.startMatch(match.teamA, match.teamB, ROUND_NAMES[this.currentRound], {
            speed2x: this.speed2x,
            duration,
            penaltyOnly: this.mode === 'penaltycup'
        });

        this.updateHUD();
        this.renderBracketUI();
    }

    _handleGoal(info) {
        soundFX.playGoal();
        this.tournGoals++;
        this.stats.totalGoals++;
        this.saveStorage();

        const match = this.bracket[this.currentRound][this.currentMatchIdx];
        if (match) {
            match.scoreA = info.scoreA;
            match.scoreB = info.scoreB;
        }

        const label = info.isGolden ? '⚡ GOLDEN GOAL!!' : info.isSuper ? '🔥 SUPER GOAL!!' : '⚽ GOAL!!';
        this.renderer.spawnGoalBurst(info.x, info.y, info.team, label);
        this.addCommentary(
            `⚽ ${info.scorer.name} (${info.team.code}) SCORES! ${this.engine.teamA.code} ${info.scoreA}-${info.scoreB} ${this.engine.teamB.code}`,
            info.isSuper || info.isGolden
        );

        this.updateHUD();
        this.renderBracketUI();
        this.updateTrophyCabinetUI();
    }

    _handleEngineEvent(type, payload) {
        switch (type) {
            case 'whistle':
                soundFX.playWhistle(payload.kind);
                break;
            case 'kick':
                soundFX.playKick(payload.power);
                this.renderer.spawnSparkBurst(payload.x, payload.y, '#ffffff', 6, 95);
                break;
            case 'supershot':
                soundFX.playSuperShot();
                this.renderer.addShake(8);
                this.renderer.spawnShockwave(payload.x, payload.y, payload.team ? payload.team.accent : '#fde047', 110);
                this.renderer.spawnText(payload.x, payload.y - 26, '🔥 SUPER SHOT!', '#fde047', 18);
                break;
            case 'post':
                soundFX.playPostClang();
                this.renderer.addShake(6);
                this.renderer.spawnSparkBurst(payload.x, payload.y, '#fde047', 16, 180);
                this.renderer.spawnText(payload.x, payload.y - 20, '💥 POST CLANG!', '#f8fafc', 16);
                break;
            case 'save':
                soundFX.playSave();
                this.stats.totalSaves++;
                this.renderer.spawnShockwave(payload.x, payload.y, '#38bdf8', 75);
                this.renderer.spawnText(payload.x, payload.y - 22, '🧤 GREAT SAVE!', '#38bdf8', 16);
                this.updateTrophyCabinetUI();
                break;
            case 'shockwave':
                soundFX.playShockwave();
                this.renderer.addShake(4);
                this.renderer.spawnShockwave(payload.x, payload.y, '#fde047', 165);
                if (payload.hit) {
                    this.renderer.spawnText(payload.x, payload.y - 18, '⚡ CROWD BOOST!', '#fde047', 15);
                }
                break;
            case 'pen_start':
                soundFX.playWhistle('penalty');
                if (!payload.instantMode) {
                    this.tournShootouts++;
                    this.stats.totalShootouts++;
                    this.saveStorage();
                    this.updateTrophyCabinetUI();
                } else {
                    this.tournShootouts++;
                    this.stats.totalShootouts++;
                    this.saveStorage();
                    this.updateTrophyCabinetUI();
                }
                break;
            case 'pen_beat':
                soundFX.playPenaltyBeat();
                break;
            case 'pen_goal':
                soundFX.playGoal();
                this.tournGoals++;
                this.stats.totalGoals++;
                this.renderer.spawnGoalBurst(payload.x, payload.y, payload.team, '🎯 TOP BINS!');
                this.updateHUD();
                this.updateTrophyCabinetUI();
                break;
            case 'pen_save':
                soundFX.playSave();
                this.stats.totalSaves++;
                this.renderer.addShake(7);
                this.renderer.spawnShockwave(payload.x, payload.y, '#38bdf8', 120);
                this.renderer.spawnText(payload.x - 40, payload.y - 24, '🧤 PENALTY SAVED!', '#38bdf8', 22);
                this.updateTrophyCabinetUI();
                break;
            case 'chaos':
                soundFX.playChaos();
                this.showActionBanner(payload.label, 3.2);
                break;
            case 'power':
                soundFX.playPowerUp();
                break;
            case 'commentary':
                this.addCommentary(payload.text, payload.epic);
                break;
            default:
                break;
        }
    }

    _handleMatchEnd(result) {
        const match = this.bracket[this.currentRound][this.currentMatchIdx];
        if (match) {
            match.status = 'done';
            match.scoreA = result.scoreA;
            match.scoreB = result.scoreB;
            match.penA = result.penA;
            match.penB = result.penB;
            match.wentToPen = result.wentToPenalties;
            match.winner = result.winner;
        }

        const scoreLine = result.wentToPenalties
            ? `${result.scoreA}-${result.scoreB} (${result.penA}-${result.penB} PEN)`
            : `${result.scoreA}-${result.scoreB}`;

        this.addCommentary(
            `🏁 FULL TIME! ${result.winner.name} defeats ${result.loser.name} ${scoreLine}!`,
            this.currentRound >= 2
        );

        // Advance winner to next round or crown Tournament Champion!
        if (this.currentRound < 3) {
            const nextRound = this.currentRound + 1;
            const nextMatchIdx = Math.floor(this.currentMatchIdx / 2);
            const nextMatch = this.bracket[nextRound][nextMatchIdx];
            if (this.currentMatchIdx % 2 === 0) nextMatch.teamA = result.winner;
            else nextMatch.teamB = result.winner;

            this.matchTransitionBanner = {
                title: `✅ ${result.winner.name.toUpperCase()} ADVANCES!`,
                sub: `${scoreLine} • NEXT KNOCKOUT TIE STARTING...`
            };
            this.matchTransitionTimer = this.speed2x ? 1.5 : 2.2;
            this.renderBracketUI();
        } else {
            // GRAND FINAL CHAMPION CROWNED!
            this._crownChampion(result.winner, scoreLine);
        }
    }

    _crownChampion(team, scoreLine) {
        this.champion = team;
        this.stats.tournaments++;
        this.stats.trophiesByTeam[team.id] = (this.stats.trophiesByTeam[team.id] || 0) + 1;
        this.saveStorage();

        soundFX.playTrophyFanfare();
        this.renderer.spawnGoalBurst(FIELD.cx, FIELD.cy, team, `🏆 ${team.name.toUpperCase()} CHAMPIONS!`);
        this.addCommentary(`🏆🏆 ${team.name.toUpperCase()} WINS THE ${MODE_META[this.mode].label.toUpperCase()}! (${scoreLine})`, true);

        // Render Champion Crest onto modal canvas
        const cCtx = this.champBadgeCanvas.getContext('2d');
        cCtx.clearRect(0, 0, 84, 84);
        cCtx.save();
        cCtx.translate(42, 42);
        drawTeamBadge(cCtx, team, 37);
        cCtx.restore();

        const stadium = STADIUMS[this.stadiumId];
        this.el.champTitle.textContent = team.name.toUpperCase();
        this.el.champSubtitle.textContent = `Lifts the ${MODE_META[this.mode].label} Trophy in ${stadium.name}!`;
        this.el.champModeVal.textContent = MODE_META[this.mode].short;
        this.el.champGoalsVal.textContent = String(this.tournGoals);
        this.el.champShootoutsVal.textContent = String(this.tournShootouts);
        this.el.champTotalTitlesVal.textContent = String(this.stats.trophiesByTeam[team.id]);

        if (this.autoPlay) {
            this.autoNextTournTimer = 4.6;
            this.el.autoNextRibbon.classList.remove('hidden');
            this.el.autoNextSec.textContent = '5';
        } else {
            this.el.autoNextRibbon.classList.add('hidden');
        }

        this.el.championOverlay.classList.remove('hidden');
        this.renderBracketUI();
        this.updateHUD();
        this.updateTrophyCabinetUI();
    }

    _advanceToNextBracketMatch() {
        const roundMatches = this.bracket[this.currentRound];
        if (this.currentMatchIdx + 1 < roundMatches.length) {
            this.currentMatchIdx++;
        } else {
            this.currentRound++;
            this.currentMatchIdx = 0;
            // In Auto Mode, switch stadium between knockout rounds for fresh broadcast visuals!
            if (this.autoPlay) {
                this.cycleStadium(false);
            }
        }
        this.matchNumberInTourn++;
        this.launchCurrentMatch();
    }

    // ==================== MAIN UPDATE & AUTO DIRECTOR ====================
    update(dt) {
        if (this.isPaused || this.isStopped) return;

        this.renderer.updateFX(dt);

        if (this.actionBannerTimer > 0) {
            this.actionBannerTimer -= dt;
            if (this.actionBannerTimer <= 0) {
                this.el.actionBanner.classList.add('hidden');
            }
        }

        // Handle Champion Celebration Auto-Cycle
        if (this.champion) {
            if (this.autoPlay) {
                this.autoNextTournTimer -= dt;
                this.el.autoNextSec.textContent = String(Math.max(1, Math.ceil(this.autoNextTournTimer)));
                if (this.autoNextTournTimer <= 0) {
                    // Cycle to next stadium & next tournament mode (World Cup -> UCL -> Penalty Cup)
                    this.cycleStadium(false);
                    const nextModeIdx = (MODE_ORDER.indexOf(this.mode) + 1) % MODE_ORDER.length;
                    this.startNewTournament(MODE_ORDER[nextModeIdx]);
                }
            }
            return;
        }

        // Handle brief celebration pause between knockout matches
        if (this.matchTransitionTimer > 0) {
            this.matchTransitionTimer -= dt;
            if (this.matchTransitionTimer <= 0) {
                this._advanceToNextBracketMatch();
            }
            return;
        }

        // Step live match simulation
        this.engine.step(dt);

        // Live Super-Shot Dual Meter sync
        this.el.momentumFillA.style.width = `${Math.round(this.engine.superA * 0.49)}%`;
        this.el.momentumFillB.style.width = `${Math.round(this.engine.superB * 0.49)}%`;

        // Auto Mode Director: triggers powers, chaos deck events, and stadium refreshes!
        if (this.autoPlay && this.engine.phase === 'playing') {
            this._stepAutoDirector(dt);
        }
    }

    _stepAutoDirector(dt) {
        this.autoChaosTimer -= dt;
        const pct = Math.max(0, Math.min(100, (this.autoChaosTimer / this.autoChaosInterval) * 100));
        this.el.chaosAutoFill.style.width = `${pct}%`;
        this.el.chaosAutoLabel.textContent = `Next Auto Chaos: ${Math.max(1, Math.ceil(this.autoChaosTimer))}s`;

        if (this.autoChaosTimer <= 0) {
            this.autoChaosTimer = this.autoChaosInterval;
            // Pick next chaos (avoid Golden Goal too early in match)
            let chosen = CHAOS_LIST[this.autoChaosCycle % CHAOS_LIST.length];
            this.autoChaosCycle++;
            if (chosen === 'goldengoal' && this.engine.timeLeft > 12) {
                chosen = 'multiball';
            }
            this.activateChaos(chosen);
        }

        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0) {
            this.autoPowerTimer = 9.5;
            const mod = this.autoPowerCycle % 3;
            this.autoPowerCycle++;
            if (mod === 0) {
                this.activatePower('superkick');
            } else if (mod === 1) {
                // Toggle speed briefly for dynamic broadcast pacing
                this.activatePower('speed2x');
            } else if (this.engine.scoreA === this.engine.scoreB && this.engine.timeLeft < 9) {
                this.activatePower('extratime');
            } else {
                this.activatePower('superkick');
            }
        }
    }

    renderFrame() {
        const stadium = STADIUMS[this.stadiumId] || STADIUMS.lusail;
        this.renderer.render(this.engine, stadium, {
            matchProgressText: `MATCH ${this.matchNumberInTourn} / 15`,
            matchTransitionBanner: this.matchTransitionBanner
        });
    }

    // ==================== POWERS, CHAOS & CONTROLS ====================
    activatePower(power) {
        if (this.isPaused || this.isStopped || this.champion) return;
        if (power === 'speed2x') {
            this.speed2x = this.engine.toggleSpeed2x();
            this.el.speedBadgeState.textContent = this.speed2x ? '2X' : '1X';
            this.el.powerSpeedBtn.classList.toggle('armed', this.speed2x);
            this.showActionBanner(this.speed2x ? '⏩ 2X TURBO MATCH SPEED ON!' : '▶️ 1X NORMAL MATCH SPEED', 2.0);
        } else if (power === 'superkick') {
            this.engine.triggerSuperKickBoth();
            this.showActionBanner('🔥 INSTANT SUPER SHOT FOR BOTH TEAMS!', 2.4);
        } else if (power === 'extratime') {
            if (this.engine.triggerExtraTime()) {
                this.showActionBanner('⏱️ +15s EXTRA TIME — SUDDEN DRAMA!', 2.6);
            }
        }
    }

    activateChaos(type) {
        if (this.isPaused || this.isStopped || this.champion) return;
        this.engine.triggerChaos(type);
    }

    showActionBanner(text, seconds = 2.5) {
        this.el.actionBannerText.textContent = text;
        this.el.actionBanner.classList.remove('hidden');
        this.actionBannerTimer = seconds;
    }

    toggleAutoMode() {
        soundFX.unlock();
        soundFX.playClick();
        this.autoPlay = !this.autoPlay;
        if (this.autoPlay && (this.isPaused || this.isStopped)) {
            this.resumeGame();
        }
        this.autoChaosTimer = this.autoChaosInterval;
        this.autoPowerTimer = 7;
        this.updateAutoModeUI();
        this.saveStorage();

        if (this.autoPlay) {
            this.addCommentary('🤖 FULL AUTO MODE ON! Nonstop tournaments, stadiums & chaos!', true);
            if (this.champion) {
                this.autoNextTournTimer = 2.5;
                this.el.autoNextRibbon.classList.remove('hidden');
            }
        } else {
            this.addCommentary('🤖 Auto Mode turned OFF — manual streamer control active.', false);
            this.el.autoNextRibbon.classList.add('hidden');
        }
    }

    updateAutoModeUI() {
        this.el.autoPlayBtn.classList.toggle('active', this.autoPlay);
        this.el.autoBtnLabel.textContent = this.autoPlay ? 'Auto: ON' : 'Auto Mode';
        this.el.soloAutoBtn.classList.toggle('active', this.autoPlay);
        this.el.soloAutoBtn.textContent = this.autoPlay ? '🤖 Auto: ON' : '🤖 Auto: OFF';
        this.el.chaosAutoWrap.classList.toggle('hidden', !this.autoPlay);
    }

    togglePause() {
        soundFX.unlock();
        soundFX.playClick();
        if (this.champion) return;
        if (this.isStopped || this.isPaused) {
            this.resumeGame();
        } else {
            this.isPaused = true;
            this.el.pauseOverlayEmoji.textContent = '⏸️';
            this.el.pauseOverlayTitle.textContent = 'MATCH PAUSED';
            this.el.pauseOverlaySub.textContent = 'Half-time breather — resume right where the ball stopped!';
            this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME <kbd>K</kbd>';
            this.el.pauseOverlay.classList.remove('hidden');
            this.updatePauseUI();
        }
    }

    resumeGame() {
        soundFX.unlock();
        if (this.isStopped) {
            this.isStopped = false;
            this.isPaused = false;
            this.el.pauseOverlay.classList.add('hidden');
            this.updatePauseUI();
            this.startNewTournament(this.mode);
            return;
        }
        this.isPaused = false;
        this.el.pauseOverlay.classList.add('hidden');
        this.updatePauseUI();
    }

    stopGame() {
        soundFX.unlock();
        soundFX.playWhistle('fulltime');
        this.isStopped = true;
        this.isPaused = false;
        if (this.autoPlay) {
            this.autoPlay = false;
            this.updateAutoModeUI();
            this.saveStorage();
        }
        this.el.championOverlay.classList.add('hidden');
        this.el.pauseOverlayEmoji.textContent = '⏹️';
        this.el.pauseOverlayTitle.textContent = 'BROADCAST STOPPED';
        this.el.pauseOverlaySub.textContent = 'Tournament & Auto Mode stopped. Start fresh whenever ready!';
        this.el.resumeOverlayBtn.innerHTML = '🚀 START NEW CUP <kbd>K</kbd>';
        this.el.pauseOverlay.classList.remove('hidden');
        this.updatePauseUI();
    }

    restartTournament() {
        soundFX.unlock();
        soundFX.playClick();
        this.startNewTournament(this.mode);
    }

    updatePauseUI() {
        const paused = this.isPaused;
        this.el.pauseBtn.classList.toggle('active', paused);
        this.el.pauseBtnIcon.textContent = paused ? '▶️' : '⏸️';
        this.el.pauseBtnLabel.textContent = paused ? 'Resume' : 'Pause';
        this.el.soloPauseBtn.classList.toggle('active', paused);
        this.el.soloPauseBtn.textContent = paused ? '▶️' : '⏸️';
        this.el.stopBtn.classList.toggle('active', this.isStopped);
    }

    cycleStadium(playSfx = true) {
        if (playSfx) { soundFX.unlock(); soundFX.playClick(); }
        const idx = STADIUM_ORDER.indexOf(this.stadiumId);
        const nextId = STADIUM_ORDER[(idx + 1) % STADIUM_ORDER.length];
        this.applyStadium(nextId, true);
    }

    applyStadium(id, save = true) {
        const st = STADIUMS[id] || STADIUMS.lusail;
        this.stadiumId = st.id;
        document.body.setAttribute('data-theme', st.id);
        this.el.themeTagline.textContent = st.tagline;
        this.el.themeBtnIcon.textContent = st.icon;
        this.el.themeBtnName.textContent = st.name;
        if (save) this.saveStorage();
    }

    applyLayout(layout, save = true) {
        this.layout = ['studio', 'wide16x9', 'solo', 'shorts'].includes(layout) ? layout : 'studio';
        document.body.setAttribute('data-layout', this.layout);
        this.el.soloToggleBtn.classList.toggle('active', this.layout === 'solo');
        this.el.wideToggleBtn.classList.toggle('active', this.layout === 'wide16x9');
        this.el.shortsToggleBtn.classList.toggle('active', this.layout === 'shorts');
        if (save) this.saveStorage();
        requestAnimationFrame(() => this.renderer.resize());
    }

    toggleMute() {
        soundFX.unlock();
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
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    }

    // ==================== UI RENDERING ====================
    updateModePillsUI() {
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.soloMode === this.mode);
        });
    }

    updateHUD() {
        const rName = ROUND_NAMES[this.currentRound] || 'GRAND FINAL';
        const rShort = ROUND_SHORT[this.currentRound] || 'FINAL';
        this.el.hudRoundVal.textContent = rName;
        this.el.hudMatchNum.textContent = `${this.matchNumberInTourn} / 15`;
        this.el.hudGoalsVal.textContent = String(this.tournGoals);
        this.el.hudTournamentsVal.textContent = String(this.stats.tournaments);
        this.el.bracketRoundPill.textContent = `${rShort} LIVE`;

        if (this.engine.teamA && this.engine.teamB) {
            this.el.soloScoreVal.textContent = `${rShort} • ${this.engine.teamA.code} ${this.engine.scoreA}-${this.engine.scoreB} ${this.engine.teamB.code}`;
        }
        this.el.soloBestVal.textContent = String(this.stats.tournaments);
    }

    _syncBracketTabClasses() {
        this.el.bracketRoundTabs.querySelectorAll('.b-tab').forEach((tab) => {
            tab.classList.toggle('active', tab.dataset.round === this.bracketFilterTab);
        });
    }

    renderBracketUI() {
        const container = this.el.bracketContainer;
        container.innerHTML = '';

        const roundsToShow = this.bracketFilterTab === 'all'
            ? [0, 1, 2, 3]
            : [Number(this.bracketFilterTab)];

        let liveEl = null;

        for (const r of roundsToShow) {
            if (this.bracketFilterTab === 'all') {
                const hdr = document.createElement('div');
                hdr.className = 'bracket-round-header';
                hdr.textContent = ROUND_NAMES[r];
                container.appendChild(hdr);
            }

            const matches = this.bracket[r];
            for (const m of matches) {
                const card = document.createElement('div');
                card.className = `bracket-match ${m.status}`;
                if (m.status === 'live') liveEl = card;

                const meta = document.createElement('div');
                meta.className = 'bm-meta';
                const label = `${ROUND_SHORT[r]} #${m.idx + 1}`;
                const badge = m.status === 'live'
                    ? '<span class="bm-live-badge">● LIVE NOW</span>'
                    : m.status === 'done'
                        ? (m.wentToPen ? `PEN ${m.penA}-${m.penB}` : 'FT')
                        : 'UPCOMING';
                meta.innerHTML = `<span>${label}</span><span>${badge}</span>`;
                card.appendChild(meta);

                card.appendChild(this._buildBracketRow(m.teamA, m.scoreA, m.winner && m.teamA && m.winner.id === m.teamA.id, m.status === 'done'));
                card.appendChild(this._buildBracketRow(m.teamB, m.scoreB, m.winner && m.teamB && m.winner.id === m.teamB.id, m.status === 'done'));

                container.appendChild(card);
            }
        }

        if (liveEl) {
            liveEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }

    _buildBracketRow(team, score, isWinner, isDone) {
        const row = document.createElement('div');
        row.className = 'bm-row' + (isDone ? (isWinner ? ' winner' : ' loser') : '');

        const left = document.createElement('div');
        left.className = 'bm-team';

        if (team) {
            const img = document.createElement('img');
            img.className = 'bm-crest';
            img.src = getTeamBadgeDataURL(team, 34);
            img.alt = team.code;
            left.appendChild(img);

            const span = document.createElement('span');
            span.textContent = `${team.name}`;
            left.appendChild(span);
        } else {
            const span = document.createElement('span');
            span.className = 'bm-tbd';
            span.textContent = 'TBD';
            left.appendChild(span);
        }

        const sc = document.createElement('span');
        sc.className = 'bm-score';
        sc.textContent = score !== null && score !== undefined ? String(score) : '-';

        row.appendChild(left);
        row.appendChild(sc);
        return row;
    }

    updateTrophyCabinetUI() {
        this.el.totalTournamentsPill.textContent = `${this.stats.tournaments} Cup${this.stats.tournaments === 1 ? '' : 's'}`;
        this.el.statTournaments.textContent = String(this.stats.tournaments);
        this.el.statGoals.textContent = String(this.stats.totalGoals);
        this.el.statShootouts.textContent = String(this.stats.totalShootouts);
        this.el.statSaves.textContent = String(this.stats.totalSaves);

        const entries = Object.entries(this.stats.trophiesByTeam)
            .filter(([, count]) => count > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);

        const list = this.el.trophyCabinetList;
        list.innerHTML = '';

        if (entries.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'trophy-empty';
            empty.textContent = 'Finish a tournament to crown your first Champion!';
            list.appendChild(empty);
            return;
        }

        for (const [teamId, count] of entries) {
            const team = this.allTeamsMap[teamId];
            if (!team) continue;
            const row = document.createElement('div');
            row.className = 'trophy-row';

            const left = document.createElement('div');
            left.className = 'trophy-row-left';

            const img = document.createElement('img');
            img.className = 'bm-crest';
            img.src = getTeamBadgeDataURL(team, 34);
            img.alt = team.code;
            left.appendChild(img);

            const name = document.createElement('span');
            name.textContent = team.name;
            left.appendChild(name);

            const pill = document.createElement('span');
            pill.className = 'trophy-count-pill';
            pill.textContent = `🏆 ${count}`;

            row.appendChild(left);
            row.appendChild(pill);
            list.appendChild(row);
        }
    }

    addCommentary(text, epic = false) {
        const li = document.createElement('li');
        li.className = 'feed-item' + (epic ? ' epic' : '');
        li.textContent = text;
        this.el.commentaryFeed.prepend(li);
        while (this.el.commentaryFeed.children.length > 24) {
            this.el.commentaryFeed.removeChild(this.el.commentaryFeed.lastChild);
        }
    }

    _shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.worldCupGame = new WorldCupKnockoutGame();
});
