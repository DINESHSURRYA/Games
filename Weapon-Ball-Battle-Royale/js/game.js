// Weapon Ball Battle Royale — Core Game Orchestrator, Auto-Tournament Director & UI

class WeaponBallGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.renderer = new BattleRenderer(this.canvas);

        this.engine = new BattleEngine({
            onClash: (x, y) => this.renderer.spawnClashFX(x, y),
            onShieldBlock: (x, y, reflectDmg) => this.renderer.spawnShieldBlockFX(x, y, reflectDmg),
            onHit: (x, y, dmg, color, perkNote, heavy) => this.renderer.spawnHitFX(x, y, dmg, color, perkNote, heavy),
            onDamageText: (x, y, text, color) => this.renderer.spawnFloatingText(x, y, text, color, 12.5),
            onSpark: (x, y, color, count) => this.renderer.spawnSparks(x, y, color, count),
            onShockwave: (x, y, maxR, color) => this.renderer.spawnShockwave(x, y, maxR, color),
            onKO: (target, attacker, source) => this.handleKO(target, attacker, source),
            onMatchEnd: (winner) => this.handleMatchEnd(winner),
            onBanner: (text) => this.showBanner(text, 3.2),
            onFeed: (text, epic) => this.pushFeed(text, epic)
        });

        // Preferences & persistent leaderboard
        this.themeId = 'neon';
        this.mode = 'duel'; // 'duel' | 'royale' | 'boss'
        this.layout = 'studio'; // 'studio' | 'wide16x9' | 'solo' | 'shorts'
        this.duelWeapons = ['sword', 'hammer'];
        this.muted = false;
        this.roundNumber = 0;

        // Persistent weapon wins
        this.weaponWins = {};
        for (const wId of WEAPON_ORDER) this.weaponWins[wId] = 0;

        // Match & UI state
        this.isPaused = false;
        this.isStopped = false;
        this.powerCharges = { overclock: 3, heal: 3, shockwave: 3 };
        this.bannerTimer = 0;

        // Full Auto-Tournament Director State
        this.autoPlay = false;
        this.autoNextTimer = 0;
        this.autoPowerTimer = 7.5;
        this.autoChaosTimer = 11.5;
        this.autoThemeTimer = 24;
        this.autoMatchCount = 0;
        this.autoPowerIndex = 0;
        this.autoChaosIndex = 0;

        // Precompute all 15 unique 1v1 weapon pairs for Auto Mode rotation
        this.duelPairs = [];
        for (let i = 0; i < WEAPON_ORDER.length; i++) {
            for (let j = i + 1; j < WEAPON_ORDER.length; j++) {
                this.duelPairs.push([WEAPON_ORDER[i], WEAPON_ORDER[j]]);
            }
        }
        this.autoDuelPairIdx = 0;

        this.loadStorage();
        this.cacheDOM();
        this.buildWeaponPickers();
        this.bindEvents();
        this.applyTheme(this.themeId, false);
        this.applyLayout(this.layout, false);
        this.updateAutoPlayUI();
        this.updateMuteUI();
        this.renderLeaderboard();

        // Launch straight into a thrilling 1v1 battle!
        this.startMatch(this.mode);

        // Dual-clock unthrottled loop (continues even in background tabs)
        this.bgLoop = new BackgroundRuntime.Loop(
            (dt) => this.update(dt),
            () => this.renderFrame(),
            { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 1.2 }
        );
        this.bgLoop.start();
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('weapon_ball_royale_save_v1');
            if (!raw) return;
            const data = JSON.parse(raw);
            if (data.themeId && THEMES[data.themeId]) this.themeId = data.themeId;
            if (['studio', 'wide16x9', 'solo', 'shorts'].includes(data.layout)) this.layout = data.layout;
            if (['duel', 'royale', 'boss'].includes(data.mode)) this.mode = data.mode;
            if (Array.isArray(data.duelWeapons) && data.duelWeapons.length === 2) {
                if (WEAPONS[data.duelWeapons[0]] && WEAPONS[data.duelWeapons[1]]) {
                    this.duelWeapons = [data.duelWeapons[0], data.duelWeapons[1]];
                }
            }
            if (typeof data.muted === 'boolean') {
                this.muted = data.muted;
                soundFX.setMuted(this.muted);
            }
            if (typeof data.autoPlay === 'boolean') this.autoPlay = data.autoPlay;
            if (data.weaponWins && typeof data.weaponWins === 'object') {
                for (const wId of WEAPON_ORDER) {
                    if (typeof data.weaponWins[wId] === 'number') {
                        this.weaponWins[wId] = data.weaponWins[wId];
                    }
                }
            }
        } catch (e) {
            console.warn('Storage load skipped:', e);
        }
    }

    saveStorage() {
        try {
            localStorage.setItem('weapon_ball_royale_save_v1', JSON.stringify({
                themeId: this.themeId,
                layout: this.layout,
                mode: this.mode,
                duelWeapons: this.duelWeapons,
                muted: this.muted,
                autoPlay: this.autoPlay,
                weaponWins: this.weaponWins
            }));
        } catch (e) {
            // ignore quota errors
        }
    }

    cacheDOM() {
        const $ = (id) => document.getElementById(id);
        this.el = {
            brandBadge: $('brandBadge'),
            themeTagline: $('themeTagline'),
            themeBtnIcon: $('themeBtnIcon'),
            themeBtnName: $('themeBtnName'),
            themeCycleBtn: $('themeCycleBtn'),
            autoPlayBtn: $('autoPlayBtn'),
            autoBtnLabel: $('autoBtnLabel'),
            soloAutoBtn: $('soloAutoBtn'),
            soloToggleBtn: $('soloToggleBtn'),
            soloBtnLabel: $('soloBtnLabel'),
            soloExitBtn: $('soloExitBtn'),
            soloFsBtn: $('soloFsBtn'),
            soloThemeBtn: $('soloThemeBtn'),
            wideToggleBtn: $('wideToggleBtn'),
            wideBtnLabel: $('wideBtnLabel'),
            shortsToggleBtn: $('shortsToggleBtn'),
            shortsBtnLabel: $('shortsBtnLabel'),
            sqThemeBtn: $('sqThemeBtn'),
            muteBtn: $('muteBtn'),
            fullscreenBtn: $('fullscreenBtn'),
            pauseBtn: $('pauseBtn'),
            pauseBtnIcon: $('pauseBtnIcon'),
            pauseBtnLabel: $('pauseBtnLabel'),
            stopBtn: $('stopBtn'),
            restartTopBtn: $('restartTopBtn'),
            soloPauseBtn: $('soloPauseBtn'),
            soloStopBtn: $('soloStopBtn'),
            soloRestartBtn: $('soloRestartBtn'),
            pauseOverlay: $('pauseOverlay'),
            pauseOverlayEmoji: $('pauseOverlayEmoji'),
            pauseOverlayTitle: $('pauseOverlayTitle'),
            pauseOverlaySub: $('pauseOverlaySub'),
            resumeOverlayBtn: $('resumeOverlayBtn'),
            restartOverlayBtn: $('restartOverlayBtn'),
            stopOverlayBtn: $('stopOverlayBtn'),
            fighter1Picker: $('fighter1Picker'),
            fighter2Picker: $('fighter2Picker'),
            f1PerkLabel: $('f1PerkLabel'),
            f2PerkLabel: $('f2PerkLabel'),
            randomMatchupBtn: $('randomMatchupBtn'),
            powerOverclockBtn: $('powerOverclockBtn'),
            powerHealBtn: $('powerHealBtn'),
            powerShockwaveBtn: $('powerShockwaveBtn'),
            overclockCount: $('overclockCount'),
            healCount: $('healCount'),
            shockwaveCount: $('shockwaveCount'),
            sqOverclock: $('sqOverclock'),
            sqHeal: $('sqHeal'),
            sqShockwave: $('sqShockwave'),
            hudAliveValue: $('hudAliveValue'),
            hudTimeValue: $('hudTimeValue'),
            hudClashesValue: $('hudClashesValue'),
            hudRoundValue: $('hudRoundValue'),
            soloAliveVal: $('soloAliveVal'),
            soloClashesVal: $('soloClashesVal'),
            soloModeTag: $('soloModeTag'),
            vsBarWrap: $('vsBarWrap'),
            vsLeftLabel: $('vsLeftLabel'),
            vsMidStatus: $('vsMidStatus'),
            vsRightLabel: $('vsRightLabel'),
            vsLeftFill: $('vsLeftFill'),
            vsRightFill: $('vsRightFill'),
            actionBanner: $('actionBanner'),
            actionBannerText: $('actionBannerText'),
            canvasFrame: $('canvasFrame'),
            statusPill: $('statusPill'),
            victoryOverlay: $('victoryOverlay'),
            victoryEmoji: $('victoryEmoji'),
            victoryTitle: $('victoryTitle'),
            victorySubtitle: $('victorySubtitle'),
            sumWinnerWeapon: $('sumWinnerWeapon'),
            sumTimeVal: $('sumTimeVal'),
            sumClashesVal: $('sumClashesVal'),
            sumKOsVal: $('sumKOsVal'),
            autoNextRibbon: $('autoNextRibbon'),
            autoNextSec: $('autoNextSec'),
            playAgainBtn: $('playAgainBtn'),
            leaderboardList: $('leaderboardList'),
            totalMatchesPill: $('totalMatchesPill'),
            resetBoardBtn: $('resetBoardBtn'),
            killFeed: $('killFeed')
        };
    }

    buildWeaponPickers() {
        const buildGrid = (container, slotIdx) => {
            container.innerHTML = '';
            for (const wId of WEAPON_ORDER) {
                const w = WEAPONS[wId];
                const btn = document.createElement('button');
                btn.className = 'wpn-chip';
                btn.dataset.slot = String(slotIdx);
                btn.dataset.weapon = wId;
                btn.style.setProperty('--w-col', w.color);
                btn.title = `${w.name}: ${w.perkDesc}`;
                btn.innerHTML = `<span class="w-ico">${w.emoji}</span><span class="w-name">${w.shortName}</span>`;
                btn.addEventListener('click', () => {
                    soundFX.unlock();
                    this.duelWeapons[slotIdx] = wId;
                    this.saveStorage();
                    this.syncWeaponPickerUI();
                    this.startMatch('duel');
                });
                container.appendChild(btn);
            }
        };
        buildGrid(this.el.fighter1Picker, 0);
        buildGrid(this.el.fighter2Picker, 1);
        this.syncWeaponPickerUI();
    }

    syncWeaponPickerUI() {
        const syncGrid = (container, selectedId) => {
            container.querySelectorAll('.wpn-chip').forEach((btn) => {
                btn.classList.toggle('selected', btn.dataset.weapon === selectedId);
            });
        };
        syncGrid(this.el.fighter1Picker, this.duelWeapons[0]);
        syncGrid(this.el.fighter2Picker, this.duelWeapons[1]);
        this.el.f1PerkLabel.textContent = WEAPONS[this.duelWeapons[0]].tagline;
        this.el.f2PerkLabel.textContent = WEAPONS[this.duelWeapons[1]].tagline;
    }

    bindEvents() {
        // Arena click/tap triggers a crisp localized kinetic pulse!
        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            soundFX.unlock();
            if (this.isPaused || this.isStopped || this.engine.matchOver) return;
            const pt = this.renderer.clientToArena(e.clientX, e.clientY);
            if (pt.x >= 0 && pt.x <= ARENA_W && pt.y >= 0 && pt.y <= ARENA_H) {
                this.engine.triggerShockwave(pt.x, pt.y, 0.55);
            }
        });

        // Mode switcher pills (header + solo dock)
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startMatch(btn.dataset.mode);
            });
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                soundFX.unlock();
                this.startMatch(btn.dataset.soloMode);
            });
        });

        // Randomize 1v1 matchup
        this.el.randomMatchupBtn.addEventListener('click', () => {
            soundFX.unlock();
            const shuffled = [...WEAPON_ORDER].sort(() => Math.random() - 0.5);
            this.duelWeapons = [shuffled[0], shuffled[1]];
            this.saveStorage();
            this.syncWeaponPickerUI();
            this.startMatch('duel');
        });

        // Tactical Powers [Q / W / E]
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
                this.triggerChaos(btn.dataset.chaos);
            });
        });

        // Auto Mode toggles
        this.el.autoPlayBtn.addEventListener('click', () => { soundFX.unlock(); this.toggleAutoPlay(); });
        this.el.soloAutoBtn.addEventListener('click', () => { soundFX.unlock(); this.toggleAutoPlay(); });

        // Layout buttons
        this.el.soloToggleBtn.addEventListener('click', () => this.toggleLayout('solo'));
        this.el.soloExitBtn.addEventListener('click', () => this.applyLayout('studio', true));
        this.el.wideToggleBtn.addEventListener('click', () => this.toggleLayout('wide16x9'));
        this.el.shortsToggleBtn.addEventListener('click', () => this.toggleLayout('shorts'));

        // Theme switchers
        const cycleTheme = () => {
            soundFX.unlock();
            const idx = (THEME_ORDER.indexOf(this.themeId) + 1) % THEME_ORDER.length;
            this.applyTheme(THEME_ORDER[idx], true);
        };
        this.el.themeCycleBtn.addEventListener('click', cycleTheme);
        this.el.soloThemeBtn.addEventListener('click', cycleTheme);
        this.el.sqThemeBtn.addEventListener('click', cycleTheme);

        // Audio Mute
        this.el.muteBtn.addEventListener('click', () => {
            this.muted = !this.muted;
            soundFX.setMuted(this.muted);
            this.updateMuteUI();
            this.saveStorage();
        });

        // Pause / Resume / Stop / Restart
        this.el.pauseBtn.addEventListener('click', () => this.togglePause());
        this.el.soloPauseBtn.addEventListener('click', () => this.togglePause());
        this.el.stopBtn.addEventListener('click', () => this.stopGame());
        this.el.soloStopBtn.addEventListener('click', () => this.stopGame());
        this.el.restartTopBtn.addEventListener('click', () => this.startMatch(this.mode));
        this.el.soloRestartBtn.addEventListener('click', () => this.startMatch(this.mode));

        this.el.resumeOverlayBtn.addEventListener('click', () => {
            if (this.isStopped) this.startMatch(this.mode);
            else this.togglePause(false);
        });
        this.el.restartOverlayBtn.addEventListener('click', () => this.startMatch(this.mode));
        this.el.stopOverlayBtn.addEventListener('click', () => this.stopGame());

        // Play Again / Next Match
        this.el.playAgainBtn.addEventListener('click', () => {
            soundFX.unlock();
            this.startMatch(this.mode);
        });

        // Reset Leaderboard
        this.el.resetBoardBtn.addEventListener('click', () => {
            for (const wId of WEAPON_ORDER) this.weaponWins[wId] = 0;
            this.saveStorage();
            this.renderLeaderboard();
            this.pushFeed('↺ Weapon Win Leaderboard cleared.', false);
        });

        // Browser Fullscreen
        const toggleFs = () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
        };
        this.el.fullscreenBtn.addEventListener('click', toggleFs);
        this.el.soloFsBtn.addEventListener('click', toggleFs);

        // Resize handling
        window.addEventListener('resize', () => this.renderer.resize());
        document.addEventListener('fullscreenchange', () => {
            setTimeout(() => this.renderer.resize(), 60);
        });

        // Global Keyboard Shortcuts
        window.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
            const key = e.key.toLowerCase();

            if (key === ' ') {
                e.preventDefault();
                soundFX.unlock();
                if (this.engine.matchOver) {
                    this.startMatch(this.mode);
                } else if (!this.isPaused && !this.isStopped) {
                    this.engine.triggerShockwave(ARENA_CX, ARENA_CY, 0.55);
                }
                return;
            }
            if (key === 'q') { soundFX.unlock(); this.usePower('overclock'); return; }
            if (key === 'w') { soundFX.unlock(); this.usePower('heal'); return; }
            if (key === 'e') { soundFX.unlock(); this.usePower('shockwave'); return; }
            if (key === '1') { soundFX.unlock(); this.triggerChaos('shrink'); return; }
            if (key === '2') { soundFX.unlock(); this.triggerChaos('bombs'); return; }
            if (key === '3') { soundFX.unlock(); this.triggerChaos('berserk'); return; }
            if (key === '4') { soundFX.unlock(); this.triggerChaos('reinforce'); return; }
            if (key === '5') { soundFX.unlock(); this.triggerChaos('swapweapons'); return; }
            if (key === 'o') { soundFX.unlock(); this.toggleAutoPlay(); return; }
            if (key === 'k') { this.togglePause(); return; }
            if (key === 'r') { soundFX.unlock(); this.startMatch(this.mode); return; }
            if (key === 'backspace') { e.preventDefault(); this.stopGame(); return; }
            if (key === 'p') { this.toggleLayout('solo'); return; }
            if (key === 'g') { this.toggleLayout('wide16x9'); return; }
            if (key === 'v') { this.toggleLayout('shorts'); return; }
            if (key === 't') { cycleTheme(); return; }
            if (key === 'm') {
                this.muted = !this.muted;
                soundFX.setMuted(this.muted);
                this.updateMuteUI();
                this.saveStorage();
                return;
            }
            if (key === 'f') { toggleFs(); return; }
            if (key === 'escape') {
                if (this.layout === 'solo') this.applyLayout('studio', true);
                else if (this.isPaused) this.togglePause(false);
            }
        });
    }

    startMatch(mode = this.mode) {
        this.mode = mode;
        this.roundNumber++;
        this.isPaused = false;
        this.isStopped = false;
        this.autoNextTimer = 0;
        this.powerCharges = { overclock: 3, heal: 3, shockwave: 3 };
        this.autoPowerTimer = 6.5;
        this.autoChaosTimer = 10.5;

        this.renderer.clearFX();
        this.engine.reset(this.mode, { duelWeapons: this.duelWeapons });

        this.el.victoryOverlay.classList.add('hidden');
        this.el.pauseOverlay.classList.add('hidden');
        this.el.autoNextRibbon.classList.add('hidden');
        this.updatePauseUI();
        this.updateModeUI();
        this.updatePowerUI();
        this.saveStorage();

        if (this.mode === 'duel') {
            const w1 = WEAPONS[this.duelWeapons[0]];
            const w2 = WEAPONS[this.duelWeapons[1]];
            this.pushFeed(`⚔️ Round #${this.roundNumber}: ${w1.emoji} ${w1.name} vs ${w2.emoji} ${w2.name}!`, true);
        } else if (this.mode === 'royale') {
            this.pushFeed(`🌍 Round #${this.roundNumber}: 16-Country Battle Royale launched!`, true);
        } else {
            this.pushFeed(`👑 Round #${this.roundNumber}: 3 Challengers vs OMEGA TITAN BOSS!`, true);
        }
    }

    usePower(powerId) {
        if (this.isPaused || this.isStopped || this.engine.matchOver) return;
        if ((this.powerCharges[powerId] || 0) <= 0) return;

        this.powerCharges[powerId]--;
        this.updatePowerUI();

        if (powerId === 'overclock') {
            this.engine.triggerOverclock();
        } else if (powerId === 'heal') {
            this.engine.spawnHealOrbs(3);
            this.showBanner('💚 3 HEAL ORBS DROPPED IN ARENA!', 2.4);
        } else if (powerId === 'shockwave') {
            this.engine.triggerShockwave(ARENA_CX, ARENA_CY, 1.0);
            this.showBanner('💥 ARENA SHOCKWAVE DETONATED!', 2.4);
        }
    }

    triggerChaos(chaosType) {
        if (this.isPaused || this.isStopped || this.engine.matchOver) return;
        this.engine.triggerChaos(chaosType);
    }

    handleKO(target, attacker, sourceType) {
        this.renderer.spawnKOFX(target, attacker);
        const w = WEAPONS[target.weaponId];
        if (attacker) {
            const aw = WEAPONS[attacker.weaponId];
            this.pushFeed(`💀 ${attacker.name} (${aw.emoji}) KO'd ${target.name} (${w.emoji})!`, true);
        } else if (sourceType === 'storm') {
            this.pushFeed(`🔴 ${target.name} eliminated by Sudden Death Storm!`, false);
        } else if (sourceType === 'bomb') {
            this.pushFeed(`💣 ${target.name} blown up by Arena Bomb!`, false);
        } else {
            this.pushFeed(`☠️ ${target.name} was eliminated!`, false);
        }
    }

    handleMatchEnd(winner) {
        // Record weapon win on persistent leaderboard
        if (winner && winner.weaponId && this.weaponWins[winner.weaponId] !== undefined) {
            this.weaponWins[winner.weaponId]++;
            this.saveStorage();
            this.renderLeaderboard();
        }

        const winWeapon = winner && winner.weaponId ? WEAPONS[winner.weaponId] : null;
        this.el.victoryEmoji.textContent = winner ? winner.emoji : '🏆';
        this.el.victoryTitle.textContent = winner ? winner.name.toUpperCase() : 'BATTLE COMPLETE!';
        this.el.victorySubtitle.textContent = (winner && winner.sub) || 'What an explosive arena showdown!';
        this.el.sumWinnerWeapon.textContent = winWeapon ? `${winWeapon.emoji} ${winWeapon.name}` : 'Draw';
        this.el.sumTimeVal.textContent = this.formatTime(this.engine.elapsed);
        this.el.sumClashesVal.textContent = String(this.engine.totalClashes);
        this.el.sumKOsVal.textContent = String(this.engine.totalKOs);

        this.pushFeed(`🏆 CHAMPION: ${winner ? winner.name : 'Draw'}!`, true);
        this.el.victoryOverlay.classList.remove('hidden');

        if (this.autoPlay) {
            this.autoNextTimer = 3.2;
            this.el.autoNextRibbon.classList.remove('hidden');
            this.el.autoNextSec.textContent = '3';
        } else {
            this.el.autoNextRibbon.classList.add('hidden');
        }
    }

    // Full Auto Mode Director: rotates modes, 1v1 matchups, themes, powers & chaos nonstop!
    toggleAutoPlay(forceState) {
        this.autoPlay = typeof forceState === 'boolean' ? forceState : !this.autoPlay;
        this.updateAutoPlayUI();
        this.saveStorage();

        if (this.autoPlay) {
            if (this.isStopped || this.isPaused) {
                this.isStopped = false;
                this.isPaused = false;
                this.el.pauseOverlay.classList.add('hidden');
                this.updatePauseUI();
            }
            this.pushFeed('🤖 FULL AUTO MODE ON — Nonstop Auto Tournaments active!', true);
            this.showBanner('🤖 AUTO MODE ON — CYCLING MODES, MATCHUPS, THEMES & CHAOS!', 3.2);
            if (this.engine.matchOver) {
                this.autoNextTimer = 1.6;
                this.el.autoNextRibbon.classList.remove('hidden');
            }
        } else {
            this.el.autoNextRibbon.classList.add('hidden');
            this.pushFeed('🤖 Auto Mode turned OFF.', false);
        }
    }

    _stepAutoDirector(dt) {
        if (!this.autoPlay) return;

        // Auto cycle visual theme every ~24s
        this.autoThemeTimer -= dt;
        if (this.autoThemeTimer <= 0) {
            this.autoThemeTimer = 24;
            const nextIdx = (THEME_ORDER.indexOf(this.themeId) + 1) % THEME_ORDER.length;
            this.applyTheme(THEME_ORDER[nextIdx], false);
        }

        // Handle post-match countdown & smart rotation to next match/mode
        if (this.engine.matchOver) {
            this.autoNextTimer -= dt;
            this.el.autoNextSec.textContent = String(Math.max(1, Math.ceil(this.autoNextTimer)));
            if (this.autoNextTimer <= 0) {
                this.autoMatchCount++;
                // Rotate: 2 Duels -> 1 Royale -> 1 Boss -> repeat!
                const seq = ['duel', 'duel', 'royale', 'boss'];
                const nextMode = seq[this.autoMatchCount % seq.length];
                if (nextMode === 'duel') {
                    const pair = this.duelPairs[this.autoDuelPairIdx % this.duelPairs.length];
                    this.autoDuelPairIdx++;
                    this.duelWeapons = [pair[0], pair[1]];
                    this.syncWeaponPickerUI();
                }
                this.startMatch(nextMode);
            }
            return;
        }

        // Periodically cast tactical powers during live fights
        this.autoPowerTimer -= dt;
        if (this.autoPowerTimer <= 0) {
            this.autoPowerTimer = 8.5 + Math.random() * 4;
            const powers = ['overclock', 'heal', 'shockwave'];
            const p = powers[this.autoPowerIndex % powers.length];
            this.autoPowerIndex++;
            if (this.powerCharges[p] > 0) this.usePower(p);
        }

        // Periodically trigger Streamer Chaos events
        this.autoChaosTimer -= dt;
        if (this.autoChaosTimer <= 0) {
            this.autoChaosTimer = 11 + Math.random() * 5;
            const events = ['bombs', 'berserk', 'shrink', 'reinforce', 'swapweapons'];
            const ev = events[this.autoChaosIndex % events.length];
            this.autoChaosIndex++;
            this.triggerChaos(ev);
        }
    }

    togglePause(forceState) {
        if (this.isStopped) {
            this.startMatch(this.mode);
            return;
        }
        if (this.engine.matchOver) return;

        this.isPaused = typeof forceState === 'boolean' ? forceState : !this.isPaused;
        this.updatePauseUI();

        if (this.isPaused) {
            this.el.pauseOverlayEmoji.textContent = '⏸️';
            this.el.pauseOverlayTitle.textContent = 'BATTLE PAUSED';
            this.el.pauseOverlaySub.textContent = 'Weapons frozen mid-clash — resume right where you left off!';
            this.el.resumeOverlayBtn.innerHTML = '▶️ RESUME <kbd>K</kbd>';
            this.el.pauseOverlay.classList.remove('hidden');
        } else {
            this.el.pauseOverlay.classList.add('hidden');
        }
    }

    stopGame() {
        this.isStopped = true;
        this.isPaused = false;
        if (this.autoPlay) {
            this.autoPlay = false;
            this.updateAutoPlayUI();
            this.saveStorage();
        }
        this.el.victoryOverlay.classList.add('hidden');
        this.el.pauseOverlayEmoji.textContent = '⏹️';
        this.el.pauseOverlayTitle.textContent = 'BATTLE STOPPED';
        this.el.pauseOverlaySub.textContent = 'Auto Mode & combat stopped. Click below or press R to launch a new match!';
        this.el.resumeOverlayBtn.innerHTML = '⚔️ START NEW MATCH <kbd>R</kbd>';
        this.el.pauseOverlay.classList.remove('hidden');
        this.updatePauseUI();
        this.pushFeed('⏹️ Battle & Auto Mode stopped.', false);
    }

    update(dt) {
        if (this.bannerTimer > 0) {
            this.bannerTimer -= dt;
            if (this.bannerTimer <= 0) {
                this.el.actionBanner.classList.add('hidden');
            }
        }

        if (this.isPaused || this.isStopped) {
            return;
        }

        this._stepAutoDirector(dt);
        this.engine.step(dt);
        this.renderer.updateFX(dt);
        this.updateLiveHUD();
    }

    renderFrame() {
        this.renderer.render(this.engine, THEMES[this.themeId] || THEMES.neon);
    }

    updateLiveHUD() {
        const aliveCount = this.engine.getAliveCount();
        this.el.hudAliveValue.textContent = String(aliveCount);
        this.el.hudTimeValue.textContent = this.formatTime(this.engine.elapsed);
        this.el.hudClashesValue.textContent = String(this.engine.totalClashes);
        this.el.hudRoundValue.textContent = `#${this.roundNumber}`;

        this.el.soloAliveVal.textContent = String(aliveCount);
        this.el.soloClashesVal.textContent = String(this.engine.totalClashes);

        // Status glow & pill
        this.el.canvasFrame.classList.toggle('berserk-glow', this.engine.berserkTimer > 0);
        this.el.canvasFrame.classList.toggle('overclock-glow', this.engine.overclockTimer > 0 && this.engine.berserkTimer <= 0);
        if (this.engine.berserkTimer > 0) {
            this.el.statusPill.textContent = `🔥 2X BERSERK ${this.engine.berserkTimer.toFixed(1)}s`;
            this.el.statusPill.classList.remove('hidden');
        } else if (this.engine.overclockTimer > 0) {
            this.el.statusPill.textContent = `⚡ OVERCLOCK ${this.engine.overclockTimer.toFixed(1)}s`;
            this.el.statusPill.classList.remove('hidden');
        } else if (this.engine.shrinkActive) {
            this.el.statusPill.textContent = `🔴 SUDDEN DEATH ZONE`;
            this.el.statusPill.classList.remove('hidden');
        } else {
            this.el.statusPill.classList.add('hidden');
        }

        // Live VS Health & Scaling Bar
        if (this.mode === 'duel') {
            const f1 = this.engine.fighters[0];
            const f2 = this.engine.fighters[1];
            if (f1 && f2) {
                const w1 = WEAPONS[f1.weaponId];
                const w2 = WEAPONS[f2.weaponId];
                this.el.vsLeftLabel.textContent = `${w1.emoji} ${w1.shortName} (${Math.ceil(f1.hp)} HP • ${w1.scaleLabel(f1)})`;
                this.el.vsRightLabel.textContent = `(${w2.scaleLabel(f2)} • ${Math.ceil(f2.hp)} HP) ${w2.shortName} ${w2.emoji}`;
                this.el.vsMidStatus.textContent = 'VS';
                const total = Math.max(1, f1.hp + f2.hp);
                this.el.vsLeftFill.style.width = `${(f1.hp / total) * 100}%`;
                this.el.vsRightFill.style.width = `${(f2.hp / total) * 100}%`;
            }
        } else if (this.mode === 'boss') {
            const challengers = this.engine.fighters.filter((f) => f.team === 'challengers');
            const boss = this.engine.fighters.find((f) => f.isBoss);
            const cHp = challengers.reduce((acc, f) => acc + (f.alive ? f.hp : 0), 0);
            const cMax = challengers.reduce((acc, f) => acc + f.maxHp, 0) || 1;
            const bHp = boss && boss.alive ? boss.hp : 0;
            const bMax = boss ? boss.maxHp : 1;
            this.el.vsLeftLabel.textContent = `⚔️ Challengers (${Math.ceil(cHp)} HP)`;
            this.el.vsRightLabel.textContent = `OMEGA BOSS (${Math.ceil(bHp)} HP) 👑`;
            this.el.vsMidStatus.textContent = 'BOSS';
            this.el.vsLeftFill.style.width = `${Math.max(0, (cHp / cMax) * 50)}%`;
            this.el.vsRightFill.style.width = `${Math.max(0, (bHp / bMax) * 50)}%`;
        } else {
            // 16-Country Battle Royale
            const alive = this.engine.fighters.filter((f) => f.alive).sort((a, b) => b.hp - a.hp);
            const leader = alive[0];
            this.el.vsLeftLabel.textContent = leader ? `👑 Leader: ${leader.name} (${Math.ceil(leader.hp)} HP)` : 'Royale';
            this.el.vsRightLabel.textContent = `${alive.length} / ${this.engine.fighters.length} Countries Left`;
            this.el.vsMidStatus.textContent = '🌍';
            const pct = (alive.length / Math.max(1, this.engine.fighters.length)) * 100;
            this.el.vsLeftFill.style.width = `${pct}%`;
            this.el.vsRightFill.style.width = `${100 - pct}%`;
        }
    }

    renderLeaderboard() {
        const sorted = [...WEAPON_ORDER]
            .map((wId) => ({ id: wId, wins: this.weaponWins[wId] || 0, spec: WEAPONS[wId] }))
            .sort((a, b) => b.wins - a.wins);

        const totalWins = sorted.reduce((acc, item) => acc + item.wins, 0);
        const maxWins = Math.max(1, sorted[0].wins);
        this.el.totalMatchesPill.textContent = `${totalWins} ${totalWins === 1 ? 'Win' : 'Wins'}`;

        this.el.leaderboardList.innerHTML = '';
        sorted.forEach((item, idx) => {
            const row = document.createElement('div');
            row.className = `lb-row${idx === 0 && item.wins > 0 ? ' top-rank' : ''}`;
            const pct = item.wins > 0 ? Math.max(8, (item.wins / maxWins) * 100) : 0;
            row.innerHTML = `
                <span class="lb-rank">${idx === 0 && item.wins > 0 ? '👑' : `#${idx + 1}`}</span>
                <div class="lb-info">
                    <div class="lb-head">
                        <span>${item.spec.emoji} ${item.spec.name}</span>
                        <span style="color:${item.spec.color}">${item.wins}W</span>
                    </div>
                    <div class="lb-bar-track">
                        <div class="lb-bar-fill" style="width:${pct}%; background:${item.spec.color}"></div>
                    </div>
                </div>
            `;
            this.el.leaderboardList.appendChild(row);
        });
    }

    showBanner(text, duration = 2.8) {
        this.el.actionBannerText.textContent = text;
        this.el.actionBanner.classList.remove('hidden');
        this.bannerTimer = duration;
    }

    pushFeed(text, epic = false) {
        const li = document.createElement('li');
        li.className = `feed-item${epic ? ' epic' : ''}`;
        li.textContent = text;
        this.el.killFeed.prepend(li);
        while (this.el.killFeed.children.length > 14) {
            this.el.killFeed.removeChild(this.el.killFeed.lastChild);
        }
    }

    applyTheme(themeId, save = true) {
        if (!THEMES[themeId]) return;
        this.themeId = themeId;
        const t = THEMES[themeId];
        document.body.dataset.theme = themeId;
        this.el.brandBadge.textContent = t.icon;
        this.el.themeTagline.textContent = t.tagline;
        this.el.themeBtnIcon.textContent = t.icon;
        this.el.themeBtnName.textContent = t.shortName;
        if (save) this.saveStorage();
    }

    toggleLayout(target) {
        const next = this.layout === target ? 'studio' : target;
        this.applyLayout(next, true);
    }

    applyLayout(layout, save = true) {
        this.layout = layout;
        document.body.dataset.layout = layout;

        this.el.soloToggleBtn.classList.toggle('active', layout === 'solo');
        this.el.wideToggleBtn.classList.toggle('active', layout === 'wide16x9');
        this.el.shortsToggleBtn.classList.toggle('active', layout === 'shorts');

        this.el.soloBtnLabel.textContent = layout === 'solo' ? 'Exit Full' : 'Full Game';
        this.el.wideBtnLabel.textContent = layout === 'wide16x9' ? 'Studio' : '16:9 Full';
        this.el.shortsBtnLabel.textContent = layout === 'shorts' ? 'Studio' : '9:16 Shorts';

        if (save) this.saveStorage();
        requestAnimationFrame(() => this.renderer.resize());
    }

    updateModeUI() {
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === this.mode);
        });
        document.querySelectorAll('[data-solo-mode]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.soloMode === this.mode);
        });
        const modeNames = { duel: '1v1 DUEL', royale: '16-COUNTRY ROYALE', boss: 'BOSS GAUNTLET' };
        this.el.soloModeTag.textContent = modeNames[this.mode] || 'BATTLE';
    }

    updatePowerUI() {
        const c = this.powerCharges;
        this.el.overclockCount.textContent = String(c.overclock);
        this.el.healCount.textContent = String(c.heal);
        this.el.shockwaveCount.textContent = String(c.shockwave);
        this.el.sqOverclock.textContent = String(c.overclock);
        this.el.sqHeal.textContent = String(c.heal);
        this.el.sqShockwave.textContent = String(c.shockwave);

        this.el.powerOverclockBtn.disabled = c.overclock <= 0;
        this.el.powerHealBtn.disabled = c.heal <= 0;
        this.el.powerShockwaveBtn.disabled = c.shockwave <= 0;
    }

    updateAutoPlayUI() {
        this.el.autoPlayBtn.classList.toggle('active', this.autoPlay);
        this.el.autoBtnLabel.textContent = this.autoPlay ? 'Auto: ON' : 'Auto Mode';
        this.el.soloAutoBtn.classList.toggle('active', this.autoPlay);
        this.el.soloAutoBtn.textContent = this.autoPlay ? '🤖 Auto: ON' : '🤖 Auto: OFF';
    }

    updatePauseUI() {
        this.el.pauseBtn.classList.toggle('active', this.isPaused);
        this.el.pauseBtnIcon.textContent = this.isPaused ? '▶️' : '⏸️';
        this.el.pauseBtnLabel.textContent = this.isPaused ? 'Resume' : 'Pause';
        this.el.stopBtn.classList.toggle('active', this.isStopped);
        this.el.soloPauseBtn.classList.toggle('active', this.isPaused);
        this.el.soloPauseBtn.textContent = this.isPaused ? '▶️' : '⏸️';
    }

    updateMuteUI() {
        this.el.muteBtn.textContent = this.muted ? '🔇' : '🔊';
    }

    formatTime(seconds) {
        const total = Math.max(0, Math.floor(seconds));
        const m = Math.floor(total / 60);
        const s = total % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.weaponBallGame = new WeaponBallGame();
});
