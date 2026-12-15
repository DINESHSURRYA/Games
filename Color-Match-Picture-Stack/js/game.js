// Core Game Logic for Color Match & Multi-Player Picture Stack Puzzle

const PLAYERS_DATA = {
    ronaldo: {
        id: 'ronaldo',
        name: 'Cristiano Ronaldo',
        shortName: 'CR7',
        colorClass: 'player-ronaldo',
        themeColor: '#ef4444',
        accent: '#f59e0b',
        img: 'ronaldo.jpg'
    },
    messi: {
        id: 'messi',
        name: 'Lionel Messi',
        shortName: 'LM10',
        colorClass: 'player-messi',
        themeColor: '#0284c7',
        accent: '#38bdf8',
        img: 'messi.jpg'
    },
    neymar: {
        id: 'neymar',
        name: 'Neymar Jr',
        shortName: 'NJR10',
        colorClass: 'player-neymar',
        themeColor: '#eab308',
        accent: '#22c55e',
        img: 'neymar.jpg'
    },
    mbappe: {
        id: 'mbappe',
        name: 'Kylian Mbappé',
        shortName: 'KM7',
        colorClass: 'player-mbappe',
        themeColor: '#8b5cf6',
        accent: '#c084fc',
        img: 'mbappe.jpg'
    },
    haaland: {
        id: 'haaland',
        name: 'Erling Haaland',
        shortName: 'EH9',
        colorClass: 'player-haaland',
        themeColor: '#06b6d4',
        accent: '#67e8f9',
        img: 'haaland.jpg'
    },
    bellingham: {
        id: 'bellingham',
        name: 'Jude Bellingham',
        shortName: 'JB5',
        colorClass: 'player-bellingham',
        themeColor: '#f59e0b',
        accent: '#fbbf24',
        img: 'bellingham.jpg'
    },
    salah: {
        id: 'salah',
        name: 'Mohamed Salah',
        shortName: 'MO11',
        colorClass: 'player-salah',
        themeColor: '#10b981',
        accent: '#34d399',
        img: 'salah.jpg'
    },
    debruyne: {
        id: 'debruyne',
        name: 'Kevin De Bruyne',
        shortName: 'KDB17',
        colorClass: 'player-debruyne',
        themeColor: '#ec4899',
        accent: '#f472b6',
        img: 'debruyne.jpg'
    }
};

class BeadPuzzleGame {
    constructor() {
        this.rods = [];
        this.capacity = 4;
        this.selectedRod = null;
        this.history = [];
        this.moves = 0;
        this.parMoves = 10;
        this.timeSeconds = 0;
        this.roundStartMs = 0;
        this.timerInterval = null;
        this.isWon = false;
        this.isPaused = false;
        this.isStopped = false;
        this.pausedAtMs = 0;
        this.isAnimating = false;
        this.currentLevelIndex = 0;
        this.maxUnlockedLevel = 1;
        this.isPhotoChallenge = false;
        this.extraRodsAdded = 0;
        this.currentTheme = 'clasico';
        this.soundMuted = false;
        
        // Bead Shape, Game Mode & Video View Mode
        this.beadShape = 'round'; // 'round' or 'square'
        this.gameMode = 'picture'; // Default to Picture Stack mode
        this.viewMode = 'horizontal'; // 'horizontal' (16:9 full screen) or 'vertical' (9:16 video frame)
        this.showFrameGuide = true;
        this.cleanFocus = false;
        this.currentStandScale = 1;
        this.standResizeObserver = null;
        
        // Multi-Player Picture Mode Settings
        this.picturePlayerCount = 2; // 2 (Ronaldo vs Messi Duel), 4, 6, 8, or 1 (Solo)
        this.pictureSlicesPerPlayer = 6;
        this.activePicturePlayers = ['ronaldo', 'messi'];
        this.currentRefPlayer = 'ronaldo';

        // Auto-Play AI State & Full Showcase Auto-Director
        this.autoPlay = false;
        this.autoPlayInterval = null;
        this.autoColorQueue = [];
        this.autoRecentStates = new Set();
        this.autoLastMove = null;
        this.autoVictoryTimer = 0;
        this.autoThemeTimerMs = 14000;
        this.autoShapeTimerMs = 20000;
        this.autoHintTimerMs = 10000;
        this.autoExtraPegTimerMs = 16000;
        this.autoShowcaseIndex = 0;
        this.autoSoloStarIndex = 0;
        this.autoColorLevelCursor = 0;

        this.initStorage();
        this.cacheDOMElements();
        this.bindEvents();
        this.bindKeyboard();
        this.setupStandResizeObserver();

        this.confetti = new ConfettiEngine('confettiCanvas');
        this.updateAutoPlayUI();
        if (this.autoPlay) this.startAutoPlayTicker();
    }

    initStorage() {
        try {
            const savedLevel = localStorage.getItem('color_puzzle_level');
            if (savedLevel) this.maxUnlockedLevel = Math.max(1, parseInt(savedLevel, 10));

            const savedTheme = localStorage.getItem('color_puzzle_theme');
            if (savedTheme) this.setTheme(savedTheme);
            else this.setTheme('clasico');

            const savedMute = localStorage.getItem('color_puzzle_muted');
            if (savedMute !== null) {
                this.soundMuted = savedMute === 'true';
                sounds.setMuted(this.soundMuted);
            }

            const savedShape = localStorage.getItem('color_puzzle_shape');
            if (savedShape) this.beadShape = savedShape;

            const savedMode = localStorage.getItem('color_puzzle_mode');
            if (savedMode === 'picture' || savedMode === 'color') this.gameMode = savedMode;

            const savedView = localStorage.getItem('color_puzzle_view_mode');
            if (savedView === 'horizontal' || savedView === 'vertical' || savedView === 'full16x9' || savedView === 'solo') this.viewMode = savedView;

            const savedAuto = localStorage.getItem('color_puzzle_autoplay');
            if (savedAuto !== null) this.autoPlay = savedAuto === 'true';
        } catch (e) {
            console.warn("LocalStorage access error:", e);
        }
    }

