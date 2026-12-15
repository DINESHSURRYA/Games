// World Cup Knockout Live — High-DPI Broadcast Stadium Pitch Renderer & FX Engine

class PitchRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.viewW = PITCH_W;
        this.viewH = PITCH_H;
        this.scale = 1;
        this.ox = 0;
        this.oy = 0;

        this.time = 0;
        this.shakeMag = 0;
        this.goalFlash = 0;
        this.goalFlashColor = '#fde047';

        this.particles = [];
        this.confetti = [];
        this.shockwaves = [];
        this.floatingTexts = [];

        this.rainDrops = Array.from({ length: 75 }, () => ({
            x: Math.random() * PITCH_W,
            y: Math.random() * PITCH_H,
            len: 10 + Math.random() * 14,
            speed: 440 + Math.random() * 240
        }));

        this.dustMotes = Array.from({ length: 42 }, () => ({
            x: Math.random() * PITCH_W,
            y: Math.random() * PITCH_H,
            r: 1 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
            speed: 12 + Math.random() * 22
        }));

        this.resize();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const cssW = Math.max(200, Math.round(rect.width || PITCH_W));
        const cssH = Math.max(140, Math.round(rect.height || PITCH_H));
        this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

        this.canvas.width = Math.round(cssW * this.dpr);
        this.canvas.height = Math.round(cssH * this.dpr);
        this.viewW = cssW;
        this.viewH = cssH;

        const sx = cssW / PITCH_W;
        const sy = cssH / PITCH_H;
        this.scale = Math.min(sx, sy);
        this.ox = (cssW - PITCH_W * this.scale) * 0.5;
        this.oy = (cssH - PITCH_H * this.scale) * 0.5;
    }

    screenToWorld(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const cx = clientX - rect.left;
        const cy = clientY - rect.top;
        return {
            x: (cx - this.ox) / Math.max(0.001, this.scale),
            y: (cy - this.oy) / Math.max(0.001, this.scale)
        };
    }

    clearFX() {
        this.particles = [];
        this.confetti = [];
        this.shockwaves = [];
        this.floatingTexts = [];
        this.shakeMag = 0;
        this.goalFlash = 0;
    }

    addShake(mag) {
        this.shakeMag = Math.min(18, Math.max(this.shakeMag, mag));
    }

    spawnGoalBurst(x, y, team, label = 'GOAL!') {
        this.addShake(14);
        this.goalFlash = 1.0;
        this.goalFlashColor = team ? (team.accent || team.primary) : '#fde047';

        const colors = [
            team ? team.primary : '#fde047',
            team ? team.secondary : '#ffffff',
            team ? team.accent : '#38bdf8',
            '#fde047',
            '#ffffff'
        ];

        // Confetti burst across pitch & goal mouth
        for (let i = 0; i < 85; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 90 + Math.random() * 340;
            this.confetti.push({
                x: x + (Math.random() - 0.5) * 35,
                y: y + (Math.random() - 0.5) * 60,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 70,
                w: 5 + Math.random() * 6,
                h: 3 + Math.random() * 4,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 14,
                color: colors[i % colors.length],
                life: 1.0,
                decay: 0.45 + Math.random() * 0.4
            });
        }

        // Expanding shockwaves
        this.shockwaves.push({
            x, y, r: 14, maxR: 230, color: '#fde047', lineWidth: 7, life: 1.0
        });
        this.shockwaves.push({
            x, y, r: 8, maxR: 160, color: team ? team.primary : '#ffffff', lineWidth: 4, life: 1.0
        });

        this.spawnText(FIELD.cx, FIELD.cy - 20, label, '#fde047', 34);
    }

    spawnSparkBurst(x, y, color, count = 18, speed = 220) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 40 + Math.random() * speed;
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                r: 2 + Math.random() * 3.5,
                color: i % 3 === 0 ? '#ffffff' : color,
                life: 1.0,
                decay: 1.4 + Math.random() * 0.9
            });
        }
    }

    spawnShockwave(x, y, color = '#fde047', maxR = 140) {
        this.shockwaves.push({
            x, y, r: 10, maxR, color, lineWidth: 5, life: 1.0
        });
        this.spawnSparkBurst(x, y, color, 16, 190);
    }

    spawnText(x, y, text, color = '#ffffff', size = 22) {
        this.floatingTexts.push({
            x, y, text, color, size, life: 1.0, vy: -46
        });
    }

    updateFX(dt) {
        this.time += dt;
        this.shakeMag = Math.max(0, this.shakeMag - dt * 36);
        this.goalFlash = Math.max(0, this.goalFlash - dt * 1.6);

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.94;
            p.vy *= 0.94;
            p.life -= p.decay * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.confetti.length - 1; i >= 0; i--) {
            const c = this.confetti[i];
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.vy += 220 * dt;
            c.vx *= 0.985;
            c.rot += c.vrot * dt;
            c.life -= c.decay * dt;
            if (c.life <= 0) this.confetti.splice(i, 1);
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.life -= dt * 2.2;
            s.r += (s.maxR - s.r) * Math.min(1, dt * 8);
            if (s.life <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const t = this.floatingTexts[i];
            t.y += t.vy * dt;
            t.vy *= 0.94;
            t.life -= dt * 0.92;
            if (t.life <= 0) this.floatingTexts.splice(i, 1);
        }

        // Rain & dust animation
        for (const r of this.rainDrops) {
            r.x -= r.speed * 0.25 * dt;
            r.y += r.speed * dt;
            if (r.y > PITCH_H) { r.y = -12; r.x = Math.random() * (PITCH_W + 100); }
            if (r.x < -20) r.x = PITCH_W + 10;
        }
        for (const m of this.dustMotes) {
            m.y -= m.speed * dt;
            m.x += Math.sin(this.time * 1.5 + m.phase) * 14 * dt;
            if (m.y < -10) { m.y = PITCH_H + 10; m.x = Math.random() * PITCH_W; }
        }
    }

    render(engine, stadium, extraInfo = {}) {
        const ctx = this.ctx;
        ctx.save();
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        // 1. Full-bleed stadium surround backdrop (fills entire viewport in solo & shorts!)
        const bgGrad = ctx.createLinearGradient(0, 0, 0, this.viewH);
        bgGrad.addColorStop(0, stadium.surroundTop);
        bgGrad.addColorStop(1, stadium.surroundBot);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        // Subtle stadium crowd seats texture in outer margin
        this._drawStadiumSurroundLights(ctx, stadium);

        // Apply uniform pitch transform + screen shake
        const shakeX = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
        const shakeY = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
        ctx.translate(this.ox + shakeX * this.scale, this.oy + shakeY * this.scale);
        ctx.scale(this.scale, this.scale);

        // 2. Pitch turf, stripes, markings & chaos surface overlays
        this._drawPitch(ctx, engine, stadium);

        // 3. Goals & rippling nets (back layer)
        this._drawGoals(ctx, engine, stadium);

        // 4. Midfield Tornado Vortex (if active)
        if (engine.chaos.tornado > 0) {
            this._drawTornado(ctx, engine);
        }

        // 5. Entities: either Penalty Shootout stage OR 2v2 Live Match
        if (engine.phase === 'penalty' && engine.pen) {
            this._drawPenaltyScene(ctx, engine, stadium);
        } else {
            this._drawLivePlayersAndBalls(ctx, engine);
        }

        // 6. Shockwaves, sparks, confetti, floating callouts
        this._drawFX(ctx);

        // 7. Stadium atmosphere (floodlight cones, rain, gold dust, cyber glow)
        this._drawAtmosphere(ctx, stadium);

        // 8. Broadcast Scorebug HUD at top of pitch
        if (engine.teamA && engine.teamB) {
            this._drawScorebug(ctx, engine, stadium, extraInfo);
        }

        // 9. GOAL!! / Winner flash banner
        if (engine.phase === 'goal' && engine.goalBannerText) {
            this._drawCenterBanner(ctx, engine.goalBannerText, this.goalFlashColor, 'NEXT KICKOFF INCOMING');
        } else if (extraInfo.matchTransitionBanner) {
            this._drawCenterBanner(
                ctx,
                extraInfo.matchTransitionBanner.title,
                '#fde047',
                extraInfo.matchTransitionBanner.sub
            );
        }

        // 10. Active Chaos Ticker Pill at bottom of pitch
        this._drawActiveChaosPills(ctx, engine);

        ctx.restore();
    }

    _drawStadiumSurroundLights(ctx, stadium) {
        ctx.save();
        const glow1 = ctx.createRadialGradient(0, 0, 10, 0, 0, this.viewW * 0.45);
        glow1.addColorStop(0, stadium.floodlight);
        glow1.addColorStop(1, 'transparent');
        ctx.fillStyle = glow1;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        const glow2 = ctx.createRadialGradient(this.viewW, 0, 10, this.viewW, 0, this.viewW * 0.45);
        glow2.addColorStop(0, stadium.floodlight);
        glow2.addColorStop(1, 'transparent');
        ctx.fillStyle = glow2;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
        ctx.restore();
    }

    _drawPitch(ctx, engine, stadium) {
        const L = FIELD.left, R = FIELD.right, T = FIELD.top, B = FIELD.bottom;
        const W = FIELD.width, H = FIELD.height;

        // Outer pitch apron / LED ad boards border
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        this._roundRect(ctx, L - 18, T - 14, W + 36, H + 28, 14);
        ctx.fill();
        ctx.strokeStyle = engine.chaos.goldengoal ? '#fde047' : stadium.lineGlow;
        ctx.lineWidth = engine.chaos.goldengoal ? 3.5 : 2;
        ctx.stroke();

        // Clip to turf rect for alternating mowed stripes
        ctx.beginPath();
        this._roundRect(ctx, L, T, W, H, 8);
        ctx.clip();

        const stripes = 12;
        const sw = W / stripes;
        for (let i = 0; i < stripes; i++) {
            ctx.fillStyle = i % 2 === 0 ? stadium.turfA : stadium.turfB;
            ctx.fillRect(L + i * sw, T, sw + 1, H);
        }

        // Cyber stadium subtle grid
        if (stadium.ambient === 'cyber_grid') {
            ctx.strokeStyle = 'rgba(0, 245, 212, 0.08)';
            ctx.lineWidth = 1;
            for (let x = L; x <= R; x += 36) {
                ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, B); ctx.stroke();
            }
            for (let y = T; y <= B; y += 36) {
                ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke();
            }
        }

        // Bernabeu center star watermark
        if (stadium.ambient === 'ucl_stars') {
            ctx.save();
            ctx.globalAlpha = 0.09;
            drawStar(ctx, FIELD.cx, FIELD.cy, 8, 66, 28, '#7dd3fc');
            ctx.restore();
        }

        // Ice turf frost overlay
        if (engine.chaos.iceturf > 0) {
            const iceGrad = ctx.createLinearGradient(L, T, R, B);
            iceGrad.addColorStop(0, 'rgba(186, 230, 253, 0.36)');
            iceGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.24)');
            iceGrad.addColorStop(1, 'rgba(224, 242, 254, 0.38)');
            ctx.fillStyle = iceGrad;
            ctx.fillRect(L, T, W, H);
        }

        // Wembley wet turf sheen
        if (stadium.ambient === 'rain') {
            const wet = ctx.createRadialGradient(FIELD.cx, FIELD.cy, 40, FIELD.cx, FIELD.cy, 420);
            wet.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
            wet.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
            ctx.fillStyle = wet;
            ctx.fillRect(L, T, W, H);
        }

        ctx.restore();

        // Crisp Pitch Lines
        ctx.save();
        ctx.strokeStyle = stadium.lineColor;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = stadium.lineGlow;
        ctx.shadowBlur = stadium.id === 'cyber' ? 12 : 5;

        // Outer boundary
        ctx.strokeRect(L, T, W, H);

        // Halfway line
        ctx.beginPath();
        ctx.moveTo(FIELD.cx, T);
        ctx.lineTo(FIELD.cx, B);
        ctx.stroke();

        // Center circle & spot
        ctx.beginPath();
        ctx.arc(FIELD.cx, FIELD.cy, 62, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = stadium.lineColor;
        ctx.beginPath();
        ctx.arc(FIELD.cx, FIELD.cy, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Left & Right Penalty Boxes
        const boxW = 118, boxH = 248;
        const smallW = 46, smallH = 134;
        ctx.strokeRect(L, FIELD.cy - boxH / 2, boxW, boxH);
        ctx.strokeRect(R - boxW, FIELD.cy - boxH / 2, boxW, boxH);
        ctx.strokeRect(L, FIELD.cy - smallH / 2, smallW, smallH);
        ctx.strokeRect(R - smallW, FIELD.cy - smallH / 2, smallW, smallH);

        // Penalty spots & D-arcs
        ctx.beginPath(); ctx.arc(L + 84, FIELD.cy, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(R - 84, FIELD.cy, 3.5, 0, Math.PI * 2); ctx.fill();

        ctx.beginPath();
        ctx.arc(L + 84, FIELD.cy, 50, -Math.PI * 0.36, Math.PI * 0.36);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(R - 84, FIELD.cy, 50, Math.PI - Math.PI * 0.36, Math.PI + Math.PI * 0.36);
        ctx.stroke();

        // Corner arcs
        const cr = 16;
        ctx.beginPath(); ctx.arc(L, T, cr, 0, Math.PI / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(R, T, cr, Math.PI / 2, Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(R, B, cr, Math.PI, Math.PI * 1.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(L, B, cr, -Math.PI / 2, 0); ctx.stroke();

        ctx.restore();
    }

    _drawGoals(ctx, engine, stadium) {
        const gh = engine.goalHeight;
        const top = FIELD.cy - gh / 2;
        const bot = FIELD.cy + gh / 2;
        const depth = FIELD.goalDepth;
        const giant = engine.chaos.giantgoals > 0;

        const drawOneGoal = (isLeft) => {
            const xFront = isLeft ? FIELD.left : FIELD.right;
            const xBack = isLeft ? FIELD.left - depth : FIELD.right + depth;
            const ripple = isLeft ? engine.netRippleL : engine.netRippleR;
            const impactY = isLeft ? engine.netImpactYL : engine.netImpactYR;
            const teamColor = isLeft
                ? (engine.teamA ? engine.teamA.primary : '#fff')
                : (engine.teamB ? engine.teamB.primary : '#fff');

            ctx.save();

            // Net shadow backing
            ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
            ctx.beginPath();
            ctx.moveTo(xFront, top);
            ctx.lineTo(xBack, top + 6);
            ctx.lineTo(xBack, bot - 6);
            ctx.lineTo(xFront, bot);
            ctx.closePath();
            ctx.fill();

            // Animated rippling net mesh
            ctx.strokeStyle = stadium.netColor;
            ctx.lineWidth = 1.15;
            const cols = 5;
            const rows = Math.max(7, Math.round(gh / 17));

            // Vertical net strands
            for (let c = 1; c <= cols; c++) {
                const t = c / cols;
                const bx = xFront + (xBack - xFront) * t;
                ctx.beginPath();
                for (let r = 0; r <= rows; r++) {
                    const ry = top + (r / rows) * gh;
                    const distY = Math.abs(ry - impactY);
                    const bulge = ripple * Math.exp(-distY * 0.018) * Math.sin(this.time * 28 - t * 3) * 10 * t;
                    const px = bx + (isLeft ? -bulge : bulge);
                    if (r === 0) ctx.moveTo(px, ry);
                    else ctx.lineTo(px, ry);
                }
                ctx.stroke();
            }

            // Horizontal net strands
            for (let r = 1; r < rows; r++) {
                const ry = top + (r / rows) * gh;
                const distY = Math.abs(ry - impactY);
                const bulge = ripple * Math.exp(-distY * 0.018) * Math.sin(this.time * 28) * 9;
                ctx.beginPath();
                ctx.moveTo(xFront, ry);
                ctx.quadraticCurveTo((xFront + xBack) / 2 + (isLeft ? -bulge : bulge), ry, xBack, ry);
                ctx.stroke();
            }

            // Outer goal frame
            ctx.strokeStyle = giant ? '#fde047' : '#ffffff';
            ctx.lineWidth = giant ? 5 : 4;
            ctx.shadowColor = giant ? '#fde047' : teamColor;
            ctx.shadowBlur = giant ? 14 : 8;
            ctx.beginPath();
            ctx.moveTo(xFront, top);
            ctx.lineTo(xBack, top + 4);
            ctx.lineTo(xBack, bot - 4);
            ctx.lineTo(xFront, bot);
            ctx.stroke();

            // Goalposts (shiny metallic circles)
            [top, bot].forEach((py) => {
                ctx.fillStyle = giant ? '#fde047' : '#ffffff';
                ctx.beginPath();
                ctx.arc(xFront, py, 6.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            });

            ctx.restore();
        };

        drawOneGoal(true);
        drawOneGoal(false);
    }

    _drawTornado(ctx, engine) {
        ctx.save();
        ctx.translate(FIELD.cx, FIELD.cy);
        ctx.rotate(engine.tornadoAngle);
        for (let i = 0; i < 4; i++) {
            const rad = 26 + i * 24;
            ctx.strokeStyle = `rgba(192, 132, 252, ${0.65 - i * 0.13})`;
            ctx.lineWidth = 4.5 - i * 0.7;
            ctx.beginPath();
            ctx.arc(0, 0, rad, i * 1.1, i * 1.1 + Math.PI * 1.35);
            ctx.stroke();
        }
        const core = ctx.createRadialGradient(0, 0, 4, 0, 0, 75);
        core.addColorStop(0, 'rgba(240, 171, 252, 0.45)');
        core.addColorStop(1, 'transparent');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 75, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawLivePlayersAndBalls(ctx, engine) {
        // Draw Players
        for (const p of engine.players) {
            const isSuperCharged = p.role === 'striker' && ((p.side === 'A' && engine.superA >= 99) || (p.side === 'B' && engine.superB >= 99));

            // Dash afterimages
            for (const tr of p.trails) {
                ctx.save();
                ctx.globalAlpha = tr.alpha * 0.42;
                ctx.fillStyle = p.team.accent || p.team.primary;
                ctx.beginPath();
                ctx.arc(tr.x, tr.y, p.r * 0.9, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Ground shadow
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
            ctx.beginPath();
            ctx.ellipse(p.x + 2, p.y + p.r * 0.68, p.r * 0.92, p.r * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Super-Shot ready pulsing golden ring
            if (isSuperCharged) {
                ctx.save();
                const pulse = 1 + Math.sin(this.time * 12) * 0.1;
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3.5;
                ctx.shadowColor = '#fde047';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(p.x, p.y, (p.r + 5) * pulse, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Direction chevron
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.facing);
            ctx.fillStyle = p.role === 'keeper' ? '#38bdf8' : '#fde047';
            ctx.beginPath();
            ctx.moveTo(p.r + 8, 0);
            ctx.lineTo(p.r + 1, -5.5);
            ctx.lineTo(p.r + 1, 5.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            // Team Crest/Flag Disc
            ctx.save();
            ctx.translate(p.x, p.y);
            drawTeamBadge(ctx, p.team, p.r);

            // Role ring (Gold for Striker, Cyan/Glove accent for Keeper)
            ctx.strokeStyle = p.role === 'keeper' ? '#38bdf8' : (p.team.accent || '#fde047');
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, p.r + 1.2, 0, Math.PI * 2);
            ctx.stroke();

            // Jersey number pill at top-right of player disc
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(p.r * 0.72, -p.r * 0.72, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 9px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(p.num), p.r * 0.72, -p.r * 0.7);
            ctx.restore();

            // Player name plate below disc
            ctx.save();
            ctx.font = '800 9.5px Outfit, sans-serif';
            const label = p.role === 'keeper' ? `GK ${p.name}` : p.name;
            const tw = ctx.measureText(label).width + 10;
            ctx.fillStyle = 'rgba(8, 12, 26, 0.78)';
            this._roundRect(ctx, p.x - tw / 2, p.y + p.r + 4, tw, 14, 5);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, p.x, p.y + p.r + 11.2);
            ctx.restore();
        }

        // Draw Balls
        for (const b of engine.balls) {
            // Comet trail
            for (let i = 0; i < b.trails.length; i++) {
                const tr = b.trails[i];
                const frac = (i + 1) / b.trails.length;
                ctx.save();
                ctx.globalAlpha = tr.alpha * frac * (tr.isSuper ? 0.72 : 0.34);
                ctx.fillStyle = tr.isSuper ? tr.color : (b.isBonus ? '#f472b6' : '#e2e8f0');
                ctx.beginPath();
                ctx.arc(tr.x, tr.y, tr.r * (0.35 + frac * 0.65), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            this._drawSoccerBall(ctx, b.x, b.y, b.r, b.rot, b.isSuper, b.isBonus, b.superColor);
        }
    }

    _drawSoccerBall(ctx, x, y, r, rot, isSuper, isBonus, superColor) {
        // Shadow
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(x + 2, y + r * 0.72, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(x, y);

        if (isSuper) {
            ctx.shadowColor = superColor || '#fde047';
            ctx.shadowBlur = 18;
        } else if (isBonus) {
            ctx.shadowColor = '#f472b6';
            ctx.shadowBlur = 12;
        }

        // Ball sphere
        const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.1, 0, 0, r);
        if (isBonus) {
            grad.addColorStop(0, '#fff1f2');
            grad.addColorStop(0.55, '#f472b6');
            grad.addColorStop(1, '#9d174d');
        } else {
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.7, '#e2e8f0');
            grad.addColorStop(1, '#94a3b8');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Rotating soccer pentagon panels
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.rotate(rot);
        ctx.fillStyle = isBonus ? '#fdf2f8' : '#111827';
        this._drawPentagon(ctx, 0, 0, r * 0.42);
        for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5;
            this._drawPentagon(ctx, Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.34);
        }
        ctx.restore();

        ctx.strokeStyle = isSuper ? '#fde047' : 'rgba(15, 23, 42, 0.75)';
        ctx.lineWidth = isSuper ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    _drawPentagon(ctx, cx, cy, r) {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
    }

    // ==================== PENALTY SHOOTOUT SCENE ====================
    _drawPenaltyScene(ctx, engine) {
        const pen = engine.pen;
        const shooterTeam = pen.turn === 'A' ? engine.teamA : engine.teamB;
        const keeperTeam = pen.turn === 'A' ? engine.teamB : engine.teamA;

        // Dramatic spotlight vignette focused on penalty box
        ctx.save();
        const spot = ctx.createRadialGradient(FIELD.right - 90, FIELD.cy, 60, FIELD.right - 90, FIELD.cy, 380);
        spot.addColorStop(0, 'rgba(255,255,255,0.06)');
        spot.addColorStop(1, 'rgba(0,0,0,0.48)');
        ctx.fillStyle = spot;
        ctx.fillRect(FIELD.left, FIELD.top, FIELD.width, FIELD.height);
        ctx.restore();

        // Aiming reticle line during aiming subphase
        if (pen.subPhase === 'aiming') {
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
            ctx.lineWidth = 2.4;
            ctx.setLineDash([7, 6]);
            ctx.beginPath();
            ctx.moveTo(pen.ballX, pen.ballY);
            ctx.lineTo(FIELD.right, pen.aimY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(FIELD.right - 2, pen.aimY, 11, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Goalkeeper
        ctx.save();
        ctx.translate(pen.keeperDiveX, pen.keeperY);
        drawTeamBadge(ctx, keeperTeam, 22);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 23.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Striker
        ctx.save();
        ctx.translate(pen.shooterX, pen.shooterY);
        drawTeamBadge(ctx, shooterTeam, 23);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 24.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Ball trail & Ball
        for (let i = 0; i < pen.ballTrail.length; i++) {
            const tr = pen.ballTrail[i];
            const frac = (i + 1) / pen.ballTrail.length;
            ctx.save();
            ctx.globalAlpha = tr.alpha * frac * 0.7;
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(tr.x, tr.y, 12 * frac, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        this._drawSoccerBall(ctx, pen.ballX, pen.ballY, 13, this.time * 12, pen.subPhase === 'flight', false, '#fde047');

        // Penalty Shootout Live Tally Board (left half of pitch)
        ctx.save();
        const bx = FIELD.left + 26;
        const by = FIELD.cy - 68;
        const bw = 276;
        const bh = 136;
        ctx.fillStyle = 'rgba(8, 12, 28, 0.86)';
        this._roundRect(ctx, bx, by, bw, bh, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = '900 12px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎯 PENALTY SHOOTOUT', bx + bw / 2, by + 22);

        const drawPenRow = (team, results, score, rowY, isActive) => {
            ctx.save();
            if (isActive) {
                ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
                this._roundRect(ctx, bx + 10, rowY - 16, bw - 20, 32, 8);
                ctx.fill();
            }
            ctx.translate(bx + 28, rowY);
            drawTeamBadge(ctx, team, 11);
            ctx.restore();

            ctx.fillStyle = '#ffffff';
            ctx.font = '800 13px Outfit, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(team.code, bx + 46, rowY + 1);

            const slots = Math.max(pen.maxRounds, results.length);
            for (let i = 0; i < slots; i++) {
                const cx = bx + 104 + i * 24;
                ctx.beginPath();
                ctx.arc(cx, rowY, 7.5, 0, Math.PI * 2);
                if (i < results.length) {
                    ctx.fillStyle = results[i] ? '#22c55e' : '#ef4444';
                    ctx.fill();
                } else {
                    ctx.fillStyle = 'rgba(255,255,255,0.12)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
                    ctx.lineWidth = 1.2;
                    ctx.stroke();
                }
            }

            ctx.fillStyle = '#fde047';
            ctx.font = '900 16px Space Grotesk, Outfit, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(String(score), bx + bw - 18, rowY + 1);
        };

        drawPenRow(engine.teamA, pen.resultsA, pen.scoreA, by + 56, pen.turn === 'A');
        drawPenRow(engine.teamB, pen.resultsB, pen.scoreB, by + 94, pen.turn === 'B');

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10.5px Outfit, sans-serif';
        ctx.textAlign = 'center';
        const statusMsg = pen.lastOutcome || `${shooterTeam.striker.name} (${shooterTeam.code}) STEPS UP!`;
        ctx.fillText(statusMsg, bx + bw / 2, by + 122);
        ctx.restore();
    }

    _drawFX(ctx) {
        // Shockwaves
        for (const s of this.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.lineWidth * s.life;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Particles
        for (const p of this.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Confetti
        for (const c of this.confetti) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, c.life);
            ctx.translate(c.x, c.y);
            ctx.rotate(c.rot);
            ctx.fillStyle = c.color;
            ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
            ctx.restore();
        }

        // Floating Callouts
        for (const t of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, t.life * 1.4);
            ctx.font = `900 ${t.size}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(0,0,0,0.8)';
            ctx.strokeText(t.text, t.x, t.y);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, t.x, t.y);
            ctx.restore();
        }
    }

    _drawAtmosphere(ctx, stadium) {
        ctx.save();
        if (stadium.ambient === 'rain') {
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (const r of this.rainDrops) {
                ctx.moveTo(r.x, r.y);
                ctx.lineTo(r.x - r.len * 0.28, r.y + r.len);
            }
            ctx.stroke();
        } else if (stadium.ambient === 'gold_dust') {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
            for (const m of this.dustMotes) {
                ctx.beginPath();
                ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Goal flash screen edge glow
        if (this.goalFlash > 0.01) {
            ctx.globalAlpha = this.goalFlash * 0.25;
            ctx.fillStyle = this.goalFlashColor;
            ctx.fillRect(0, 0, PITCH_W, PITCH_H);
        }
        ctx.restore();
    }

    // ==================== TV BROADCAST SCOREBUG ====================
    _drawScorebug(ctx, engine, stadium, extraInfo) {
        ctx.save();

        const bugW = 528;
        const bugH = 44;
        const bx = (PITCH_W - bugW) / 2;
        const by = 12;

        // Glass pill container
        const grad = ctx.createLinearGradient(bx, by, bx, by + bugH);
        grad.addColorStop(0, 'rgba(13, 18, 38, 0.94)');
        grad.addColorStop(1, 'rgba(6, 9, 22, 0.96)');
        ctx.fillStyle = grad;
        this._roundRect(ctx, bx, by, bugW, bugH, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Left Team A color accent strip
        ctx.fillStyle = engine.teamA.primary;
        this._roundRect(ctx, bx + 2, by + 2, 5, bugH - 4, 3);
        ctx.fill();

        // Right Team B color accent strip
        ctx.fillStyle = engine.teamB.primary;
        this._roundRect(ctx, bx + bugW - 7, by + 2, 5, bugH - 4, 3);
        ctx.fill();

        // Team A Badge + Code + Score
        ctx.save();
        ctx.translate(bx + 30, by + bugH / 2);
        drawTeamBadge(ctx, engine.teamA, 15);
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 15px Outfit, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(engine.teamA.code, bx + 53, by + bugH / 2 + 1);

        // Score A
        ctx.fillStyle = '#fde047';
        ctx.font = '900 22px Space Grotesk, Outfit, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(String(engine.scoreA), bx + 178, by + bugH / 2 + 1);

        // Center Match Clock & Round Pill
        const clockW = 148;
        const cx = PITCH_W / 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        this._roundRect(ctx, cx - clockW / 2, by + 4, clockW, bugH - 8, 8);
        ctx.fill();

        ctx.fillStyle = stadium.accent;
        ctx.font = '800 8.5px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(engine.roundLabel, cx, by + 13);

        const clockLabel = engine.getBroadcastMinute() + (engine.speedMultiplier === 2 ? ' • 2X' : '');
        ctx.fillStyle = engine.chaos.goldengoal ? '#fde047' : '#ffffff';
        ctx.font = '900 14px Space Grotesk, Outfit, sans-serif';
        ctx.fillText(clockLabel, cx, by + 29);

        // Score B
        ctx.fillStyle = '#fde047';
        ctx.font = '900 22px Space Grotesk, Outfit, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(String(engine.scoreB), bx + bugW - 178, by + bugH / 2 + 1);

        // Team B Code + Badge
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 15px Outfit, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(engine.teamB.code, bx + bugW - 53, by + bugH / 2 + 1);

        ctx.save();
        ctx.translate(bx + bugW - 30, by + bugH / 2);
        drawTeamBadge(ctx, engine.teamB, 15);
        ctx.restore();

        // Super-Shot Charge Mini Bars below scorebug
        const barW = 165;
        const barH = 4;
        const barY = by + bugH + 3;

        // Team A super bar
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(bx + 14, barY, barW, barH);
        ctx.fillStyle = engine.superA >= 99 ? '#fde047' : (engine.teamA.accent || '#38bdf8');
        ctx.fillRect(bx + 14, barY, barW * (engine.superA / 100), barH);

        // Team B super bar
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(bx + bugW - 14 - barW, barY, barW, barH);
        ctx.fillStyle = engine.superB >= 99 ? '#fde047' : (engine.teamB.accent || '#f472b6');
        const fillBW = barW * (engine.superB / 100);
        ctx.fillRect(bx + bugW - 14 - fillBW, barY, fillBW, barH);

        // Match counter pill in top-left & mode badge in top-right
        if (extraInfo.matchProgressText) {
            ctx.fillStyle = 'rgba(8, 12, 28, 0.72)';
            this._roundRect(ctx, 14, 18, 128, 28, 9);
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '800 10.5px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(extraInfo.matchProgressText, 78, 33);
        }

        ctx.fillStyle = 'rgba(8, 12, 28, 0.72)';
        this._roundRect(ctx, PITCH_W - 142, 18, 128, 28, 9);
        ctx.fill();
        ctx.fillStyle = stadium.accent;
        ctx.font = '800 10.5px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${stadium.icon} ${stadium.name}`, PITCH_W - 78, 33);

        ctx.restore();
    }

    _drawCenterBanner(ctx, title, accent, sub) {
        ctx.save();
        const w = 490;
        const h = 84;
        const x = (PITCH_W - w) / 2;
        const y = FIELD.cy - h / 2;

        ctx.fillStyle = 'rgba(6, 9, 22, 0.88)';
        this._roundRect(ctx, x, y, w, h, 18);
        ctx.fill();
        ctx.strokeStyle = accent || '#fde047';
        ctx.lineWidth = 2.6;
        ctx.shadowColor = accent || '#fde047';
        ctx.shadowBlur = 22;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, PITCH_W / 2, y + 32);

        if (sub) {
            ctx.fillStyle = '#fde047';
            ctx.font = '800 12px Outfit, sans-serif';
            ctx.fillText(sub, PITCH_W / 2, y + 60);
        }
        ctx.restore();
    }

    _drawActiveChaosPills(ctx, engine) {
        const pills = [];
        if (engine.chaos.multiball > 0) pills.push(`⚽ 3-BALL ${Math.ceil(engine.chaos.multiball)}s`);
        if (engine.chaos.giantgoals > 0) pills.push(`🥅 GIANT GOALS ${Math.ceil(engine.chaos.giantgoals)}s`);
        if (engine.chaos.iceturf > 0) pills.push(`🧊 ICE PITCH ${Math.ceil(engine.chaos.iceturf)}s`);
        if (engine.chaos.tornado > 0) pills.push(`🌪️ VORTEX ${Math.ceil(engine.chaos.tornado)}s`);
        if (engine.chaos.goldengoal) pills.push('⚡ GOLDEN GOAL');
        if (pills.length === 0) return;

        ctx.save();
        const text = pills.join('   •   ');
        ctx.font = '800 11.5px Outfit, sans-serif';
        const tw = ctx.measureText(text).width + 28;
        const x = (PITCH_W - tw) / 2;
        const y = PITCH_H - 34;

        ctx.fillStyle = 'rgba(15, 10, 35, 0.86)';
        this._roundRect(ctx, x, y, tw, 24, 999);
        ctx.fill();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, PITCH_W / 2, y + 12.5);
        ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }
}
