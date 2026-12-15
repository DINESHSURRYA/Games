// Weapon Ball Battle Royale — High-DPI Procedural 2D Canvas Renderer & FX Engine

class BattleRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        // Viewport mapping (supports exact aspect frames AND full 100vw x 100vh solo mode cleanly)
        this.cssW = ARENA_W;
        this.cssH = ARENA_H;
        this.viewScale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        this.particles = [];
        this.sparks = [];
        this.shockwaves = [];
        this.floatingTexts = [];
        this.killToast = []; // On-canvas mini kill feed (max 3)
        this.ambientDots = Array.from({ length: 28 }, () => ({
            x: Math.random() * ARENA_W,
            y: Math.random() * ARENA_H,
            r: 0.9 + Math.random() * 1.9,
            vy: -8 - Math.random() * 18,
            phase: Math.random() * Math.PI * 2
        }));

        this.shakeMag = 0;
        this.time = 0;
        this.resize();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        this.cssW = Math.max(240, rect.width || ARENA_W);
        this.cssH = Math.max(240, rect.height || ARENA_H);
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.canvas.width = Math.round(this.cssW * this.dpr);
        this.canvas.height = Math.round(this.cssH * this.dpr);

        this.viewScale = Math.min(this.cssW / ARENA_W, this.cssH / ARENA_H);
        this.offsetX = (this.cssW - ARENA_W * this.viewScale) / 2;
        this.offsetY = (this.cssH - ARENA_H * this.viewScale) / 2;
    }

    clientToArena(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const lx = clientX - rect.left;
        const ly = clientY - rect.top;
        return {
            x: (lx - this.offsetX) / this.viewScale,
            y: (ly - this.offsetY) / this.viewScale
        };
    }

    clearFX() {
        this.particles = [];
        this.sparks = [];
        this.shockwaves = [];
        this.floatingTexts = [];
        this.killToast = [];
        this.shakeMag = 0;
    }

    addShake(mag) {
        this.shakeMag = Math.min(18, Math.max(this.shakeMag, mag));
    }

    spawnClashFX(x, y) {
        this.addShake(5.5);
        this.shockwaves.push({
            x, y,
            r: 4,
            maxR: 38,
            color: '#fef08a',
            life: 1,
            decay: 4.5,
            lineWidth: 3
        });
        for (let i = 0; i < 16; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 140 + Math.random() * 240;
            this.sparks.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                len: 6 + Math.random() * 8,
                color: i % 2 === 0 ? '#ffffff' : '#fde047',
                life: 1,
                decay: 3.4 + Math.random() * 1.6
            });
        }
        this.spawnFloatingText(x, y - 10, 'CLANG!', '#fef08a', 12);
    }

    spawnShieldBlockFX(x, y, reflectDmg) {
        this.addShake(6);
        this.shockwaves.push({
            x, y,
            r: 6,
            maxR: 48,
            color: '#4ade80',
            life: 1,
            decay: 3.6,
            lineWidth: 3.5
        });
        for (let i = 0; i < 14; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 110 + Math.random() * 190;
            this.sparks.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                len: 5 + Math.random() * 7,
                color: i % 2 === 0 ? '#bbf7d0' : '#22c55e',
                life: 1,
                decay: 3.0 + Math.random() * 1.4
            });
        }
        const label = reflectDmg > 0 ? `BLOCK! -${reflectDmg}` : 'DEFLECT!';
        this.spawnFloatingText(x, y - 14, label, '#4ade80', 13);
    }

    spawnHitFX(x, y, dmg, color, perkNote, heavy = false) {
        this.addShake(heavy ? 10 : Math.min(7, 3 + dmg * 0.25));
        const count = heavy ? 18 : 10;
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 80 + Math.random() * (heavy ? 240 : 165);
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: (heavy ? 3.2 : 2.2) + Math.random() * 3.4,
                color: i % 3 === 0 ? '#ffffff' : color,
                life: 1,
                decay: 2.2 + Math.random() * 1.1
            });
        }
        if (heavy) {
            this.shockwaves.push({
                x, y, r: 6, maxR: 62, color, life: 1, decay: 3.2, lineWidth: 4
            });
        }
        this.spawnFloatingText(x, y - 10, `-${dmg}`, heavy ? '#fb923c' : '#ffffff', heavy ? 17 : 14);
        if (perkNote) {
            this.spawnFloatingText(x + (Math.random() - 0.5) * 18, y - 28, perkNote, color, 11.5);
        }
    }

    spawnSparks(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 180;
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 2.2 + Math.random() * 3.2,
                color: i % 3 === 0 ? '#ffffff' : color,
                life: 1,
                decay: 2.1 + Math.random() * 1.1
            });
        }
    }

    spawnShockwave(x, y, maxR, color) {
        this.addShake(maxR > 150 ? 12 : 7);
        this.shockwaves.push({
            x, y, r: 8, maxR, color, life: 1, decay: 2.2, lineWidth: 5
        });
    }

    spawnKOFX(target, attacker) {
        this.addShake(14);
        const w = WEAPONS[target.weaponId] || WEAPONS.sword;
        const c1 = target.country ? target.country.color : w.color;
        this.shockwaves.push({
            x: target.x, y: target.y, r: target.radius * 0.5, maxR: target.isBoss ? 190 : 105,
            color: c1, life: 1, decay: 1.7, lineWidth: 5
        });
        this.shockwaves.push({
            x: target.x, y: target.y, r: 4, maxR: target.isBoss ? 130 : 65,
            color: '#ffffff', life: 1, decay: 2.6, lineWidth: 3
        });

        const count = target.isBoss ? 70 : 34;
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 90 + Math.random() * (target.isBoss ? 320 : 230);
            this.particles.push({
                x: target.x, y: target.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 3 + Math.random() * 5,
                color: i % 3 === 0 ? '#fde047' : (i % 2 === 0 ? c1 : '#ffffff'),
                life: 1,
                decay: 1.0 + Math.random() * 0.9
            });
        }

        this.spawnFloatingText(target.x, target.y - 12, '💥 KO!', '#fde047', 19);

        const killerText = attacker ? `${attacker.name} ⚔️ ${target.name}` : `☠️ ${target.name} eliminated`;
        this.killToast.unshift({ text: killerText, life: 3.4 });
        if (this.killToast.length > 3) this.killToast.pop();
    }

    spawnFloatingText(x, y, text, color = '#ffffff', size = 14) {
        this.floatingTexts.push({
            x, y,
            vy: -42,
            text,
            color,
            size,
            life: 1.0,
            decay: 1.35
        });
    }

    updateFX(dt) {
        this.time += dt;
        if (this.shakeMag > 0) {
            this.shakeMag = Math.max(0, this.shakeMag - dt * 34);
        }

        for (const d of this.ambientDots) {
            d.y += d.vy * dt;
            if (d.y < -10) {
                d.y = ARENA_H + 10;
                d.x = Math.random() * ARENA_W;
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.life -= p.decay * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const s = this.sparks[i];
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vx *= 0.92;
            s.vy *= 0.92;
            s.life -= s.decay * dt;
            if (s.life <= 0) this.sparks.splice(i, 1);
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.life -= sw.decay * dt;
            sw.r = sw.maxR * (1 - sw.life * sw.life);
            if (sw.life <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy * dt;
            ft.vy *= 0.94;
            ft.life -= ft.decay * dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }

        for (let i = this.killToast.length - 1; i >= 0; i--) {
            this.killToast[i].life -= dt;
            if (this.killToast[i].life <= 0) this.killToast.splice(i, 1);
        }
    }

    render(engine, theme) {
        const ctx = this.ctx;
        ctx.save();
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        // Full-bleed backdrop (looks rich in both framed and 100vw x 100vh Solo mode)
        const outerGrad = ctx.createRadialGradient(
            this.cssW / 2, this.cssH / 2, 20,
            this.cssW / 2, this.cssH / 2, Math.max(this.cssW, this.cssH) * 0.72
        );
        outerGrad.addColorStop(0, theme.bgBottom);
        outerGrad.addColorStop(1, theme.bgTop);
        ctx.fillStyle = outerGrad;
        ctx.fillRect(0, 0, this.cssW, this.cssH);

        // Apply centered Arena transform + screen shake
        const sx = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
        const sy = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
        ctx.translate(this.offsetX + sx * this.viewScale, this.offsetY + sy * this.viewScale);
        ctx.scale(this.viewScale, this.viewScale);

        this._drawArenaFloor(ctx, engine, theme);
        this._drawDangerZone(ctx, engine, theme);
        this._drawPickups(ctx, engine);
        this._drawBombs(ctx, engine);
        this._drawWeaponTrails(ctx, engine);
        this._drawProjectiles(ctx, engine);
        this._drawFighters(ctx, engine);
        this._drawFX(ctx);
        this._drawOnCanvasKillFeed(ctx);

        ctx.restore();
    }

    _drawArenaFloor(ctx, engine, theme) {
        // Rounded square floor inside walls
        const pad = WALL_PAD;
        const size = ARENA_W - pad * 2;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pad, pad, size, size, 18);
        const floorGrad = ctx.createRadialGradient(ARENA_CX, ARENA_CY, 20, ARENA_CX, ARENA_CY, 330);
        floorGrad.addColorStop(0, theme.floorTop);
        floorGrad.addColorStop(1, theme.floorBottom);
        ctx.fillStyle = floorGrad;
        ctx.fill();
        ctx.clip();

        // Tactical grid lines
        ctx.strokeStyle = theme.gridColor;
        ctx.lineWidth = 1;
        const step = 36;
        for (let x = pad; x <= ARENA_W - pad; x += step) {
            ctx.beginPath();
            ctx.moveTo(x, pad);
            ctx.lineTo(x, ARENA_H - pad);
            ctx.stroke();
        }
        for (let y = pad; y <= ARENA_H - pad; y += step) {
            ctx.beginPath();
            ctx.moveTo(pad, y);
            ctx.lineTo(ARENA_W - pad, y);
            ctx.stroke();
        }

        // Center battle emblem ring
        ctx.strokeStyle = theme.gridColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ARENA_CX, ARENA_CY, 95, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ARENA_CX, ARENA_CY, 185, 0, Math.PI * 2);
        ctx.stroke();

        // Ambient floating sparks/dust
        for (const d of this.ambientDots) {
            const alpha = 0.16 + 0.16 * Math.sin(this.time * 2.5 + d.phase);
            ctx.fillStyle = theme.ambientParticle;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Global Berserk / Overclock floor wash
        if (engine.berserkTimer > 0) {
            ctx.fillStyle = `rgba(244, 63, 94, ${0.07 + 0.04 * Math.sin(this.time * 12)})`;
            ctx.fillRect(pad, pad, size, size);
        } else if (engine.overclockTimer > 0) {
            ctx.fillStyle = `rgba(56, 189, 248, ${0.06 + 0.03 * Math.sin(this.time * 10)})`;
            ctx.fillRect(pad, pad, size, size);
        }

        ctx.restore();

        // Glowing Arena Outer Wall Border
        ctx.save();
        ctx.strokeStyle = engine.berserkTimer > 0 ? '#f43f5e' : (engine.overclockTimer > 0 ? '#38bdf8' : theme.ringColor);
        ctx.lineWidth = 3.5;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(pad, pad, size, size, 18);
        ctx.stroke();
        ctx.restore();
    }

    _drawDangerZone(ctx, engine, theme) {
        if (!engine.shrinkActive && engine.dangerRadius >= 375) return;

        ctx.save();
        // Clip to arena floor box
        ctx.beginPath();
        ctx.roundRect(WALL_PAD, WALL_PAD, ARENA_W - WALL_PAD * 2, ARENA_H - WALL_PAD * 2, 18);
        ctx.clip();

        // Shaded red storm outside safe circle using evenodd fill
        ctx.beginPath();
        ctx.rect(0, 0, ARENA_W, ARENA_H);
        ctx.arc(ARENA_CX, ARENA_CY, engine.dangerRadius, 0, Math.PI * 2, true);
        ctx.fillStyle = theme.dangerFill;
        ctx.fill('evenodd');

        // Pulsing danger ring border
        ctx.strokeStyle = theme.dangerStroke;
        ctx.lineWidth = 3 + Math.sin(this.time * 8) * 1.1;
        ctx.setLineDash([12, 7]);
        ctx.lineDashOffset = -this.time * 26;
        ctx.shadowColor = theme.dangerStroke;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(ARENA_CX, ARENA_CY, engine.dangerRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    _drawPickups(ctx, engine) {
        for (const pk of engine.pickups) {
            const bob = Math.sin(pk.pulse) * 2.5;
            const col = pk.type === 'heal' ? '#22c55e' : (pk.type === 'fury' ? '#fb923c' : '#38bdf8');
            ctx.save();
            ctx.translate(pk.x, pk.y + bob);

            // Outer aura
            ctx.strokeStyle = col;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.55;
            ctx.beginPath();
            ctx.arc(0, 0, pk.radius + 4 + Math.sin(pk.pulse * 1.5) * 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;

            // Core orb
            ctx.fillStyle = 'rgba(12, 16, 36, 0.88)';
            ctx.beginPath();
            ctx.arc(0, 0, pk.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4;
            ctx.stroke();

            // Crisp icon inside
            ctx.fillStyle = col;
            if (pk.type === 'heal') {
                ctx.fillRect(-2.5, -7, 5, 14);
                ctx.fillRect(-7, -2.5, 14, 5);
            } else {
                ctx.font = '700 12px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(pk.type === 'fury' ? '🔥' : '⚡', 0, 1);
            }
            ctx.restore();
        }
    }

    _drawBombs(ctx, engine) {
        for (const b of engine.bombs) {
            const ratio = Math.max(0, b.fuse / b.maxFuse);
            const flash = Math.sin((1 - ratio) * 32) > 0;
            ctx.save();
            ctx.translate(b.x, b.y);

            // Blast warning ring
            ctx.strokeStyle = flash ? 'rgba(239, 68, 68, 0.8)' : 'rgba(249, 115, 22, 0.35)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, 115 * (1 - ratio * 0.45), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Bomb body
            ctx.fillStyle = flash ? '#ef4444' : '#1e293b';
            ctx.beginPath();
            ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Countdown number
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.fuse.toFixed(1), 0, 0.5);
            ctx.restore();
        }
    }

    _drawWeaponTrails(ctx, engine) {
        for (const f of engine.fighters) {
            if (!f.alive || f.trail.length < 2) continue;
            const w = WEAPONS[f.weaponId] || WEAPONS.sword;
            const trailCol = engine.berserkTimer > 0 ? '#f43f5e' : (f.isBoss ? '#facc15' : w.glow);

            ctx.save();
            ctx.lineCap = 'round';
            for (let i = 1; i < f.trail.length; i++) {
                const p0 = f.trail[i - 1];
                const p1 = f.trail[i];
                const alpha = (i / f.trail.length) * 0.48 * p1.life;
                if (alpha <= 0.02) continue;
                ctx.strokeStyle = trailCol;
                ctx.globalAlpha = alpha;
                ctx.lineWidth = (i / f.trail.length) * (f.isBoss ? 12 : 7);
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    _drawProjectiles(ctx, engine) {
        for (const p of engine.projectiles) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 14;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    _drawFighters(ctx, engine) {
        const berserk = engine.berserkTimer > 0;
        const overclock = engine.overclockTimer > 0;

        for (const f of engine.fighters) {
            if (!f.alive) continue;
            const w = WEAPONS[f.weaponId] || WEAPONS.sword;

            ctx.save();
            ctx.translate(f.x, f.y);

            // 1. Draw rotating weapon(s) behind/attached to orb
            if (f.isBoss && f.bossWeapons) {
                for (let i = 0; i < f.bossWeapons.length; i++) {
                    const a = f.angle + (i * Math.PI * 2) / f.bossWeapons.length;
                    const bwId = f.bossWeapons[i];
                    ctx.save();
                    ctx.rotate(a);
                    drawWeapon(ctx, bwId, f.radius, WEAPONS[bwId].reach * 1.22, {
                        isBoss: true, berserk, overclock
                    });
                    ctx.restore();
                }
            } else {
                ctx.save();
                ctx.rotate(f.angle);
                drawWeapon(ctx, f.weaponId, f.radius, f.reach + (f.growthBonus || 0) * 0.6, {
                    berserk, overclock
                });
                ctx.restore();
            }

            // 2. Drop shadow under orb
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            ctx.beginPath();
            ctx.ellipse(2, f.radius * 0.35, f.radius * 0.96, f.radius * 0.88, 0, 0, Math.PI * 2);
            ctx.fill();

            // 3. Status auras (bleed / fury / boss glow)
            if (f.bleedTimer > 0) {
                ctx.strokeStyle = 'rgba(192, 132, 252, 0.8)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, f.radius + 5 + Math.sin(this.time * 14) * 1.5, 0, Math.PI * 2);
                ctx.stroke();
            }
            if (f.furyTimer > 0 || berserk) {
                ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(0, 0, f.radius + 4, 0, Math.PI * 2);
                ctx.stroke();
            }

            // 4. Main Orb Sphere Body (Flag in Royale, Boss Core in Boss, Glossy Weapon Orb in Duel/Challengers)
            if (f.country) {
                drawFlag(ctx, f.country.code, f.radius);
                // Glossy dome overlay on flag
                const gloss = ctx.createRadialGradient(-f.radius * 0.35, -f.radius * 0.35, 2, 0, 0, f.radius);
                gloss.addColorStop(0, 'rgba(255,255,255,0.42)');
                gloss.addColorStop(0.55, 'rgba(255,255,255,0.04)');
                gloss.addColorStop(1, 'rgba(0,0,0,0.34)');
                ctx.fillStyle = gloss;
                ctx.beginPath();
                ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
                ctx.fill();
            } else if (f.isBoss) {
                const bGrad = ctx.createRadialGradient(-12, -12, 4, 0, 0, f.radius);
                bGrad.addColorStop(0, '#fde047');
                bGrad.addColorStop(0.32, '#ef4444');
                bGrad.addColorStop(0.75, '#450a0a');
                bGrad.addColorStop(1, '#1c0404');
                ctx.fillStyle = bGrad;
                ctx.beginPath();
                ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
                ctx.fill();
            } else {
                const orbGrad = ctx.createRadialGradient(-f.radius * 0.35, -f.radius * 0.35, 2, 0, 0, f.radius);
                orbGrad.addColorStop(0, '#ffffff');
                orbGrad.addColorStop(0.25, w.glow);
                orbGrad.addColorStop(0.7, w.color);
                orbGrad.addColorStop(1, w.colorDark);
                ctx.fillStyle = orbGrad;
                ctx.beginPath();
                ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
                ctx.fill();
            }

            // White hit flash overlay
            if (f.hitFlash > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.82, f.hitFlash * 5)})`;
                ctx.beginPath();
                ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
                ctx.fill();
            }

            // 5. Outer Rim + Circular HP Ring
            ctx.strokeStyle = 'rgba(10, 12, 26, 0.78)';
            ctx.lineWidth = f.isBoss ? 5 : 3.6;
            ctx.beginPath();
            ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
            ctx.stroke();

            const hpFrac = Math.max(0, Math.min(1, f.hp / f.maxHp));
            const hpColor = hpFrac > 0.5 ? '#22c55e' : (hpFrac > 0.25 ? '#facc15' : '#ef4444');
            ctx.strokeStyle = hpColor;
            ctx.lineWidth = f.isBoss ? 4.2 : 2.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, f.radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpFrac);
            ctx.stroke();

            // 6. Crisp HP Number inside the Orb!
            const hpStr = String(Math.ceil(f.hp));
            const fontSize = f.isBoss ? 22 : (f.radius >= 26 ? 16 : (f.radius >= 21 ? 13 : 11));
            ctx.font = `900 ${fontSize}px "Space Grotesk", Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = f.isBoss ? 4.5 : 3.2;
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.strokeText(hpStr, 0, f.isBoss ? 2 : 0.5);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(hpStr, 0, f.isBoss ? 2 : 0.5);

            // Boss crown badge
            if (f.isBoss) {
                ctx.font = '700 15px Outfit, sans-serif';
                ctx.fillText('👑', 0, -f.radius * 0.48);
            }

            // 7. Dizzy Stun Stars
            if (f.stunTimer > 0) {
                ctx.fillStyle = '#fde047';
                ctx.font = '900 11px Outfit, sans-serif';
                for (let s = 0; s < 3; s++) {
                    const sa = this.time * 8 + (s * Math.PI * 2) / 3;
                    ctx.fillText('★', Math.cos(sa) * (f.radius * 0.65), -f.radius - 6 + Math.sin(sa) * 4);
                }
            }

            // 8. Compact Label Pill Below Orb (Duel, Boss, or Country Code in Royale)
            const tag = f.isBoss ? 'BOSS' : (f.country ? f.country.code : w.shortName.toUpperCase());
            const tagY = f.radius + 11;
            ctx.font = '800 9px Outfit, sans-serif';
            const tw = ctx.measureText(tag).width + 10;
            ctx.fillStyle = 'rgba(8, 10, 24, 0.72)';
            ctx.beginPath();
            ctx.roundRect(-tw / 2, tagY - 6, tw, 12, 6);
            ctx.fill();
            ctx.fillStyle = f.isBoss ? '#fde047' : '#f8fafc';
            ctx.fillText(tag, 0, tagY + 0.5);

            ctx.restore();
        }
    }

    _drawFX(ctx) {
        // Shockwave rings
        for (const sw of this.shockwaves) {
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = Math.max(0, sw.life);
            ctx.lineWidth = sw.lineWidth * sw.life;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Metallic sparks (streaks)
        for (const s of this.sparks) {
            const spd = Math.hypot(s.vx, s.vy) || 1;
            const nx = s.vx / spd;
            const ny = s.vy / spd;
            ctx.save();
            ctx.strokeStyle = s.color;
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x - nx * s.len, s.y - ny * s.len);
            ctx.stroke();
            ctx.restore();
        }

        // Particles
        for (const p of this.particles) {
            ctx.save();
            ctx.fillStyle = p.color;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * p.life), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Floating damage & perk popups
        for (const ft of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
            ctx.font = `900 ${ft.size}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    _drawOnCanvasKillFeed(ctx) {
        if (this.killToast.length === 0) return;
        ctx.save();
        let y = WALL_PAD + 14;
        for (const item of this.killToast) {
            const alpha = Math.min(1, item.life * 1.3);
            ctx.globalAlpha = alpha;
            ctx.font = '800 10.5px Outfit, sans-serif';
            const w = Math.min(250, ctx.measureText(item.text).width + 18);
            ctx.fillStyle = 'rgba(9, 11, 28, 0.76)';
            ctx.beginPath();
            ctx.roundRect(WALL_PAD + 10, y, w, 20, 999);
            ctx.fill();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = '#fef9c3';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.text, WALL_PAD + 19, y + 10.5);
            y += 24;
        }
        ctx.restore();
    }
}