    cacheDOMElements() {
        this.gameAppEl = document.querySelector('.game-app');
        this.standMainArea = document.getElementById('standMainArea');
        this.abacusStandWrapper = document.getElementById('abacusStandWrapper');
        this.standTiersContainer = document.getElementById('standTiersContainer');
        this.moveCounterEl = document.getElementById('moveCounter');
        this.timerEl = document.getElementById('timerDisplay');
        this.levelTitleEl = document.getElementById('levelTitle');
        this.levelSubtitleEl = document.getElementById('levelSubtitle');
        this.undoBtn = document.getElementById('undoBtn');
        this.undoBadge = document.getElementById('undoBadge');
        this.restartBtn = document.getElementById('restartBtn');
        this.hintBtn = document.getElementById('hintBtn');
        this.extraRodBtn = document.getElementById('extraRodBtn');
        this.muteBtn = document.getElementById('muteBtn');
        this.themeBtn = document.getElementById('themeBtn');
        this.shapeToggleBtn = document.getElementById('shapeToggleBtn');
        this.autoPlayBtn = document.getElementById('autoPlayBtn');
        this.autoPlayBtnLabel = document.getElementById('autoPlayBtnLabel');
        this.floatingAutoBtn = document.getElementById('floatingAutoBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.pauseBtnIcon = document.getElementById('pauseBtnIcon');
        this.pauseBtnLabel = document.getElementById('pauseBtnLabel');
        this.stopBtn = document.getElementById('stopBtn');
        this.soloPauseBtn = document.getElementById('soloPauseBtn');
        this.soloStopBtn = document.getElementById('soloStopBtn');
        this.pauseModal = document.getElementById('pauseModal');
        this.pauseModalEmoji = document.getElementById('pauseModalEmoji');
        this.pauseModalTitle = document.getElementById('pauseModalTitle');
        this.pauseModalSub = document.getElementById('pauseModalSub');
        this.resumeModalBtn = document.getElementById('resumeModalBtn');
        this.restartModalBtn = document.getElementById('restartModalBtn');
        this.stopModalBtn = document.getElementById('stopModalBtn');
        
        // Picture Mode UI
        this.pictureRefCard = document.getElementById('pictureRefCard');
        this.pictureModeToolbar = document.getElementById('pictureModeToolbar');
        this.refPlayerImg = document.getElementById('refPlayerImg');
        this.refPlayerName = document.getElementById('refPlayerName');
        this.refSliceGuides = document.getElementById('refSliceGuides');
        this.playerProgressList = document.getElementById('playerProgressList');

        // Mode & View Tabs
        this.colorModeTab = document.getElementById('colorModeTab');
        this.pictureModeTab = document.getElementById('pictureModeTab');
        this.horizontalViewTab = document.getElementById('horizontalViewTab');
        this.fullWideViewTab = document.getElementById('fullWideViewTab');
        this.soloViewTab = document.getElementById('soloViewTab');
        this.verticalViewTab = document.getElementById('verticalViewTab');
        this.verticalFrameSizeEl = document.getElementById('verticalFrameSize');
        this.toggleFrameGuideBtn = document.getElementById('toggleFrameGuideBtn');
        this.pureVerticalBtn = document.getElementById('pureVerticalBtn');
        this.exitCleanFocusBtn = document.getElementById('exitCleanFocusBtn');

        // Modals
        this.victoryModal = document.getElementById('victoryModal');
        this.levelsModal = document.getElementById('levelsModal');
        this.customModal = document.getElementById('customModal');
        this.rulesModal = document.getElementById('rulesModal');

        this.updateShapeUI();
        this.setViewMode(this.viewMode, true);
    }

    bindEvents() {
        this.colorModeTab.addEventListener('click', () => this.switchMode('color'));
        this.pictureModeTab.addEventListener('click', () => this.switchMode('picture'));

        if (this.horizontalViewTab) {
            this.horizontalViewTab.addEventListener('click', () => this.setViewMode('horizontal'));
        }
        if (this.fullWideViewTab) {
            this.fullWideViewTab.addEventListener('click', () => this.setViewMode('full16x9'));
        }
        if (this.soloViewTab) {
            this.soloViewTab.addEventListener('click', () => this.setViewMode('solo'));
        }
        if (this.verticalViewTab) {
            this.verticalViewTab.addEventListener('click', () => this.setViewMode('vertical'));
        }
        if (this.toggleFrameGuideBtn) {
            this.toggleFrameGuideBtn.addEventListener('click', () => this.toggleFrameGuide());
        }
        if (this.pureVerticalBtn) {
            this.pureVerticalBtn.addEventListener('click', () => this.toggleCleanFocus(true));
        }
        if (this.exitCleanFocusBtn) {
            this.exitCleanFocusBtn.addEventListener('click', () => {
                if (this.viewMode === 'full16x9' || this.viewMode === 'solo') this.setViewMode('horizontal');
                else this.toggleCleanFocus(false);
            });
        }

        this.shapeToggleBtn.addEventListener('click', () => this.toggleShape());
        if (this.autoPlayBtn) {
            this.autoPlayBtn.addEventListener('click', () => this.toggleAutoPlay());
        }
        if (this.floatingAutoBtn) {
            this.floatingAutoBtn.addEventListener('click', () => this.toggleAutoPlay());
        }
        if (this.pauseBtn) this.pauseBtn.addEventListener('click', () => this.togglePause());
        if (this.stopBtn) this.stopBtn.addEventListener('click', () => this.stopGame());
        if (this.soloPauseBtn) this.soloPauseBtn.addEventListener('click', () => this.togglePause());
        if (this.soloStopBtn) this.soloStopBtn.addEventListener('click', () => this.stopGame());
        if (this.resumeModalBtn) this.resumeModalBtn.addEventListener('click', () => this.resumeGame());
        if (this.restartModalBtn) this.restartModalBtn.addEventListener('click', () => this.restartCurrentLevel());
        if (this.stopModalBtn) this.stopModalBtn.addEventListener('click', () => this.stopGame());
        const soloColorBtn = document.getElementById('soloColorModeBtn');
        const soloPicBtn = document.getElementById('soloPicModeBtn');
        const soloUndoBtn = document.getElementById('soloUndoBtn');
        const soloRestartBtn = document.getElementById('soloRestartBtn');
        const soloHintBtn = document.getElementById('soloHintBtn');
        const soloFsBtn = document.getElementById('soloFsBtn');
        if (soloColorBtn) soloColorBtn.addEventListener('click', () => this.switchMode('color'));
        if (soloPicBtn) soloPicBtn.addEventListener('click', () => this.switchMode('picture'));
        if (soloUndoBtn) soloUndoBtn.addEventListener('click', () => this.undoMove());
        if (soloRestartBtn) soloRestartBtn.addEventListener('click', () => this.restartCurrentLevel());
        if (soloHintBtn) soloHintBtn.addEventListener('click', () => this.triggerHint());
        if (soloFsBtn) soloFsBtn.addEventListener('click', () => this.toggleFullScreen());

        // Header buttons
        document.getElementById('levelsBtn').addEventListener('click', () => this.openLevelsModal());
        document.getElementById('customBtn').addEventListener('click', () => this.openCustomModal());
        document.getElementById('rulesBtn').addEventListener('click', () => this.openRulesModal());
        document.getElementById('photoChallengeBtn').addEventListener('click', () => {
            this.switchMode('color');
            this.loadPhotoChallenge();
        });

        this.muteBtn.addEventListener('click', () => this.toggleMute());
        this.themeBtn.addEventListener('click', () => this.cycleTheme());

        const fullScreenBtn = document.getElementById('fullscreenBtn');
        if (fullScreenBtn) {
            fullScreenBtn.addEventListener('click', () => this.toggleFullScreen());
        }

        // Picture Mode Match Buttons (Ronaldo vs Messi Duel, 4, 6, 8 Stars)
        document.querySelectorAll('.pic-round-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pic-round-btn, .pic-solo-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const matchType = btn.dataset.match || btn.dataset.players;
                this.setPictureMatch(matchType);
            });
        });

        // Picture Mode Solo Player Buttons (All 8 Superstars)
        document.querySelectorAll('.pic-solo-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pic-round-btn, .pic-solo-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const playerId = btn.dataset.solo;
                this.setPictureSolo(playerId);
            });
        });

        // Bottom toolbar buttons
        this.undoBtn.addEventListener('click', () => this.undoMove());
        this.restartBtn.addEventListener('click', () => this.restartCurrentLevel());
        this.hintBtn.addEventListener('click', () => this.triggerHint());
        this.extraRodBtn.addEventListener('click', () => this.addExtraRod());

        // Victory modal buttons
        document.getElementById('nextLevelBtn').addEventListener('click', () => {
            this.closeAllModals();
            if (this.gameMode === 'picture') {
                this.loadPictureStackPuzzle();
            } else {
                this.nextLevel();
            }
        });
        document.getElementById('replayVictoryBtn').addEventListener('click', () => {
            this.closeAllModals();
            this.restartCurrentLevel();
        });

        document.querySelectorAll('.modal-close-btn').forEach(btn => {
            btn.addEventListener('click', () => this.closeAllModals());
        });

        document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    if (backdrop === this.pauseModal) {
                        if (this.isPaused) this.resumeGame();
                    } else {
                        this.closeAllModals();
                    }
                }
            });
        });

        document.getElementById('startCustomBtn').addEventListener('click', () => {
            this.startCustomLevel();
        });

        this.setupDragAndDrop();
    }

    bindKeyboard() {
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

            const key = e.key.toLowerCase();
            if (key === '0' && this.rods.length >= 10) {
                e.preventDefault();
                this.handleRodClick(9);
                return;
            }
            const num = parseInt(key, 10);
            if (!isNaN(num) && num >= 1 && num <= this.rods.length) {
                e.preventDefault();
                this.handleRodClick(num - 1);
                return;
            }

            if (key === 'u' || (e.ctrlKey && key === 'z')) {
                e.preventDefault();
                this.undoMove();
            } else if (key === 'r') {
                e.preventDefault();
                this.restartCurrentLevel();
            } else if (key === 'k') {
                e.preventDefault();
                this.togglePause();
            } else if (key === 'backspace') {
                e.preventDefault();
                this.stopGame();
            } else if (key === 'o') {
                e.preventDefault();
                this.toggleAutoPlay();
            } else if (key === 'b') {
                e.preventDefault();
                this.setViewMode(this.viewMode === 'solo' ? 'horizontal' : 'solo');
            } else if (key === 'g') {
                e.preventDefault();
                this.setViewMode(this.viewMode === 'full16x9' ? 'horizontal' : 'full16x9');
            } else if (key === 'v') {
                e.preventDefault();
                this.toggleViewMode();
            } else if (key === 'c' && this.viewMode === 'vertical') {
                e.preventDefault();
                this.toggleCleanFocus();
            } else if (key === 's') {
                e.preventDefault();
                this.toggleShape();
            } else if (key === 'p') {
                e.preventDefault();
                this.switchMode(this.gameMode === 'color' ? 'picture' : 'color');
            } else if (key === 'h') {
                e.preventDefault();
                this.triggerHint();
            } else if (key === '+' || key === '=' || key === 'a') {
                e.preventDefault();
                this.addExtraRod();
            } else if (key === 'm') {
                e.preventDefault();
                this.toggleMute();
            } else if (key === 'f') {
                e.preventDefault();
                this.toggleFullScreen();
            } else if (key === 'escape' || key === ' ') {
                e.preventDefault();
                if (this.isPaused) {
                    this.resumeGame();
                    return;
                }
                if (this.isStopped && key === ' ') {
                    this.resumeGame();
                    return;
                }
                if (key === 'escape' && (this.viewMode === 'full16x9' || this.viewMode === 'solo')) {
                    this.setViewMode('horizontal');
                } else if (key === 'escape' && this.cleanFocus) {
                    this.toggleCleanFocus(false);
                }
                this.deselectCurrent();
                this.closeAllModals();
            }
        });
    }

    // =========================================================================
    // VIDEO VIEW MODE (Horizontal 16:9 Full Screen vs Vertical 9:16 Video Frame)
    // =========================================================================

    setViewMode(mode, silent = false) {
        if (mode !== 'horizontal' && mode !== 'vertical' && mode !== 'full16x9' && mode !== 'solo') mode = 'horizontal';
        const changed = this.viewMode !== mode;
        this.viewMode = mode;

        document.body.classList.toggle('view-horizontal', mode === 'horizontal');
        document.body.classList.toggle('view-full16x9', mode === 'full16x9');
        document.body.classList.toggle('view-solo', mode === 'solo');
        document.body.classList.toggle('view-vertical', mode === 'vertical');

        if (mode !== 'vertical' && this.cleanFocus) {
            this.toggleCleanFocus(false, true);
        }

        if (this.horizontalViewTab) {
            this.horizontalViewTab.classList.toggle('active', mode === 'horizontal');
        }
        if (this.fullWideViewTab) {
            this.fullWideViewTab.classList.toggle('active', mode === 'full16x9');
        }
        if (this.soloViewTab) {
            this.soloViewTab.classList.toggle('active', mode === 'solo');
        }
        if (this.verticalViewTab) {
            this.verticalViewTab.classList.toggle('active', mode === 'vertical');
        }

        try {
            localStorage.setItem('color_puzzle_view_mode', mode);
        } catch (e) {}

        if (!silent && changed) {
            sounds.playClick();
        }

        if (this.rods && this.rods.length > 0) {
            this.renderStand();
            requestAnimationFrame(() => this.fitStandToStage());
            setTimeout(() => this.fitStandToStage(), 60);
        }
    }

    toggleViewMode() {
        const order = ['horizontal', 'full16x9', 'solo', 'vertical'];
        const next = order[(order.indexOf(this.viewMode) + 1) % order.length];
        this.setViewMode(next);
    }

    toggleFrameGuide() {
        this.showFrameGuide = !this.showFrameGuide;
        document.body.classList.toggle('hide-frame-guide', !this.showFrameGuide);
        if (this.toggleFrameGuideBtn) {
            this.toggleFrameGuideBtn.textContent = this.showFrameGuide ? 'Hide Guide' : 'Show Guide';
        }
        sounds.playClick();
    }

    toggleCleanFocus(forceState, silent = false) {
        const nextState = typeof forceState === 'boolean' ? forceState : !this.cleanFocus;
        this.cleanFocus = this.viewMode === 'vertical' ? nextState : false;
        document.body.classList.toggle('vertical-clean-focus', this.cleanFocus);
        if (!silent) sounds.playClick();
        requestAnimationFrame(() => {
            this.fitStandToStage();
            setTimeout(() => this.fitStandToStage(), 60);
        });
    }

    setupStandResizeObserver() {
        const refit = () => this.fitStandToStage();
        if (typeof ResizeObserver !== 'undefined' && this.standMainArea) {
            this.standResizeObserver = new ResizeObserver(() => {
                requestAnimationFrame(refit);
            });
            this.standResizeObserver.observe(this.standMainArea);
        }
        window.addEventListener('resize', refit);
        document.addEventListener('fullscreenchange', () => {
            setTimeout(refit, 80);
        });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => requestAnimationFrame(refit));
        }
    }

    // =========================================================================
    // SHAPE TOGGLING (Round vs Square)
    // =========================================================================

    toggleShape() {
        this.beadShape = this.beadShape === 'round' ? 'square' : 'round';
        try {
            localStorage.setItem('color_puzzle_shape', this.beadShape);
        } catch (e) {}
        this.updateShapeUI();
        sounds.playClick();
        this.renderStand();
    }

    updateShapeUI() {
        const appEl = document.querySelector('.game-app');
        if (this.beadShape === 'square') {
            document.body.classList.add('shape-square-mode');
            if (appEl) appEl.classList.add('shape-square-mode');
            this.shapeToggleBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <rect x="4" y="4" width="16" height="16" rx="3" />
                </svg>
                <span>Shape: Square</span>
            `;
        } else {
            document.body.classList.remove('shape-square-mode');
            if (appEl) appEl.classList.remove('shape-square-mode');
            this.shapeToggleBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="12" r="8" />
                </svg>
                <span>Shape: Round</span>
            `;
        }
    }

    // =========================================================================
    // MODE SWITCHING (Color Match vs Multi-Player Picture Stack)
    // =========================================================================

    switchMode(mode) {
        if (this.gameMode === mode) return;
        this.gameMode = mode;
        try {
            localStorage.setItem('color_puzzle_mode', mode);
        } catch (e) {}
        sounds.playClick();

        const appEl = document.querySelector('.game-app');
        if (mode === 'picture') {
            if (appEl) appEl.classList.add('mode-picture');
            this.colorModeTab.classList.remove('active');
            this.pictureModeTab.classList.add('active');
            this.pictureRefCard.style.display = 'flex';
            this.pictureModeToolbar.classList.add('active');
            document.getElementById('photoChallengeBtn').style.display = 'none';
            document.getElementById('levelsBtn').style.display = 'none';
            document.getElementById('customBtn').style.display = 'none';
            this.updatePictureColumnSizing();
            this.loadPictureStackPuzzle();
        } else {
            if (appEl) appEl.classList.remove('mode-picture');
            this.pictureModeTab.classList.remove('active');
            this.colorModeTab.classList.add('active');
            this.pictureRefCard.style.display = 'none';
            this.pictureModeToolbar.classList.remove('active');
            document.getElementById('photoChallengeBtn').style.display = 'flex';
            document.getElementById('levelsBtn').style.display = 'flex';
            document.getElementById('customBtn').style.display = 'flex';
            this.loadLevel(this.currentLevelIndex);
        }
    }

    setPictureMatch(matchType, preserveTheme = false) {
        if (matchType === 'duel' || matchType === '2' || matchType === 2) {
            this.activePicturePlayers = ['ronaldo', 'messi'];
            this.pictureSlicesPerPlayer = 6;
            this.picturePlayerCount = 2;
            if (!preserveTheme) this.setTheme('clasico');
        } else if (matchType === '3' || matchType === 3) {
            this.activePicturePlayers = ['ronaldo', 'messi', 'neymar'];
            this.pictureSlicesPerPlayer = 6;
            this.picturePlayerCount = 3;
        } else if (matchType === '4' || matchType === 4) {
            this.activePicturePlayers = ['ronaldo', 'messi', 'neymar', 'mbappe'];
            this.pictureSlicesPerPlayer = 6;
            this.picturePlayerCount = 4;
        } else if (matchType === '6' || matchType === 6) {
            this.activePicturePlayers = ['ronaldo', 'messi', 'neymar', 'mbappe', 'haaland', 'bellingham'];
            this.pictureSlicesPerPlayer = 5;
            this.picturePlayerCount = 6;
        } else {
            this.activePicturePlayers = ['ronaldo', 'messi', 'neymar', 'mbappe', 'haaland', 'bellingham', 'salah', 'debruyne'];
            this.pictureSlicesPerPlayer = 5;
            this.picturePlayerCount = 8;
        }
        this.currentRefPlayer = this.activePicturePlayers[0];
        this.updatePictureColumnSizing();
        this.loadPictureStackPuzzle();
    }

    setPictureSolo(playerId, preserveTheme = false) {
        if (!PLAYERS_DATA[playerId]) playerId = 'ronaldo';
        this.activePicturePlayers = [playerId];
        this.pictureSlicesPerPlayer = 8;
        this.picturePlayerCount = 1;
        this.currentRefPlayer = playerId;
        if (!preserveTheme && (playerId === 'ronaldo' || playerId === 'messi')) {
            this.setTheme('clasico');
        }
        this.updatePictureColumnSizing();
        this.loadPictureStackPuzzle();
    }

    updatePictureColumnSizing() {
        const appEl = document.querySelector('.game-app');
        if (!appEl) return;
        const total = this.activePicturePlayers.length;
        if (total === 1 || total === 2) {
            appEl.style.setProperty('--col-width', '118px');
            appEl.style.setProperty('--col-gap', '26px');
        } else if (total <= 4) {
            appEl.style.setProperty('--col-width', '110px');
            appEl.style.setProperty('--col-gap', '20px');
        } else if (total <= 6) {
            appEl.style.setProperty('--col-width', '94px');
            appEl.style.setProperty('--col-gap', '14px');
        } else {
            appEl.style.setProperty('--col-width', '82px');
            appEl.style.setProperty('--col-gap', '10px');
        }
    }

    // =========================================================================
    // MULTI-PLAYER & SOLO PICTURE STACK GENERATOR
    // =========================================================================

    loadPictureStackPuzzle() {
        this.capacity = this.pictureSlicesPerPlayer;
        this.extraRodsAdded = 0;
        const totalPlayers = this.activePicturePlayers.length;
        this.parMoves = totalPlayers * this.capacity * 2;

        // Generate all slice items for each active player
        const allSlices = [];
        this.activePicturePlayers.forEach(playerId => {
            const player = PLAYERS_DATA[playerId];
            for (let s = 1; s <= this.capacity; s++) {
                allSlices.push({
                    type: 'picture',
                    playerId: player.id,
                    playerName: player.name,
                    shortName: player.shortName,
                    colorClass: player.colorClass,
                    themeColor: player.themeColor,
                    sliceNum: s, // 1 (top) to capacity (bottom)
                    total: this.capacity,
                    img: player.img
                });
            }
        });

        // Fully jumble / shuffle all player slices together
        const shuffled = [...allSlices].sort(() => Math.random() - 0.5);

        // Number of rods = players count + 2 empty spare rods
        const totalRods = totalPlayers + 2;
        this.rods = [];
        for (let r = 0; r < totalRods; r++) {
            this.rods.push([]);
        }

        // Distribute shuffled slices across the first (totalPlayers) rods
        shuffled.forEach((slice, idx) => {
            const targetRod = idx % totalPlayers;
            this.rods[targetRod].push(slice);
        });

        let roundTitle = "";
        let roundSubtitle = "";
        if (totalPlayers === 1) {
            const soloPlayer = PLAYERS_DATA[this.activePicturePlayers[0]];
            roundTitle = `⭐ Solo Star: ${soloPlayer.name} (${soloPlayer.shortName})`;
            roundSubtitle = `Sort the 8 slices from 1 (Top) down to 8 (Bottom) to complete the portrait!`;
        } else if (totalPlayers === 2 && this.activePicturePlayers.includes('ronaldo') && this.activePicturePlayers.includes('messi')) {
            roundTitle = `⚔️ El Clásico: Cristiano Ronaldo vs Lionel Messi`;
            roundSubtitle = `CR7 (Fiery Red) vs LM10 (Albiceleste Blue) — Sort each legend from 1 (Top) to 6 (Bottom)!`;
        } else {
            const playerNames = this.activePicturePlayers.map(p => PLAYERS_DATA[p].shortName).join(' · ');
            roundTitle = `All-Stars Clash (${playerNames})`;
            roundSubtitle = `Sort each superstar onto their own spindle from 1 (Top) down to ${this.capacity} (Bottom)!`;
        }

        this.resetGameRound(roundTitle, roundSubtitle);
        this.renderPlayerReferenceTabs();
        this.showPlayerReference(this.currentRefPlayer || this.activePicturePlayers[0]);
    }

    renderPlayerReferenceTabs() {
        const tabsWrap = document.getElementById('playerRefTabs');
        tabsWrap.innerHTML = '';

        this.activePicturePlayers.forEach(pId => {
            const player = PLAYERS_DATA[pId];
            const tab = document.createElement('div');
            tab.className = `player-ref-tab tab-${pId} ${this.currentRefPlayer === pId ? 'active' : ''}`;
            tab.textContent = player.shortName;
            tab.addEventListener('click', () => {
                this.showPlayerReference(pId);
            });
            tabsWrap.appendChild(tab);
        });
    }

    showPlayerReference(playerId) {
        this.currentRefPlayer = playerId;
        const player = PLAYERS_DATA[playerId];

        // Update tabs active state
        document.querySelectorAll('.player-ref-tab').forEach(tab => {
            tab.classList.toggle('active', tab.classList.contains(`tab-${playerId}`));
        });

        this.refPlayerImg.src = player.img;
        this.refPlayerName.textContent = player.name;
        this.refPlayerName.style.color = player.themeColor;
        document.querySelector('.ref-img-wrap').style.borderColor = player.themeColor;

        // Render slice guide lines (#1 to #N) with non-intrusive micro numbers
        this.refSliceGuides.innerHTML = '';
        for (let i = 1; i <= this.capacity; i++) {
            const line = document.createElement('div');
            line.className = 'ref-slice-line';
            line.innerHTML = `<span class="ref-slice-num">${i}</span>`;
            this.refSliceGuides.appendChild(line);
        }

        this.updatePlayerProgress();
    }

    updatePlayerProgress() {
        if (!this.playerProgressList) return;
        this.playerProgressList.innerHTML = '';

        this.activePicturePlayers.forEach(pId => {
            const player = PLAYERS_DATA[pId];
            const isSolved = this.isPlayerFullyAssembled(pId);

            const item = document.createElement('div');
            item.className = `player-progress-item ${isSolved ? 'solved' : ''}`;
            item.innerHTML = `
                <span style="color: ${player.themeColor}; font-weight:800;">${player.shortName}</span>
                <span>${isSolved ? 'Completed! 🏆' : 'Unfinished'}</span>
            `;
            this.playerProgressList.appendChild(item);
        });
    }

    isPlayerFullyAssembled(playerId) {
        return this.rods.some(rod => this.isPictureRodSolvedForPlayer(rod, playerId));
    }

    isPictureRodSolvedForPlayer(rod, playerId) {
        if (!rod || rod.length !== this.capacity) return false;
        for (let i = 0; i < this.capacity; i++) {
            const expectedSlice = this.capacity - i; // i=0 is bottom (slice N), i=N-1 is top (slice 1)
            const item = rod[i];
            if (!item || item.playerId !== playerId || item.sliceNum !== expectedSlice) {
                return false;
            }
        }
        return true;
    }

    // =========================================================================
    // COLOR MATCH PUZZLE LEVELS
    // =========================================================================

    loadLevel(levelIndex) {
        this.currentLevelIndex = levelIndex;
        const levelData = CAMPAIGN_LEVELS[levelIndex] || CAMPAIGN_LEVELS[0];
        this.isPhotoChallenge = !!levelData.isPhotoSpecial;
        this.capacity = levelData.capacity || 4;
        this.parMoves = levelData.parMoves || 15;
        this.extraRodsAdded = 0;

        this.rods = levelData.rods.map(rod => [...rod]);
        this.resetGameRound(levelData.title, levelData.subtitle);
    }

    loadPhotoChallenge() {
        const photoIdx = CAMPAIGN_LEVELS.findIndex(lvl => lvl.isPhotoSpecial);
        this.loadLevel(photoIdx !== -1 ? photoIdx : 10);
    }

    resetGameRound(title, subtitle) {
        this.history = [];
        this.moves = 0;
        this.selectedRod = null;
        this.isWon = false;
        this.isPaused = false;
        this.isStopped = false;
        this.pausedAtMs = 0;
        this.isAnimating = false;
        if (this.pauseModal) this.pauseModal.classList.remove('open');
        this.updatePauseStopUI();
        this.autoColorQueue = [];
        this.autoRecentStates = new Set();
        this.autoLastMove = null;
        this.autoVictoryTimer = 0;
        this.timeSeconds = 0;
        this.roundStartMs = Date.now();
        this.updateTimerDisplay();

        if (this.timerInterval) this.timerInterval.stop();
        this.timerInterval = new BackgroundRuntime.Interval(() => {
            if (this.isWon || this.isPaused || this.isStopped) return;
            const elapsed = Math.floor((Date.now() - this.roundStartMs) / 1000);
            if (elapsed !== this.timeSeconds) {
                this.timeSeconds = elapsed;
                this.updateTimerDisplay();
            }
        }, 250);
        this.timerInterval.start();

        this.levelTitleEl.textContent = title;
        this.levelSubtitleEl.textContent = subtitle;

        this.clearHints();
        this.updateStatsUI();
        this.renderStand();
    }

    updateStatsUI() {
        this.moveCounterEl.textContent = this.moves;
        this.undoBtn.disabled = this.history.length === 0;
        this.undoBadge.textContent = this.history.length;
        this.extraRodBtn.disabled = this.extraRodsAdded >= 2;
    }

    updateTimerDisplay() {
        const mins = Math.floor(this.timeSeconds / 60);
        const secs = this.timeSeconds % 60;
        this.timerEl.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    // =========================================================================
    // RENDERING STAND WITH SMART 16:9 / 9:16 LAYOUT & AUTO-FIT COVERAGE
    // =========================================================================

    computeStandLayout() {
        const rodCount = this.rods.length;
        const cap = Math.max(3, this.capacity || 4);
        const isPicture = this.gameMode === 'picture';
        const isSquare = this.beadShape === 'square';
        const isVertical = this.viewMode === 'vertical';

        let useTwoTiers = false;
        if (isVertical) {
            if (isPicture && rodCount >= 4) {
                useTwoTiers = true;
            } else if (!isPicture && (rodCount >= 6 || (isSquare && rodCount >= 4))) {
                useTwoTiers = true;
            }
        }

        const tiers = [];
        if (useTwoTiers) {
            const topCount = Math.ceil(rodCount / 2);
            tiers.push({ start: 0, end: topCount });
            tiers.push({ start: topCount, end: rodCount });
        } else {
            tiers.push({ start: 0, end: rodCount });
        }

        const maxCols = tiers.reduce((m, t) => Math.max(m, t.end - t.start), 1);

        let colWidth = 68;
        let colGap = 24;
        let beadSize = 56;
        let beadHeight = 42;
        let squareBeadWidth = 82;
        let squareBeadHeight = 38;
        let beadSpacing = 9;
        let picSliceH = 38;
        let hoverBayH = 64;
        let rodHeadroom = 46;
        let tierGap = 12;

        if (!isVertical) {
            // HORIZONTAL 16:9 FULL-SCREEN PANORAMIC LAYOUT (1 Wide Row)
            if (isPicture) {
                if (rodCount <= 4) {
                    colWidth = 128; colGap = 28; picSliceH = 42; beadSpacing = 9;
                } else if (rodCount <= 6) {
                    colWidth = 114; colGap = 22; picSliceH = 40; beadSpacing = 8;
                } else if (rodCount <= 8) {
                    colWidth = 100; colGap = 16; picSliceH = 38; beadSpacing = 8;
                } else {
                    colWidth = 88; colGap = 12; picSliceH = 38; beadSpacing = 7;
                }
                if (cap >= 8) {
                    picSliceH = Math.min(picSliceH, 38);
                    beadSpacing = 7;
                }
                hoverBayH = Math.max(58, picSliceH + 20);
            } else if (isSquare) {
                squareBeadWidth = rodCount <= 6 ? 86 : (rodCount <= 8 ? 78 : 70);
                colWidth = squareBeadWidth + 10;
                colGap = rodCount <= 6 ? 24 : 16;
                beadHeight = cap >= 7 ? 36 : 42;
                squareBeadHeight = beadHeight - 4;
                beadSpacing = cap >= 7 ? 7 : 9;
                hoverBayH = Math.max(56, squareBeadHeight + 22);
            } else {
                beadSize = rodCount <= 6 ? 58 : 52;
                colWidth = beadSize + 14;
                colGap = rodCount <= 6 ? 26 : 18;
                beadHeight = cap >= 7 ? 38 : 44;
                beadSpacing = cap >= 7 ? 7 : 9;
                hoverBayH = Math.max(58, beadHeight + 22);
            }
        } else {
            // VERTICAL 9:16 VIDEO FRAME LAYOUT — Optimized so Pegs & Beads FULLY COVER the 9:16 Frame
            if (isPicture) {
                if (!useTwoTiers) {
                    // 1-tier (e.g. Solo Star 3 pegs, 8 slices): tall full-frame proportions
                    colWidth = maxCols <= 3 ? 136 : 114;
                    colGap = 14;
                    picSliceH = cap >= 8 ? 46 : 48;
                    beadSpacing = cap >= 8 ? 13 : 14;
                    hoverBayH = picSliceH + 18;
                    rodHeadroom = 46;
                } else {
                    // 2-tier wooden shelves matching exact 9:16 aspect ratio!
                    if (maxCols <= 2) {
                        colWidth = 208; colGap = 24;
                    } else if (maxCols === 3) {
                        colWidth = 148; colGap = 14;
                    } else if (maxCols === 4) {
                        colWidth = 114; colGap = 10;
                    } else {
                        colWidth = 92; colGap = 8;
                    }
                    if (cap <= 5) {
                        picSliceH = 42; beadSpacing = 7;
                    } else if (cap === 6) {
                        picSliceH = 38; beadSpacing = 6;
                    } else {
                        picSliceH = 32; beadSpacing = 5;
                    }
                    hoverBayH = picSliceH + 14;
                    rodHeadroom = 26;
                    tierGap = 10;
                }
            } else {
                // Color Sort Mode inside 9:16 Vertical Frame
                if (!useTwoTiers) {
                    // 1-tier (3-5 pegs round): chunky, tall beads filling 9:16 cleanly
                    beadSize = maxCols <= 4 ? 68 : 62;
                    colWidth = beadSize + 14;
                    colGap = maxCols <= 4 ? 18 : 14;
                    beadHeight = cap <= 5 ? 52 : 44;
                    beadSpacing = cap <= 5 ? 15 : 11;
                    hoverBayH = beadHeight + 18;
                    rodHeadroom = 52;
                } else {
                    // 2-tier wooden shelves (6-10 pegs or square 4+ pegs)
                    if (isSquare) {
                        squareBeadWidth = maxCols <= 2 ? 124 : (maxCols === 3 ? 96 : (maxCols === 4 ? 82 : 68));
                        colWidth = squareBeadWidth + 10;
                        colGap = maxCols <= 3 ? 18 : 12;
                    } else {
                        beadSize = maxCols <= 3 ? 78 : (maxCols === 4 ? 72 : 60);
                        colWidth = beadSize + 14;
                        colGap = maxCols <= 3 ? 20 : 14;
                    }
                    if (cap <= 5) {
                        beadHeight = 42; beadSpacing = 8;
                    } else if (cap === 6) {
                        beadHeight = 36; beadSpacing = 7;
                    } else {
                        beadHeight = 32; beadSpacing = 5;
                    }
                    squareBeadHeight = Math.max(26, beadHeight - 3);
                    hoverBayH = beadHeight + 14;
                    rodHeadroom = 26;
                    tierGap = 10;
                }
            }
        }

        const itemH = isPicture ? picSliceH : (isSquare ? squareBeadHeight : beadHeight);
        const minRodH = useTwoTiers ? 220 : 280;
        const rodHeight = Math.max(minRodH, (cap * (itemH + beadSpacing)) + rodHeadroom);

        let plaqueText = 'COLOR STACK PUZZLE';
        if (isPicture) {
            if (this.activePicturePlayers.length === 2 &&
                this.activePicturePlayers.includes('ronaldo') &&
                this.activePicturePlayers.includes('messi')) {
                plaqueText = 'EL CLÁSICO · CR7 VS LM10';
            } else if (this.activePicturePlayers.length === 1) {
                const solo = PLAYERS_DATA[this.activePicturePlayers[0]];
                plaqueText = `SOLO STAR · ${solo.name.toUpperCase()}`;
            } else {
                plaqueText = 'ALL-STARS PICTURE STACK';
            }
        }

        return {
            tiers,
            useTwoTiers,
            colWidth,
            colGap,
            beadSize,
            beadHeight,
            squareBeadWidth,
            squareBeadHeight,
            beadSpacing,
            picSliceH,
            hoverBayH,
            rodHeight,
            tierGap,
            plaqueText
        };
    }

    renderStand() {
        if (!this.standTiersContainer) return;
        this.standTiersContainer.innerHTML = '';

        const layout = this.computeStandLayout();
        const root = document.documentElement;
        const targets = this.gameAppEl ? [root, this.gameAppEl] : [root];

        targets.forEach(el => {
            el.style.setProperty('--col-width', `${layout.colWidth}px`);
            el.style.setProperty('--col-gap', `${layout.colGap}px`);
            el.style.setProperty('--bead-size', `${layout.beadSize}px`);
            el.style.setProperty('--bead-height', `${layout.beadHeight}px`);
            el.style.setProperty('--square-bead-width', `${layout.squareBeadWidth}px`);
            el.style.setProperty('--square-bead-height', `${layout.squareBeadHeight}px`);
            el.style.setProperty('--bead-spacing', `${layout.beadSpacing}px`);
            el.style.setProperty('--pic-slice-h', `${layout.picSliceH}px`);
            el.style.setProperty('--hover-bay-h', `${layout.hoverBayH}px`);
            el.style.setProperty('--rod-height', `${layout.rodHeight}px`);
            el.style.setProperty('--tier-gap', `${layout.tierGap}px`);
        });

        this.standTiersContainer.classList.toggle('multi-tier', layout.useTwoTiers);

        layout.tiers.forEach((tierRange, tierIdx) => {
            const tierEl = document.createElement('div');
            tierEl.className = 'stand-tier';

            const pegsRow = document.createElement('div');
            pegsRow.className = 'pegs-row';

            const baseSocketsRow = document.createElement('div');
            baseSocketsRow.className = 'base-socket-row';

            for (let rodIdx = tierRange.start; rodIdx < tierRange.end; rodIdx++) {
                const rod = this.rods[rodIdx];
                const pegCol = document.createElement('div');
                pegCol.className = 'peg-column';
                pegCol.dataset.index = rodIdx;
                pegCol.tabIndex = 0;

                if (this.selectedRod === rodIdx) {
                    pegCol.classList.add('selected');
                }

                const targetGlow = document.createElement('div');
                targetGlow.className = 'rod-target-glow';
                pegCol.appendChild(targetGlow);

                const hoverBay = document.createElement('div');
                hoverBay.className = 'hover-bead-bay';
                hoverBay.id = `hoverBay-${rodIdx}`;
                pegCol.appendChild(hoverBay);

                const rodContainer = document.createElement('div');
                rodContainer.className = 'spindle-rod-container';

                const cap = document.createElement('div');
                cap.className = 'spindle-rod-cap';
                rodContainer.appendChild(cap);

                const dowel = document.createElement('div');
                dowel.className = 'spindle-rod-dowel';
                rodContainer.appendChild(dowel);

                const stackContainer = document.createElement('div');
                stackContainer.className = 'beads-stack-container';
                stackContainer.id = `beadStack-${rodIdx}`;

                // Add beads from bottom up
                rod.forEach((item, beadIdx) => {
                    const isTop = beadIdx === rod.length - 1;
                    if (this.selectedRod === rodIdx && isTop) {
                        const lifted = this.createBeadElement(item, true);
                        hoverBay.appendChild(lifted);
                    } else {
                        const bead = this.createBeadElement(item, false);
                        stackContainer.appendChild(bead);
                    }
                });

                // Check if solved
                if (this.gameMode === 'picture') {
                    this.activePicturePlayers.forEach(pId => {
                        if (this.isPictureRodSolvedForPlayer(rod, pId)) {
                            pegCol.classList.add('picture-solved');
                            pegCol.style.color = PLAYERS_DATA[pId].themeColor;
                        }
                    });
                } else {
                    if (this.isColorRodSolved(rod)) {
                        pegCol.classList.add('completed');
                    }
                }

                rodContainer.appendChild(stackContainer);
                pegCol.appendChild(rodContainer);

                const badge = document.createElement('div');
                badge.className = 'peg-key-badge';
                badge.textContent = rodIdx + 1;
                pegCol.appendChild(badge);

                pegCol.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.handleRodClick(rodIdx);
                });

                pegsRow.appendChild(pegCol);

                const socket = document.createElement('div');
                socket.className = 'base-socket';
                const socketHole = document.createElement('div');
                socketHole.className = 'socket-hole';
                socket.appendChild(socketHole);
                baseSocketsRow.appendChild(socket);
            }

            tierEl.appendChild(pegsRow);

            // Chamfered Solid Wooden Base Block for this tier
            const woodenBase = document.createElement('div');
            woodenBase.className = 'abacus-wooden-base';

            const baseTop = document.createElement('div');
            baseTop.className = 'wooden-base-top';
            baseTop.appendChild(baseSocketsRow);
            woodenBase.appendChild(baseTop);

            const baseFront = document.createElement('div');
            baseFront.className = 'wooden-base-front';
            const plaque = document.createElement('div');
            plaque.className = 'wooden-base-plaque';
            plaque.textContent = layout.useTwoTiers
                ? (tierIdx === 0 ? `${layout.plaqueText} · UPPER` : `${layout.plaqueText} · LOWER`)
                : layout.plaqueText;
            baseFront.appendChild(plaque);
            woodenBase.appendChild(baseFront);

            const baseFeet = document.createElement('div');
            baseFeet.className = 'wooden-base-feet';
            baseFeet.innerHTML = '<div class="base-foot"></div><div class="base-foot"></div>';
            woodenBase.appendChild(baseFeet);

            tierEl.appendChild(woodenBase);

            const shadow = document.createElement('div');
            shadow.className = 'stand-table-shadow';
            tierEl.appendChild(shadow);

            this.standTiersContainer.appendChild(tierEl);
        });

        if (this.gameMode === 'picture') {
            this.updatePlayerProgress();
        }

        this.fitStandToStage();
        requestAnimationFrame(() => this.fitStandToStage());
    }

    fitStandToStage() {
        if (!this.standMainArea || !this.abacusStandWrapper) return;

        const availW = this.standMainArea.clientWidth;
        const availH = this.standMainArea.clientHeight;
        const natW = this.abacusStandWrapper.offsetWidth;
        const natH = this.abacusStandWrapper.offsetHeight;

        if (this.verticalFrameSizeEl && this.viewMode === 'vertical' && availW > 0 && availH > 0) {
            this.verticalFrameSizeEl.textContent = `${Math.round(availW)} × ${Math.round(availH)} px`;
        }

        if (!availW || !availH || !natW || !natH) return;

        const isVertical = this.viewMode === 'vertical';
        const isFull16x9 = this.viewMode === 'full16x9';
        const isSolo = this.viewMode === 'solo';
        const padX = isVertical ? Math.max(10, availW * 0.03) : (isSolo ? Math.max(8, availW * 0.015) : (isFull16x9 ? Math.max(12, availW * 0.02) : Math.max(20, availW * 0.035)));
        const padY = isVertical ? Math.max(10, availH * 0.022) : (isSolo ? Math.max(8, availH * 0.015) : (isFull16x9 ? Math.max(10, availH * 0.02) : Math.max(14, availH * 0.035)));

        const scaleX = (availW - padX * 2) / natW;
        const scaleY = (availH - padY * 2) / natH;
        const maxScale = isVertical ? 2.2 : (isSolo ? 2.8 : (isFull16x9 ? 2.4 : 1.65));

        const scale = Math.max(0.24, Math.min(scaleX, scaleY, maxScale));
        this.currentStandScale = scale;
        this.abacusStandWrapper.style.transform = `scale(${scale.toFixed(4)})`;
    }

    getPegColumnEl(rodIdx) {
        if (!this.standTiersContainer) return null;
        return this.standTiersContainer.querySelector(`.peg-column[data-index="${rodIdx}"]`);
    }

    createBeadElement(item, isLifted = false) {
        const bead = document.createElement('div');
        bead.className = 'bead';
        if (isLifted) bead.classList.add('lifted');
        if (this.beadShape === 'square') bead.classList.add('shape-square');

        if (this.gameMode === 'picture' && item && item.type === 'picture') {
            // Player Picture Slice Plate
            bead.classList.add('picture-bead', item.colorClass);
            const sliceZeroIndexed = item.sliceNum - 1;
            bead.style.setProperty('--slice-idx', sliceZeroIndexed);
            bead.style.setProperty('--total-slices', item.total);
            bead.style.backgroundImage = `url('${item.img}')`;

            // Clean number badge only (1 to N) - no name prefix, no KG, and no center hole!
            const numBadge = document.createElement('span');
            numBadge.className = 'plate-num-badge';
            numBadge.textContent = item.sliceNum;
            bead.appendChild(numBadge);

            return bead;
        }

        // Color Mode Bead
        const colorId = typeof item === 'string' ? item : item.color;
        bead.classList.add(`bead-${colorId}`);

        const hole = document.createElement('div');
        hole.className = 'bead-hole';
        bead.appendChild(hole);

        return bead;
    }

    // =========================================================================
    // MOVE LOGIC
    // =========================================================================

    handleRodClick(rodIdx) {
        if (this.isWon || this.isAnimating || this.isPaused || this.isStopped) return;
        this.clearHints();

        // 1. None selected
        if (this.selectedRod === null) {
            if (this.rods[rodIdx].length === 0) {
                sounds.playError();
                this.shakeRod(rodIdx);
                return;
            }
            this.selectedRod = rodIdx;
            sounds.playLift();
            this.renderStand();
            return;
        }

        // 2. Click same rod -> deselect
        if (this.selectedRod === rodIdx) {
            this.deselectCurrent();
            sounds.playDrop(1.1);
            return;
        }

        // 3. Move attempt
        const sourceIdx = this.selectedRod;
        const targetIdx = rodIdx;

        if (this.isValidMove(sourceIdx, targetIdx)) {
            this.executeMove(sourceIdx, targetIdx);
        } else {
            sounds.playError();
            this.shakeRod(targetIdx);
        }
    }

    isValidMove(fromIdx, toIdx) {
        if (fromIdx === toIdx) return false;
        const sourceRod = this.rods[fromIdx];
        const targetRod = this.rods[toIdx];

        if (sourceRod.length === 0) return false;
        if (targetRod.length >= this.capacity) return false;

        // In Picture Stack Mode: Any rod with remaining capacity is valid!
        // Allows sorting & untangling mixed players smoothly
        if (this.gameMode === 'picture') {
            return true;
        }

        // In Color Match Mode: Must be empty OR top colors match!
        if (targetRod.length === 0) return true;
        const sourceColor = sourceRod[sourceRod.length - 1];
        const targetTopColor = targetRod[targetRod.length - 1];
        return sourceColor === targetTopColor;
    }

    async executeMove(fromIdx, toIdx) {
        this.isAnimating = true;

        const movingItem = this.rods[fromIdx].pop();
        this.rods[toIdx].push(movingItem);
        this.moves++;

        this.history.push({
            from: fromIdx,
            to: toIdx,
            item: movingItem
        });

        await this.animateBeadTransfer(fromIdx, toIdx, movingItem);

        this.selectedRod = null;
        this.isAnimating = false;
        this.updateStatsUI();
        this.renderStand();

        if (this.gameMode === 'picture') {
            this.activePicturePlayers.forEach(pId => {
                if (this.isPictureRodSolvedForPlayer(this.rods[toIdx], pId)) {
                    sounds.playStackComplete();
                }
            });
        } else {
            if (this.isColorRodSolved(this.rods[toIdx])) {
                sounds.playStackComplete();
            }
        }

        this.checkWinCondition();
    }

    animateBeadTransfer(fromIdx, toIdx, item) {
        return new Promise(resolve => {
            const fromBay = document.getElementById(`hoverBay-${fromIdx}`);
            const toBay = document.getElementById(`hoverBay-${toIdx}`);
            if (!fromBay || !toBay) {
                sounds.playDrop();
                resolve();
                return;
            }

            const fromRect = fromBay.getBoundingClientRect();
            const toRect = toBay.getBoundingClientRect();
            const liftedEl = fromBay.querySelector('.bead');
            const rootStyles = getComputedStyle(document.documentElement);

            const flyingBead = this.createBeadElement(item, true);
            flyingBead.classList.add('flying-bead');

            if (liftedEl) {
                flyingBead.style.width = `${liftedEl.offsetWidth}px`;
                flyingBead.style.height = `${liftedEl.offsetHeight}px`;
            }
            flyingBead.style.setProperty('--pic-slice-h', rootStyles.getPropertyValue('--pic-slice-h').trim() || '38px');
            flyingBead.style.setProperty('--col-width', rootStyles.getPropertyValue('--col-width').trim() || '114px');
            flyingBead.style.setProperty('--bead-size', rootStyles.getPropertyValue('--bead-size').trim() || '56px');
            flyingBead.style.setProperty('--bead-height', rootStyles.getPropertyValue('--bead-height').trim() || '42px');
            flyingBead.style.setProperty('--square-bead-width', rootStyles.getPropertyValue('--square-bead-width').trim() || '82px');
            flyingBead.style.setProperty('--square-bead-height', rootStyles.getPropertyValue('--square-bead-height').trim() || '38px');
            flyingBead.style.margin = '0';
            flyingBead.style.animation = 'none';

            const startX = fromRect.left + fromRect.width / 2;
            const startY = fromRect.top + fromRect.height / 2;
            const dx = (toRect.left + toRect.width / 2) - startX;
            const dy = (toRect.top + toRect.height / 2) - startY;
            const scale = (this.currentStandScale || 1) * 1.08;

            flyingBead.style.left = `${startX}px`;
            flyingBead.style.top = `${startY}px`;
            flyingBead.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(4)})`;
            document.body.appendChild(flyingBead);

            fromBay.innerHTML = '';

            // Force reflow before starting smooth flight transition
            flyingBead.offsetHeight;

            requestAnimationFrame(() => {
                flyingBead.style.transform = `translate(calc(-50% + ${dx.toFixed(2)}px), calc(-50% + ${dy.toFixed(2)}px)) scale(${scale.toFixed(4)})`;
            });

            setTimeout(() => {
                flyingBead.remove();
                sounds.playDrop(1.0);
                resolve();
            }, 280);
        });
    }

    deselectCurrent() {
        this.selectedRod = null;
        this.renderStand();
    }

    shakeRod(rodIdx) {
        const col = this.getPegColumnEl(rodIdx);
        if (col) {
            col.style.animation = 'none';
            col.offsetHeight;
            col.style.animation = 'rodShake 0.35s ease';
            setTimeout(() => {
                col.style.animation = '';
            }, 360);
        }
    }

    undoMove() {
        if (this.history.length === 0 || this.isAnimating || this.isWon || this.isPaused || this.isStopped) return;

        const lastMove = this.history.pop();
        const item = this.rods[lastMove.to].pop();
        this.rods[lastMove.from].push(item);
        
        this.selectedRod = null;
        this.moves++;
        sounds.playUndo();
        this.clearHints();
        this.updateStatsUI();
        this.renderStand();
    }

    addExtraRod() {
        if (this.extraRodsAdded >= 2 || this.isWon || this.isPaused || this.isStopped) return;
        this.extraRodsAdded++;
        this.rods.push([]);
        sounds.playClick();
        this.updateStatsUI();
        this.renderStand();
    }

    // =========================================================================
    // WIN CONDITIONS
    // =========================================================================

    isColorRodSolved(rod) {
        if (rod.length !== this.capacity) return false;
        const first = rod[0];
        return rod.every(c => c === first);
    }

    checkWinCondition() {
        if (this.gameMode === 'picture') {
            // All active players must have their plates assembled in exact 1..N order!
            const allSolved = this.activePicturePlayers.every(pId => this.isPlayerFullyAssembled(pId));
            if (allSolved) {
                this.handlePictureVictory();
                return true;
            }
            return false;
        }

        // Color Mode Win Condition
        let solvedCount = 0;
        let emptyCount = 0;

        for (let rod of this.rods) {
            if (rod.length === 0) emptyCount++;
            else if (this.isColorRodSolved(rod)) solvedCount++;
            else return false;
        }

        this.handleVictory();
        return true;
    }

    handlePictureVictory() {
        this.isWon = true;
        this.autoVictoryTimer = 2600;
        if (this.timerInterval) this.timerInterval.stop();

        sounds.playVictory();
        this.confetti.explode(220);

        setTimeout(() => {
            const modal = this.victoryModal;
            let vicTitle = "GRAND CHAMPION VICTORY! 🏆";
            let vicSubtitle = "";

            if (this.activePicturePlayers.length === 1) {
                const solo = PLAYERS_DATA[this.activePicturePlayers[0]];
                vicTitle = `SOLO VICTORY: ${solo.shortName}! 🏆`;
                vicSubtitle = `Full 8-slice portrait of ${solo.name} assembled in perfect numerical order!`;
            } else if (this.activePicturePlayers.length === 2 && this.activePicturePlayers.includes('ronaldo') && this.activePicturePlayers.includes('messi')) {
                vicTitle = `⚔️ EL CLÁSICO CHAMPION! 🏆`;
                vicSubtitle = `Cristiano Ronaldo & Lionel Messi portraits both fully conquered and assembled!`;
            } else {
                const names = this.activePicturePlayers.map(p => PLAYERS_DATA[p].shortName).join(' · ');
                vicTitle = `ALL-STARS CHAMPION! 🏆`;
                vicSubtitle = `All ${this.activePicturePlayers.length} superstar portraits (${names}) assembled in perfect numerical order!`;
            }

            document.querySelector('#victoryModal h2').textContent = vicTitle;
            document.querySelector('#victoryModal p').textContent = vicSubtitle;
            document.getElementById('victoryMoves').textContent = this.moves;
            document.getElementById('victoryPar').textContent = this.parMoves;
            document.getElementById('victoryTime').textContent = this.timerEl.textContent;

            const starEls = document.querySelectorAll('.victory-star-icon');
            starEls.forEach(el => el.classList.add('earned'));

            modal.classList.add('open');
        }, 700);
    }

    handleVictory() {
        this.isWon = true;
        this.autoVictoryTimer = 2600;
        if (this.timerInterval) this.timerInterval.stop();

        sounds.playVictory();
        this.confetti.explode(150);

        if (!this.isPhotoChallenge) {
            const nextLvl = this.currentLevelIndex + 2;
            if (nextLvl > this.maxUnlockedLevel) {
                this.maxUnlockedLevel = nextLvl;
                try {
                    localStorage.setItem('color_puzzle_level', this.maxUnlockedLevel);
                } catch (e) {}
            }
        }

        let stars = 1;
        if (this.moves <= this.parMoves) stars = 3;
        else if (this.moves <= this.parMoves + 6) stars = 2;

        setTimeout(() => {
            document.querySelector('#victoryModal h2').textContent = "Level Completed!";
            document.querySelector('#victoryModal p').textContent = "Magnificent puzzle craftsmanship!";
            this.showVictoryModal(stars);
        }, 600);
    }

    showVictoryModal(stars) {
        const modal = this.victoryModal;
        document.getElementById('victoryMoves').textContent = this.moves;
        document.getElementById('victoryPar').textContent = this.parMoves;
        document.getElementById('victoryTime').textContent = this.timerEl.textContent;

        const starEls = document.querySelectorAll('.victory-star-icon');
        starEls.forEach((el, idx) => {
            if (idx < stars) {
                setTimeout(() => el.classList.add('earned'), idx * 250);
            } else {
                el.classList.remove('earned');
            }
        });

        modal.classList.add('open');
    }

    nextLevel() {
        const nextIdx = this.currentLevelIndex + 1;
        if (nextIdx < CAMPAIGN_LEVELS.length) {
            this.loadLevel(nextIdx);
        } else {
            this.loadProceduralLevel(nextIdx + 1);
        }
    }

    loadProceduralLevel(levelNum) {
        const colors = Math.min(6, 3 + Math.floor(levelNum / 3));
        const cap = Math.min(8, 4 + Math.floor(levelNum / 4));
        const puzzle = LevelGenerator.generate(colors, cap, 2, 35);
        this.capacity = puzzle.capacity;
        this.parMoves = Math.round(puzzle.colorCount * puzzle.capacity * 1.3);
        this.rods = puzzle.rods;
        this.isPhotoChallenge = false;
        this.extraRodsAdded = 0;
        this.resetGameRound(`Level ${levelNum}`, `${colors} Colors · ${cap} Stack Depth`);
    }

    // =========================================================================
    // PAUSE / RESUME / RESTART / STOP SESSION CONTROLS
    // =========================================================================

    pauseGame() {
        if (this.isWon || this.isPaused || this.isStopped) return;
        this.isPaused = true;
        this.pausedAtMs = Date.now();
        this.selectedRod = null;
        sounds.playClick();
        this.updatePauseStopUI();
    }

    resumeGame() {
        if (this.isStopped) {
            this.restartCurrentLevel();
            return;
        }
        if (!this.isPaused) return;
        if (this.pausedAtMs > 0) {
            this.roundStartMs += (Date.now() - this.pausedAtMs);
            this.pausedAtMs = 0;
        }
        this.isPaused = false;
        sounds.playClick();
        this.updatePauseStopUI();
    }

    togglePause() {
        if (this.isStopped) {
            this.resumeGame();
            return;
        }
        if (this.isWon) return;
        if (this.isPaused) this.resumeGame();
        else this.pauseGame();
    }

    stopGame() {
        if (this.autoPlay) {
            this.toggleAutoPlay(false);
        }
        if (this.timerInterval) this.timerInterval.stop();
        this.isPaused = false;
        this.isStopped = true;
        this.selectedRod = null;
        this.clearHints();
        this.closeAllModals();
        sounds.playClick();
        this.updatePauseStopUI();
    }

    updatePauseStopUI() {
        const frozen = this.isPaused || this.isStopped;
        if (this.pauseBtn) {
            this.pauseBtn.classList.toggle('active', frozen);
            if (this.pauseBtnIcon) this.pauseBtnIcon.textContent = frozen ? '▶️' : '⏸️';
            if (this.pauseBtnLabel) this.pauseBtnLabel.textContent = this.isStopped ? 'Play' : (this.isPaused ? 'Resume' : 'Pause');
        }
        if (this.soloPauseBtn) {
            this.soloPauseBtn.textContent = this.isStopped ? '▶️ Play' : (this.isPaused ? '▶️ Resume' : '⏸️ Pause');
        }
        if (this.stopBtn) {
            this.stopBtn.classList.toggle('active', this.isStopped);
        }
        if (this.pauseModal) {
            this.pauseModal.classList.toggle('open', frozen);
            if (this.isStopped) {
                if (this.pauseModalEmoji) this.pauseModalEmoji.textContent = '⏹️';
                if (this.pauseModalTitle) this.pauseModalTitle.textContent = 'Game Stopped';
                if (this.pauseModalSub) this.pauseModalSub.textContent = 'Puzzle session and Auto Mode stopped cleanly.';
                if (this.resumeModalBtn) this.resumeModalBtn.textContent = '▶️ Start New Puzzle';
                if (this.stopModalBtn) this.stopModalBtn.style.display = 'none';
            } else if (this.isPaused) {
                if (this.pauseModalEmoji) this.pauseModalEmoji.textContent = '⏸️';
                if (this.pauseModalTitle) this.pauseModalTitle.textContent = 'Game Paused';
                if (this.pauseModalSub) this.pauseModalSub.textContent = 'Timer & Auto Mode frozen — resume right where you left off!';
                if (this.resumeModalBtn) this.resumeModalBtn.textContent = '▶️ Resume Game';
                if (this.stopModalBtn) this.stopModalBtn.style.display = '';
            }
        }
    }

    // =========================================================================
    // AUTO-PLAY AI (Full Showcase Director: Themes, Modes, Shapes, Stars & Powers!)
    // =========================================================================

    resetAutoDirectorTimers(quickStart = false) {
        this.autoThemeTimerMs = quickStart ? 9000 : 18000;
        this.autoShapeTimerMs = quickStart ? 13000 : 24000;
        this.autoHintTimerMs = quickStart ? 7000 : 12000;
        this.autoExtraPegTimerMs = quickStart ? 16000 : 26000;
    }

    syncPictureToolbarButtons(selector) {
        document.querySelectorAll('.pic-round-btn, .pic-solo-btn').forEach(b => b.classList.remove('active'));
        const activeBtn = document.querySelector(selector);
        if (activeBtn) activeBtn.classList.add('active');
    }

    advanceAutoShowcase() {
        this.closeAllModals();
        this.cycleTheme();
        if (Math.random() < 0.6) this.toggleShape();

        const playlist = [
            { kind: 'color_campaign' },
            { kind: 'picture_solo' },
            { kind: 'picture_match', match: '4' },
            { kind: 'color_photo' },
            { kind: 'picture_match', match: 'duel' },
            { kind: 'color_custom' },
            { kind: 'picture_match', match: '6' },
            { kind: 'color_campaign' },
            { kind: 'picture_solo' },
            { kind: 'picture_match', match: '8' }
        ];
        const entry = playlist[this.autoShowcaseIndex % playlist.length];
        this.autoShowcaseIndex++;
        this.resetAutoDirectorTimers(false);

        if (entry.kind === 'picture_match') {
            if (this.gameMode !== 'picture') this.switchMode('picture');
            this.syncPictureToolbarButtons(`.pic-round-btn[data-match="${entry.match}"]`);
            this.setPictureMatch(entry.match, true);
        } else if (entry.kind === 'picture_solo') {
            const stars = Object.keys(PLAYERS_DATA);
            const starId = stars[this.autoSoloStarIndex % stars.length];
            this.autoSoloStarIndex++;
            if (this.gameMode !== 'picture') this.switchMode('picture');
            this.syncPictureToolbarButtons(`.pic-solo-btn[data-solo="${starId}"]`);
            this.setPictureSolo(starId, true);
        } else if (entry.kind === 'color_photo') {
            if (this.gameMode !== 'color') this.switchMode('color');
            this.loadPhotoChallenge();
        } else if (entry.kind === 'color_custom') {
            if (this.gameMode !== 'color') this.switchMode('color');
            const colorCount = 3 + (this.autoShowcaseIndex % 3); // 3..5 colors
            const capacity = 4 + (this.autoShowcaseIndex % 3);   // 4..6 height
            const puzzle = LevelGenerator.generate(colorCount, capacity, 2, 36);
            this.capacity = puzzle.capacity;
            this.parMoves = Math.round(puzzle.colorCount * puzzle.capacity * 1.4);
            this.rods = puzzle.rods;
            this.isPhotoChallenge = false;
            this.extraRodsAdded = 0;
            this.resetGameRound(`🤖 Auto Custom Puzzle`, `${colorCount} Colors · ${capacity} Height`);
        } else {
            // Campaign color level rotation
            const standardLevels = CAMPAIGN_LEVELS
                .map((lvl, idx) => ({ lvl, idx }))
                .filter((x) => !x.lvl.isPhotoSpecial);
            const pick = standardLevels[this.autoColorLevelCursor % standardLevels.length];
            this.autoColorLevelCursor++;
            if (this.gameMode !== 'color') this.switchMode('color');
            this.loadLevel(pick ? pick.idx : 0);
        }
    }

    toggleAutoPlay(forceState) {
        this.autoPlay = typeof forceState === 'boolean' ? forceState : !this.autoPlay;
        this.autoColorQueue = [];
        this.autoRecentStates = new Set();
        this.autoLastMove = null;
        try {
            localStorage.setItem('color_puzzle_autoplay', String(this.autoPlay));
        } catch (e) {}

        this.updateAutoPlayUI();
        sounds.playClick();

        if (this.autoPlay) {
            if (this.isStopped) this.restartCurrentLevel();
            else if (this.isPaused) this.resumeGame();
            this.resetAutoDirectorTimers(true);
            this.startAutoPlayTicker();
        } else {
            this.stopAutoPlayTicker();
        }
    }

    updateAutoPlayUI() {
        if (this.autoPlayBtn) {
            this.autoPlayBtn.classList.toggle('active', this.autoPlay);
            if (this.autoPlayBtnLabel) {
                this.autoPlayBtnLabel.textContent = this.autoPlay ? 'Auto: ON' : 'Auto Play';
            }
        }
        if (this.floatingAutoBtn) {
            this.floatingAutoBtn.classList.toggle('active', this.autoPlay);
            this.floatingAutoBtn.textContent = this.autoPlay ? '🤖 Auto: ON' : '🤖 Auto: OFF';
        }
    }

    startAutoPlayTicker() {
        this.stopAutoPlayTicker();
        this.autoPlayInterval = new BackgroundRuntime.Interval(() => {
            this.stepAutoPlay(420);
        }, 420);
        this.autoPlayInterval.start();
    }

    stopAutoPlayTicker() {
        if (this.autoPlayInterval) {
            this.autoPlayInterval.stop();
            this.autoPlayInterval = null;
        }
    }

    stepAutoPlay(stepMs) {
        if (!this.autoPlay || this.isAnimating || this.isPaused || this.isStopped || !this.rods || this.rods.length === 0) return;

        // Auto-advance to the next theme, shape, game mode, or superstar after victory celebration
        if (this.isWon) {
            this.autoVictoryTimer -= stepMs;
            if (this.autoVictoryTimer <= 0) {
                this.advanceAutoShowcase();
            }
            return;
        }

        // Mid-puzzle Auto-Director: cycle themes, bead shape (Round ↔ Square), and +1 Extra Peg power!
        this.autoThemeTimerMs -= stepMs;
        if (this.autoThemeTimerMs <= 0) {
            this.autoThemeTimerMs = 18000 + Math.random() * 6000;
            this.cycleTheme();
        }

        this.autoShapeTimerMs -= stepMs;
        if (this.autoShapeTimerMs <= 0) {
            this.autoShapeTimerMs = 22000 + Math.random() * 8000;
            this.toggleShape();
        }

        this.autoExtraPegTimerMs -= stepMs;
        if (this.autoExtraPegTimerMs <= 0) {
            this.autoExtraPegTimerMs = 26000 + Math.random() * 8000;
            if (this.extraRodsAdded === 0 && (this.capacity >= 6 || this.moves >= 18)) {
                this.addExtraRod();
                this.autoColorQueue = [];
            }
        }

        // Release any manual selection before executing AI move
        if (this.selectedRod !== null) {
            this.selectedRod = null;
            this.renderStand();
        }

        const move = this.gameMode === 'picture'
            ? this.computePictureAutoMove()
            : this.computeColorAutoMove();

        // Periodically flash Hint highlight on the move the AI is about to execute
        this.autoHintTimerMs -= stepMs;
        if (move && this.autoHintTimerMs <= 0) {
            this.autoHintTimerMs = 12000 + Math.random() * 5000;
            this.clearHints();
            const srcCol = this.getPegColumnEl(move.from);
            const tgtCol = this.getPegColumnEl(move.to);
            if (srcCol) srcCol.classList.add('hint-source');
            if (tgtCol) tgtCol.classList.add('hint-target');
            setTimeout(() => this.clearHints(), 900);
        }

        if (move && this.isValidMove(move.from, move.to)) {
            this.autoLastMove = move;
            this.executeMove(move.from, move.to);
        } else if (this.extraRodsAdded < 2) {
            this.addExtraRod();
            this.autoColorQueue = [];
            this.autoRecentStates.clear();
        } else {
            this.advanceAutoShowcase();
        }
    }

    getPicturePrefixLen(rod, playerId) {
        let k = 0;
        while (k < rod.length && k < this.capacity) {
            const item = rod[k];
            const expectedSlice = this.capacity - k;
            if (item && item.playerId === playerId && item.sliceNum === expectedSlice) {
                k++;
            } else {
                break;
            }
        }
        return k;
    }

    computePictureAutoMove() {
        const solvedRods = new Set();
        const solvedPlayers = new Set();

        for (let r = 0; r < this.rods.length; r++) {
            for (const pId of this.activePicturePlayers) {
                if (this.isPictureRodSolvedForPlayer(this.rods[r], pId)) {
                    solvedRods.add(r);
                    solvedPlayers.add(pId);
                    break;
                }
            }
        }

        const targetPlayer = this.activePicturePlayers.find(pId => !solvedPlayers.has(pId));
        if (!targetPlayer) return null;
        if (this.currentRefPlayer !== targetPlayer) {
            this.showPlayerReference(targetPlayer);
        }

        // Pick best target build rod: longest valid bottom prefix for targetPlayer, or an empty rod
        let buildRod = -1;
        let bestPrefix = -1;
        let bestJunk = Infinity;

        for (let r = 0; r < this.rods.length; r++) {
            if (solvedRods.has(r)) continue;
            const prefix = this.getPicturePrefixLen(this.rods[r], targetPlayer);
            const junk = this.rods[r].length - prefix;
            if (prefix > 0 && (prefix > bestPrefix || (prefix === bestPrefix && junk < bestJunk))) {
                bestPrefix = prefix;
                bestJunk = junk;
                buildRod = r;
            }
        }

        if (buildRod === -1) {
            for (let r = 0; r < this.rods.length; r++) {
                if (!solvedRods.has(r) && this.rods[r].length === 0) {
                    buildRod = r;
                    bestPrefix = 0;
                    break;
                }
            }
        }

        if (buildRod === -1) {
            // Fallback: pick shortest non-solved rod
            let minLen = Infinity;
            for (let r = 0; r < this.rods.length; r++) {
                if (!solvedRods.has(r) && this.rods[r].length < minLen) {
                    minLen = this.rods[r].length;
                    buildRod = r;
                    bestPrefix = this.getPicturePrefixLen(this.rods[r], targetPlayer);
                }
            }
        }
        if (buildRod === -1) return null;

        const pickDumpRod = (excludeA, excludeB) => {
            let bestDest = -1;
            let bestScore = -Infinity;
            for (let r = 0; r < this.rods.length; r++) {
                if (r === excludeA || r === excludeB || solvedRods.has(r)) continue;
                if (this.rods[r].length >= this.capacity) continue;
                const freeSlots = this.capacity - this.rods[r].length;
                // Prefer rods with plenty of room; slight preference to keep 1 empty spare if possible
                const score = freeSlots * 10 + (this.rods[r].length === 0 ? -4 : 6);
                if (score > bestScore) {
                    bestScore = score;
                    bestDest = r;
                }
            }
            return bestDest;
        };

        // Step A: Clear any non-matching slices sitting above the valid prefix on buildRod
        if (this.rods[buildRod].length > bestPrefix) {
            const dest = pickDumpRod(buildRod, -1);
            if (dest !== -1) return { from: buildRod, to: dest };
        }

        // Step B: Find the exact next slice needed for targetPlayer
        const wantSlice = this.capacity - bestPrefix;
        let srcRod = -1;
        let srcIdx = -1;

        for (let r = 0; r < this.rods.length; r++) {
            if (r === buildRod || solvedRods.has(r)) continue;
            for (let idx = this.rods[r].length - 1; idx >= 0; idx--) {
                const it = this.rods[r][idx];
                if (it && it.playerId === targetPlayer && it.sliceNum === wantSlice) {
                    srcRod = r;
                    srcIdx = idx;
                    break;
                }
            }
            if (srcRod !== -1) break;
        }

        if (srcRod === -1) return null;

        // If desired slice is on top of srcRod, place it directly onto buildRod!
        if (srcIdx === this.rods[srcRod].length - 1) {
            return { from: srcRod, to: buildRod };
        }

        // Otherwise uncover it by moving the top slice of srcRod to another free rod
        const dest = pickDumpRod(srcRod, buildRod);
        if (dest !== -1) return { from: srcRod, to: dest };
        return null;
    }

    computeColorAutoMove() {
        // 1. Reuse cached optimal BFS plan if still valid
        while (this.autoColorQueue.length > 0) {
            const next = this.autoColorQueue.shift();
            if (this.isValidMove(next.from, next.to)) {
                return next;
            }
        }

        // 2. Compute BFS solution via BeadSortSolver
        const solution = BeadSortSolver.solve(this.rods, this.capacity, 8000);
        if (solution && solution.length > 0) {
            this.autoColorQueue = solution.slice(1);
            return solution[0];
        }

        // 3. Heuristic fallback for very deep 8-tall puzzles (e.g. Photo Replica)
        this.autoRecentStates.add(BeadSortSolver.serializeState(this.rods));
        if (this.autoRecentStates.size > 400) this.autoRecentStates.clear();

        let bestMove = null;
        let bestScore = -Infinity;

        for (let i = 0; i < this.rods.length; i++) {
            const src = this.rods[i];
            if (src.length === 0 || this.isColorRodSolved(src)) continue;
            const srcColor = src[src.length - 1];
            const srcMono = BeadSortSolver.isRodMonochromatic(src);

            for (let j = 0; j < this.rods.length; j++) {
                if (!this.isValidMove(i, j)) continue;
                const dst = this.rods[j];
                if (dst.length === 0 && srcMono) continue; // pointless move to empty rod

                const sim = this.rods.map(r => [...r]);
                sim[j].push(sim[i].pop());
                const key = BeadSortSolver.serializeState(sim);

                let score = 0;
                if (this.autoRecentStates.has(key)) score -= 600;
                if (this.autoLastMove && this.autoLastMove.from === j && this.autoLastMove.to === i) score -= 900;

                if (dst.length > 0) {
                    const dstMono = BeadSortSolver.isRodMonochromatic(dst);
                    if (dstMono) {
                        score += 180 + dst.length * 35;
                        if (dst.length + 1 === this.capacity) score += 260;
                    } else {
                        score += 70;
                    }
                } else {
                    score += 40;
                }

                // Reward freeing a mixed rod or uncovering a new color
                if (!srcMono) score += 45;
                if (src.length === 1) score += 30;
                score += (Math.random() - 0.5) * 10;

                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { from: i, to: j };
                }
            }
        }
        return bestMove;
    }

    restartCurrentLevel() {
        this.closeAllModals();
        if (this.gameMode === 'picture') {
            this.loadPictureStackPuzzle();
        } else if (this.isPhotoChallenge || this.currentLevelIndex < CAMPAIGN_LEVELS.length) {
            this.loadLevel(this.currentLevelIndex);
        } else {
            this.loadProceduralLevel(this.currentLevelIndex + 1);
        }
    }

    triggerHint() {
        if (this.isWon || this.isAnimating || this.isPaused || this.isStopped) return;
        this.clearHints();

        if (this.gameMode === 'picture') {
            let source = -1;
            let target = -1;
            for (let i = 0; i < this.rods.length; i++) {
                if (this.rods[i].length > 0 && source === -1) source = i;
                else if (this.rods[i].length < this.capacity && target === -1) target = i;
            }
            if (source !== -1 && target !== -1) {
                sounds.playClick();
                const srcCol = this.getPegColumnEl(source);
                const tgtCol = this.getPegColumnEl(target);
                if (srcCol) srcCol.classList.add('hint-source');
                if (tgtCol) tgtCol.classList.add('hint-target');
                setTimeout(() => this.clearHints(), 3000);
            }
            return;
        }

        const hint = BeadSortSolver.findHint(this.rods, this.capacity);
        if (!hint) {
            sounds.playError();
            alert("No direct move found! Try using Undo or +1 Extra Peg.");
            return;
        }

        sounds.playClick();
        const fromCol = this.getPegColumnEl(hint.from);
        const toCol = this.getPegColumnEl(hint.to);

        if (fromCol) fromCol.classList.add('hint-source');
        if (toCol) toCol.classList.add('hint-target');

        setTimeout(() => this.clearHints(), 4000);
    }

    clearHints() {
        if (!this.standTiersContainer) return;
        this.standTiersContainer.querySelectorAll('.peg-column').forEach(col => {
            col.classList.remove('hint-source', 'hint-target');
        });
    }

    openLevelsModal() {
        this.closeAllModals();
        const grid = document.getElementById('levelsGrid');
        grid.innerHTML = '';

        CAMPAIGN_LEVELS.forEach((lvl, idx) => {
            const tile = document.createElement('div');
            tile.className = 'level-tile';
            const isUnlocked = (idx + 1) <= this.maxUnlockedLevel;

            if (idx === this.currentLevelIndex) tile.classList.add('current');
            if (!isUnlocked) tile.classList.add('locked');
            if (lvl.isPhotoSpecial) tile.classList.add('photo-level-tile');

            tile.innerHTML = `
                <div class="tile-num">${lvl.isPhotoSpecial ? '📸 Photo' : lvl.level}</div>
                <div class="tile-stars">${isUnlocked ? '★★★' : '🔒'}</div>
            `;

            if (isUnlocked || lvl.isPhotoSpecial) {
                tile.addEventListener('click', () => {
                    this.closeAllModals();
                    this.loadLevel(idx);
                });
            }

            grid.appendChild(tile);
        });

        this.levelsModal.classList.add('open');
    }

    openCustomModal() {
        this.closeAllModals();
        this.customModal.classList.add('open');
    }

    openRulesModal() {
        this.closeAllModals();
        this.rulesModal.classList.add('open');
    }

    closeAllModals() {
        document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
    }

    startCustomLevel() {
        const colorCount = parseInt(document.getElementById('customColors').value, 10);
        const capacity = parseInt(document.getElementById('customCapacity').value, 10);
        const emptyRods = parseInt(document.getElementById('customEmpty').value, 10);

        const puzzle = LevelGenerator.generate(colorCount, capacity, emptyRods, 40);
        this.capacity = puzzle.capacity;
        this.parMoves = Math.round(puzzle.colorCount * puzzle.capacity * 1.4);
        this.rods = puzzle.rods;
        this.isPhotoChallenge = false;
        this.extraRodsAdded = 0;

        this.closeAllModals();
        this.resetGameRound("Custom Wooden Puzzle", `${colorCount} Colors · ${capacity} Height`);
    }

    setTheme(themeName) {
        this.currentTheme = themeName;
        document.body.dataset.theme = themeName;
        try {
            localStorage.setItem('color_puzzle_theme', themeName);
        } catch (e) {}
    }

    cycleTheme() {
        const themes = ['clasico', 'wood', 'ebony', 'cyber', 'ceramic'];
        const nextIdx = (themes.indexOf(this.currentTheme) + 1) % themes.length;
        this.setTheme(themes[nextIdx]);
        sounds.playClick();
    }

    toggleMute() {
        this.soundMuted = !this.soundMuted;
        sounds.setMuted(this.soundMuted);
        try {
            localStorage.setItem('color_puzzle_muted', this.soundMuted);
        } catch (e) {}
        this.muteBtn.innerHTML = this.soundMuted ? 
            `<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>` : 
            `<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;
    }

    toggleFullScreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
        }
    }

    setupDragAndDrop() {
        let draggedFrom = null;

        document.addEventListener('dragstart', (e) => {
            if (this.isPaused || this.isStopped || this.isWon) { e.preventDefault(); return; }
            const beadEl = e.target.closest('.bead');
            if (!beadEl) return;
            const pegCol = beadEl.closest('.peg-column');
            if (!pegCol) return;
            draggedFrom = parseInt(pegCol.dataset.index, 10);
            e.dataTransfer.setData('text/plain', draggedFrom);
        });

        document.addEventListener('dragover', (e) => {
            const pegCol = e.target.closest('.peg-column');
            if (pegCol) e.preventDefault();
        });

        document.addEventListener('drop', (e) => {
            if (this.isPaused || this.isStopped || this.isWon) return;
            const pegCol = e.target.closest('.peg-column');
            if (!pegCol || draggedFrom === null) return;
            e.preventDefault();
            const targetIdx = parseInt(pegCol.dataset.index, 10);
            if (this.isValidMove(draggedFrom, targetIdx)) {
                this.executeMove(draggedFrom, targetIdx);
            } else {
                sounds.playError();
                this.shakeRod(targetIdx);
            }
            draggedFrom = null;
        });
    }
}

// Shake animation
const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes rodShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-6px); }
    40% { transform: translateX(6px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
}
`;
document.head.appendChild(styleSheet);

window.addEventListener('DOMContentLoaded', () => {
    window.game = new BeadPuzzleGame();
    if (window.game.gameMode === 'picture') {
        window.game.gameMode = 'color'; // Reset temporary state to trigger switchMode
        window.game.switchMode('picture');
    } else {
        window.game.loadLevel(0);
    }
});
