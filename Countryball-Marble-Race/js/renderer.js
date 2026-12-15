// Countryball Marble Race — High-DPI Canvas Renderer

class MarbleRaceRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.cssW = TRACK_W;
        this.cssH = VIEW_H;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        // Ambient particles for background polish
        this.bgParticles = [];
        for (let i = 0; i < 42; i++) {
            this.bgParticles.push({
                x: Math.random(),
                y: Math.random(),
                r: 1.2 + Math.random() * 2.8,
                speed: 0.015 + Math.random() * 0.045,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    syncSize() {
        const rect = this.canvas.getBoundingClientRect();
        const w = Math.max(200, Math.round(rect.width));
        const h = Math.max(260, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
            this.canvas.width = Math.round(w * dpr);
            this.canvas.height = Math.round(h * dpr);
        }
        this.dpr = dpr;
        this.cssW = w;
        this.cssH = h;

        // Fit TRACK_W x VIEW_H cleanly while maximizing vertical track view
        const scaleX = w / TRACK_W;
        const scaleY = h / VIEW_H;
        this.scale = Math.min(scaleX, scaleY);
        this.offsetX = (w - TRACK_W * this.scale) / 2;
        this.offsetY = (h - VIEW_H * this.scale) / 2;
    }

    screenToWorld(clientX, clientY, cameraY) {
        const rect = this.canvas.getBoundingClientRect();
        const lx = clientX - rect.left;
        const ly = clientY - rect.top;
        return {
            x: (lx - this.offsetX) / this.scale,
            y: (ly - this.offsetY) / this.scale + cameraY
        };
    }

    render(engine, themeId) {
        this.syncSize();
        const ctx = this.ctx;
        const theme = THEMES[themeId] || THEMES.stadium;
        const t = engine.elapsed;

        ctx.save();
        ctx.scale(this.dpr, this.dpr);

        // 1. Full-canvas animated themed background (fills solo 100vw x 100vh seamlessly!)
        this._drawBackdrop(ctx, theme, t, engine.cameraY);

        // 2. Transform into Logical Track Space
        ctx.save();
        ctx.translate(this.offsetX, this.offsetY);
        ctx.scale(this.scale, this.scale);

        // Clip cleanly to track viewport
        ctx.beginPath();
        ctx.rect(0, 0, TRACK_W, VIEW_H);
        ctx.clip();

        // Screen shake offset
        let sx = 0;
        let sy = 0;
        if (engine.shakeTime > 0) {
            const mag = engine.shakeMagnitude * Math.min(1, engine.shakeTime * 3.5);
            sx = (Math.random() - 0.5) * mag * 2;
            sy = (Math.random() - 0.5) * mag * 2;
        }

        // Track surface backdrop + distance stripes
        this._drawTrackSurface(ctx, theme, engine.cameraY, engine.finishY);

        // World-space camera transform
        ctx.save();
        ctx.translate(sx, sy - engine.cameraY);

        const viewTop = engine.cameraY - 90;
        const viewBot = engine.cameraY + VIEW_H + 90;

        // 3. Speed Boost Pads
        this._drawBoostPads(ctx, engine.boostPads, theme, t, viewTop, viewBot);

        // 4. Finish Line Checkered Banner
        if (engine.finishY >= viewTop - 60 && engine.finishY <= viewBot + 60) {
            this._drawFinishLine(ctx, engine.finishY, t);
        }

        // 5. Starting Gate Barrier
        if (engine.startGateY >= viewTop && engine.startGateY <= viewBot) {
            this._drawStartGate(ctx, engine.startGateY, engine.gateOpen, t);
        }

        // 6. Track Walls, Ramps & Funnels
        this._drawSegments(ctx, engine.segments, theme, viewTop, viewBot);

        // 7. Spinning Vortex (Chaos Deck)
        if (engine.timers.vortex > 0) {
            this._drawVortex(ctx, engine.vortexPos.x, engine.vortexPos.y, t);
        }

        // 8. Spinning Gears & Windmills
        this._drawGears(ctx, engine.gears, theme, viewTop, viewBot);

        // 9. Swinging Pendulums
        this._drawPendulums(ctx, engine.pendulums, theme, viewTop, viewBot);

        // 10. Pegs & Neon Bumpers
        this._drawPegs(ctx, engine.pegs, theme, viewTop, viewBot);
        this._drawBumpers(ctx, engine.bumpers, theme, viewTop, viewBot);

        // 11. Proximity Track Bombs
        this._drawBombs(ctx, engine.bombs, viewTop, viewBot);

        // 12. Countryball Marbles & Motion Trails
        this._drawMarbles(ctx, engine, viewTop, viewBot);

        // 13. Molten Lava Wave (Lava Mode)
        if (engine.mode === 'lava') {
            this._drawLavaWave(ctx, engine.lavaY, t, viewTop, viewBot);
        }

        // 14. Shockwaves & Particles
        this._drawShockwaves(ctx, engine.shockwaves);
        this._drawParticles(ctx, engine.particles);

        // 15. World Callouts
        this._drawCallouts(ctx, engine.callouts);

        ctx.restore(); // end camera transform

        // 16. Track Side Rim Glow Borders
        this._drawTrackBorders(ctx, theme);

        // 17. Cinematic Modifier Overlays (Slow-Mo vignette, Turbo speed lines)
        if (engine.timers.slowmo > 0) {
            this._drawSlowMoOverlay(ctx, t);
        }
        if (engine.timers.turbo > 0 || engine.timers.boost > 0) {
            this._drawSpeedLines(ctx, t, engine.timers.turbo > 0 ? '#22c55e' : '#fde047');
        }

        // 18. On-Canvas Live Top-5 Leader Overlay + Progress Rail
        this._drawTop5Overlay(ctx, engine);
        this._drawProgressRail(ctx, engine, theme);

        // 19. Countdown / Round Break Overlay on Canvas
        if (engine.phase === 'countdown') {
            this._drawCountdown(ctx, engine.countdown);
        } else if (engine.phase === 'round_break') {
            this._drawRoundBanner(ctx, engine.round, engine.qualifyCount);
        }

        ctx.restore(); // end track space
        ctx.restore(); // end dpr scale
    }

    _drawBackdrop(ctx, theme, t, cameraY) {
        const g = ctx.createLinearGradient(0, 0, 0, this.cssH);
        g.addColorStop(0, theme.bgTop);
        g.addColorStop(0.5, theme.bgMid);
        g.addColorStop(1, theme.bgBottom);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.cssW, this.cssH);

        // Theme-specific animated ambiance
        if (theme.id === 'stadium') {
            // Sweeping stadium floodlight cones
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 2; i++) {
                const bx = i === 0 ? this.cssW * 0.12 : this.cssW * 0.88;
                const sway = Math.sin(t * 0.7 + i * 2.1) * 0.22;
                const grad = ctx.createRadialGradient(bx, 0, 10, bx + sway * 260, this.cssH * 0.5, this.cssH * 0.75);
                grad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
                grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, this.cssW, this.cssH);
            }
            ctx.restore();
        } else if (theme.id === 'cyber') {
            // Neon parallax grid
            ctx.strokeStyle = 'rgba(0, 245, 212, 0.08)';
            ctx.lineWidth = 1;
            const step = 42;
            const shiftY = (-cameraY * 0.25) % step;
            for (let x = 0; x < this.cssW; x += step) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, this.cssH);
                ctx.stroke();
            }
            for (let y = shiftY; y < this.cssH; y += step) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(this.cssW, y);
                ctx.stroke();
            }
        } else if (theme.id === 'arctic') {
            // Shimmering aurora bands
            ctx.save();
            const grad = ctx.createLinearGradient(0, 0, this.cssW, this.cssH * 0.45);
            grad.addColorStop(0, 'rgba(52, 211, 153, 0.14)');
            grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
            grad.addColorStop(1, 'rgba(129, 140, 248, 0.14)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, this.cssH * 0.22);
            for (let x = 0; x <= this.cssW; x += 40) {
                const wave = Math.sin(x * 0.008 + t * 0.9) * 38;
                ctx.lineTo(x, this.cssH * 0.22 + wave);
            }
            ctx.lineTo(this.cssW, 0);
            ctx.lineTo(0, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // Floating ambient particles (embers, snow, stadium bokeh, cyber motes)
        ctx.save();
        for (const p of this.bgParticles) {
            const dir = theme.id === 'lava' ? -1 : 1;
            const py = ((p.y + t * p.speed * dir) % 1 + 1) % 1;
            const px = (p.x + Math.sin(t * 0.8 + p.phase) * 0.02 + 1) % 1;
            ctx.fillStyle = theme.id === 'lava'
                ? 'rgba(251, 146, 60, 0.35)'
                : theme.id === 'arctic'
                    ? 'rgba(224, 242, 254, 0.4)'
                    : 'rgba(255, 255, 255, 0.16)';
            ctx.beginPath();
            ctx.arc(px * this.cssW, py * this.cssH, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _drawTrackSurface(ctx, theme, cameraY, finishY) {
        ctx.fillStyle = theme.trackFill;
        ctx.fillRect(WALL_PAD, 0, TRACK_W - WALL_PAD * 2, VIEW_H);

        // Alternating scrolling pitch/track bands
        const bandH = 64;
        const firstBand = Math.floor(cameraY / bandH);
        const startY = -(cameraY % bandH);
        ctx.fillStyle = theme.trackStripe;
        for (let i = 0; i < Math.ceil(VIEW_H / bandH) + 2; i++) {
            if ((firstBand + i) % 2 === 0) {
                ctx.fillRect(WALL_PAD, startY + i * bandH, TRACK_W - WALL_PAD * 2, bandH);
            }
        }

        // Subtle center dashed lane line
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 18]);
        ctx.lineDashOffset = cameraY % 32;
        ctx.beginPath();
        ctx.moveTo(TRACK_W / 2, 0);
        ctx.lineTo(TRACK_W / 2, VIEW_H);
        ctx.stroke();
        ctx.restore();

        // Distance milestone watermarks (25%, 50%, 75%)
        const milestones = [0.25, 0.5, 0.75];
        ctx.save();
        ctx.font = '800 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        milestones.forEach((pct) => {
            const wy = 165 + (finishY - 165) * pct;
            const sy = wy - cameraY;
            if (sy > -20 && sy < VIEW_H + 20) {
                ctx.strokeStyle = 'rgba(255,255,255,0.12)';
                ctx.lineWidth = 1;
                ctx.setLineDash([5, 6]);
                ctx.beginPath();
                ctx.moveTo(WALL_PAD + 8, sy);
                ctx.lineTo(TRACK_W - WALL_PAD - 8, sy);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = 'rgba(255,255,255,0.34)';
                ctx.fillText(`— ${Math.round(pct * 100)}% COURSE —`, TRACK_W / 2, sy - 5);
            }
        });
        ctx.restore();
    }

    _drawTrackBorders(ctx, theme) {
        ctx.save();
        ctx.strokeStyle = theme.wallColor;
        ctx.lineWidth = 4;
        ctx.shadowColor = theme.wallGlow;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(WALL_PAD, 0);
        ctx.lineTo(WALL_PAD, VIEW_H);
        ctx.moveTo(TRACK_W - WALL_PAD, 0);
        ctx.lineTo(TRACK_W - WALL_PAD, VIEW_H);
        ctx.stroke();
        ctx.restore();
    }

    _drawStartGate(ctx, y, isOpen, t) {
        ctx.save();
        if (!isOpen) {
            const pulse = 0.65 + 0.35 * Math.sin(t * 14);
            ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
            ctx.lineWidth = 6;
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.moveTo(WALL_PAD + 4, y);
            ctx.lineTo(TRACK_W - WALL_PAD - 4, y);
            ctx.stroke();
        } else {
            ctx.strokeStyle = 'rgba(34, 197, 94, 0.25)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 8]);
            ctx.beginPath();
            ctx.moveTo(WALL_PAD + 4, y);
            ctx.lineTo(TRACK_W - WALL_PAD - 4, y);
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawBoostPads(ctx, pads, theme, t, viewTop, viewBot) {
        for (const pad of pads) {
            if (pad.y + pad.h < viewTop || pad.y > viewBot) continue;
            ctx.save();
            ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
            ctx.strokeStyle = theme.boostColor;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 8);
            ctx.fill();
            ctx.stroke();

            // Animated scrolling chevrons pointing in boost direction
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 8);
            ctx.clip();

            const cx = pad.x + pad.w / 2;
            const cy = pad.y + pad.h / 2;
            const dirAng = Math.atan2(pad.fy, pad.fx);
            ctx.translate(cx, cy);
            ctx.rotate(dirAng - Math.PI / 2);

            const span = Math.max(pad.w, pad.h);
            const spacing = 22;
            const offset = (t * 95) % spacing;
            ctx.strokeStyle = theme.boostColor;
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            for (let y = -span; y <= span; y += spacing) {
                const yy = y + offset;
                ctx.beginPath();
                ctx.moveTo(-12, yy - 7);
                ctx.lineTo(0, yy + 5);
                ctx.lineTo(12, yy - 7);
                ctx.stroke();
            }
            ctx.restore();
            ctx.restore();
        }
    }

    _drawSegments(ctx, segments, theme, viewTop, viewBot) {
        ctx.save();
        ctx.lineCap = 'round';
        for (const seg of segments) {
            if (seg.type === 'wall' && (seg.ax === WALL_PAD || seg.ax === TRACK_W - WALL_PAD)) continue;
            const minY = Math.min(seg.ay, seg.by);
            const maxY = Math.max(seg.ay, seg.by);
            if (maxY < viewTop || minY > viewBot) continue;

            // Outer glow
            ctx.strokeStyle = seg.type === 'funnel' ? '#f59e0b' : theme.rampEdge;
            ctx.lineWidth = 8;
            ctx.shadowColor = seg.type === 'funnel' ? 'rgba(245, 158, 11, 0.5)' : theme.wallGlow;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(seg.ax, seg.ay);
            ctx.lineTo(seg.bx, seg.by);
            ctx.stroke();

            // Bright metallic core highlight
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(seg.ax, seg.ay);
            ctx.lineTo(seg.bx, seg.by);
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawPegs(ctx, pegs, theme, viewTop, viewBot) {
        for (const p of pegs) {
            if (p.y + p.r < viewTop || p.y - p.r > viewBot) continue;
            const glow = p.hitFlash > 0;
            ctx.save();
            if (glow) {
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 16;
            }
            const r = p.r + p.hitFlash * 2.5;
            const grad = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, 1, p.x, p.y, r);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.5, glow ? '#fde047' : theme.pegFill);
            grad.addColorStop(1, '#0f172a');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = theme.pegRing;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawBumpers(ctx, bumpers, theme, viewTop, viewBot) {
        for (const b of bumpers) {
            if (b.y + b.r < viewTop || b.y - b.r > viewBot) continue;
            ctx.save();
            const r = b.r + b.hitFlash * 5.5;
            ctx.shadowColor = b.hitFlash > 0.1 ? '#fde047' : theme.bumperFill;
            ctx.shadowBlur = 14 + b.hitFlash * 14;

            const grad = ctx.createRadialGradient(b.x - r * 0.25, b.y - r * 0.25, 2, b.x, b.y, r);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, b.hitFlash > 0.2 ? '#fde047' : theme.bumperFill);
            grad.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = theme.bumperRing;
            ctx.lineWidth = 2.6;
            ctx.stroke();

            // Inner neon ring
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(b.x, b.y, r * 0.56, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawGears(ctx, gears, theme, viewTop, viewBot) {
        for (const g of gears) {
            if (g.y + g.radius < viewTop || g.y - g.radius > viewBot) continue;
            ctx.save();
            ctx.translate(g.x, g.y);
            ctx.rotate(g.angle);

            if (g.type === 'gear') {
                // Metallic toothed gear wheel
                ctx.fillStyle = theme.gearFill;
                ctx.strokeStyle = theme.gearEdge;
                ctx.lineWidth = 2.2;
                ctx.shadowColor = theme.wallGlow;
                ctx.shadowBlur = 10;

                // Draw radial blades/teeth
                for (let i = 0; i < g.blades; i++) {
                    const a = (i * Math.PI * 2) / g.blades;
                    ctx.save();
                    ctx.rotate(a);
                    ctx.beginPath();
                    ctx.roundRect(g.hubR * 0.4, -7.5, g.radius - g.hubR * 0.4, 15, 5);
                    ctx.fill();
                    ctx.stroke();
                    // Metallic highlight stripe
                    ctx.fillStyle = 'rgba(255,255,255,0.22)';
                    ctx.fillRect(g.hubR * 0.6, -2.5, g.radius - g.hubR * 0.9, 4);
                    ctx.fillStyle = theme.gearFill;
                    ctx.restore();
                }

                // Inner ring rim
                ctx.beginPath();
                ctx.arc(0, 0, g.radius * 0.56, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else {
                // 4-Blade Cross Windmill
                ctx.shadowColor = theme.wallGlow;
                ctx.shadowBlur = 10;
                for (let i = 0; i < g.blades; i++) {
                    const a = (i * Math.PI * 2) / g.blades;
                    ctx.save();
                    ctx.rotate(a);
                    ctx.fillStyle = theme.gearFill;
                    ctx.strokeStyle = theme.gearEdge;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.roundRect(0, -6, g.radius, 12, 6);
                    ctx.fill();
                    ctx.stroke();

                    // Tip accent cap
                    ctx.fillStyle = theme.gearHub;
                    ctx.beginPath();
                    ctx.arc(g.radius - 6, 0, 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            // Glowing Center Axle Hub
            ctx.shadowBlur = 12;
            ctx.shadowColor = theme.gearHub;
            ctx.fillStyle = theme.gearHub;
            ctx.beginPath();
            ctx.arc(0, 0, g.hubR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, 0, g.hubR * 0.42, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    _drawPendulums(ctx, pendulums, theme, viewTop, viewBot) {
        for (const p of pendulums) {
            if (p.py + p.len + p.bobR < viewTop || p.py - 20 > viewBot) continue;
            ctx.save();
            // Arm rod
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(p.px, p.py);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();

            // Pivot mount
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(p.px, p.py, 7, 0, Math.PI * 2);
            ctx.fill();

            // Glowing wrecking bob
            ctx.shadowColor = theme.pendulumColor;
            ctx.shadowBlur = 14;
            const grad = ctx.createRadialGradient(p.x - 5, p.y - 5, 2, p.x, p.y, p.bobR);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.4, theme.pendulumColor);
            grad.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.bobR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawBombs(ctx, bombs, viewTop, viewBot) {
        for (const b of bombs) {
            if (b.y + 40 < viewTop || b.y - 40 > viewBot) continue;
            const p = 0.5 + 0.5 * Math.sin(b.pulse);
            ctx.save();
            // Blast danger ring
            ctx.strokeStyle = `rgba(244, 63, 94, ${0.22 + p * 0.35})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r + 14 + p * 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Bomb sphere
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = p > 0.5 ? '#fde047' : '#f43f5e';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Glowing core dot
            ctx.fillStyle = p > 0.5 ? '#fde047' : '#ef4444';
            ctx.beginPath();
            ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    _drawVortex(ctx, x, y, t) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 4.5);
        for (let i = 0; i < 4; i++) {
            const r = 32 + i * 38;
            ctx.strokeStyle = `rgba(0, 245, 212, ${0.42 - i * 0.08})`;
            ctx.lineWidth = 3 - i * 0.4;
            ctx.beginPath();
            ctx.arc(0, 0, r, i * 1.1, i * 1.1 + Math.PI * 1.25);
            ctx.stroke();
        }
        const core = ctx.createRadialGradient(0, 0, 4, 0, 0, 68);
        core.addColorStop(0, 'rgba(0, 245, 212, 0.55)');
        core.addColorStop(1, 'rgba(0, 245, 212, 0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawFinishLine(ctx, y, t) {
        const L = WALL_PAD;
        const W = TRACK_W - WALL_PAD * 2;
        const sq = 16;
        const cols = Math.ceil(W / sq);

        ctx.save();
        // Golden finish spotlight glow
        const glow = ctx.createLinearGradient(0, y - 42, 0, y + 48);
        glow.addColorStop(0, 'rgba(250, 204, 21, 0)');
        glow.addColorStop(0.5, 'rgba(250, 204, 21, 0.25)');
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(L, y - 42, W, 90);

        // Two-row checkered strip
        for (let row = 0; row < 2; row++) {
            for (let col = 0; col < cols; col++) {
                const x = L + col * sq;
                const w = Math.min(sq, L + W - x);
                ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#0f172a';
                ctx.fillRect(x, y - sq + row * sq, w, sq);
            }
        }

        // Top & bottom neon gold rails
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(L, y - sq);
        ctx.lineTo(L + W, y - sq);
        ctx.moveTo(L, y + sq);
        ctx.lineTo(L + W, y + sq);
        ctx.stroke();

        // Pulsing FINISH text pill
        const pulse = 0.92 + 0.08 * Math.sin(t * 7);
        ctx.save();
        ctx.translate(TRACK_W / 2, y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-58, -12, 116, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fde047';
        ctx.font = '900 12px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🏁 FINISH LINE', 0, 1);
        ctx.restore();
        ctx.restore();
    }

    _drawLavaWave(ctx, lavaY, t, viewTop, viewBot) {
        if (lavaY < viewTop - 60) return;
        const L = WALL_PAD;
        const R = TRACK_W - WALL_PAD;
        const topDraw = Math.min(viewTop - 40, lavaY - 400);

        ctx.save();
        // Glowing danger heat haze below lava surface
        const haze = ctx.createLinearGradient(0, lavaY, 0, lavaY + 85);
        haze.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
        haze.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = haze;
        ctx.fillRect(L, lavaY, R - L, 85);

        // Molten lava polygon body
        const grad = ctx.createLinearGradient(0, lavaY - 120, 0, lavaY + 14);
        grad.addColorStop(0, '#7f1d1d');
        grad.addColorStop(0.55, '#dc2626');
        grad.addColorStop(0.85, '#f97316');
        grad.addColorStop(1, '#fef08a');
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(L, topDraw);
        ctx.lineTo(R, topDraw);
        ctx.lineTo(R, lavaY);
        for (let x = R; x >= L; x -= 14) {
            const wave = Math.sin(x * 0.045 + t * 6.5) * 6 + Math.cos(x * 0.09 - t * 4.2) * 3.5;
            ctx.lineTo(x, lavaY + wave);
        }
        ctx.closePath();
        ctx.fill();

        // Bright incandescent crust line
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        for (let x = L; x <= R; x += 14) {
            const wave = Math.sin(x * 0.045 + t * 6.5) * 6 + Math.cos(x * 0.09 - t * 4.2) * 3.5;
            if (x === L) ctx.moveTo(x, lavaY + wave);
            else ctx.lineTo(x, lavaY + wave);
        }
        ctx.stroke();

        // Warning text on lava front
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.font = '900 12px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔥 MOLTEN LAVA WALL — SURVIVE! 🔥', TRACK_W / 2, lavaY - 18);
        ctx.restore();
    }

    _drawMarbles(ctx, engine, viewTop, viewBot) {
        const standings = engine.getStandings();
        const rankMap = new Map();
        standings.forEach((m, idx) => rankMap.set(m.code, idx + 1));

        for (const m of engine.marbles) {
            if (!m.alive) continue;
            if (m.y + m.r + 30 < viewTop || m.y - m.r - 30 > viewBot) continue;

            const rank = rankMap.get(m.code) || 99;
            const isCheered = engine.cheeredCode === m.code;

            // Motion Trail
            if (m.trail.length > 1) {
                ctx.save();
                for (let i = 0; i < m.trail.length; i++) {
                    const pt = m.trail[i];
                    const ratio = (i + 1) / m.trail.length;
                    ctx.fillStyle = m.boostGlow > 0.2 ? '#fde047' : m.accent;
                    ctx.globalAlpha = ratio * (m.boostGlow > 0.2 ? 0.42 : 0.24);
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, m.r * ratio * 0.78, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            // Rank #1–#3 or Cheered Aura Ring
            if (rank <= 3 || isCheered || m.boostGlow > 0.25) {
                ctx.save();
                const auraColor = isCheered
                    ? '#fde047'
                    : rank === 1
                        ? '#facc15'
                        : rank === 2
                            ? '#e2e8f0'
                            : rank === 3
                                ? '#fb923c'
                                : '#38bdf8';
                ctx.strokeStyle = auraColor;
                ctx.lineWidth = isCheered || rank === 1 ? 2.8 : 2;
                ctx.shadowColor = auraColor;
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(m.x, m.y, m.r + 3.2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Crisp Procedural Flag Marble Sprite
            const sprite = getFlagSprite(m.code, 72);
            ctx.save();
            ctx.translate(m.x, m.y);
            // Gentle bounded tilt from velocity so flags feel alive yet stay instantly readable!
            const wobble = Math.max(-0.32, Math.min(0.32, m.vx * 0.00075));
            ctx.rotate(wobble);
            ctx.drawImage(sprite, -m.r, -m.r, m.r * 2, m.r * 2);

            // Crisp outer glass rim
            ctx.strokeStyle = m.hitFlash > 0.2 ? '#ffffff' : 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = m.hitFlash > 0.2 ? 2.2 : 1.3;
            ctx.beginPath();
            ctx.arc(0, 0, m.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // Crisp Country Code Pill Badge below marble
            ctx.save();
            const pillY = m.y + m.r + 7;
            ctx.fillStyle = isCheered ? 'rgba(250, 204, 21, 0.95)' : 'rgba(7, 10, 24, 0.84)';
            ctx.strokeStyle = isCheered ? '#ffffff' : (rank === 1 ? '#facc15' : 'rgba(255,255,255,0.28)');
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(m.x - 15, pillY - 6, 30, 12, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isCheered ? '#0f172a' : '#ffffff';
            ctx.font = '800 8px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(m.code, m.x, pillY + 0.4);
            ctx.restore();
        }
    }

    _drawShockwaves(ctx, waves) {
        ctx.save();
        for (const s of waves) {
            ctx.strokeStyle = s.color;
            ctx.globalAlpha = Math.max(0, s.alpha);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawParticles(ctx, particles) {
        ctx.save();
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
            ctx.fillStyle = p.color;
            if (p.confetti) {
                ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r * 1.4, p.r * 0.8);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    _drawCallouts(ctx, callouts) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const c of callouts) {
            const alpha = Math.min(1, c.life / 0.45);
            const pop = c.life > c.maxLife - 0.16 ? 1.15 : 1.0;
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.scale(c.scale * pop, c.scale * pop);
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.font = '900 15px Outfit, sans-serif';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(5, 8, 22, 0.9)';
            ctx.strokeText(c.text, 0, 0);
            ctx.fillStyle = c.color;
            ctx.fillText(c.text, 0, 0);
            ctx.restore();
        }
        ctx.restore();
    }

    _drawSlowMoOverlay(ctx, t) {
        ctx.save();
        const grad = ctx.createRadialGradient(TRACK_W / 2, VIEW_H / 2, VIEW_H * 0.25, TRACK_W / 2, VIEW_H / 2, VIEW_H * 0.65);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(1, `rgba(56, 189, 248, ${0.22 + 0.06 * Math.sin(t * 8)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, TRACK_W, VIEW_H);
        ctx.restore();
    }

    _drawSpeedLines(ctx, t, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
            const x = i < 5 ? WALL_PAD + 6 + i * 9 : TRACK_W - WALL_PAD - 6 - (i - 5) * 9;
            const y = ((t * 950 + i * 137) % (VIEW_H + 120)) - 60;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 48);
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawTop5Overlay(ctx, engine) {
        const standings = engine.getStandings().slice(0, 5);
        if (!standings.length) return;

        const boxW = 116;
        const rowH = 21;
        const boxH = 24 + standings.length * rowH;
        const x = WALL_PAD + 8;
        const y = 10;

        ctx.save();
        ctx.fillStyle = 'rgba(6, 10, 26, 0.76)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x, y, boxW, boxH, 11);
        ctx.fill();
        ctx.stroke();

        // Header
        ctx.fillStyle = '#fde047';
        ctx.font = '900 9px Outfit, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const headerText = engine.mode === 'elimination'
            ? `RD ${engine.round}/${engine.maxRounds} • TOP 5`
            : engine.mode === 'lava'
                ? `LAVA • ${engine.marbles.filter((m) => m.alive).length} LEFT`
                : 'LIVE TOP 5';
        ctx.fillText(headerText, x + 9, y + 12);

        standings.forEach((m, idx) => {
            const ry = y + 23 + idx * rowH;
            const pct = m.finished
                ? 1
                : Math.max(0, Math.min(1, (m.y - engine.startGateY) / Math.max(1, engine.finishY - engine.startGateY)));

            // Rank number
            ctx.fillStyle = idx === 0 ? '#fde047' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : '#94a3b8';
            ctx.font = '800 10px Outfit, sans-serif';
            ctx.fillText(`${idx + 1}`, x + 8, ry + 8);

            // Crisp mini flag
            const spr = getFlagSprite(m.code, 48);
            ctx.drawImage(spr, x + 21, ry + 1, 14, 14);

            // Code
            ctx.fillStyle = m.alive ? '#ffffff' : '#f87171';
            ctx.font = '800 10px Outfit, sans-serif';
            ctx.fillText(m.code, x + 39, ry + 8);

            // Mini progress bar
            const barX = x + 68;
            const barW = 39;
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(barX, ry + 5, barW, 5);
            ctx.fillStyle = m.finished ? '#22c55e' : (idx === 0 ? '#fde047' : '#38bdf8');
            ctx.fillRect(barX, ry + 5, barW * pct, 5);
        });
        ctx.restore();
    }

    _drawProgressRail(ctx, engine, theme) {
        // Slim vertical course minimap on right edge of track
        const railX = TRACK_W - WALL_PAD - 10;
        const railTop = 18;
        const railH = 132;
        ctx.save();
        ctx.fillStyle = 'rgba(6, 10, 26, 0.72)';
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(railX - 4, railTop, 8, railH, 4);
        ctx.fill();
        ctx.stroke();

        // Lava line on minimap if lava mode
        if (engine.mode === 'lava') {
            const lavaPct = Math.max(0, Math.min(1, (engine.lavaY - engine.startGateY) / Math.max(1, engine.finishY - engine.startGateY)));
            ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.fillRect(railX - 3, railTop + 1, 6, Math.max(2, railH * lavaPct));
        }

        // Marble dots on minimap
        for (const m of engine.marbles) {
            if (!m.alive) continue;
            const pct = Math.max(0, Math.min(1, (m.y - engine.startGateY) / Math.max(1, engine.finishY - engine.startGateY)));
            const dy = railTop + 3 + pct * (railH - 6);
            ctx.fillStyle = engine.cheeredCode === m.code ? '#fde047' : m.accent;
            ctx.beginPath();
            ctx.arc(railX, dy, engine.cheeredCode === m.code ? 3.5 : 2.1, 0, Math.PI * 2);
            ctx.fill();
        }

        // Finish dot
        ctx.fillStyle = '#fde047';
        ctx.fillRect(railX - 4, railTop + railH - 3, 8, 3);
        ctx.restore();
    }

    _drawCountdown(ctx, countdown) {
        const num = Math.max(1, Math.ceil(countdown / 0.52));
        const frac = (countdown / 0.52) % 1;
        const scale = 0.85 + frac * 0.45;
        ctx.save();
        ctx.translate(TRACK_W / 2, VIEW_H * 0.44);
        ctx.scale(scale, scale);
        ctx.font = '900 72px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 8;
        ctx.strokeStyle = 'rgba(5, 8, 22, 0.92)';
        ctx.strokeText(String(num), 0, 0);
        ctx.fillStyle = num === 1 ? '#22c55e' : '#fde047';
        ctx.fillText(String(num), 0, 0);
        ctx.restore();
    }

    _drawRoundBanner(ctx, round, qualifyCount) {
        ctx.save();
        ctx.fillStyle = 'rgba(6, 10, 26, 0.84)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(TRACK_W / 2 - 145, VIEW_H * 0.4 - 38, 290, 76, 16);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fde047';
        ctx.font = '900 20px Outfit, sans-serif';
        ctx.fillText(`ROUND ${round} COMPLETE!`, TRACK_W / 2, VIEW_H * 0.4 - 10);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 13px Outfit, sans-serif';
        ctx.fillText(`Next Heat: Top ${qualifyCount} Nations`, TRACK_W / 2, VIEW_H * 0.4 + 16);
        ctx.restore();
    }
}
