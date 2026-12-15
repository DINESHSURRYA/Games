// Chat Chaos TNT Tower — Voxel Grid, Falling Hazards, Chain-Reaction Explosions & Auto-Builder Hero Engine

const WORLD_W = 480;
const WORLD_H = 620;
const GRID_COLS = 15;
const GRID_ROWS = 18;
const TILE = 28;
const GRID_W = GRID_COLS * TILE; // 420
const GRID_LEFT = (WORLD_W - GRID_W) / 2; // 30
const GRID_RIGHT = GRID_LEFT + GRID_W; // 450
const FLOOR_Y = 588;
const GRID_TOP = FLOOR_Y - GRID_ROWS * TILE; // 84
const CORE_COL = 7;
const CORE_ROW = 16;

class TNTTowerEngine {
    constructor() {
        this.mode = 'endless'; // 'endless' | 'defense' | 'demolition'
        this.grid = [];
        this.blueprint = [];
        this.hazards = [];
        this.chainQueue = [];
        this.debris = [];
        this.particles = [];
        this.explosions = [];
        this.floatingTexts = [];

        this.nextId = 1;
        this.time = 0;
        this.shake = 0;
        this.flashAlpha = 0;
        this.flashColor = '#ffffff';

        // Core & Tower Telemetry
        this.coreHp = 100;
        this.coreMaxHp = 100;
        this.coreHitFlash = 0;
        this.initialBlockCount = 1;
        this.currentBlockCount = 0;
        this.demolitionRound = 1;

        // Modifiers / Active Hero Powers
        this.shieldTimer = 0;
        this.freezeTimer = 0;
        this.rebuildWaveTimer = 0;

        // Chain Reaction Combo
        this.chainCount = 0;
        this.chainTimer = 0;
        this.maxChainRun = 0;

        // Auto-Builder Hero
        this.hero = this._createHero();

        // Callbacks wired by game.js
        this.callbacks = {};
    }

    _createHero() {
        return {
            x: this.colToX(CORE_COL),
            y: this.rowToY(10) - TILE * 0.5,
            vx: 0,
            vy: 0,
            facing: 1,
            onGround: false,
            walkPhase: 0,
            swingTimer: 0,
            actionCooldown: 0.35,
            targetCell: null,
            emote: '',
            emoteTimer: 0
        };
    }

    colToX(c) { return GRID_LEFT + (c + 0.5) * TILE; }
    rowToY(r) { return GRID_TOP + (r + 0.5) * TILE; }
    xToCol(x) { return Math.floor((x - GRID_LEFT) / TILE); }
    yToRow(y) { return Math.floor((y - GRID_TOP) / TILE); }

    inBounds(c, r) {
        return c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS;
    }

    reset(mode = 'endless', callbacks = {}) {
        this.mode = mode;
        this.callbacks = callbacks || {};
        this.hazards = [];
        this.chainQueue = [];
        this.debris = [];
        this.particles = [];
        this.explosions = [];
        this.floatingTexts = [];
        this.time = 0;
        this.shake = 0;
        this.flashAlpha = 0;
        this.coreHp = 100;
        this.coreMaxHp = 100;
        this.coreHitFlash = 0;
        this.shieldTimer = 0;
        this.freezeTimer = 0;
        this.rebuildWaveTimer = 0;
        this.chainCount = 0;
        this.chainTimer = 0;
        this.maxChainRun = 0;
        this.demolitionRound = 1;

        this.buildTowerForMode(mode);
        this.hero = this._createHero();
        this._placeHeroOnSurface();
    }

    _makeEmptyGrid() {
        const g = [];
        for (let r = 0; r < GRID_ROWS; r++) {
            g.push(new Array(GRID_COLS).fill(null));
        }
        return g;
    }

    _createBlock(type) {
        const spec = BLOCK_CATALOG[type] || BLOCK_CATALOG.stone;
        return {
            type,
            hp: spec.hp,
            maxHp: spec.hp,
            hitFlash: 0,
            popScale: 1
        };
    }

    buildTowerForMode(mode) {
        this.grid = this._makeEmptyGrid();
        this.blueprint = this._makeEmptyGrid();

        const setCell = (c, r, type) => {
            if (!this.inBounds(c, r)) return;
            this.blueprint[r][c] = type;
            this.grid[r][c] = this._createBlock(type);
        };

        if (mode === 'demolition') {
            this._buildDemolitionFortress(setCell, this.demolitionRound);
        } else {
            this._buildDefenseTower(setCell, mode === 'defense');
        }

        this.initialBlockCount = this.countBlocks();
        this.currentBlockCount = this.initialBlockCount;
    }

