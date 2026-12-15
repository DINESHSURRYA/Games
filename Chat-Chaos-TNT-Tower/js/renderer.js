// Chat Chaos TNT Tower — High-DPI Crisp Pixel-Voxel Canvas Renderer

class VoxelTowerRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.viewW = WORLD_W;
        this.viewH = WORLD_H;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.dpr = 1;

        this.ambientParticles = [];
        this._initAmbient();
        this.resize();
    }

    _initAmbient() {
        this.ambientParticles = [];
        for (let i = 0; i < 42; i++) {
            this.ambientParticles.push({
                x: Math.random(),
                y: Math.random(),
                size: 0.5 + Math.random() * 1.4,
                speed: 0.012 + Math.random() * 0.032,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const cssW = Math.max(240, rect.width || WORLD_W);
        const cssH = Math.max(320, rect.height || WORLD_H);
        this.dpr = Math.min(2, window.devicePixelRatio || 1);
        this.canvas.width = Math.round(cssW * this.dpr);
        this.canvas.height = Math.round(cssH * this.dpr);
        this.viewW = cssW;
        this.viewH = cssH;

        this.scale = Math.min(cssW / WORLD_W, cssH / WORLD_H);
        this.offsetX = (cssW - WORLD_W * this.scale) / 2;
        this.offsetY = (cssH - WORLD_H * this.scale) / 2;
    }

    clientToWorld(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        return {
            x: (px - this.offsetX) / this.scale,
            y: (py - this.offsetY) / this.scale
        };
    }

    render(engine, biomeId, state = {}) {
        const ctx = this.ctx;
        const biome = BIOMES[biomeId] || BIOMES.overworld;

        ctx.save();
        ctx.scale(this.dpr, this.dpr);

        // 1. Full-bleed Biome Sky & Parallax Voxel Landscape
        this._drawBiomeBackdrop(ctx, biome, engine.time);

        // 2. Transform into logical World space (with screen shake!)
        const sx = engine.shake > 0.2 ? (Math.random() - 0.5) * engine.shake * 1.3 : 0;
        const sy = engine.shake > 0.2 ? (Math.random() - 0.5) * engine.shake * 1.3 : 0;

        ctx.save();
        ctx.translate(this.offsetX + sx * this.scale, this.offsetY + sy * this.scale);
        ctx.scale(this.scale, this.scale);

        // Extended voxel bedrock floor
        this._drawGround(ctx, biome);

        // Faint blueprint ghost hints for missing blocks (in endless/defense)
        if (engine.mode !== 'demolition') {
            this._drawBlueprintHints(ctx, engine);
        }

        // Aim cursor / TNT drop preview near top
        if (state.aimX !== undefined && !state.isGameOver && !state.isPaused && !state.isStopped) {
            this._drawDropGuide(ctx, state.aimX, engine.time);
        }

        // 3. Draw Voxel Tower Grid
        this._drawGrid(ctx, engine, biome);

        // 4. Rebuild Wave Beam Effect
        if (engine.rebuildWaveTimer > 0) {
            this._drawRebuildWave(ctx, engine.rebuildWaveTimer);
        }

        // 5. Obsidian Dome Shield Barrier around Diamond Core
        if (engine.shieldTimer > 0 && engine.mode !== 'demolition') {
            this._drawShieldDome(ctx, engine);
        }

        // 6. Auto-Builder Hero
        this._drawHero(ctx, engine);

        // 7. Falling Hazards (TNT, Nuke, Anvil, Meteor, Creeper) + Viewer Name Badges
        this._drawHazards(ctx, engine);

        // 8. Tumbling Voxel Debris Cubes
        this._drawDebris(ctx, engine);

        // 9. Explosion Shockwaves & Mushroom Clouds
        this._drawExplosions(ctx, engine);

        // 10. Sparks & Smoke Particles
        this._drawParticles(ctx, engine);

        // 11. Freeze Frost Vignette if active
        if (engine.freezeTimer > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
            ctx.lineWidth = 6;
            ctx.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);
            ctx.restore();
        }

        // 12. Floating Score / Viewer / Chain Popups
        this._drawFloatingTexts(ctx, engine);

        // 13. In-Canvas Active Banner (Chain / Freeze / Shield)
        this._drawInCanvasBadges(ctx, engine);

        ctx.restore();

        // Full-screen impact flash
        if (engine.flashAlpha > 0.01) {
            ctx.fillStyle = engine.flashColor;
            ctx.globalAlpha = Math.min(0.5, engine.flashAlpha);
            ctx.fillRect(0, 0, this.viewW, this.viewH);
            ctx.globalAlpha = 1;
        }

        ctx.restore();
    }

    _drawBiomeBackdrop(ctx, biome, time) {
        const w = this.viewW;
        const h = this.viewH;

        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, biome.skyTop);
        skyGrad.addColorStop(0.55, biome.skyMid);
        skyGrad.addColorStop(1, biome.skyBottom);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Horizon atmospheric glow
        const hGlow = ctx.createRadialGradient(w * 0.5, h * 0.78, 10, w * 0.5, h * 0.78, Math.max(w, h) * 0.6);
        hGlow.addColorStop(0, biome.horizonGlow);
        hGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hGlow;
        ctx.fillRect(0, 0, w, h);

        // Tundra Aurora Ribbons
        if (biome.id === 'tundra') {
            ctx.save();
            for (let i = 0; i < 2; i++) {
                ctx.beginPath();
                const baseY = h * (0.18 + i * 0.12);
                ctx.moveTo(0, baseY);
                for (let x = 0; x <= w; x += 24) {
                    const y = baseY + Math.sin(x * 0.012 + time * 0.8 + i * 2) * 22;
                    ctx.lineTo(x, y);
                }
                ctx.strokeStyle = i === 0 ? 'rgba(45, 212, 191, 0.22)' : 'rgba(56, 189, 248, 0.18)';
                ctx.lineWidth = 26;
                ctx.stroke();
            }
            ctx.restore();
        }

        // Square Pixel Sun / Moon
        ctx.save();
        const orbX = w * 0.82;
        const orbY = h * 0.14;
        if (biome.id === 'overworld') {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
            ctx.fillRect(orbX - 30, orbY - 30, 60, 60);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(orbX - 18, orbY - 18, 36, 36);
        } else if (biome.id === 'end') {
            ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
            ctx.fillRect(orbX - 28, orbY - 28, 56, 56);
            ctx.fillStyle = '#e9d5ff';
            ctx.fillRect(orbX - 15, orbY - 15, 30, 30);
        } else if (biome.id === 'nether') {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
            ctx.fillRect(orbX - 30, orbY - 30, 60, 60);
            ctx.fillStyle = '#fb923c';
            ctx.fillRect(orbX - 16, orbY - 16, 32, 32);
        }
        ctx.restore();

        // Ambient Biome Particles (Clouds / Embers / Stars / Snow)
        for (const p of this.ambientParticles) {
            if (biome.ambientType === 'clouds') {
                const cx = ((p.x + time * p.speed * 0.45) % 1.25 - 0.12) * w;
                const cy = (0.06 + (p.y * 0.42)) * h;
                const cw = 36 * p.size;
                const ch = 12 * p.size;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
                ctx.fillRect(cx, cy, cw, ch);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
                ctx.fillRect(cx + cw * 0.18, cy - ch * 0.55, cw * 0.55, ch * 0.65);
            } else if (biome.ambientType === 'embers') {
                const ex = ((p.x + Math.sin(time + p.phase) * 0.03 + 1) % 1) * w;
                const ey = ((1 - ((p.y + time * p.speed * 1.4) % 1))) * h;
                ctx.fillStyle = p.size > 1.2 ? '#fde047' : '#f97316';
                ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 4 + p.phase);
                const sz = 2.5 * p.size;
                ctx.fillRect(ex, ey, sz, sz);
                ctx.globalAlpha = 1;
            } else if (biome.ambientType === 'stars') {
                const sx = p.x * w;
                const sy = p.y * h * 0.78;
                const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + p.phase));
                ctx.fillStyle = p.size > 1.25 ? '#c084fc' : '#f8fafc';
                ctx.globalAlpha = tw;
                const sz = Math.max(2, p.size * 2.4);
                ctx.fillRect(sx, sy, sz, sz);
                ctx.globalAlpha = 1;
            } else if (biome.ambientType === 'snow') {
                const sx = ((p.x + Math.sin(time * 1.2 + p.phase) * 0.025 + 1) % 1) * w;
                const sy = ((p.y + time * p.speed * 1.35) % 1) * h;
                ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
                const sz = 2.5 * p.size;
                ctx.fillRect(sx, sy, sz, sz);
            }
        }

        // Blocky Stepped Voxel Hills along bottom horizon
        const floorScreenY = this.offsetY + FLOOR_Y * this.scale;
        const stepW = Math.max(22, Math.round(32 * this.scale));
        ctx.fillStyle = biome.hillFar;
        for (let x = 0; x < w + stepW; x += stepW) {
            const idx = Math.floor(x / stepW);
            const hillH = (26 + Math.abs(Math.sin(idx * 0.75)) * 48) * this.scale;
            ctx.fillRect(x, floorScreenY - hillH, stepW + 1, hillH + h - floorScreenY);
        }
        ctx.fillStyle = biome.hillNear;
        for (let x = 0; x < w + stepW; x += stepW) {
            const idx = Math.floor(x / stepW) + 5;
            const hillH = (12 + Math.abs(Math.cos(idx * 0.95)) * 28) * this.scale;
            ctx.fillRect(x, floorScreenY - hillH, stepW + 1, hillH + h - floorScreenY);
        }
    }

    _drawGround(ctx, biome) {
        // Draw wide ground extending beyond world borders so fullscreen/solo looks seamless
        const extra = 800;
        const gx = -extra;
        const gw = WORLD_W + extra * 2;
        const gh = WORLD_H - FLOOR_Y + 300;

        // Top biome turf strip
        ctx.fillStyle = biome.groundTop;
        ctx.fillRect(gx, FLOOR_Y, gw, 7);

        // Soil / foundation layer
        ctx.fillStyle = biome.groundBody;
        ctx.fillRect(gx, FLOOR_Y + 7, gw, 14);

        // Bedrock base
        ctx.fillStyle = biome.bedrock;
        ctx.fillRect(gx, FLOOR_Y + 21, gw, gh);

        // Crisp grid tiles on the tower pad
        for (let c = 0; c < GRID_COLS; c++) {
            const tx = GRID_LEFT + c * TILE;
            ctx.fillStyle = c % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
            ctx.fillRect(tx, FLOOR_Y, TILE, 7);
            ctx.strokeStyle = 'rgba(0,0,0,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(tx + 0.5, FLOOR_Y + 0.5, TILE - 1, 20);
        }
    }

    _drawBlueprintHints(ctx, engine) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
                if (engine.blueprint[r][c] && !engine.grid[r][c]) {
                    const x = GRID_LEFT + c * TILE;
                    const y = GRID_TOP + r * TILE;
                    ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
                }
            }
        }
        ctx.restore();
    }

    _drawDropGuide(ctx, aimX, time) {
        const x = Math.max(GRID_LEFT + 14, Math.min(GRID_RIGHT - 14, aimX));
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.34)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(x, 34);
        ctx.lineTo(x, FLOOR_Y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Mini floating TNT aim reticle at top
        const bob = Math.sin(time * 6) * 2.5;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.fillRect(x - 8, 14 + bob, 16, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 8, 19 + bob, 16, 6);
        ctx.fillStyle = '#111827';
        ctx.font = '900 5.5px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TNT', x, 24 + bob);
        ctx.restore();
    }

    _drawGrid(ctx, engine, biome) {
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
                const block = engine.grid[r][c];
                if (!block) continue;
                const x = GRID_LEFT + c * TILE;
                const y = GRID_TOP + r * TILE;
                this._drawVoxelBlock(ctx, x, y, TILE, block, biome, engine.time, engine.coreHp, engine.coreHitFlash);
            }
        }
    }

    _drawVoxelBlock(ctx, x, y, s, block, biome, time, coreHp, coreHitFlash) {
        const spec = BLOCK_CATALOG[block.type] || BLOCK_CATALOG.stone;

        ctx.save();
        if (block.popScale < 1) {
            const cx = x + s / 2;
            const cy = y + s / 2;
            ctx.translate(cx, cy);
            ctx.scale(block.popScale, block.popScale);
            ctx.translate(-cx, -cy);
        }

        if (block.type === 'core') {
            this._drawDiamondCore(ctx, x, y, s, time, coreHp, coreHitFlash);
            ctx.restore();
            return;
        }

        // Base fill
        let baseColor = spec.color;
        let topColor = spec.top;
        let lightColor = spec.light;
        let darkColor = spec.dark;
        if (block.type === 'grass') {
            baseColor = biome.dirtColor;
            topColor = biome.grassTop;
            lightColor = biome.grassTop;
        }

        ctx.fillStyle = baseColor;
        ctx.fillRect(x, y, s, s);

        // 3D Pixel Bevel Highlights (Top & Left bright, Bottom & Right shadow)
        ctx.fillStyle = lightColor;
        ctx.fillRect(x, y, s, 3);
        ctx.fillRect(x, y, 3, s);
        ctx.fillStyle = darkColor;
        ctx.fillRect(x, y + s - 3, s, 3);
        ctx.fillRect(x + s - 3, y, 3, s);

        // Material-Specific Pixel Art Detail
        if (block.type === 'grass') {
            ctx.fillStyle = topColor;
            ctx.fillRect(x, y, s, 8);
            ctx.fillStyle = biome.grassTrim;
            ctx.fillRect(x + 3, y + 7, 5, 3);
            ctx.fillRect(x + 13, y + 7, 6, 4);
            ctx.fillRect(x + 22, y + 7, 4, 2);
            // Dirt pixel speckles
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(x + 6, y + 15, 3, 3);
            ctx.fillRect(x + 17, y + 19, 4, 3);
        } else if (block.type === 'stone') {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(x + 4, y + 4, 8, 6);
            ctx.fillRect(x + 15, y + 14, 8, 7);
            ctx.fillStyle = 'rgba(15,23,42,0.34)';
            ctx.fillRect(x + 4, y + 12, 10, 2);
            ctx.fillRect(x + 13, y + 4, 2, 10);
            ctx.fillRect(x + 15, y + 12, 9, 2);
        } else if (block.type === 'brick') {
            ctx.fillStyle = 'rgba(30, 12, 8, 0.42)';
            ctx.fillRect(x + 1, y + 9, s - 2, 2);
            ctx.fillRect(x + 1, y + 19, s - 2, 2);
            ctx.fillRect(x + 13, y + 1, 2, 9);
            ctx.fillRect(x + 6, y + 10, 2, 10);
            ctx.fillRect(x + 20, y + 10, 2, 10);
            ctx.fillRect(x + 13, y + 20, 2, 7);
        } else if (block.type === 'gold') {
            ctx.fillStyle = 'rgba(254, 249, 195, 0.65)';
            ctx.fillRect(x + 5, y + 5, 8, 4);
            ctx.fillRect(x + 5, y + 9, 4, 5);
            ctx.fillStyle = 'rgba(161, 98, 7, 0.4)';
            ctx.fillRect(x + 16, y + 16, 7, 7);
        } else if (block.type === 'diamond') {
            ctx.fillStyle = '#a5f3fc';
            ctx.fillRect(x + 5, y + 5, 6, 6);
            ctx.fillRect(x + 15, y + 13, 6, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x + 6, y + 6, 3, 3);
            ctx.fillStyle = 'rgba(14, 116, 144, 0.55)';
            ctx.fillRect(x + 14, y + 5, 7, 5);
        } else if (block.type === 'obsidian') {
            ctx.fillStyle = '#581c87';
            ctx.fillRect(x + 5, y + 6, 5, 5);
            ctx.fillRect(x + 17, y + 15, 6, 6);
            ctx.fillStyle = '#a855f7';
            ctx.fillRect(x + 7, y + 8, 2, 2);
            ctx.fillRect(x + 19, y + 17, 2, 2);
        } else if (block.type === 'tnt') {
            // Iconic TNT Block!
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(x + 5, y + 1, 3, 7);
            ctx.fillRect(x + 12, y + 1, 4, 7);
            ctx.fillRect(x + 20, y + 1, 3, 7);
            ctx.fillRect(x + 5, y + s - 8, 3, 7);
            ctx.fillRect(x + 12, y + s - 8, 4, 7);
            ctx.fillRect(x + 20, y + s - 8, 3, 7);

            // White band
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x + 1, y + 8, s - 2, 12);
            ctx.fillStyle = '#111827';
            ctx.font = '900 8.5px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('TNT', x + s / 2, y + s / 2 + 0.5);
        }

        // Damage Cracks overlay
        if (block.hp < block.maxHp) {
            const ratio = 1 - block.hp / block.maxHp;
            ctx.strokeStyle = 'rgba(10, 10, 16, 0.78)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x + 6, y + 6);
            ctx.lineTo(x + 14, y + 13);
            ctx.lineTo(x + 10, y + 21);
            if (ratio > 0.45) {
                ctx.moveTo(x + 14, y + 13);
                ctx.lineTo(x + 22, y + 10);
                ctx.moveTo(x + 14, y + 13);
                ctx.lineTo(x + 21, y + 23);
            }
            ctx.stroke();
        }

        // Hit flash
        if (block.hitFlash > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.7, block.hitFlash * 3)})`;
            ctx.fillRect(x, y, s, s);
        }

        // Crisp dark outline
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        ctx.restore();
    }

    _drawDiamondCore(ctx, x, y, s, time, coreHp, coreHitFlash) {
        const cx = x + s / 2;
        const cy = y + s / 2;
        const pulse = 0.88 + Math.sin(time * 5.2) * 0.12;

        // Outer glowing halo
        const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, s * 1.45 * pulse);
        const col = coreHitFlash > 0 ? 'rgba(239, 68, 68, 0.7)' : 'rgba(56, 189, 248, 0.55)';
        glow.addColorStop(0, col);
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, s * 1.45 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Pedestal block frame
        ctx.fillStyle = '#0c4a6e';
        ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);

        // Rotating diamond crystal inside
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(time * 2.4) * 0.14);
        ctx.fillStyle = coreHitFlash > 0 ? '#fca5a5' : '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -10 * pulse);
        ctx.lineTo(10 * pulse, 0);
        ctx.lineTo(0, 10 * pulse);
        ctx.lineTo(-10 * pulse, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(0, -6 * pulse);
        ctx.lineTo(5 * pulse, 0);
        ctx.lineTo(0, 4 * pulse);
        ctx.lineTo(-5 * pulse, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Mini HP bar directly above core if damaged
        if (coreHp < 100) {
            const bw = 34;
            const bx = cx - bw / 2;
            const by = y - 9;
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(bx, by, bw, 5);
            ctx.fillStyle = coreHp > 50 ? '#38bdf8' : (coreHp > 25 ? '#facc15' : '#ef4444');
            ctx.fillRect(bx + 1, by + 1, ((bw - 2) * Math.max(0, coreHp)) / 100, 3);
        }
    }

    _drawRebuildWave(ctx, timer) {
        const progress = 1 - timer / 0.85;
        const wy = FLOOR_Y - progress * (GRID_ROWS * TILE);
        ctx.save();
        const grad = ctx.createLinearGradient(0, wy - 28, 0, wy + 28);
        grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
        grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.42)');
        grad.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(GRID_LEFT, wy - 28, GRID_W, 56);
        ctx.restore();
    }

    _drawShieldDome(ctx, engine) {
        const cx = engine.colToX(CORE_COL);
        const cy = engine.rowToY(CORE_ROW) + 6;
        const r = 74 + Math.sin(engine.time * 6) * 2.5;

        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0.05)');
        grad.addColorStop(0.8, 'rgba(168, 85, 247, 0.24)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.55)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, 0, false);
        ctx.stroke();
        ctx.restore();
    }

    _drawHero(ctx, engine) {
        const h = engine.hero;
        const bob = h.onGround ? Math.abs(Math.sin(h.walkPhase)) * 2.5 : 0;

        ctx.save();
        ctx.translate(h.x, h.y - bob);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 16 + bob, 11, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(h.facing, 1);

        // Legs (animated walk)
        const legSwing = h.onGround ? Math.sin(h.walkPhase) * 3.5 : 2;
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-6 + legSwing * 0.4, 7, 5, 9);
        ctx.fillRect(1 - legSwing * 0.4, 7, 5, 9);

        // Torso (Builder Cyan Tunic or Demolition Gold Vest)
        ctx.fillStyle = engine.mode === 'demolition' ? '#f59e0b' : '#0ea5e9';
        ctx.fillRect(-7, -3, 14, 11);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-7, 4, 14, 2.5); // utility belt

        // Head
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(-6, -14, 12, 11);

        // Eyes
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, -10, 2.5, 2.5);
        ctx.fillRect(3.5, -10, 2, 2.5);

        // Helmet (Glowing Hardhat / Diamond Helm)
        ctx.fillStyle = engine.mode === 'demolition' ? '#ef4444' : '#facc15';
        ctx.fillRect(-8, -18, 16, 6);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(-2, -17, 4, 3); // headlamp

        // Pickaxe Arm (swings when placing blocks!)
        ctx.save();
        ctx.translate(5, 0);
        const swingAng = h.swingTimer > 0 ? -1.4 + Math.sin((h.swingTimer / 0.28) * Math.PI) * 2.1 : -0.4;
        ctx.rotate(swingAng);
        // Handle
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-1.5, -12, 3, 15);
        // Diamond Pickaxe head
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(-7, -14, 14, 4);
        ctx.fillStyle = '#a5f3fc';
        ctx.fillRect(-5, -14, 10, 2);
        ctx.restore();

        ctx.restore();

        // Hero Tiny Tag
        ctx.save();
        ctx.font = '800 8px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = engine.mode === 'demolition' ? '#fde047' : '#67e8f9';
        ctx.fillText(engine.mode === 'demolition' ? 'DEMO HERO' : 'BUILDER', h.x, h.y - 23 - bob);
        ctx.restore();
    }

    _drawHazards(ctx, engine) {
        const frozen = engine.freezeTimer > 0;

        for (const h of engine.hazards) {
            ctx.save();
            ctx.translate(h.x, h.y);

            // Viewer Name Chat Badge hovering above hazard!
            if (h.viewerName) {
                ctx.save();
                ctx.font = '800 8.5px Outfit, sans-serif';
                const txt = h.viewerName;
                const tw = ctx.measureText(txt).width + 10;
                ctx.fillStyle = 'rgba(10, 12, 28, 0.82)';
                this._roundRect(ctx, -tw / 2, -h.r - 19, tw, 13, 6);
                ctx.fill();
                ctx.strokeStyle = h.viewerColor || '#facc15';
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.fillStyle = h.viewerColor || '#fef08a';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(txt, 0, -h.r - 12.2);
                ctx.restore();
            }

            ctx.rotate(h.rot);

            if (h.type === 'tnt') {
                const s = h.r * 2;
                const blink = h.ignited && Math.sin(engine.time * 32) > 0;
                const swell = h.ignited && h.fuse < 0.35 ? 1 + (0.35 - h.fuse) * 0.65 : 1;
                ctx.scale(swell, swell);

                ctx.fillStyle = blink ? '#ffffff' : '#dc2626';
                ctx.fillRect(-h.r, -h.r, s, s);
                if (!blink) {
                    ctx.fillStyle = '#f8fafc';
                    ctx.fillRect(-h.r, -5, s, 10);
                    ctx.fillStyle = '#111827';
                    ctx.font = '900 8px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('TNT', 0, 0.5);
                }
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(-h.r, -h.r, s, s);

                // Sparking fuse on top
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, -h.r);
                ctx.lineTo(3, -h.r - 5);
                ctx.stroke();
                ctx.fillStyle = Math.random() < 0.5 ? '#fde047' : '#f97316';
                ctx.fillRect(1, -h.r - 8, 4, 4);

            } else if (h.type === 'nuke') {
                const s = h.r * 2;
                const blink = Math.sin(engine.time * 24) > 0;

                // Glowing lime radioactive aura
                const g = ctx.createRadialGradient(0, 0, 4, 0, 0, h.r * 1.8);
                g.addColorStop(0, 'rgba(163, 230, 53, 0.65)');
                g.addColorStop(1, 'rgba(163, 230, 53, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, h.r * 1.8, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = blink ? '#bef264' : '#4d7c0f';
                ctx.fillRect(-h.r, -h.r, s, s);
                ctx.fillStyle = '#111827';
                ctx.fillRect(-h.r, -8, s, 16);
                ctx.fillStyle = '#facc15';
                ctx.font = '900 9.5px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('☢️NUKE', 0, 0.5);
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 2;
                ctx.strokeRect(-h.r, -h.r, s, s);

            } else if (h.type === 'anvil') {
                // Pixel Iron Anvil silhouette
                ctx.fillStyle = '#334155';
                ctx.fillRect(-14, -12, 28, 9);
                ctx.fillStyle = '#64748b';
                ctx.fillRect(-14, -12, 28, 3);
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(-7, -3, 14, 8);
                ctx.fillStyle = '#475569';
                ctx.fillRect(-12, 5, 24, 7);
                ctx.strokeStyle = '#94a3b8';
                ctx.lineWidth = 1.2;
                ctx.strokeRect(-14, -12, 28, 9);

            } else if (h.type === 'meteor') {
                const mg = ctx.createRadialGradient(0, 0, 3, 0, 0, h.r * 1.7);
                mg.addColorStop(0, '#fef08a');
                mg.addColorStop(0.5, '#f97316');
                mg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = mg;
                ctx.beginPath();
                ctx.arc(0, 0, h.r * 1.7, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#7c2d12';
                ctx.fillRect(-10, -10, 20, 20);
                ctx.fillStyle = '#fb923c';
                ctx.fillRect(-6, -6, 12, 12);
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(-3, -3, 6, 6);

            } else if (h.type === 'creeper') {
                const blink = h.ignited && Math.sin(engine.time * 28) > 0;
                const swell = h.ignited ? 1.16 : 1;
                ctx.scale(swell, swell);
                ctx.fillStyle = blink ? '#ffffff' : '#22c55e';
                ctx.fillRect(-11, -12, 22, 24);
                ctx.strokeStyle = '#14532d';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(-11, -12, 22, 24);
                if (!blink) {
                    // Classic pixel creeper face
                    ctx.fillStyle = '#052e16';
                    ctx.fillRect(-7, -7, 5, 5);
                    ctx.fillRect(2, -7, 5, 5);
                    ctx.fillRect(-2, -2, 4, 5);
                    ctx.fillRect(-5, 1, 3, 6);
                    ctx.fillRect(2, 1, 3, 6);
                }
            }

            // Frozen Ice Cube Overlay when Freeze Power is active!
            if (frozen) {
                const sz = h.r * 2 + 8;
                ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
                ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 2;
                ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
            }

            ctx.restore();
        }
    }

    _drawDebris(ctx, engine) {
        for (const d of engine.debris) {
            const alpha = Math.min(1, d.life / 0.4);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(d.x, d.y);
            ctx.rotate(d.rot);
            const hs = d.size / 2;
            ctx.fillStyle = d.color;
            ctx.fillRect(-hs, -hs, d.size, d.size);
            ctx.fillStyle = d.light;
            ctx.fillRect(-hs, -hs, d.size, 2);
            ctx.fillStyle = d.dark;
            ctx.fillRect(-hs, hs - 2, d.size, 2);
            ctx.restore();
        }
    }

    _drawExplosions(ctx, engine) {
        for (const ex of engine.explosions) {
            const t = 1 - ex.life / ex.maxLife;
            const r = ex.maxR * (0.2 + 0.85 * Math.pow(t, 0.55));
            const alpha = Math.max(0, 1 - t);

            ctx.save();
            // Fiery core glow
            const grad = ctx.createRadialGradient(ex.x, ex.y, r * 0.08, ex.x, ex.y, r);
            grad.addColorStop(0, `rgba(255, 255, 240, ${alpha * 0.9})`);
            grad.addColorStop(0.45, ex.isNuke ? `rgba(163, 230, 53, ${alpha * 0.72})` : `rgba(251, 146, 60, ${alpha * 0.72})`);
            grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
            ctx.fill();

            // Expanding crisp shockwave ring
            ctx.strokeStyle = ex.isNuke ? `rgba(254, 240, 138, ${alpha})` : `rgba(255, 255, 255, ${alpha * 0.85})`;
            ctx.lineWidth = (ex.isNuke ? 6 : 3.5) * alpha;
            ctx.beginPath();
            ctx.arc(ex.x, ex.y, r * 0.92, 0, Math.PI * 2);
            ctx.stroke();

            // Mushroom Cap for Mega Nuke!
            if (ex.isNuke) {
                const rise = t * 65;
                ctx.fillStyle = `rgba(250, 204, 21, ${alpha * 0.65})`;
                ctx.beginPath();
                ctx.ellipse(ex.x, ex.y - rise, r * 0.72, r * 0.34, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    _drawParticles(ctx, engine) {
        for (const p of engine.particles) {
            const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
            ctx.fillStyle = p.color;
            ctx.globalAlpha = alpha;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.globalAlpha = 1;
    }

    _drawFloatingTexts(ctx, engine) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const ft of engine.floatingTexts) {
            const alpha = Math.min(1, ft.life / 0.35);
            ctx.globalAlpha = alpha;
            ctx.font = `900 ${Math.round(14 * ft.scale)}px Outfit, sans-serif`;
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = 'rgba(6, 8, 18, 0.88)';
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
    }

    _drawInCanvasBadges(ctx, engine) {
        const badges = [];
        if (engine.chainCount >= 2) badges.push({ text: `🔥 ${engine.chainCount}x CHAIN`, bg: '#ea580c' });
        if (engine.shieldTimer > 0) badges.push({ text: `🛡️ SHIELD ${engine.shieldTimer.toFixed(1)}s`, bg: '#7e22ce' });
        if (engine.freezeTimer > 0) badges.push({ text: `❄️ FROZEN ${engine.freezeTimer.toFixed(1)}s`, bg: '#0284c7' });

        let y = 46;
        ctx.save();
        ctx.font = '800 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const b of badges) {
            const w = ctx.measureText(b.text).width + 18;
            ctx.fillStyle = b.bg;
            this._roundRect(ctx, WORLD_W / 2 - w / 2, y, w, 21, 10);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(b.text, WORLD_W / 2, y + 10.5);
            y += 26;
        }
        ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }
}
