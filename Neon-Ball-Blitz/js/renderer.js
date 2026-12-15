// Neon Ball Blitz — High-DPI Neon Arcade Canvas Renderer & Visual FX Pool

class BlitzRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.particles = [];
        this.shockwaves = [];
        this.laserBeams = [];
        this.lightningArcs = [];
        this.floatingTexts = [];
        this.shakeMag = 0;
        this.time = 0;

        this.resize();
    }

    resize() {
        const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = this.canvas.getBoundingClientRect();
        const cssScale = rect.width > 0 ? rect.width / ARENA_W : 1;
        this.dpr = Math.min(3, Math.max(baseDpr, cssScale * baseDpr));
        this.canvas.width = Math.round(ARENA_W * this.dpr);
        this.canvas.height = Math.round(ARENA_H * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    clearFX() {
        this.particles = [];
        this.shockwaves = [];
        this.laserBeams = [];
        this.lightningArcs = [];
        this.floatingTexts = [];
        this.shakeMag = 0;
    }

    addShake(amount) {
        this.shakeMag = Math.min(18, Math.max(this.shakeMag, amount));
    }

    spawnShards(x, y, color, count = 14, big = false) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = (big ? 110 : 55) + Math.random() * (big ? 280 : 185);
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp - 35,
                size: (big ? 4 : 2.5) + Math.random() * (big ? 5.5 : 3.8),
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 14,
                color: i % 4 === 0 ? '#ffffff' : color,
                life: 1.0,
                decay: (big ? 0.9 : 1.5) + Math.random() * 0.7,
                square: i % 2 === 0
            });
        }
    }

    spawnShockwave(x, y, maxR, color, lineWidth = 5) {
        this.shockwaves.push({ x, y, r: 8, maxR, color, lineWidth, life: 1.0 });
    }

    spawnLaserBeam(x1, y1, x2, y2, color = '#00f5d4', width = 16) {
        this.laserBeams.push({ x1, y1, x2, y2, color, width, life: 1.0 });
    }

    spawnLightning(x1, y1, x2, y2, color = '#38bdf8') {
        const pts = [{ x: x1, y: y1 }];
        const segs = 5;
        for (let i = 1; i < segs; i++) {
            const t = i / segs;
            pts.push({
                x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 24,
                y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 24
            });
        }
        pts.push({ x: x2, y: y2 });
        this.lightningArcs.push({ pts, color, life: 1.0 });
    }

    spawnFloatingText(x, y, text, color = '#ffffff', scale = 1.0) {
        const cx = Math.max(66, Math.min(ARENA_W - 66, x));
        const cy = Math.max(54, Math.min(ARENA_H - 54, y));
        this.floatingTexts.push({ x: cx, y: cy, vy: -56, text, color, scale, life: 1.0 });
    }

    updateFX(dt) {
        this.time += dt;
        if (this.shakeMag > 0.1) this.shakeMag *= Math.pow(0.0014, dt);
        else this.shakeMag = 0;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
            p.rot += p.vrot * dt;
            p.life -= p.decay * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.life -= dt * 2.8;
            s.r += (s.maxR - s.r) * Math.min(1, dt * 12);
            if (s.life <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.laserBeams.length - 1; i >= 0; i--) {
            this.laserBeams[i].life -= dt * 3.8;
            if (this.laserBeams[i].life <= 0) this.laserBeams.splice(i, 1);
        }

        for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
            this.lightningArcs[i].life -= dt * 5.2;
            if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const f = this.floatingTexts[i];
            f.y += f.vy * dt;
            f.vy *= 0.95;
            f.life -= dt * 1.1;
            if (f.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    brickColor(brick, theme) {
        if (brick.kind === 'bomb') return '#f97316';
        if (brick.kind === 'boss') return brick.isTreasureBoss ? '#facc15' : theme.bossColor1;
        const idx = Math.min(theme.brickPalette.length - 1, Math.floor(Math.log2(Math.max(1, brick.hp))));
        return theme.brickPalette[idx];
    }

    render(state) {
        const ctx = this.ctx;
        const theme = THEMES[state.themeId];
        ctx.save();

        if (this.shakeMag > 0.2) {
            ctx.translate((Math.random() - 0.5) * 2 * this.shakeMag, (Math.random() - 0.5) * 2 * this.shakeMag);
        }

        // 1. Arena Backdrop + Cyber Grid
        const bg = ctx.createLinearGradient(0, 0, 0, ARENA_H);
        bg.addColorStop(0, theme.bgTop);
        bg.addColorStop(1, theme.bgBottom);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);

        ctx.strokeStyle = theme.gridColor;
        ctx.lineWidth = 1;
        for (let c = 0; c <= COLS; c++) {
            const x = BOARD_PAD_X + c * CELL_W;
            ctx.beginPath(); ctx.moveTo(x, BOARD_TOP); ctx.lineTo(x, DANGER_LINE_Y); ctx.stroke();
        }
        for (let r = 0; r <= 8; r++) {
            const y = BOARD_TOP + r * CELL_H;
            ctx.beginPath(); ctx.moveTo(BOARD_PAD_X, y); ctx.lineTo(ARENA_W - BOARD_PAD_X, y); ctx.stroke();
        }

        // Freeze overlay shimmer when Streamer Freeze is active
        if (state.freezeTurns > 0) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.fillRect(BOARD_PAD_X, BOARD_TOP, ARENA_W - BOARD_PAD_X * 2, DANGER_LINE_Y - BOARD_TOP);
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillStyle = '#bae6fd';
            ctx.textAlign = 'center';
            ctx.fillText(`❄️ FROZEN DESCENT (${state.freezeTurns} TURNS LEFT)`, ARENA_W / 2, 23);
        }

        // Arena Inner Border Frame
        ctx.strokeStyle = state.dangerRow
            ? `rgba(239, 68, 68, ${0.55 + 0.4 * Math.sin(this.time * 16)})`
            : theme.borderGlow;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(BOARD_PAD_X, BOARD_TOP, ARENA_W - BOARD_PAD_X * 2, ARENA_H - BOARD_TOP - 10);

        // 2. Danger Floor Line
        ctx.save();
        ctx.setLineDash([9, 7]);
        ctx.lineDashOffset = -this.time * (state.dangerRow ? 52 : 16);
        ctx.strokeStyle = state.dangerRow
            ? `rgba(239, 68, 68, ${0.65 + 0.35 * Math.sin(this.time * 16)})`
            : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = state.dangerRow ? 3 : 1.8;
        ctx.beginPath();
        ctx.moveTo(BOARD_PAD_X, DANGER_LINE_Y);
        ctx.lineTo(ARENA_W - BOARD_PAD_X, DANGER_LINE_Y);
        ctx.stroke();
        ctx.restore();

        // 3. Optional Plasma Side Bumpers Perk
        if (state.perks.bumpers > 0) {
            ctx.save();
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.shadowColor = '#22c55e';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.moveTo(BOARD_PAD_X + 6, DANGER_LINE_Y + 18);
            ctx.lineTo(BOARD_PAD_X + 20, LAUNCH_Y - 22);
            ctx.moveTo(ARENA_W - BOARD_PAD_X - 6, DANGER_LINE_Y + 18);
            ctx.lineTo(ARENA_W - BOARD_PAD_X - 20, LAUNCH_Y - 22);
            ctx.stroke();
            ctx.restore();
        }

        // 4. Interactive Nodes (+Ball, Lasers, Splitters)
        for (const n of state.nodes) {
            this.drawNode(ctx, n);
        }

        // 5. Bricks (Rect, Triangles, Bombs, 2x2 Bosses)
        for (const b of state.bricks) {
            this.drawBrick(ctx, b, theme);
        }

        // 6. Predictive Aim Trajectory Laser (during Aiming)
        if (state.phase === 'aiming' && state.aimPoints && state.aimPoints.length >= 2) {
            ctx.save();
            ctx.strokeStyle = state.plasmaActive ? '#facc15' : theme.borderGlow;
            ctx.lineWidth = 2.6;
            ctx.setLineDash([8, 7]);
            ctx.lineDashOffset = -this.time * 75;
            ctx.beginPath();
            ctx.moveTo(state.aimPoints[0].x, state.aimPoints[0].y);
            for (let i = 1; i < state.aimPoints.length; i++) {
                ctx.lineTo(state.aimPoints[i].x, state.aimPoints[i].y);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // Pulsing impact target ring at first bounce
            const imp = state.aimPoints[1];
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(imp.x, imp.y, 7 + Math.sin(this.time * 10) * 1.6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 7. Launch Turret & Next Landing Marker
        const lx = state.launchX;
        ctx.save();
        // Next launch landing indicator while shooting
        if (state.phase === 'shooting' && state.nextLaunchX !== null) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(state.nextLaunchX, LAUNCH_Y, 10, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Active shooter orb base
        const aura = ctx.createRadialGradient(lx, LAUNCH_Y, 2, lx, LAUNCH_Y, 22);
        aura.addColorStop(0, state.plasmaActive ? 'rgba(250, 204, 21, 0.7)' : 'rgba(0, 245, 212, 0.55)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(lx, LAUNCH_Y, 22, 0, Math.PI * 2); ctx.fill();

        this.drawBallBody(ctx, lx, LAUNCH_Y, BALL_R + 1.5, theme, state.plasmaActive, state.perks);

        // Remaining volley count label below turret
        const displayCount = state.phase === 'shooting' ? state.ballsToLaunch : state.effectiveVolleyCount;
        if (displayCount > 0) {
            ctx.font = '900 12px Space Grotesk, Outfit, sans-serif';
            ctx.fillStyle = state.doubleVolleyActive ? '#fde047' : '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText(`×${displayCount}`, lx, LAUNCH_Y + 21);
        }
        ctx.restore();

        // 8. Flying Balls + Luminous Comet Trails
        for (const ball of state.balls) {
            if (ball.trail.length > 1) {
                for (let i = 1; i < ball.trail.length; i++) {
                    const t = i / ball.trail.length;
                    ctx.strokeStyle = state.plasmaActive
                        ? `rgba(250, 204, 21, ${(t * 0.65).toFixed(2)})`
                        : (ball.isClone
                            ? `rgba(244, 114, 182, ${(t * 0.55).toFixed(2)})`
                            : `${theme.trailColor}${Math.round(t * 145).toString(16).padStart(2, '0')}`);
                    ctx.lineWidth = ball.r * 1.45 * t;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(ball.trail[i - 1].x, ball.trail[i - 1].y);
                    ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
                    ctx.stroke();
                }
            }
            this.drawBallBody(ctx, ball.x, ball.y, ball.r, theme, state.plasmaActive, state.perks, ball.isClone);
        }

        // 9. Laser Row/Col Beams
        for (const lb of this.laserBeams) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, lb.life);
            ctx.strokeStyle = lb.color;
            ctx.lineWidth = lb.width * lb.life;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(2, lb.width * 0.35 * lb.life);
            ctx.stroke();
            ctx.restore();
        }

        // 10. Chain Lightning Bolts
        for (const arc of this.lightningArcs) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, arc.life);
            ctx.strokeStyle = arc.color;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(arc.pts[0].x, arc.pts[0].y);
            for (let i = 1; i < arc.pts.length; i++) ctx.lineTo(arc.pts[i].x, arc.pts[i].y);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
        }

        // 11. Shockwaves
        for (const s of this.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.strokeStyle = s.color;
            ctx.lineWidth = Math.max(1, s.lineWidth * s.life);
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        // 12. Shattered Brick Shards
        for (const p of this.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.square) {
                const sz = p.size * p.life;
                ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
            } else {
                ctx.beginPath(); ctx.arc(0, 0, Math.max(1, p.size * p.life * 0.6), 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // 13. Kinetic Floating Popups
        for (const f of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, f.life * 1.4);
            ctx.translate(f.x, f.y);
            ctx.scale(f.scale, f.scale);
            ctx.font = '900 18px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(8, 8, 22, 0.88)';
            ctx.strokeText(f.text, 0, 0);
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, 0, 0);
            ctx.restore();
        }

        ctx.restore();
    }

    drawBallBody(ctx, x, y, r, theme, plasmaActive, perks, isClone = false) {
        ctx.save();
        ctx.fillStyle = plasmaActive ? '#fef08a' : (isClone ? '#f472b6' : theme.ballCore);
        ctx.shadowColor = plasmaActive ? '#f97316' : (perks.fireball > 0 ? '#f97316' : theme.ballGlow);
        ctx.shadowBlur = plasmaActive ? 14 : 9;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        if (theme.soccerBall && !plasmaActive) {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    drawBrick(ctx, b, theme) {
        const col = this.brickColor(b, theme);
        const flash = b.hitFlash;

        ctx.save();
        if (b.kind.startsWith('tri_')) {
            const x1 = b.x, y1 = b.y, x2 = b.x + b.w, y2 = b.y + b.h;
            let pts;
            let tx, ty;
            if (b.kind === 'tri_tl') { pts = [[x1,y1],[x2,y1],[x1,y2]]; tx = x1 + b.w * 0.34; ty = y1 + b.h * 0.36; }
            else if (b.kind === 'tri_tr') { pts = [[x1,y1],[x2,y1],[x2,y2]]; tx = x1 + b.w * 0.66; ty = y1 + b.h * 0.36; }
            else if (b.kind === 'tri_bl') { pts = [[x1,y1],[x1,y2],[x2,y2]]; tx = x1 + b.w * 0.34; ty = y1 + b.h * 0.68; }
            else { pts = [[x2,y1],[x2,y2],[x1,y2]]; tx = x1 + b.w * 0.66; ty = y1 + b.h * 0.68; }

            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            ctx.lineTo(pts[2][0], pts[2][1]);
            ctx.closePath();
            ctx.fillStyle = flash > 0.15 ? '#ffffff' : col;
            ctx.globalAlpha = 0.25;
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = flash > 0.15 ? '#ffffff' : col;
            ctx.lineWidth = 2.6;
            ctx.stroke();

            ctx.font = '900 14px Space Grotesk, Outfit, sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(b.hp), tx, ty);
            ctx.restore();
            return;
        }

        // Standard / Bomb / 2x2 Boss Brick
        const recoil = flash * 2.2;
        const bx = b.x + recoil * 0.5;
        const by = b.y + recoil * 0.5;
        const bw = b.w - recoil;
        const bh = b.h - recoil;
        const rad = b.kind === 'boss' ? 14 : 9;

        const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
        if (b.kind === 'boss') {
            grad.addColorStop(0, b.isTreasureBoss ? 'rgba(250, 204, 21, 0.38)' : 'rgba(244, 63, 94, 0.38)');
            grad.addColorStop(1, b.isTreasureBoss ? 'rgba(217, 119, 6, 0.52)' : 'rgba(124, 58, 237, 0.52)');
        } else {
            grad.addColorStop(0, `${col}44`);
            grad.addColorStop(1, `${col}22`);
        }

        ctx.fillStyle = flash > 0.2 ? 'rgba(255,255,255,0.68)' : grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, rad);
        ctx.fill();

        ctx.strokeStyle = flash > 0.2 ? '#ffffff' : col;
        ctx.lineWidth = b.kind === 'boss' ? 3.5 : 2.3;
        ctx.stroke();

        // Top glossy highlight bevel
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.roundRect(bx + 4, by + 3, bw - 8, 5, 3);
        ctx.fill();

        // Boss Icon + Armor Bar
        if (b.kind === 'boss') {
            ctx.font = '800 12px Outfit, sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.fillText(b.isTreasureBoss ? '👑 TREASURE BOSS' : '👑 ARMORED BOSS', bx + bw / 2, by + 22);

            ctx.font = '900 28px Space Grotesk, Outfit, sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(b.hp), bx + bw / 2, by + bh * 0.56);

            // Armor progress bar
            const pct = Math.max(0, b.hp / b.maxHp);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath(); ctx.roundRect(bx + 12, by + bh - 16, bw - 24, 8, 4); ctx.fill();
            ctx.fillStyle = b.isTreasureBoss ? '#fde047' : '#f43f5e';
            ctx.beginPath(); ctx.roundRect(bx + 12, by + bh - 16, (bw - 24) * pct, 8, 4); ctx.fill();
        } else if (b.kind === 'bomb') {
            ctx.font = '900 14px Space Grotesk, Outfit, sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`💣 ${b.hp}`, bx + bw / 2, by + bh / 2 + 1);
        } else {
            ctx.font = `900 ${b.hp >= 1000 ? 13 : 16}px Space Grotesk, Outfit, sans-serif`;
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(b.hp), bx + bw / 2, by + bh / 2 + 1);
        }

        ctx.restore();
    }

    drawNode(ctx, n) {
        const pulseR = n.r + Math.sin(n.pulse) * 2.2;
        ctx.save();
        ctx.translate(n.x, n.y);

        if (n.kind === 'plusball') {
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, pulseR, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+1', 0, 0.5);
        } else if (n.kind === 'laser_h' || n.kind === 'laser_v') {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
            ctx.beginPath(); ctx.arc(0, 0, pulseR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.fillStyle = '#e0f2fe';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(n.kind === 'laser_h' ? '↔' : '↕', 0, 1);
        } else if (n.kind === 'splitter') {
            ctx.rotate(n.pulse * 0.4);
            ctx.strokeStyle = '#f472b6';
            ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(0, -pulseR);
            ctx.lineTo(pulseR, 0);
            ctx.lineTo(0, pulseR);
            ctx.lineTo(-pulseR, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.rotate(-n.pulse * 0.4);
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.fillStyle = '#fce7f3';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('2X', 0, 1);
        }

        ctx.restore();
    }
}