    _buildDefenseTower(setCell, extraFortified = false) {
        // Row 17: Wide reinforced base foundation (cols 2..12)
        for (let c = 2; c <= 12; c++) {
            const type = (c === 6 || c === 7 || c === 8) ? 'obsidian' : (c === 2 || c === 12 ? 'stone' : 'brick');
            setCell(c, 17, type);
        }

        // Row 16: Diamond Core chamber
        for (let c = 2; c <= 12; c++) {
            if (c === CORE_COL) setCell(c, 16, 'core');
            else if (c === 6 || c === 8) setCell(c, 16, extraFortified ? 'obsidian' : 'diamond');
            else if (c === 5 || c === 9) setCell(c, 16, 'brick');
            else if (c === 3 || c === 11) setCell(c, 16, 'gold');
            else setCell(c, 16, 'stone');
        }

        // Row 15: Vault roof
        for (let c = 2; c <= 12; c++) {
            if (c === 7) setCell(c, 15, 'diamond');
            else if (c === 6 || c === 8) setCell(c, 15, 'gold');
            else if (c === 2 || c === 12) setCell(c, 15, 'grass');
            else if (c === 4 || c === 10) setCell(c, 15, 'brick');
            else setCell(c, 15, 'stone');
        }

        // Row 14: Lower bastion walls
        for (let c = 3; c <= 11; c++) {
            if (c === 7) setCell(c, 14, 'brick');
            else if (c === 4 || c === 10) setCell(c, 14, 'gold');
            else if (c === 3 || c === 11) setCell(c, 14, 'stone');
            else setCell(c, 14, 'brick');
        }

        // Row 13: Mid fortress with embedded flank TNT traps
        for (let c = 3; c <= 11; c++) {
            if (c === 3 || c === 11) setCell(c, 13, 'grass');
            else if (c === 5 || c === 9) setCell(c, 13, 'tnt');
            else if (c === 7) setCell(c, 13, 'diamond');
            else setCell(c, 13, 'brick');
        }

        // Row 12: Mid terrace
        for (let c = 4; c <= 10; c++) {
            if (c === 6 || c === 8) setCell(c, 12, 'gold');
            else if (c === 4 || c === 10) setCell(c, 12, 'stone');
            else setCell(c, 12, 'brick');
        }

        // Row 11: Upper keep
        for (let c = 4; c <= 10; c++) {
            if (c === 4 || c === 10) setCell(c, 11, 'grass');
            else if (c === 7) setCell(c, 11, 'gold');
            else setCell(c, 11, 'stone');
        }

        // Row 10: Spire neck
        for (let c = 5; c <= 9; c++) {
            if (c === 5 || c === 9) setCell(c, 10, 'brick');
            else if (c === 7) setCell(c, 10, 'tnt');
            else setCell(c, 10, 'stone');
        }

        // Row 9: Crown battlements
        for (let c = 5; c <= 9; c++) {
            if (c === 5 || c === 7 || c === 9) setCell(c, 9, 'grass');
            else setCell(c, 9, 'gold');
        }

        // Row 8: Crenelation tips
        setCell(5, 8, 'stone');
        setCell(7, 8, 'diamond');
        setCell(9, 8, 'stone');
    }

    _buildDemolitionFortress(setCell, roundNum) {
        const variant = (roundNum - 1) % 3;

        if (variant === 0) {
            // Variant 0: Grand 130+ Block TNT Citadel!
            for (let r = 7; r <= 17; r++) {
                const inset = r <= 8 ? 2 : 1;
                for (let c = inset; c <= GRID_COLS - 1 - inset; c++) {
                    if (r === 7 && c % 2 === 0) continue; // battlements
                    let type = 'brick';
                    if (r === 17) type = (c === 1 || c === 13) ? 'obsidian' : 'stone';
                    else if (r === 16 && c === CORE_COL) type = 'tnt';
                    else if ((r === 15 || r === 12 || r === 9) && (c === 3 || c === 7 || c === 11)) type = 'tnt';
                    else if ((r === 14 || r === 11) && (c === 5 || c === 9)) type = 'tnt';
                    else if (r === 13 && (c === 2 || c === 7 || c === 12)) type = 'tnt';
                    else if ((r === 16 || r === 10) && (c === 4 || c === 10)) type = 'gold';
                    else if (r === 14 && c === 7) type = 'diamond';
                    else if (r === 8) type = 'grass';
                    else if ((c === 1 || c === 13) && r % 2 === 0) type = 'stone';
                    else if (r === 10 && (c === 6 || c === 8)) type = 'gold';
                    setCell(c, r, type);
                }
            }
        } else if (variant === 1) {
            // Variant 1: Twin Powder-Keg Towers + Skybridge (~124 blocks)
            for (let r = 6; r <= 17; r++) {
                for (let c = 1; c <= 13; c++) {
                    const isLeft = c >= 1 && c <= 5;
                    const isRight = c >= 9 && c <= 13;
                    const isBridge = (r >= 10 && r <= 12) || r >= 15;
                    if (!isLeft && !isRight && !isBridge) continue;
                    if (r === 6 && (c === 2 || c === 4 || c === 10 || c === 12)) continue;

                    let type = 'stone';
                    if (r === 17) type = 'obsidian';
                    else if ((c === 3 || c === 11) && (r === 8 || r === 11 || r === 14 || r === 16)) type = 'tnt';
                    else if (c === 7 && (r === 11 || r === 16)) type = 'tnt';
                    else if ((c === 6 || c === 8) && r === 11) type = 'gold';
                    else if (r === 7 && (isLeft || isRight)) type = 'grass';
                    else if ((c === 2 || c === 4 || c === 10 || c === 12) && r % 2 === 0) type = 'brick';
                    else if (c === 7 && r === 15) type = 'diamond';
                    setCell(c, r, type);
                }
            }
        } else {
            // Variant 2: Golden Pyramid Powder Vault + Twin Side Pillars (~128 blocks)
            for (let r = 6; r <= 17; r++) {
                const span = Math.min(6, Math.floor((r - 5) * 0.65) + 1);
                for (let c = CORE_COL - span; c <= CORE_COL + span; c++) {
                    let type = 'brick';
                    if (r === 17) type = 'stone';
                    else if (c === CORE_COL - span || c === CORE_COL + span) type = 'gold';
                    else if ((r + c) % 4 === 0 && r >= 8 && r <= 16) type = 'tnt';
                    else if (r === 13 && (c === 6 || c === 7 || c === 8)) type = 'diamond';
                    else if (r === 6) type = 'diamond';
                    else if (r % 3 === 0) type = 'stone';
                    setCell(c, r, type);
                }
            }
            for (let r = 9; r <= 13; r++) {
                setCell(1, r, r === 9 ? 'tnt' : 'stone');
                setCell(13, r, r === 9 ? 'tnt' : 'stone');
            }
            setCell(2, 12, 'tnt');
            setCell(12, 12, 'tnt');
        }
    }

