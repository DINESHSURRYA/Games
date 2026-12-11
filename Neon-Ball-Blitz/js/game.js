// Neon Ball Blitz — Core Turn Orchestrator, Roguelike Perks & Streamer Chaos Deck

class NeonBallBlitzGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.engine = new BlitzEngine();
        this.renderer = new BlitzRenderer(this.canvas);

        // Persistent settings
        this.themeId = 'cyber';
        this.mode = 'endless'; // 'endless' | 'swarm' | 'bossrush'
        this.layout = 'studio'; // 'studio' | 'shorts'
        this.muted = false;
        this.bestScores = { endless: 0, swarm: 0, bossrush: 0 };
        this.bestWaves = { endless: 1, swarm: 1, bossrush: 1 };

        // Turn & Volley State
        this.phase = 'aiming'; // 'aiming' | 'shooting' | 'descending' | 'perk_pick' | 'gameover'
        this.wave = 1;
        this.score = 0;
        this.newRecordHit = false;
        this.ballCount = 6;
        this.launchX = ARENA_W / 2;
        this.nextLaunchX = null;
        this.aimAngle = -Math.PI / 2;
        this.aimPoints = [];
        this.keysHeld = { left: false, right: false };

        // Volley emission
        this.ballsToLaunch = 0;
        this.launchTimer = 0;
        this.launchAngle = -Math.PI / 2;
        this.volleyElapsed = 0;
        this.speedMult = 1; // 1 | 2 | 3
        this.autoSpeedBoosted = false;
        this.turnCombo = 0;
        this.maxComboRun = 0;

        // Roguelike Build & Power-Ups
        this.perks = { baseDamage: 1, fireball: 0, lightning: 0, crit: 0, pierce: 0, bumpers: 0, specialLuck: 0, speedLevel: 0 };
        this.perkStackList = []; // { id, icon, name, count }
        this.pendingPerkPicks = 0;
        this.powers = { nuke: 2, doubleVolley: 2, plasma: 2 };
        this.doubleVolleyActive = false;
        this.plasmaActive = false;
        this.freezeTurns = 0;

        // Telemetry
        this.bricksBroken = 0;
        this.bossesSlain = 0;
        this.peakBalls = 6;

        // Loop timing
        this.lastTs = 0;
        this.hitstop = 0;

        this.loadStorage();
        this.cacheDOM();
        this.bindEvents();
        this.applyTheme(this.themeId, false);
        this.applyLayout(this.layout, false);
        this.updateMuteUI();
        this.startNewRun(this.mode);

        requestAnimationFrame((ts) => this.loop(ts));
    }

    loadStorage() {
        try {
            const raw = localStorage.getItem('neon_ball_blitz_save_v1');
            if (raw) {
                const d = JSON.parse(raw);
                if (d.themeId && THEMES[d.themeId]) this.themeId = d.themeId;
                if (d.layout === 'studio' || d.layout === 'shorts') this.layout = d.layout;
                if (typeof d.muted === 'boolean') { this.muted = d.muted; sfx.setMuted(this.muted); }
                if (d.bestScores) this.bestScores = { ...this.bestScores, ...d.bestScores };
                if (d.bestWaves) this.bestWaves = { ...this.bestWaves, ...d.bestWaves };
            }
        } catch (e) { /* ignore */ }
    }

    saveStorage() {
        try {
            localStorage.setItem('neon_ball_blitz_save_v1', JSON.stringify({
                themeId: this.themeId,
                layout: this.layout,
                muted: this.muted,
                bestScores: this.bestScores,
                bestWaves: this.bestWaves
            }));
        } catch (e) { /* ignore */ }
    }

    cacheDOM() {
        this.el = {
            brandBadge: document.getElementById('brandBadge'),
            themeTagline: document.getElementById('themeTagline'),
            themeBtnIcon: document.getElementById('themeBtnIcon'),
            themeBtnName: document.getElementById('themeBtnName'),
            shortsToggleBtn: document.getElementById('shortsToggleBtn'),
            shortsBtnLabel: document.getElementById('shortsBtnLabel'),
            muteBtn: document.getElementById('muteBtn'),
            waveValue: document.getElementById('waveValue'),
            scoreValue: document.getElementById('scoreValue'),
            bestScoreValue: document.getElementById('bestScoreValue'),
            volleyBallsValue: document.getElementById('volleyBallsValue'),
            volleyStatus: document.getElementById('volleyStatus'),
            speedToggleBtn: document.getElementById('speedToggleBtn'),
            recallBtn: document.getElementById('recallBtn'),
            canvasFrame: document.getElementById('canvasFrame'),
            dangerPill: document.getElementById('dangerPill'),
            comboPill: document.getElementById('comboPill'),
            comboCountVal: document.getElementById('comboCountVal'),
            nextPerkPill: document.getElementById('nextPerkPill'),
            buildBallsVal: document.getElementById('buildBallsVal'),
            buildDmgVal: document.getElementById('buildDmgVal'),
            buildCritVal: document.getElementById('buildCritVal'),
            activePerkChips: document.getElementById('activePerkChips'),
            nukeCount: document.getElementById('nukeCount'),
            doubleCount: document.getElementById('doubleCount'),
            plasmaCount: document.getElementById('plasmaCount'),
            sqNuke: document.getElementById('sqNuke'),
            sqDouble: document.getElementById('sqDouble'),
            sqPlasma: document.getElementById('sqPlasma'),
            powerNukeBtn: document.getElementById('powerNukeBtn'),
            powerDoubleBtn: document.getElementById('powerDoubleBtn'),
            powerPlasmaBtn: document.getElementById('powerPlasmaBtn'),
            bestWavePill: document.getElementById('bestWavePill'),
            statBroken: document.getElementById('statBroken'),
            statBosses: document.getElementById('statBosses'),
            statBestCombo: document.getElementById('statBestCombo'),
            statPerks: document.getElementById('statPerks'),
            highlightFeed: document.getElementById('highlightFeed'),
            perkOverlay: document.getElementById('perkOverlay'),
            perkModalTitle: document.getElementById('perkModalTitle'),
            perkCardsContainer: document.getElementById('perkCardsContainer'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            goEmoji: document.getElementById('goEmoji'),
            goTitle: document.getElementById('goTitle'),
            goSubtitle: document.getElementById('goSubtitle'),
            finalWaveVal: document.getElementById('finalWaveVal'),
            finalScoreVal: document.getElementById('finalScoreVal'),
            finalBallsVal: document.getElementById('finalBallsVal'),
            finalComboVal: document.getElementById('finalComboVal'),
            newRecordBanner: document.getElementById('newRecordBanner')
        };
    }

    bindEvents() {
        const toCanvas = (clientX, clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            return {
                x: ((clientX - rect.left) / rect.width) * ARENA_W,
                y: ((clientY - rect.top) / rect.height) * ARENA_H
            };
        };

        const aimToward = (pt) => {
            const dx = pt.x - this.launchX;
            const dy = Math.min(-24, pt.y - LAUNCH_Y);
            let ang = Math.atan2(dy, dx);
            const minAng = -Math.PI + 0.17;
            const maxAng = -0.17;
            this.aimAngle = Math.max(minAng, Math.min(maxAng, ang));
            this.recomputeAimPreview();
        };

        this.canvas.addEventListener('pointermove', (e) => {
            if (this.phase !== 'aiming') return;
            aimToward(toCanvas(e.clientX, e.clientY));
        });

        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            sfx.unlock();
            if (this.phase === 'aiming') {
                aimToward(toCanvas(e.clientX, e.clientY));
                this.launchVolley();
            } else if (this.phase === 'shooting' && this.volleyElapsed > 0.6) {
                this.recallBalls();
            }
        });

        // Mode switcher
        document.querySelectorAll('.mode-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                sfx.unlock();
                this.startNewRun(btn.dataset.mode);
            });
        });

        // Header actions
        document.getElementById('themeCycleBtn').addEventListener('click', () => this.cycleTheme());
        document.getElementById('sqThemeBtn').addEventListener('click', () => this.cycleTheme());
        this.el.shortsToggleBtn.addEventListener('click', () => this.applyLayout(this.layout === 'studio' ? 'shorts' : 'studio', true));
        this.el.muteBtn.addEventListener('click', () => this.toggleMute());
        document.getElementById('restartTopBtn').addEventListener('click', () => this.startNewRun(this.mode));
        document.getElementById('playAgainBtn').addEventListener('click', () => this.startNewRun(this.mode));
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());

        // Speed & Recall
        this.el.speedToggleBtn.addEventListener('click', () => this.cycleSpeed());
        this.el.recallBtn.addEventListener('click', () => this.recallBalls());

        // Powers & Chaos buttons
        document.querySelectorAll('[data-power]').forEach((btn) => {
            btn.addEventListener('click', () => {
                sfx.unlock();
                this.usePower(btn.dataset.power);
            });
        });

        document.querySelectorAll('[data-chaos]').forEach((btn) => {
            btn.addEventListener('click', () => {
                sfx.unlock();
                this.triggerChaos(btn.dataset.chaos);
            });
        });

        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            if (e.repeat && !['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return;
            sfx.unlock();

            switch (e.code) {
                case 'ArrowLeft':
                case 'KeyA': this.keysHeld.left = true; break;
                case 'ArrowRight':
                case 'KeyD': this.keysHeld.right = true; break;
                case 'Space':
                case 'Enter':
                    e.preventDefault();
                    if (this.phase === 'aiming') this.launchVolley();
                    else if (this.phase === 'shooting') this.recallBalls();
                    else if (this.phase === 'gameover') this.startNewRun(this.mode);
                    break;
                case 'KeyS': this.cycleSpeed(); break;
                case 'KeyQ': this.usePower('nuke'); break;
                case 'KeyW': this.usePower('doubleVolley'); break;
                case 'KeyE': this.usePower('plasma'); break;
                case 'KeyR': this.startNewRun(this.mode); break;
                case 'KeyV': this.applyLayout(this.layout === 'studio' ? 'shorts' : 'studio', true); break;
                case 'KeyT': this.cycleTheme(); break;
                case 'KeyM': this.toggleMute(); break;
                case 'KeyF': this.toggleFullscreen(); break;
                case 'Digit1': this.triggerChaos('ballstorm'); break;
                case 'Digit2': this.triggerChaos('meteors'); break;
                case 'Digit3': this.triggerChaos('freeze'); break;
                case 'Digit4': this.triggerChaos('sweep'); break;
                case 'Digit5': this.triggerChaos('miniboss'); break;
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keysHeld.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keysHeld.right = false;
        });

        window.addEventListener('resize', () => this.renderer.resize());
    }

    startNewRun(mode) {
        this.mode = mode || 'endless';
        document.querySelectorAll('.mode-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.mode === this.mode);
        });

        this.engine.reset();
        this.renderer.clearFX();

        this.phase = 'aiming';
        this.wave = 1;
        this.score = 0;
        this.newRecordHit = false;
        this.ballCount = this.mode === 'swarm' ? 25 : (this.mode === 'bossrush' ? 12 : 6);
        this.peakBalls = this.ballCount;
        this.launchX = ARENA_W / 2;
        this.nextLaunchX = null;
        this.aimAngle = -Math.PI / 2;
        this.ballsToLaunch = 0;
        this.volleyElapsed = 0;
        this.speedMult = 1;
        this.turnCombo = 0;
        this.maxComboRun = 0;

        this.perks = { baseDamage: 1, fireball: 0, lightning: 0, crit: 0, pierce: 0, bumpers: 0, specialLuck: 0, speedLevel: 0 };
        this.perkStackList = [];
        this.pendingPerkPicks = 0;
        this.powers = { nuke: 2, doubleVolley: 2, plasma: 2 };
        this.doubleVolleyActive = false;
        this.plasmaActive = false;
        this.freezeTurns = 0;
        this.bricksBroken = 0;
        this.bossesSlain = 0;

        // Pre-seed 2 lively initial rows so action starts IMMEDIATELY!
        this.engine.spawnWave(1, this.mode, this.perks);
        this.engine.advanceRows(1);
        this.engine.slideOffset = 0;
        this.engine.spawnWave(1, this.mode, this.perks);
        this.engine.syncPositions();

        this.el.perkOverlay.classList.add('hidden');
        this.el.gameOverOverlay.classList.add('hidden');
        this.el.comboPill.classList.add('hidden');
        this.el.recallBtn.classList.add('hidden');
        this.el.speedToggleBtn.textContent = '⚡ 1X';
        this.el.canvasFrame.classList.remove('danger-glow', 'plasma-glow');

        this.clearFeed();
        this.pushFeed(
            this.mode === 'swarm' ? '🔥 25-BALL SWARM START — Instant YouTube chaos!' :
            this.mode === 'bossrush' ? '👑 BOSS RUSH — Armored Bosses every 2 waves!' :
            '⚡ ENDLESS BLITZ — Smash waves & stack broken perks!'
        );

        this.recomputeAimPreview();
        this.syncHUD();
    }

    recomputeAimPreview() {
        const bounces = this.perks.speedLevel > 0 ? 2 : 1;
        this.aimPoints = this.engine.predictAim(this.launchX, LAUNCH_Y, this.aimAngle, bounces);
    }

    getEffectiveVolleyCount() {
        return this.doubleVolleyActive ? this.ballCount * 2 : this.ballCount;
    }

    getBallSpeed() {
        return 690 + (this.perks.speedLevel || 0) * 115;
    }

    launchVolley() {
        if (this.phase !== 'aiming') return;
        this.phase = 'shooting';
        this.launchAngle = this.aimAngle;
        this.ballsToLaunch = this.getEffectiveVolleyCount();
        this.launchTimer = 0;
        this.nextLaunchX = null;
        this.volleyElapsed = 0;
        this.autoSpeedBoosted = false;
        this.turnCombo = 0;

        this.el.recallBtn.classList.remove('hidden');
        this.el.volleyStatus.textContent = `🚀 FIRING ${this.ballsToLaunch} BALLS!`;
        this.syncHUD();
    }

    recallBalls() {
        if (this.phase !== 'shooting') return;
        this.ballsToLaunch = 0;
        const targetX = this.nextLaunchX !== null ? this.nextLaunchX : this.launchX;
        this.nextLaunchX = targetX;
        for (const b of this.engine.balls) {
            if (b.isClone) {
                b.returning = true;
                b.returnTargetX = targetX;
            } else {
                b.returning = true;
                b.returnTargetX = targetX;
                b.y = LAUNCH_Y;
            }
        }
        this.el.volleyStatus.textContent = '⬇ RECALLING VOLLEY...';
    }

    cycleSpeed() {
        this.speedMult = this.speedMult === 1 ? 2 : (this.speedMult === 2 ? 3 : 1);
        this.el.speedToggleBtn.textContent = `⚡ ${this.speedMult}X`;
    }

    // =========================================================================
    // DAMAGE, PERK SYNERGIES, BOMBS & LASERS
    // =========================================================================
    damageBrick(brick, rawDamage, isCrit = false, sourceLabel = '') {
        if (!brick || brick.hp <= 0) return false;
        const dmg = Math.max(1, Math.round(rawDamage));
        brick.hp = Math.max(0, brick.hp - dmg);
        brick.hitFlash = 1.0;

        const theme = THEMES[this.themeId];
        const col = this.renderer.brickColor(brick, theme);
        const cx = brick.x + brick.w / 2;
        const cy = brick.y + brick.h / 2;

        if (isCrit) {
            this.renderer.spawnFloatingText(cx, cy - 10, `CRIT -${dmg}!`, '#fde047', 1.05);
            this.renderer.spawnShockwave(cx, cy, 48, '#fde047', 3.5);
        }

        if (brick.hp <= 0) {
            this.bricksBroken++;
            const pts = brick.kind === 'boss'
                ? (brick.isTreasureBoss ? 1500 : 1000)
                : Math.max(10, brick.maxHp * 4);
            this.addScore(pts);

            const isBoss = brick.kind === 'boss';
            sfx.playBreak(isBoss);
            this.renderer.spawnShards(cx, cy, col, isBoss ? 48 : 14, isBoss);
            this.renderer.spawnShockwave(cx, cy, isBoss ? 150 : 52, col, isBoss ? 7 : 3.5);

            if (brick.kind === 'bomb') {
                this.triggerBombExplosion(brick);
            }

            if (isBoss) {
                this.bossesSlain++;
                const bonusBalls = brick.isTreasureBoss ? 8 : 4;
                this.ballCount += bonusBalls;
                this.peakBalls = Math.max(this.peakBalls, this.ballCount);
                this.pendingPerkPicks++;
                this.renderer.addShake(14);
                this.hitstop = 0.055;
                this.renderer.spawnFloatingText(cx, cy - 14, `👑 BOSS SLAIN! +${bonusBalls} BALLS!`, '#fde047', 1.32);
                this.pushFeed(`👑 ${brick.isTreasureBoss ? 'TREASURE' : 'ARMORED'} BOSS SHATTERED! +${bonusBalls} Balls & Bonus Perk!`, true);
            } else if (sourceLabel) {
                this.renderer.spawnFloatingText(cx, cy, sourceLabel, col, 0.95);
            }
            return true;
        }
        return false;
    }

    triggerBombExplosion(bombBrick) {
        const cx = bombBrick.x + bombBrick.w / 2;
        const cy = bombBrick.y + bombBrick.h / 2;
        const blastR = CELL_W * 1.95;
        const blastDmg = Math.max(6, Math.round(bombBrick.maxHp * 1.35 + this.wave * 3));

        sfx.playBomb();
        this.renderer.addShake(11);
        this.renderer.spawnShockwave(cx, cy, blastR, '#f97316', 8);
        this.renderer.spawnShards(cx, cy, '#fde047', 30, true);
        this.renderer.spawnFloatingText(cx, cy - 12, `💥 BOOM -${blastDmg}!`, '#fb923c', 1.2);

        for (const other of this.engine.bricks) {
            if (other.id === bombBrick.id || other.hp <= 0) continue;
            const ox = other.x + other.w / 2;
            const oy = other.y + other.h / 2;
            if (Math.hypot(ox - cx, oy - cy) <= blastR) {
                this.damageBrick(other, blastDmg, false);
            }
        }
    }

    handleBallBrickHit(brick, ball) {
        this.turnCombo++;
        if (this.turnCombo > this.maxComboRun) this.maxComboRun = this.turnCombo;

        const baseDmg = (this.perks.baseDamage || 1) * (this.plasmaActive ? 2 : 1) * (ball.dmgMult || 1);
        const critChance = Math.min(0.8, (this.perks.crit || 0) * 0.2);
        const isCrit = Math.random() < critChance;
        const dmg = isCrit ? baseDmg * 3 : baseDmg;

        sfx.playHit(this.turnCombo, isCrit);
        const destroyed = this.damageBrick(brick, dmg, isCrit);

        // Fireball Splash Perk
        if (this.perks.fireball > 0) {
            const cx = brick.x + brick.w / 2;
            const cy = brick.y + brick.h / 2;
            const splashDmg = Math.max(1, Math.round(this.perks.fireball * (this.plasmaActive ? 2 : 1)));
            this.renderer.spawnShockwave(cx, cy, 74, '#f97316', 2.5);
            for (const o of this.engine.bricks) {
                if (o.id === brick.id || o.hp <= 0) continue;
                if (Math.hypot((o.x + o.w / 2) - cx, (o.y + o.h / 2) - cy) < CELL_W * 1.35) {
                    this.damageBrick(o, splashDmg, false);
                }
            }
        }

        // Chain Lightning Perk
        if (this.perks.lightning > 0 && Math.random() < Math.min(0.75, this.perks.lightning * 0.22)) {
            const cx = brick.x + brick.w / 2;
            const cy = brick.y + brick.h / 2;
            const targets = this.engine.bricks
                .filter((o) => o.id !== brick.id && o.hp > 0)
                .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
                .slice(0, 2);
            if (targets.length > 0) {
                sfx.playLightning();
                const zapDmg = Math.max(1, Math.round(baseDmg * (0.8 + this.perks.lightning * 0.4)));
                for (const t of targets) {
                    this.renderer.spawnLightning(cx, cy, t.x + t.w / 2, t.y + t.h / 2, '#38bdf8');
                    this.damageBrick(t, zapDmg, false);
                }
            }
        }

        if (this.turnCombo >= 8) {
            this.el.comboPill.classList.remove('hidden');
            this.el.comboCountVal.textContent = this.turnCombo;
        }
        return destroyed;
    }

    handleTriggerNode(node, ball) {
        if (node.kind === 'laser_h') {
            sfx.playLaser();
            this.renderer.spawnLaserBeam(BOARD_PAD_X, node.y, ARENA_W - BOARD_PAD_X, node.y, '#38bdf8', 16);
            const dmg = Math.max(2, (this.perks.baseDamage || 1) * (this.plasmaActive ? 4 : 2));
            for (const b of this.engine.bricks) {
                if (b.hp > 0 && b.row <= node.row && b.row + b.spanR > node.row) {
                    this.damageBrick(b, dmg, false);
                }
            }
        } else if (node.kind === 'laser_v') {
            sfx.playLaser();
            this.renderer.spawnLaserBeam(node.x, BOARD_TOP, node.x, DANGER_LINE_Y, '#38bdf8', 16);
            const dmg = Math.max(2, (this.perks.baseDamage || 1) * (this.plasmaActive ? 4 : 2));
            for (const b of this.engine.bricks) {
                if (b.hp > 0 && b.col <= node.col && b.col + b.spanC > node.col) {
                    this.damageBrick(b, dmg, false);
                }
            }
        } else if (node.kind === 'splitter' && this.engine.balls.length < 180) {
            sfx.playPickup();
            this.renderer.spawnShockwave(node.x, node.y, 44, '#f472b6', 4);
            const baseAng = Math.atan2(ball.vy, ball.vx);
            const cloneAng = baseAng + (Math.random() < 0.5 ? 0.35 : -0.35);
            this.engine.spawnBall(node.x, node.y, cloneAng, ball.speed, { isClone: true, dmgMult: ball.dmgMult });
        }
    }

    // =========================================================================
    // TURN COMPLETION, WAVE DESCENT & ROGUELIKE PERK PICKER
    // =========================================================================
    finishVolley() {
        this.doubleVolleyActive = false;
        this.plasmaActive = false;
        this.el.canvasFrame.classList.remove('plasma-glow');
        this.el.recallBtn.classList.add('hidden');
        this.el.comboPill.classList.add('hidden');

        if (this.nextLaunchX !== null) {
            this.launchX = Math.max(BOARD_PAD_X + 18, Math.min(ARENA_W - BOARD_PAD_X - 18, this.nextLaunchX));
        }

        // Perfect Full Board Clear Bonus!!
        if (this.engine.bricks.length === 0) {
            const clearBonus = 500 + this.wave * 50;
            this.addScore(clearBonus);
            this.ballCount += 2;
            sfx.playPerkSelect();
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.4, `✨ FULL CLEAR! +${clearBonus} ✨`, '#fde047', 1.3);
            this.pushFeed(`✨ PERFECT BOARD CLEAR! +${clearBonus} pts & +2 Balls!`, true);
        }

        this.wave++;
        if (this.wave > (this.bestWaves[this.mode] || 1)) {
            this.bestWaves[this.mode] = this.wave;
            this.saveStorage();
        }

        // Check Milestone Perk Pick (every 4 waves in Endless/Swarm, every 3 in Boss Rush)
        const perkInterval = this.mode === 'bossrush' ? 3 : 4;
        if (this.wave % perkInterval === 0) {
            this.pendingPerkPicks++;
        }

        // Slide existing rows down (unless Freeze active!) & spawn new top wave
        if (this.freezeTurns > 0) {
            this.freezeTurns--;
            this.pushFeed(`❄️ Bricks stayed frozen! (${this.freezeTurns} turns left)`);
            this.phase = 'aiming';
            this.checkPostDescent();
        } else {
            this.engine.advanceRows(1);
            this.engine.spawnWave(this.wave, this.mode, this.perks);
            this.phase = 'descending';
        }

        this.syncHUD();
    }

    checkPostDescent() {
        if (this.engine.hasBreached()) {
            this.triggerGameOver();
            return;
        }

        if (this.pendingPerkPicks > 0) {
            this.pendingPerkPicks--;
            this.openPerkPicker();
            return;
        }

        this.phase = 'aiming';
        this.el.volleyStatus.textContent = '🎯 AIM & CLICK TO LAUNCH!';
        this.recomputeAimPreview();
        this.syncHUD();
    }

    openPerkPicker() {
        this.phase = 'perk_pick';
        sfx.playPerkSelect();

        // Pick 3 unique random perks
        const pool = [...PERK_CATALOG].sort(() => Math.random() - 0.5).slice(0, 3);
        this.el.perkModalTitle.textContent = `WAVE ${this.wave} — PICK 1 UPGRADE!`;
        this.el.perkCardsContainer.innerHTML = '';

        pool.forEach((perk) => {
            const btn = document.createElement('button');
            btn.className = 'perk-choice-btn';
            btn.style.setProperty('--perk-color', perk.color);
            btn.innerHTML = `
                <div class="perk-choice-ico">${perk.icon}</div>
                <div class="perk-choice-body">
                    <div class="perk-choice-head">
                        <strong>${perk.name}</strong>
                        <span class="perk-tag">${perk.badge}</span>
                    </div>
                    <p>${perk.desc}</p>
                </div>
            `;
            btn.addEventListener('click', () => {
                perk.apply(this);
                this.peakBalls = Math.max(this.peakBalls, this.ballCount);
                const existing = this.perkStackList.find((p) => p.id === perk.id);
                if (existing) existing.count++;
                else this.perkStackList.push({ id: perk.id, icon: perk.icon, name: perk.name, count: 1 });

                sfx.playPickup();
                this.pushFeed(`⚡ Equipped Perk: ${perk.icon} ${perk.name}!`, true);
                this.el.perkOverlay.classList.add('hidden');
                this.checkPostDescent();
            });
            this.el.perkCardsContainer.appendChild(btn);
        });

        this.el.perkOverlay.classList.remove('hidden');
    }

    // =========================================================================
    // TACTICAL POWER-UPS [Q/W/E] & STREAMER CHAOS DECK [1-5]
    // =========================================================================
    usePower(type) {
        if (this.phase === 'gameover' || this.phase === 'perk_pick') return;
        if ((this.powers[type] || 0) <= 0) {
            this.renderer.spawnFloatingText(ARENA_W / 2, 240, 'No charges left — Pick Tactical Refill!', '#94a3b8', 0.85);
            return;
        }

        if (type === 'nuke') {
            if (this.engine.bricks.length === 0) return;
            this.powers.nuke--;
            const maxRow = Math.max(...this.engine.bricks.map((b) => b.row + b.spanR - 1));
            const nukeY = BOARD_TOP + (maxRow + 0.5) * CELL_H;
            sfx.playBomb();
            this.renderer.addShake(14);
            this.renderer.spawnLaserBeam(BOARD_PAD_X, nukeY, ARENA_W - BOARD_PAD_X, nukeY, '#f43f5e', 28);
            this.renderer.spawnFloatingText(ARENA_W / 2, nukeY - 14, '💣 ROW NUKE!', '#f43f5e', 1.32);
            const nukeDmg = Math.max(30, this.wave * 18);
            for (const b of this.engine.bricks) {
                if (b.hp > 0 && b.row <= maxRow && b.row + b.spanR > maxRow) {
                    this.damageBrick(b, b.kind === 'boss' ? nukeDmg : b.hp, false);
                }
            }
            this.engine.bricks = this.engine.bricks.filter((b) => b.hp > 0);
            this.pushFeed('💣 Detonated Row Nuke on lowest bricks!', true);
        } else if (type === 'doubleVolley') {
            if (this.phase !== 'aiming' || this.doubleVolleyActive) return;
            this.powers.doubleVolley--;
            this.doubleVolleyActive = true;
            sfx.playPerkSelect();
            this.renderer.spawnFloatingText(this.launchX, LAUNCH_Y - 38, `🔀 2X VOLLEY (×${this.getEffectiveVolleyCount()})!`, '#00f5d4', 1.15);
            this.pushFeed(`🔀 2X Volley armed — launching ${this.getEffectiveVolleyCount()} balls!`);
        } else if (type === 'plasma') {
            if (this.plasmaActive) return;
            this.powers.plasma--;
            this.plasmaActive = true;
            this.el.canvasFrame.classList.add('plasma-glow');
            sfx.playPerkSelect();
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.45, '🔥 PLASMA 2X DAMAGE!', '#fde047', 1.25);
            this.pushFeed('🔥 Plasma Overdrive active — 2X burn damage this turn!', true);
        }

        this.syncHUD();
    }

    triggerChaos(type) {
        if (this.phase === 'gameover' || this.phase === 'perk_pick') return;

        if (type === 'ballstorm') {
            this.ballCount += 10;
            this.peakBalls = Math.max(this.peakBalls, this.ballCount);
            sfx.playPerkSelect();
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '🌀 LIVE CHAOS: +10 BALLS!', '#00f5d4', 1.3);
            this.pushFeed('📺 STREAM CHAOS: +10 Permanent Balls added!', true);
        } else if (type === 'meteors') {
            sfx.playBomb();
            this.renderer.addShake(12);
            const targets = [...this.engine.bricks].filter((b) => b.hp > 0).sort(() => Math.random() - 0.5).slice(0, 6);
            const mDmg = Math.max(15, this.wave * 10);
            for (const b of targets) {
                const cx = b.x + b.w / 2;
                const cy = b.y + b.h / 2;
                this.renderer.spawnLaserBeam(cx + 60, BOARD_TOP, cx, cy, '#f97316', 14);
                this.renderer.spawnShockwave(cx, cy, 65, '#f97316', 5);
                this.damageBrick(b, mDmg, false, '☄️');
            }
            this.engine.bricks = this.engine.bricks.filter((b) => b.hp > 0);
            this.renderer.spawnFloatingText(ARENA_W / 2, 160, '☄️ METEOR BARRAGE!', '#fb923c', 1.3);
            this.pushFeed('📺 STREAM CHAOS: Meteor Barrage smashed the board!', true);
        } else if (type === 'freeze') {
            this.freezeTurns += 2;
            sfx.playPickup();
            this.renderer.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '❄️ FREEZE +2 TURNS!', '#38bdf8', 1.3);
            this.pushFeed('📺 STREAM CHAOS: Brick descent frozen for 2 turns!', true);
        } else if (type === 'sweep') {
            sfx.playLaser();
            this.renderer.addShake(9);
            const rows = [6, 7];
            const dmg = Math.max(20, this.wave * 12);
            for (const r of rows) {
                const y = BOARD_TOP + (r + 0.5) * CELL_H;
                this.renderer.spawnLaserBeam(BOARD_PAD_X, y, ARENA_W - BOARD_PAD_X, y, '#00f5d4', 20);
                for (const b of this.engine.bricks) {
                    if (b.hp > 0 && b.row <= r && b.row + b.spanR > r) {
                        this.damageBrick(b, dmg, false);
                    }
                }
            }
            this.engine.bricks = this.engine.bricks.filter((b) => b.hp > 0);
            this.renderer.spawnFloatingText(ARENA_W / 2, DANGER_LINE_Y - 40, '⚡ TWIN LASER SWEEP!', '#00f5d4', 1.25);
            this.pushFeed('📺 STREAM CHAOS: Twin Laser Sweep cleared low rows!', true);
        } else if (type === 'miniboss') {
            this.engine.spawnWave(this.wave + 2, this.mode, this.perks, true);
            sfx.playBomb();
            this.renderer.addShake(10);
            this.renderer.spawnFloatingText(ARENA_W / 2, 140, '👑 TREASURE BOSS INCOMING!', '#fde047', 1.28);
            this.pushFeed('📺 CHAT DARE: Golden Treasure Boss spawned (+8 Balls reward)!', true);
        }

        if (this.phase === 'aiming') this.recomputeAimPreview();
        this.syncHUD();
    }

    // =========================================================================
    // MAIN GAME LOOP
    // =========================================================================
    loop(ts) {
        if (!this.lastTs) this.lastTs = ts;
        const dt = Math.min(0.045, (ts - this.lastTs) / 1000);
        this.lastTs = ts;

        this.update(dt);
        this.renderer.render({
            themeId: this.themeId,
            phase: this.phase,
            bricks: this.engine.bricks,
            nodes: this.engine.nodes,
            balls: this.engine.balls,
            launchX: this.launchX,
            nextLaunchX: this.nextLaunchX,
            aimPoints: this.aimPoints,
            ballsToLaunch: this.ballsToLaunch,
            effectiveVolleyCount: this.getEffectiveVolleyCount(),
            doubleVolleyActive: this.doubleVolleyActive,
            plasmaActive: this.plasmaActive,
            perks: this.perks,
            dangerRow: this.engine.hasDangerRow(),
            freezeTurns: this.freezeTurns
        });

        requestAnimationFrame((next) => this.loop(next));
    }

    update(dt) {
        this.renderer.updateFX(dt);

        if (this.hitstop > 0) {
            this.hitstop = Math.max(0, this.hitstop - dt);
            return;
        }

        if (this.phase === 'aiming') {
            if (this.keysHeld.left || this.keysHeld.right) {
                const delta = (this.keysHeld.right ? 1 : -1) * 1.45 * dt;
                this.aimAngle = Math.max(-Math.PI + 0.17, Math.min(-0.17, this.aimAngle + delta));
                this.recomputeAimPreview();
            }
            return;
        }

        if (this.phase === 'descending') {
            this.engine.slideOffset = Math.max(0, this.engine.slideOffset - 260 * dt);
            this.engine.syncPositions();
            if (this.engine.slideOffset <= 0.1) {
                this.engine.slideOffset = 0;
                this.engine.syncPositions();
                this.checkPostDescent();
            }
            return;
        }

        if (this.phase === 'shooting') {
            this.volleyElapsed += dt;

            // Gentle auto-speedup if a wild volley runs longer than 6 seconds
            const effectiveSpeed = this.volleyElapsed > 7 ? Math.max(this.speedMult, 3)
                : (this.volleyElapsed > 4.5 ? Math.max(this.speedMult, 2) : this.speedMult);

            for (let tick = 0; tick < effectiveSpeed; tick++) {
                // Staggered rapid-fire launch
                if (this.ballsToLaunch > 0) {
                    this.launchTimer -= dt;
                    if (this.launchTimer <= 0) {
                        this.launchTimer = 0.046;
                        this.ballsToLaunch--;
                        this.engine.spawnBall(this.launchX, LAUNCH_Y, this.launchAngle, this.getBallSpeed());
                        sfx.playLaunch();
                    }
                }

                this.engine.stepBalls(dt, this.perks, {
                    onBrickHit: (brick, ball) => this.handleBallBrickHit(brick, ball),
                    onPickupBall: (node) => {
                        this.ballCount++;
                        this.peakBalls = Math.max(this.peakBalls, this.ballCount);
                        sfx.playPickup();
                        this.renderer.spawnFloatingText(node.x, node.y, '+1 BALL!', '#4ade80', 1.0);
                        this.renderer.spawnShockwave(node.x, node.y, 34, '#4ade80', 3);
                        this.syncHUD();
                    },
                    onTriggerNode: (node, ball) => this.handleTriggerNode(node, ball),
                    onBumper: (x, y) => {
                        sfx.playPickup();
                        this.renderer.spawnShockwave(x, y, 36, '#22c55e', 4);
                    },
                    onFloorHit: (ball) => {
                        if (this.nextLaunchX === null) {
                            this.nextLaunchX = Math.max(BOARD_PAD_X + 18, Math.min(ARENA_W - BOARD_PAD_X - 18, ball.x));
                        }
                        ball.returning = true;
                        ball.returnTargetX = this.nextLaunchX;
                    }
                });
            }

            if (this.ballsToLaunch === 0 && this.engine.balls.length === 0) {
                this.finishVolley();
            } else {
                this.el.volleyStatus.textContent = `💥 VOLLEY LIVE (${this.engine.balls.length + this.ballsToLaunch} balls • ${this.turnCombo} hits)`;
            }
        }
    }

    addScore(pts) {
        this.score += pts;
        if (this.score > (this.bestScores[this.mode] || 0)) {
            this.bestScores[this.mode] = this.score;
            if (!this.newRecordHit && this.score > 150) {
                this.newRecordHit = true;
                this.pushFeed('🏆 NEW HIGH SCORE RECORD!', true);
            }
            this.saveStorage();
        }
        this.el.scoreValue.textContent = this.score.toLocaleString();
        this.el.bestScoreValue.textContent = (this.bestScores[this.mode] || 0).toLocaleString();
    }

    triggerGameOver() {
        this.phase = 'gameover';
        sfx.playGameOver();
        this.renderer.addShake(14);

        this.el.finalWaveVal.textContent = this.wave;
        this.el.finalScoreVal.textContent = this.score.toLocaleString();
        this.el.finalBallsVal.textContent = `×${this.peakBalls}`;
        this.el.finalComboVal.textContent = `${this.maxComboRun} hits`;
        this.el.newRecordBanner.classList.toggle('hidden', !this.newRecordHit);
        this.el.goEmoji.textContent = this.newRecordHit ? '🏆' : '💥';
        this.el.goSubtitle.textContent = `Smashed ${this.bricksBroken} bricks & ${this.bossesSlain} bosses!`;
        this.el.gameOverOverlay.classList.remove('hidden');
        this.el.dangerPill.classList.add('hidden');
        this.el.recallBtn.classList.add('hidden');
    }

    // =========================================================================
    // UI SYNC, THEMES & 9:16 SHORTS LAYOUT
    // =========================================================================
    syncHUD() {
        this.el.waveValue.textContent = this.wave;
        this.el.scoreValue.textContent = this.score.toLocaleString();
        this.el.bestScoreValue.textContent = (this.bestScores[this.mode] || 0).toLocaleString();
        this.el.volleyBallsValue.textContent = `×${this.getEffectiveVolleyCount()}`;

        const perkInterval = this.mode === 'bossrush' ? 3 : 4;
        const nextPerkWave = Math.ceil((this.wave + 1) / perkInterval) * perkInterval;
        this.el.nextPerkPill.textContent = `Perk @ W${nextPerkWave}`;
        this.el.buildBallsVal.textContent = this.ballCount;
        this.el.buildDmgVal.textContent = (this.perks.baseDamage || 1) * (this.plasmaActive ? 2 : 1);
        this.el.buildCritVal.textContent = `${Math.min(80, (this.perks.crit || 0) * 20)}%`;

        if (this.perkStackList.length === 0) {
            this.el.activePerkChips.innerHTML = `<span class="perk-empty">Reach Wave ${perkInterval} or smash a Boss to pick Roguelike Perks!</span>`;
        } else {
            this.el.activePerkChips.innerHTML = this.perkStackList
                .map((p) => `<span class="perk-chip">${p.icon} ${p.name}${p.count > 1 ? ` <b>×${p.count}</b>` : ''}</span>`)
                .join('');
        }

        // Power counters
        this.el.nukeCount.textContent = this.powers.nuke;
        this.el.doubleCount.textContent = this.powers.doubleVolley;
        this.el.plasmaCount.textContent = this.powers.plasma;
        this.el.sqNuke.textContent = this.powers.nuke;
        this.el.sqDouble.textContent = this.powers.doubleVolley;
        this.el.sqPlasma.textContent = this.powers.plasma;

        this.el.powerNukeBtn.disabled = this.powers.nuke <= 0;
        this.el.powerDoubleBtn.disabled = this.powers.doubleVolley <= 0 || this.phase !== 'aiming' || this.doubleVolleyActive;
        this.el.powerPlasmaBtn.disabled = this.powers.plasma <= 0 || this.plasmaActive;
        this.el.powerDoubleBtn.classList.toggle('active-buff', this.doubleVolleyActive);
        this.el.powerPlasmaBtn.classList.toggle('active-buff', this.plasmaActive);

        // Telemetry
        this.el.bestWavePill.textContent = `Best W${this.bestWaves[this.mode] || 1}`;
        this.el.statBroken.textContent = this.bricksBroken.toLocaleString();
        this.el.statBosses.textContent = this.bossesSlain;
        this.el.statBestCombo.textContent = `${this.maxComboRun}`;
        this.el.statPerks.textContent = this.perkStackList.reduce((a, p) => a + p.count, 0);

        // Danger indicator
        const inDanger = this.engine.hasDangerRow() && this.phase !== 'gameover';
        this.el.dangerPill.classList.toggle('hidden', !inDanger);
        this.el.canvasFrame.classList.toggle('danger-glow', inDanger);
    }

    cycleTheme() {
        const idx = THEME_ORDER.indexOf(this.themeId);
        this.applyTheme(THEME_ORDER[(idx + 1) % THEME_ORDER.length], true);
        sfx.playPickup();
    }

    applyTheme(id, persist = true) {
        this.themeId = THEMES[id] ? id : 'cyber';
        const t = THEMES[this.themeId];
        document.body.dataset.theme = this.themeId;
        this.el.brandBadge.textContent = t.icon;
        this.el.themeTagline.textContent = t.tagline;
        this.el.themeBtnIcon.textContent = t.icon;
        this.el.themeBtnName.textContent = t.name.split(' ')[0];
        if (persist) this.saveStorage();
    }

    applyLayout(layout, persist = true) {
        this.layout = layout === 'shorts' ? 'shorts' : 'studio';
        document.body.dataset.layout = this.layout;
        this.el.shortsToggleBtn.classList.toggle('active', this.layout === 'shorts');
        this.el.shortsBtnLabel.textContent = this.layout === 'shorts' ? '16:9 Studio' : '9:16 Shorts';
        setTimeout(() => this.renderer.resize(), 40);
        if (persist) this.saveStorage();
    }

    toggleMute() {
        this.muted = !this.muted;
        sfx.setMuted(this.muted);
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

    clearFeed() {
        this.el.highlightFeed.innerHTML = '';
    }

    pushFeed(msg, epic = false) {
        const li = document.createElement('li');
        li.className = epic ? 'feed-item epic' : 'feed-item';
        li.textContent = msg;
        this.el.highlightFeed.prepend(li);
        while (this.el.highlightFeed.children.length > 8) this.el.highlightFeed.lastChild.remove();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.neonBallBlitz = new NeonBallBlitzGame();
});