    nextDemolitionCastle() {
        this.demolitionRound++;
        this.hazards = [];
        this.chainQueue = [];
        this.buildTowerForMode('demolition');
        this._placeHeroOnSurface();
        this.spawnFloatingText(WORLD_W / 2, 165, `🏰 FORTRESS #${this.demolitionRound} READY!`, '#fde047', 1.25);
    }

    countBlocks() {
        let n = 0;
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
                if (this.grid[r][c]) n++;
            }
        }
        return n;
    }

    getDemolitionPercent() {
        if (this.initialBlockCount <= 0) return 0;
        const destroyed = Math.max(0, this.initialBlockCount - this.currentBlockCount);
        return Math.min(100, Math.round((destroyed / this.initialBlockCount) * 100));
    }

    getTowerIntegrityPercent() {
        if (this.initialBlockCount <= 0) return 100;
        return Math.min(100, Math.round((this.currentBlockCount / this.initialBlockCount) * 100));
    }

    _placeHeroOnSurface() {
        const col = Math.max(2, Math.min(GRID_COLS - 3, this.xToCol(this.hero.x)));
        const topRow = this.getColumnTopRow(col);
        this.hero.y = (topRow === -1 ? FLOOR_Y : GRID_TOP + topRow * TILE) - 18;
        this.hero.vy = 0;
        this.hero.onGround = true;
    }

    getColumnTopRow(col) {
        if (col < 0 || col >= GRID_COLS) return -1;
        for (let r = 0; r < GRID_ROWS; r++) {
            if (this.grid[r][col]) return r;
        }
        return -1;
    }

    addShake(amount) {
        this.shake = Math.min(20, Math.max(this.shake, amount));
    }

    addFlash(color = '#ffffff', alpha = 0.25) {
        this.flashColor = color;
        this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    spawnFloatingText(x, y, text, color = '#fde047', scale = 1.0) {
        this.floatingTexts.push({
            x, y, text, color, scale,
            vy: -44,
            life: 1.25,
            maxLife: 1.25
        });
        if (this.floatingTexts.length > 36) this.floatingTexts.shift();
    }

    // =========================================================================
    // SPAWN FALLING HAZARDS (Viewer Chat Commands & Player Clicks)
    // =========================================================================
    spawnHazard(type, x, opts = {}) {
        const viewer = opts.viewer || pickRandomViewer();
        const clampedX = Math.max(GRID_LEFT + 18, Math.min(GRID_RIGHT - 18, x));
        const y = opts.y !== undefined ? opts.y : (22 + Math.random() * 18);

        let h = {
            id: this.nextId++,
            type,
            x: clampedX,
            y,
            vx: opts.vx !== undefined ? opts.vx : (Math.random() - 0.5) * 34,
            vy: opts.vy !== undefined ? opts.vy : 45,
            r: 13,
            rot: (Math.random() - 0.5) * 0.2,
            vrot: (Math.random() - 0.5) * 2.2,
            fuse: 1.5,
            maxFuse: 1.5,
            ignited: false,
            bounces: 0,
            pierce: 0,
            hops: 0,
            hopTimer: 0.45,
            trailTimer: 0,
            viewerName: viewer.name,
            viewerColor: viewer.color,
            exploded: false
        };

        if (type === 'tnt') {
            h.r = 13.5;
            h.fuse = 1.55;
            h.maxFuse = 1.55;
            soundFX.playFuseHiss(0.22);
        } else if (type === 'nuke') {
            h.r = 20;
            h.vy = 60;
            h.vx = (Math.random() - 0.5) * 16;
            h.fuse = 1.85;
            h.maxFuse = 1.85;
            soundFX.playFuseHiss(0.35);
        } else if (type === 'anvil') {
            h.r = 14;
            h.vx = 0;
            h.vy = 180;
            h.vrot = 0;
            h.rot = 0;
            h.pierce = 3;
        } else if (type === 'meteor') {
            h.r = 15;
            const fromLeft = clampedX < WORLD_W / 2;
            h.x = fromLeft ? Math.max(20, clampedX - 95) : Math.min(WORLD_W - 20, clampedX + 95);
            h.y = 14;
            h.vx = fromLeft ? (135 + Math.random() * 55) : -(135 + Math.random() * 55);
            h.vy = 290 + Math.random() * 65;
            soundFX.playFuseHiss(0.25);
        } else if (type === 'creeper') {
            h.r = 13;
            h.vy = 65;
            h.fuse = 2.6;
            h.maxFuse = 2.6;
            h.rot = 0;
            h.vrot = 0;
        }

        this.hazards.push(h);
        if (this.hazards.length > 48) {
            this.hazards.shift();
        }
        return h;
    }

    spawnChaosCommand(cmdType, viewer) {
        const v = viewer || pickRandomViewer();
        if (cmdType === 'tnt') {
            for (let i = 0; i < 5; i++) {
                const tx = GRID_LEFT + 44 + (i / 4) * (GRID_W - 88) + (Math.random() - 0.5) * 34;
                this.spawnHazard('tnt', tx, { y: 12 - i * 20, viewer: v });
            }
        } else if (cmdType === 'nuke') {
            const tx = WORLD_W / 2 + (Math.random() - 0.5) * 140;
            this.spawnHazard('nuke', tx, { y: 12, viewer: v });
        } else if (cmdType === 'anvil') {
            for (let i = 0; i < 4; i++) {
                const tx = GRID_LEFT + 55 + Math.random() * (GRID_W - 110);
                this.spawnHazard('anvil', tx, { y: 8 - i * 32, viewer: v });
            }
        } else if (cmdType === 'meteor') {
            for (let i = 0; i < 3; i++) {
                const tx = GRID_LEFT + 70 + Math.random() * (GRID_W - 140);
                this.spawnHazard('meteor', tx, { y: 8 - i * 26, viewer: v });
            }
        } else if (cmdType === 'creeper') {
            for (let i = 0; i < 3; i++) {
                const tx = GRID_LEFT + 60 + i * 145 + (Math.random() - 0.5) * 30;
                this.spawnHazard('creeper', tx, { y: 16 - i * 22, viewer: v });
            }
        } else if (cmdType === 'rebuild') {
            const restored = this.restoreBlocks(10, true);
            if (restored > 0) {
                this.spawnFloatingText(WORLD_W / 2, 175, `🛠️ ${v.name}: +${restored} BLOCKS!`, '#38bdf8', 1.05);
            }
        }
    }

    // =========================================================================
    // HERO TACTICAL POWERS [Q / W / E]
    // =========================================================================
    triggerHeroPower(power) {
        if (power === 'rebuild') {
            soundFX.playHeroPower('rebuild');
            this.rebuildWaveTimer = 0.85;
            if (this.mode === 'demolition') {
                // Convert up to 8 fortress blocks into live TNT & ignite 2!
                const candidates = [];
                for (let r = 0; r < GRID_ROWS; r++) {
                    for (let c = 0; c < GRID_COLS; c++) {
                        const b = this.grid[r][c];
                        if (b && b.type !== 'tnt' && b.type !== 'obsidian') candidates.push({ c, r });
                    }
                }
                let converted = 0;
                for (let i = 0; i < 8 && candidates.length > 0; i++) {
                    const idx = Math.floor(Math.random() * candidates.length);
                    const cell = candidates.splice(idx, 1)[0];
                    this.grid[cell.r][cell.c] = this._createBlock('tnt');
                    this._spawnBuildSparkles(this.colToX(cell.c), this.rowToY(cell.r), '#ef4444');
                    converted++;
                    if (i < 2) {
                        this.chainQueue.push({
                            c: cell.c, r: cell.r,
                            delay: 0.25 + i * 0.14,
                            chainDepth: 1,
                            viewerName: 'TNT OVERCHARGE'
                        });
                    }
                }
                this.spawnFloatingText(WORLD_W / 2, 190, `🧨 TNT OVERCHARGE! (+${converted} TNT)`, '#facc15', 1.25);
                return converted;
            } else {
                const restored = this.restoreBlocks(28, true);
                this.coreHp = Math.min(this.coreMaxHp, this.coreHp + 18);
                this.addFlash('#34d399', 0.22);
                this.spawnFloatingText(WORLD_W / 2, 190, `🛠️ MEGA REBUILD! +${restored} BLOCKS`, '#34d399', 1.26);
                return restored;
            }
        }

        if (power === 'shield') {
            soundFX.playHeroPower('shield');
            this.shieldTimer = 8.0;
            this.addFlash('#a855f7', 0.22);
            // Reinforce immediate Core ring with Obsidian if empty (in endless/defense)
            if (this.mode !== 'demolition') {
                const domeOffsets = [[-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1]];
                for (const [dc, dr] of domeOffsets) {
                    const c = CORE_COL + dc;
                    const r = CORE_ROW + dr;
                    if (this.inBounds(c, r) && (!this.grid[r][c] || this.grid[r][c].type !== 'obsidian')) {
                        this.grid[r][c] = this._createBlock('obsidian');
                        this._spawnBuildSparkles(this.colToX(c), this.rowToY(r), '#c084fc');
                    }
                }
                this.currentBlockCount = this.countBlocks();
            }
            this.spawnFloatingText(WORLD_W / 2, 190, '🛡️ OBSIDIAN DOME SHIELD (8s)!', '#c084fc', 1.24);
            return 1;
        }

        if (power === 'freeze') {
            soundFX.playHeroPower('freeze');
            this.freezeTimer = 5.0;
            this.addFlash('#38bdf8', 0.24);
            this.spawnFloatingText(WORLD_W / 2, 190, '❄️ HAZARDS FROZEN (5s)!', '#7dd3fc', 1.24);
            return 1;
        }
        return 0;
    }

    restoreBlocks(limit = 20, healDamaged = true) {
        const missing = [];
        for (let r = GRID_ROWS - 1; r >= 0; r--) {
            for (let c = 0; c < GRID_COLS; c++) {
                const bp = this.blueprint[r][c];
                if (!bp || bp === 'core') continue;
                const cur = this.grid[r][c];
                if (!cur) {
                    const distCore = Math.hypot(c - CORE_COL, r - CORE_ROW);
                    missing.push({ c, r, bp, priority: distCore, isNew: true });
                } else if (healDamaged && cur.hp < cur.maxHp) {
                    const distCore = Math.hypot(c - CORE_COL, r - CORE_ROW);
                    missing.push({ c, r, bp, priority: distCore + 20, isNew: false });
                }
            }
        }
        missing.sort((a, b) => a.priority - b.priority);
        let count = 0;
        for (const item of missing) {
            if (count >= limit) break;
            if (item.isNew) {
                this.grid[item.r][item.c] = this._createBlock(item.bp);
                this.grid[item.r][item.c].popScale = 0.25;
            } else {
                this.grid[item.r][item.c].hp = this.grid[item.r][item.c].maxHp;
            }
            this._spawnBuildSparkles(this.colToX(item.c), this.rowToY(item.r), '#4ade80');
            count++;
        }
        this.currentBlockCount = this.countBlocks();
        return count;
    }

    // =========================================================================
    // EXPLOSIONS & CHAIN REACTIONS
    // =========================================================================
    detonate(x, y, radiusTiles, damage, opts = {}) {
        const radiusPx = radiusTiles * TILE;
        const isNuke = Boolean(opts.isNuke);
        const chainDepth = opts.chainDepth || 0;
        const viewerName = opts.viewerName || '';
        const color = opts.color || (isNuke ? '#a3e635' : '#f97316');

        // Update chain combo
        if (this.chainTimer > 0) this.chainCount++;
        else this.chainCount = 1;
        this.chainTimer = 1.35;
        this.maxChainRun = Math.max(this.maxChainRun, this.chainCount);

        soundFX.playExplosion(isNuke ? 1.9 : (0.95 + Math.min(0.6, chainDepth * 0.12)), chainDepth);
        this.addShake(isNuke ? 18 : Math.min(14, 6.5 + radiusTiles * 1.6));
        if (isNuke) this.addFlash('#fef08a', 0.42);
        else if (chainDepth >= 3) this.addFlash('#fb923c', 0.18);

        // Visual explosion ring + mushroom cloud
        this.explosions.push({
            x, y,
            maxR: radiusPx * (isNuke ? 1.3 : 1.15),
            life: isNuke ? 0.85 : 0.48,
            maxLife: isNuke ? 0.85 : 0.48,
            color,
            isNuke
        });

        // Fiery sparks & smoke
        const sparkCount = isNuke ? 46 : 20;
        for (let i = 0; i < sparkCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (isNuke ? 110 : 75) + Math.random() * (isNuke ? 310 : 195);
            const isSmoke = i > sparkCount * 0.62;
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - (isNuke ? 85 : 35),
                size: isSmoke ? (6 + Math.random() * 8) : (3 + Math.random() * 4.5),
                color: isSmoke
                    ? (isNuke ? '#84cc16' : '#64748b')
                    : (Math.random() < 0.45 ? '#fef08a' : (isNuke ? '#a3e635' : '#f97316')),
                life: (isSmoke ? 0.72 : 0.45) + Math.random() * 0.25,
                maxLife: 0.85,
                gravity: isSmoke ? -45 : 240
            });
        }
        if (this.particles.length > 320) this.particles.splice(0, this.particles.length - 320);

        // Apply blast damage to grid blocks
        let blocksDestroyed = 0;
        let pointsEarned = 0;
        let coreDamaged = false;

        const minC = Math.max(0, this.xToCol(x - radiusPx));
        const maxC = Math.min(GRID_COLS - 1, this.xToCol(x + radiusPx));
        const minR = Math.max(0, this.yToRow(y - radiusPx));
        const maxR = Math.min(GRID_ROWS - 1, this.yToRow(y + radiusPx));

        for (let r = minR; r <= maxR; r++) {
            for (let c = minC; c <= maxC; c++) {
                const block = this.grid[r][c];
                if (!block) continue;
                const bx = this.colToX(c);
                const by = this.rowToY(r);
                const dist = Math.hypot(bx - x, by - y);
                if (dist > radiusPx) continue;

                const falloff = Math.max(0.28, 1 - dist / (radiusPx * 1.12));
                let dmg = damage * falloff;

                if (block.type === 'core') {
                    if (this.shieldTimer > 0) {
                        dmg *= 0.1;
                        this._spawnBuildSparkles(bx, by, '#c084fc');
                    }
                    const coreDmg = Math.max(1, Math.round(dmg * 3.4));
                    this.coreHp = Math.max(0, this.coreHp - coreDmg);
                    this.coreHitFlash = 0.45;
                    coreDamaged = true;
                    continue;
                }

                if (block.type === 'obsidian' && !isNuke) {
                    dmg *= 0.48;
                }

                block.hp -= dmg;
                block.hitFlash = 0.22;

                if (block.hp <= 0) {
                    const spec = BLOCK_CATALOG[block.type] || BLOCK_CATALOG.stone;
                    this.grid[r][c] = null;
                    blocksDestroyed++;
                    pointsEarned += spec.points;
                    this._spawnDebrisForBlock(bx, by, block.type, x, y, isNuke ? 1.55 : 1.0);

                    // Chain reaction if embedded TNT!
                    if (block.type === 'tnt') {
                        this.chainQueue.push({
                            c, r,
                            delay: 0.08 + Math.random() * 0.085,
                            chainDepth: chainDepth + 1,
                            viewerName: viewerName || 'CHAIN TNT'
                        });
                    }
                }
            }
        }

        // Knockback & ignite nearby active hazards!
        for (const h of this.hazards) {
            if (h.exploded) continue;
            const d = Math.hypot(h.x - x, h.y - y);
            if (d > 4 && d < radiusPx * 1.35) {
                const push = (1 - d / (radiusPx * 1.35)) * (isNuke ? 380 : 220);
                h.vx += ((h.x - x) / d) * push;
                h.vy += ((h.y - y) / d) * push - 90;
                if (h.type === 'tnt' || h.type === 'creeper') {
                    h.ignited = true;
                    h.fuse = Math.min(h.fuse, 0.26);
                }
            }
        }

        // Knock Hero safely with a playful hop
        const hd = Math.hypot(this.hero.x - x, this.hero.y - y);
        if (hd < radiusPx * 1.15 && hd > 1) {
            this.hero.vx += ((this.hero.x - x) / hd) * 140;
            this.hero.vy = Math.min(this.hero.vy, -170);
            this.hero.onGround = false;
        }

        this.currentBlockCount = this.countBlocks();

        if (coreDamaged) {
            soundFX.playCoreHit();
            this.spawnFloatingText(this.colToX(CORE_COL), this.rowToY(CORE_ROW) - 22, '⚠️ CORE HIT!', '#ef4444', 1.15);
        }

        if (isNuke) {
            this.spawnFloatingText(x, Math.max(70, y - 34), `☢️ ${viewerName || 'MEGA NUKE'}!`, '#a3e635', 1.32);
        } else if (this.chainCount >= 3) {
            this.spawnFloatingText(x, Math.max(66, y - 24), `🔥 ${this.chainCount}x CHAIN BOOM!`, '#fde047', 1.16);
        } else if (viewerName && blocksDestroyed > 0) {
            this.spawnFloatingText(x, Math.max(66, y - 20), `💥 ${viewerName} (+${blocksDestroyed})`, '#fb923c', 0.94);
        }

        if (this.callbacks.onExplosion) {
            this.callbacks.onExplosion({
                blocksDestroyed,
                pointsEarned,
                isNuke,
                chainCount: this.chainCount,
                viewerName,
                coreHp: this.coreHp
            });
        }
    }

    _spawnDebrisForBlock(bx, by, type, blastX, blastY, forceMult = 1) {
        const spec = BLOCK_CATALOG[type] || BLOCK_CATALOG.stone;
        const pieces = 3;
        const dx = bx - blastX;
        const dy = by - blastY;
        const dist = Math.max(10, Math.hypot(dx, dy));
        for (let i = 0; i < pieces; i++) {
            const speed = (105 + Math.random() * 175) * forceMult;
            this.debris.push({
                x: bx + (Math.random() - 0.5) * 14,
                y: by + (Math.random() - 0.5) * 14,
                vx: (dx / dist) * speed + (Math.random() - 0.5) * 130,
                vy: (dy / dist) * speed - 110 - Math.random() * 120,
                size: 7 + Math.random() * 5,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 13,
                color: spec.color,
                light: spec.light,
                dark: spec.dark,
                life: 1.05 + Math.random() * 0.55,
                maxLife: 1.6
            });
        }
        if (this.debris.length > 220) {
            this.debris.splice(0, this.debris.length - 220);
        }
    }

    _spawnBuildSparkles(x, y, color = '#4ade80') {
        for (let i = 0; i < 6; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 35 + Math.random() * 65;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s - 28,
                size: 3 + Math.random() * 2.5,
                color,
                life: 0.42,
                maxLife: 0.42,
                gravity: 60
            });
        }
    }

    // =========================================================================
    // SIMULATION STEP
    // =========================================================================
    step(dt) {
        this.time += dt;
        if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);
        if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.45);
        if (this.coreHitFlash > 0) this.coreHitFlash = Math.max(0, this.coreHitFlash - dt);
        if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
        if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
        if (this.rebuildWaveTimer > 0) this.rebuildWaveTimer = Math.max(0, this.rebuildWaveTimer - dt);

        if (this.chainTimer > 0) {
            this.chainTimer -= dt;
            if (this.chainTimer <= 0) this.chainCount = 0;
        }

        // Smooth block pop-in & flash decay
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
                const b = this.grid[r][c];
                if (!b) continue;
                if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
                if (b.popScale < 1) b.popScale = Math.min(1, b.popScale + dt * 5.2);
            }
        }

        // Process staggered TNT chain-reaction queue
        for (let i = this.chainQueue.length - 1; i >= 0; i--) {
            const q = this.chainQueue[i];
            if (this.freezeTimer <= 0) q.delay -= dt;
            if (q.delay <= 0) {
                this.chainQueue.splice(i, 1);
                if (this.inBounds(q.c, q.r) && this.grid[q.r][q.c] && this.grid[q.r][q.c].type === 'tnt') {
                    this.grid[q.r][q.c] = null;
                }
                this.detonate(this.colToX(q.c), this.rowToY(q.r), 2.75, 4.8, {
                    chainDepth: q.chainDepth,
                    viewerName: q.viewerName,
                    color: '#ef4444'
                });
            }
        }

        // Update Hazards (frozen when freezeTimer > 0!)
        if (this.freezeTimer <= 0) {
            this._stepHazards(dt);
        }

        // Update Auto-Builder Hero (Hero moves 1.5x faster during Freeze!)
        this._stepHero(dt * (this.freezeTimer > 0 ? 1.5 : 1.0));

        // Update Tumbling Debris Cubes
        for (let i = this.debris.length - 1; i >= 0; i--) {
            const d = this.debris[i];
            d.vy += 680 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.rot += d.vrot * dt;
            if (d.y + d.size * 0.5 > FLOOR_Y) {
                d.y = FLOOR_Y - d.size * 0.5;
                d.vy = -Math.abs(d.vy) * 0.42;
                d.vx *= 0.72;
                d.vrot *= 0.7;
            }
            d.life -= dt;
            if (d.life <= 0) this.debris.splice(i, 1);
        }

        // Update Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        // Update Explosions
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            this.explosions[i].life -= dt;
            if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
        }

        // Update Floating Texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy * dt;
            ft.vy *= 0.96;
            ft.life -= dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    _stepHazards(dt) {
        const coreX = this.colToX(CORE_COL);
        const coreY = this.rowToY(CORE_ROW);

        for (let i = this.hazards.length - 1; i >= 0; i--) {
            const h = this.hazards[i];
            if (h.exploded) {
                this.hazards.splice(i, 1);
                continue;
            }

            // Gravity
            const grav = h.type === 'anvil' ? 1150 : (h.type === 'meteor' ? 160 : 590);
            h.vy = Math.min(h.type === 'anvil' ? 760 : 540, h.vy + grav * dt);
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            h.rot += h.vrot * dt;

            // Keep inside play walls
            if (h.x < GRID_LEFT + h.r) {
                h.x = GRID_LEFT + h.r;
                h.vx = Math.abs(h.vx) * 0.65;
            } else if (h.x > GRID_RIGHT - h.r) {
                h.x = GRID_RIGHT - h.r;
                h.vx = -Math.abs(h.vx) * 0.65;
            }

            // Shield Dome bounce around Core!
            if (this.shieldTimer > 0 && this.mode !== 'demolition') {
                const distCore = Math.hypot(h.x - coreX, h.y - coreY);
                if (distCore < 72 + h.r) {
                    const nx = (h.x - coreX) / Math.max(1, distCore);
                    const ny = (h.y - coreY) / Math.max(1, distCore);
                    h.x = coreX + nx * (74 + h.r);
                    h.y = coreY + ny * (74 + h.r);
                    h.vx = nx * 210;
                    h.vy = Math.min(-180, ny * 210);
                    this._spawnBuildSparkles(h.x, h.y, '#c084fc');
                }
            }

            // Meteor trail
            if (h.type === 'meteor') {
                h.trailTimer -= dt;
                if (h.trailTimer <= 0) {
                    h.trailTimer = 0.025;
                    this.particles.push({
                        x: h.x + (Math.random() - 0.5) * 8,
                        y: h.y + (Math.random() - 0.5) * 8,
                        vx: -h.vx * 0.18 + (Math.random() - 0.5) * 30,
                        vy: -h.vy * 0.18,
                        size: 5 + Math.random() * 4,
                        color: Math.random() < 0.5 ? '#fde047' : '#f97316',
                        life: 0.28,
                        maxLife: 0.28,
                        gravity: -30
                    });
                }
            }

            // Check block collision under/at hazard
            const hitCol = this.xToCol(h.x);
            const hitRow = this.yToRow(h.y + h.r * 0.72);
            const hitBlock = this.inBounds(hitCol, hitRow) ? this.grid[hitRow][hitCol] : null;
            const hitFloor = (h.y + h.r) >= FLOOR_Y;

            if (h.type === 'meteor' && (hitBlock || hitFloor)) {
                h.exploded = true;
                this.detonate(h.x, h.y, 2.7, 5.2, { viewerName: h.viewerName, color: '#f97316' });
                this.hazards.splice(i, 1);
                continue;
            }

            if (h.type === 'anvil') {
                if (hitBlock) {
                    soundFX.playAnvilSlam();
                    this.addShake(8);
                    const bx = this.colToX(hitCol);
                    const by = this.rowToY(hitRow);
                    if (hitBlock.type === 'core') {
                        if (this.shieldTimer <= 0) {
                            this.coreHp = Math.max(0, this.coreHp - 14);
                            this.coreHitFlash = 0.45;
                            soundFX.playCoreHit();
                        }
                        h.pierce = 0;
                    } else if (hitBlock.type === 'tnt') {
                        this.grid[hitRow][hitCol] = null;
                        this.chainQueue.push({ c: hitCol, r: hitRow, delay: 0.04, chainDepth: 1, viewerName: h.viewerName });
                        h.pierce--;
                    } else {
                        hitBlock.hp -= 5;
                        hitBlock.hitFlash = 0.2;
                        if (hitBlock.hp <= 0) {
                            this.grid[hitRow][hitCol] = null;
                            this._spawnDebrisForBlock(bx, by, hitBlock.type, h.x, h.y - 16, 1.1);
                            this.currentBlockCount = this.countBlocks();
                            if (this.callbacks.onAnvilSmash) this.callbacks.onAnvilSmash(hitBlock.type, h.viewerName);
                        }
                        h.pierce--;
                    }
                    this._spawnBuildSparkles(h.x, h.y, '#e2e8f0');
                    if (h.pierce <= 0) {
                        h.exploded = true;
                        this.spawnFloatingText(h.x, h.y - 16, `🔨 ${h.viewerName}`, '#cbd5e1', 0.92);
                        this.hazards.splice(i, 1);
                        continue;
                    }
                } else if (hitFloor) {
                    soundFX.playAnvilSlam();
                    this.addShake(6);
                    this._spawnBuildSparkles(h.x, FLOOR_Y - 4, '#cbd5e1');
                    this.hazards.splice(i, 1);
                    continue;
                }
                continue;
            }

            // Bounce / land behavior for TNT, Nuke, Creeper
            if (hitBlock || hitFloor) {
                const surfaceY = hitBlock ? (GRID_TOP + hitRow * TILE) : FLOOR_Y;
                h.y = surfaceY - h.r;

                if (h.type === 'nuke') {
                    h.ignited = true;
                    h.vy = -Math.abs(h.vy) * 0.24;
                    h.vx *= 0.6;
                    h.vrot *= 0.5;
                    h.fuse = Math.min(h.fuse, 0.42);
                } else if (h.type === 'creeper') {
                    h.vy = 0;
                    h.vx *= 0.78;
                    h.hopTimer -= dt;
                    // Hop toward Core or Center!
                    if (h.hopTimer <= 0) {
                        h.hops++;
                        h.hopTimer = 0.42;
                        const dir = Math.sign(coreX - h.x) || 1;
                        h.vx = dir * (95 + Math.random() * 45);
                        h.vy = -245;
                        if (h.hops >= 2 || Math.hypot(h.x - coreX, h.y - coreY) < 95) {
                            h.ignited = true;
                            soundFX.playFuseHiss(0.32);
                        }
                    }
                } else {
                    // TNT
                    h.ignited = true;
                    h.bounces++;
                    if (Math.abs(h.vy) > 90 && h.bounces <= 2) {
                        h.vy = -Math.abs(h.vy) * 0.35;
                        h.vx *= 0.72;
                    } else {
                        h.vy = 0;
                        h.vx *= 0.8;
                        h.vrot = 0;
                    }
                    h.fuse = Math.min(h.fuse, 0.78);
                }
            }

            // Fuse countdown
            if (h.ignited || h.y > GRID_TOP + 60) {
                h.fuse -= dt;
                if (h.fuse <= 0) {
                    h.exploded = true;
                    if (h.type === 'nuke') {
                        this.detonate(h.x, h.y, 4.35, 11.5, { isNuke: true, viewerName: h.viewerName, color: '#a3e635' });
                    } else if (h.type === 'creeper') {
                        this.detonate(h.x, h.y, 2.55, 4.8, { viewerName: h.viewerName, color: '#4ade80' });
                    } else {
                        this.detonate(h.x, h.y, 2.65, 4.6, { viewerName: h.viewerName, color: '#ef4444' });
                    }
                    this.hazards.splice(i, 1);
                }
            }
        }
    }

    // =========================================================================
    // AUTO-BUILDER HERO (Repairs Tower in Endless/Defense, Sabotages in Demolition!)
    // =========================================================================
    _stepHero(dt) {
        const hero = this.hero;
        if (hero.swingTimer > 0) hero.swingTimer = Math.max(0, hero.swingTimer - dt);
        if (hero.emoteTimer > 0) hero.emoteTimer = Math.max(0, hero.emoteTimer - dt);
        if (hero.actionCooldown > 0) hero.actionCooldown = Math.max(0, hero.actionCooldown - dt);

        // Pick target cell
        if (!hero.targetCell || Math.random() < dt * 1.4) {
            hero.targetCell = this._pickHeroTarget();
        }

        let targetX = WORLD_W / 2;
        if (hero.targetCell) {
            targetX = this.colToX(hero.targetCell.c);
        } else {
            targetX = WORLD_W / 2 + Math.sin(this.time * 1.2) * 115;
        }

        const dx = targetX - hero.x;
        const moveSpeed = 148;
        if (Math.abs(dx) > 10) {
            const desiredVx = Math.sign(dx) * moveSpeed;
            hero.vx += (desiredVx - hero.vx) * Math.min(1, dt * 10);
            hero.facing = Math.sign(dx);
            hero.walkPhase += dt * 12;
        } else {
            hero.vx *= Math.pow(0.05, dt);
        }

        // Gravity & movement
        hero.vy = Math.min(520, hero.vy + 760 * dt);
        hero.x += hero.vx * dt;
        hero.x = Math.max(GRID_LEFT + 14, Math.min(GRID_RIGHT - 14, hero.x));

        // Climb check: if next column has a higher block, hop!
        const curCol = Math.max(0, Math.min(GRID_COLS - 1, this.xToCol(hero.x)));
        const curTopRow = this.getColumnTopRow(curCol);
        const groundY = curTopRow === -1 ? FLOOR_Y : GRID_TOP + curTopRow * TILE;

        const aheadCol = curCol + hero.facing;
        if (hero.onGround && this.inBounds(aheadCol, 0)) {
            const aheadTop = this.getColumnTopRow(aheadCol);
            const aheadY = aheadTop === -1 ? FLOOR_Y : GRID_TOP + aheadTop * TILE;
            if (aheadY < groundY - 8) {
                hero.vy = -310;
                hero.onGround = false;
            }
        }

        hero.y += hero.vy * dt;
        if (hero.y + 16 >= groundY) {
            hero.y = groundY - 16;
            hero.vy = 0;
            hero.onGround = true;
        } else {
            hero.onGround = false;
        }

        // Perform Hero Action (Rebuild block OR Plant demolition TNT)
        if (hero.targetCell && hero.actionCooldown <= 0) {
            const tx = this.colToX(hero.targetCell.c);
            const ty = this.rowToY(hero.targetCell.r);
            if (Math.abs(tx - hero.x) < TILE * 2.1) {
                if (this.mode === 'demolition') {
                    // Demolition Chief plants sizzling TNT on the fortress!
                    this.spawnHazard('tnt', tx, { y: Math.max(40, ty - 28), vy: -90, vx: (Math.random() - 0.5) * 20, viewer: { name: 'DemoHero', color: '#fde047' } });
                    hero.swingTimer = 0.28;
                    hero.actionCooldown = 1.15;
                    hero.targetCell = null;
                } else {
                    // Auto-Builder repairs or places blueprint block!
                    const { c, r, bp } = hero.targetCell;
                    const existing = this.grid[r][c];
                    if (!existing) {
                        this.grid[r][c] = this._createBlock(bp);
                        this.grid[r][c].popScale = 0.25;
                    } else {
                        existing.hp = existing.maxHp;
                    }
                    this.currentBlockCount = this.countBlocks();
                    soundFX.playBlockPlace(Math.random() * 2);
                    this._spawnBuildSparkles(tx, ty, '#34d399');
                    hero.swingTimer = 0.26;
                    hero.actionCooldown = this.freezeTimer > 0 ? 0.22 : 0.42;
                    hero.targetCell = null;
                    if (this.callbacks.onHeroRebuild) this.callbacks.onHeroRebuild();
                }
            }
        }
    }

    _pickHeroTarget() {
        if (this.mode === 'demolition') {
            // Find an intact block near the top to plant TNT on
            const targets = [];
            for (let c = 1; c < GRID_COLS - 1; c++) {
                const topR = this.getColumnTopRow(c);
                if (topR !== -1) targets.push({ c, r: topR });
            }
            if (targets.length === 0) return null;
            return targets[Math.floor(Math.random() * targets.length)];
        }

        // Endless / Defense: find highest-priority missing or damaged block (closest to Core first!)
        let best = null;
        let bestScore = Infinity;
        for (let r = GRID_ROWS - 1; r >= 0; r--) {
            for (let c = 0; c < GRID_COLS; c++) {
                const bp = this.blueprint[r][c];
                if (!bp || bp === 'core') continue;
                const cur = this.grid[r][c];
                if (!cur || cur.hp < cur.maxHp) {
                    const distCore = Math.hypot(c - CORE_COL, r - CORE_ROW);
                    const distHero = Math.abs(this.colToX(c) - this.hero.x) / TILE;
                    const damagePenalty = cur ? 10 : 0;
                    const score = distCore * 2.2 + distHero * 0.45 + damagePenalty;
                    if (score < bestScore) {
                        bestScore = score;
                        best = { c, r, bp };
                    }
                }
            }
        }
        return best;
    }
}
