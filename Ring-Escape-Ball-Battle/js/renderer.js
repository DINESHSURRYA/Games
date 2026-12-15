// Ring Escape Ball Battle — High-DPI Neon Canvas Renderer & Particle FX Engine

class RingEscapeRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.particles = [];
        this.arcShards = [];
        this.shockwaves = [];
        this.ripples = [];
        this.floatingTexts = [];
        this.stars = Array.from({ length: 42 }, () => ({
            x: Math.random() * ARENA_W,
            y: Math.random() * ARENA_H,
            r: 0.7 + Math.random() * 1.9,
            speed: 0.4 + Math.random() * 1.3,
            phase: Math.random() * Math.PI * 2
        }));

        this.shakeMag = 0;
        this.beatPulse = 0;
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

    reseedStars() {
        for (const st of this.stars) {
            st.x = Math.random() * ARENA_W;
            st.y = Math.random() * ARENA_H;
        }
    }

    clearFX() {
        this.particles = [];
        this.arcShards = [];
        this.shockwaves = [];
        this.ripples = [];
        this.floatingTexts = [];
        this.shakeMag = 0;
        this.beatPulse = 0;
    }

    addShake(amount) {
        this.shakeMag = Math.min(18, Math.max(this.shakeMag, amount));
    }

    getRingColor(ring, theme, rainbowMode) {
        if (rainbowMode) {
            const hue = (this.time * 135 + ring.index * 32) % 360;
            return `hsl(${hue}, 96%, 62%)`;
        }
        return theme.ringPalette[ring.colorIndex % theme.ringPalette.length];
    }

    spawnBounceFX(x, y, color, noteName, showNote = true) {
        this.beatPulse = Math.min(1, this.beatPulse + 0.42);

        // Musical expanding ripple ring
        this.ripples.push({
            x,
            y,
            r: 5,
            maxR: 54,
            color,
            lineWidth: 2.6,
            life: 1.0
        });

        // Crisp neon impact sparks
        const count = 9;
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = 60 + Math.random() * 170;
            this.particles.push({
                x,
                y,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp,
                size: 1.8 + Math.random() * 2.8,
                color: i % 3 === 0 ? '#ffffff' : color,
                life: 1.0,
                decay: 1.8 + Math.random() * 0.9,
                shape: i % 4 === 0 ? 'diamond' : 'circle'
            });
        }

        if (showNote && noteName && this.floatingTexts.length < 18) {
            this.spawnFloatingText(x, y - 10, `♪ ${noteName}`, color, 0.82);
        }
    }

    spawnRingShatterFX(cx, cy, ring, color, gapMult = 1.0, isFinal = false) {
        this.beatPulse = 1.0;
        this.addShake(isFinal ? 15 : 7.5);

        // Break the circular arc into glowing curved shards that fly outward and spin!
        const halfGap = Math.min(1.45, (ring.gapAngle * gapMult) * 0.5);
        const startA = ring.angle + halfGap;
        const solidSpan = Math.max(0.4, Math.PI * 2 - halfGap * 2);
        const shardCount = isFinal ? 28 : 20;
        const segSpan = solidSpan / shardCount;

        for (let i = 0; i < shardCount; i++) {
            const segMid = startA + (i + 0.5) * segSpan;
            const px = cx + Math.cos(segMid) * ring.radius;
            const py = cy + Math.sin(segMid) * ring.radius;
            const speed = (isFinal ? 130 : 85) + Math.random() * (isFinal ? 210 : 145);

            this.arcShards.push({
                x: px,
                y: py,
                vx: Math.cos(segMid) * speed + (Math.random() - 0.5) * 45,
                vy: Math.sin(segMid) * speed + (Math.random() - 0.5) * 45,
                angle: segMid,
                vAngle: (Math.random() - 0.5) * 7.5,
                length: Math.max(12, ring.radius * segSpan * 0.85),
                thickness: ring.thickness,
                color: i % 5 === 0 ? '#ffffff' : color,
                life: 1.0,
                decay: (isFinal ? 0.72 : 1.05) + Math.random() * 0.45
            });
        }

        // Expanding luminous shockwave ring
        this.shockwaves.push({
            x: cx,
            y: cy,
            r: ring.radius,
            maxR: ring.radius + (isFinal ? 140 : 75),
            color: isFinal ? '#fde047' : color,
            lineWidth: isFinal ? 8 : 5,
            life: 1.0
        });

        // Celebratory sparkle dust
        const sparkCount = isFinal ? 56 : 26;
        for (let i = 0; i < sparkCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const rPos = ring.radius + (Math.random() - 0.5) * 14;
            const sp = 70 + Math.random() * (isFinal ? 280 : 175);
            this.particles.push({
                x: cx + Math.cos(a) * rPos,
                y: cy + Math.sin(a) * rPos,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                size: 2.2 + Math.random() * 4.2,
                color: i % 3 === 0 ? '#ffffff' : (isFinal && i % 2 === 0 ? '#fde047' : color),
                life: 1.0,
                decay: (isFinal ? 0.65 : 1.1) + Math.random() * 0.6,
                shape: i % 3 === 0 ? 'star' : 'circle'
            });
        }
    }

    spawnClickKickFX(x, y, color = '#00f5d4') {
        this.ripples.push({
            x,
            y,
            r: 6,
            maxR: 72,
            color,
            lineWidth: 3,
            life: 1.0
        });
        for (let i = 0; i < 10; i++) {
            const a = (Math.PI * 2 * i) / 10;
            const sp = 95 + Math.random() * 80;
            this.particles.push({
                x,
                y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                size: 2 + Math.random() * 2.2,
                color,
                life: 0.9,
                decay: 2.2,
                shape: 'circle'
            });
        }
    }

    spawnFloatingText(x, y, text, color = '#ffffff', scale = 1.0) {
        this.floatingTexts.push({
            x: Math.max(46, Math.min(ARENA_W - 46, x)),
            y: Math.max(36, Math.min(ARENA_H - 36, y)),
            text,
            color,
            scale,
            life: 1.0,
            vy: -42
        });
    }

    updateFX(dt, engine, theme) {
        this.time += dt;
        this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
        this.beatPulse = Math.max(0, this.beatPulse - dt * 2.8);

        // Emit subtle glowing sparks off the rotating gap tips of the innermost alive ring!
        const innerRing = engine ? engine.getInnermostAliveRing() : null;
        if (innerRing && Math.random() < 0.45 && this.particles.length < 240) {
            const { cx, cy } = engine.getCenter();
            const gapMult = engine.modifiers.widegaps ? 1.85 : 1.0;
            const halfGap = Math.min(1.45, (innerRing.gapAngle * gapMult) * 0.5);
            const tipAng = innerRing.angle + (Math.random() < 0.5 ? halfGap : -halfGap);
            const col = this.getRingColor(innerRing, theme, engine.modifiers.rainbow);
            const tx = cx + Math.cos(tipAng) * innerRing.radius;
            const ty = cy + Math.sin(tipAng) * innerRing.radius;
            const tangent = tipAng + Math.PI * 0.5 * engine.spinDirection;
            this.particles.push({
                x: tx,
                y: ty,
                vx: Math.cos(tangent) * (35 + Math.random() * 55) + (Math.random() - 0.5) * 20,
                vy: Math.sin(tangent) * (35 + Math.random() * 55) + (Math.random() - 0.5) * 20,
                size: 1.5 + Math.random() * 2.2,
                color: Math.random() < 0.35 ? '#ffffff' : col,
                life: 0.75,
                decay: 1.9,
                shape: 'circle'
            });
        }

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.97;
            p.vy = p.vy * 0.97 + 45 * dt;
            p.life -= p.decay * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        // Update shattering ring arc shards
        for (let i = this.arcShards.length - 1; i >= 0; i--) {
            const s = this.arcShards[i];
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vx *= 0.975;
            s.vy = s.vy * 0.975 + 90 * dt;
            s.angle += s.vAngle * dt;
            s.life -= s.decay * dt;
            if (s.life <= 0) this.arcShards.splice(i, 1);
        }

        // Update shockwaves
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.life -= dt * 2.3;
            sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5);
            if (sw.life <= 0) this.shockwaves.splice(i, 1);
        }

        // Update musical ripples
        for (let i = this.ripples.length - 1; i >= 0; i--) {
            const rp = this.ripples[i];
            rp.life -= dt * 2.6;
            rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 10);
            if (rp.life <= 0) this.ripples.splice(i, 1);
        }

        // Update floating texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy * dt;
            ft.vy *= 0.95;
            ft.life -= dt * 1.18;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    render(engine, state) {
        const ctx = this.ctx;
        const theme = THEMES[state.themeId] || THEMES.cyber;
        const { cx, cy } = engine.getCenter();
        const rainbow = engine.modifiers.rainbow;
        const gapMult = engine.modifiers.widegaps ? 1.85 : 1.0;

        ctx.save();

        // 1. Background gradient
        const bgGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, Math.max(ARENA_W, ARENA_H) * 0.72);
        bgGrad.addColorStop(0, theme.canvasBottom);
        bgGrad.addColorStop(0.55, theme.canvasMid);
        bgGrad.addColorStop(1, theme.canvasTop);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);

        // Screen shake transform
        if (this.shakeMag > 0.25) {
            const sx = (Math.random() - 0.5) * this.shakeMag * 1.5;
            const sy = (Math.random() - 0.5) * this.shakeMag * 1.5;
            ctx.translate(sx, sy);
        }

        // 2. Twinkling stars & subtle rotating geometric center aura
        this.drawBackdrop(ctx, cx, cy, theme, rainbow);

        // 3. Expanding shockwaves & musical ripples (behind rings)
        this.drawShockwavesAndRipples(ctx);

        // 4. Concentric rotating neon rings with gap edge sparks
        this.drawRings(ctx, cx, cy, engine, theme, gapMult, rainbow);

        // 5. Shattering ring arc fragments
        this.drawArcShards(ctx);

        // 6. Glowing balls & silky neon ribbon trails
        const leaderTeam = engine.getLeadingDuelTeam();
        this.drawBalls(ctx, engine, theme, rainbow, leaderTeam);

        // 7. Sparks & particles
        this.drawParticles(ctx);

        // 8. Floating musical notes & multiplier popups
        this.drawFloatingTexts(ctx);

        // 9. Crisp on-canvas HUD counters (Rings Left, Speed / Size / Balls, Active Chaos pill)
        this.drawCanvasHUD(ctx, engine, state, theme);

        ctx.restore();
    }

    drawBackdrop(ctx, cx, cy, theme, rainbow) {
        // Twinkling ambient starfield
        for (const st of this.stars) {
            const alpha = 0.16 + 0.35 * (0.5 + 0.5 * Math.sin(this.time * st.speed + st.phase));
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Audio-reactive pulsing center halo
        const pulseR = 135 + this.beatPulse * 48 + Math.sin(this.time * 2.2) * 8;
        const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, pulseR);
        if (rainbow) {
            const h = (this.time * 90) % 360;
            aura.addColorStop(0, `hsla(${h}, 95%, 60%, ${(0.18 + this.beatPulse * 0.14).toFixed(3)})`);
        } else {
            aura.addColorStop(0, theme.centerAura);
        }
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
        ctx.fill();

        // Subtle radar crosshair / concentric guide circles
        ctx.save();
        ctx.strokeStyle = theme.gridColor;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, OUTER_RING_RADIUS + 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center dot pulse
        ctx.fillStyle = rainbow ? `hsl(${(this.time * 160) % 360}, 95%, 70%)` : theme.accent;
        ctx.globalAlpha = 0.25 + this.beatPulse * 0.35;
        ctx.beginPath();
        ctx.arc(cx, cy, 3 + this.beatPulse * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawRings(ctx, cx, cy, engine, theme, gapMult, rainbow) {
        const innerRing = engine.getInnermostAliveRing();

        for (let i = engine.rings.length - 1; i >= 0; i--) {
            const ring = engine.rings[i];
            if (!ring.alive) continue;

            const isInner = innerRing && ring.index === innerRing.index;
            const color = this.getRingColor(ring, theme, rainbow);
            const halfGap = Math.min(1.45, (ring.gapAngle * gapMult) * 0.5);
            const startA = ring.angle + halfGap;
            const endA = ring.angle + Math.PI * 2 - halfGap;
            const rDraw = ring.radius + ring.pulse * 4.5;

            ctx.save();
            ctx.lineCap = 'round';

            // Outer soft neon bloom pass (fast layered stroke without heavy canvas blur cost)
            ctx.beginPath();
            ctx.arc(cx, cy, rDraw, startA, endA);
            ctx.strokeStyle = color;
            ctx.globalAlpha = isInner ? 0.26 + ring.hitFlash * 0.25 : 0.14 + ring.hitFlash * 0.2;
            ctx.lineWidth = ring.thickness + (isInner ? 12 : 8) + ring.hitFlash * 6;
            ctx.stroke();

            // Main luminous neon arc
            ctx.beginPath();
            ctx.arc(cx, cy, rDraw, startA, endA);
            ctx.strokeStyle = ring.hitFlash > 0.35 ? '#ffffff' : color;
            ctx.globalAlpha = isInner ? 1.0 : 0.88;
            ctx.lineWidth = ring.thickness + ring.hitFlash * 2.2;
            ctx.stroke();

            // Crisp bright inner core highlight
            ctx.beginPath();
            ctx.arc(cx, cy, rDraw, startA, endA);
            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = isInner ? 0.55 + ring.hitFlash * 0.4 : 0.28 + ring.hitFlash * 0.35;
            ctx.lineWidth = 2.0;
            ctx.stroke();

            // Glowing gap-edge beacon orbs at both tips of the gap opening
            const tip1X = cx + Math.cos(startA) * rDraw;
            const tip1Y = cy + Math.sin(startA) * rDraw;
            const tip2X = cx + Math.cos(endA) * rDraw;
            const tip2Y = cy + Math.sin(endA) * rDraw;
            const tipR = isInner ? 5.2 : 3.6;

            ctx.globalAlpha = isInner ? 0.95 : 0.65;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(tip1X, tip1Y, tipR, 0, Math.PI * 2);
            ctx.arc(tip2X, tip2Y, tipR, 0, Math.PI * 2);
            ctx.fill();

            // Subtle dashed green/gold escape portal arc on the innermost ring's gap
            if (isInner) {
                ctx.beginPath();
                ctx.arc(cx, cy, rDraw, ring.angle - halfGap + 0.08, ring.angle + halfGap - 0.08);
                ctx.strokeStyle = '#ffffff';
                ctx.globalAlpha = 0.22 + 0.14 * Math.sin(this.time * 8);
                ctx.lineWidth = 2.5;
                ctx.setLineDash([5, 6]);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            ctx.restore();
        }
    }

    drawArcShards(ctx) {
        for (const s of this.arcShards) {
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.angle + Math.PI * 0.5);
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.lineCap = 'round';

            // Glow halo
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.thickness + 6;
            ctx.globalAlpha = Math.max(0, s.life * 0.28);
            ctx.beginPath();
            ctx.moveTo(-s.length * 0.5, 0);
            ctx.lineTo(s.length * 0.5, 0);
            ctx.stroke();

            // Bright shard core
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.thickness * 0.85;
            ctx.beginPath();
            ctx.moveTo(-s.length * 0.5, 0);
            ctx.lineTo(s.length * 0.5, 0);
            ctx.stroke();

            ctx.restore();
        }
    }

    drawBalls(ctx, engine, theme, rainbow, leaderTeam) {
        const hueBase = (this.time * 180) % 360;

        for (let bi = 0; bi < engine.balls.length; bi++) {
            const b = engine.balls[bi];
            const ballColor = rainbow && !b.team
                ? `hsl(${(hueBase + bi * 28) % 360}, 96%, 64%)`
                : b.color;

            // 1. Silky tapered neon ribbon trail
            if (b.trail.length > 2) {
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                for (let i = 1; i < b.trail.length; i++) {
                    const ratio = i / b.trail.length;
                    const p0 = b.trail[i - 1];
                    const p1 = b.trail[i];
                    ctx.beginPath();
                    ctx.moveTo(p0.x, p0.y);
                    ctx.lineTo(p1.x, p1.y);
                    ctx.strokeStyle = ballColor;
                    ctx.globalAlpha = ratio * ratio * 0.52;
                    ctx.lineWidth = Math.max(1.5, b.r * 1.35 * ratio);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // 2. Outer luminous aura
            ctx.save();
            const auraR = b.r * (2.1 + b.glowFlash * 0.7);
            const auraGrad = ctx.createRadialGradient(b.x, b.y, b.r * 0.2, b.x, b.y, auraR);
            auraGrad.addColorStop(0, ballColor);
            auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.globalAlpha = 0.42 + b.glowFlash * 0.3;
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.arc(b.x, b.y, auraR, 0, Math.PI * 2);
            ctx.fill();

            // 3. Glossy 3D orb body
            ctx.globalAlpha = 1.0;
            const bodyGrad = ctx.createRadialGradient(
                b.x - b.r * 0.34,
                b.y - b.r * 0.34,
                b.r * 0.12,
                b.x,
                b.y,
                b.r
            );
            bodyGrad.addColorStop(0, '#ffffff');
            bodyGrad.addColorStop(0.32, ballColor);
            bodyGrad.addColorStop(1, b.glow || ballColor);

            ctx.fillStyle = bodyGrad;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();

            // Crisp neon rim
            ctx.strokeStyle = b.glowFlash > 0.3 ? '#ffffff' : (b.rim || '#ffffff');
            ctx.lineWidth = b.team ? 2.6 : 2.0;
            ctx.stroke();

            // Specular gleam
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath();
            ctx.ellipse(
                b.x - b.r * 0.32,
                b.y - b.r * 0.34,
                b.r * 0.28,
                b.r * 0.15,
                -Math.PI / 4,
                0,
                Math.PI * 2
            );
            ctx.fill();

            // Duel badge / Grow size label
            if (b.team && b.emoji) {
                ctx.font = `700 ${Math.round(b.r * 1.12)}px "Outfit", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(b.emoji, b.x, b.y + 1);

                // Floating leader crown above the winning rival!
                if (leaderTeam === b.team) {
                    ctx.font = '700 15px "Outfit", sans-serif';
                    ctx.fillText('👑', b.x, b.y - b.r - 10);
                }
            } else if (engine.mode === 'grow' && b.r >= 17) {
                ctx.fillStyle = '#090b16';
                ctx.font = `900 ${Math.min(18, Math.max(10, Math.round(b.r * 0.42)))}px "Space Grotesk", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${Math.round(b.r)}`, b.x, b.y + 1);
            }

            ctx.restore();
        }
    }

    drawShockwavesAndRipples(ctx) {
        for (const sw of this.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sw.life * 0.8);
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = Math.max(1, sw.lineWidth * sw.life);
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (const rp of this.ripples) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, rp.life * 0.75);
            ctx.strokeStyle = rp.color;
            ctx.lineWidth = Math.max(1, rp.lineWidth * rp.life);
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    drawParticles(ctx) {
        for (const p of this.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            if (p.shape === 'star' || p.shape === 'diamond') {
                ctx.translate(p.x, p.y);
                ctx.rotate(this.time * 6);
                const s = p.size * p.life;
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s * 0.55, 0);
                ctx.lineTo(0, s);
                ctx.lineTo(-s * 0.55, 0);
                ctx.closePath();
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, Math.max(0.5, p.size * p.life), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    drawFloatingTexts(ctx) {
        for (const ft of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.2));
            const fontSize = Math.round(16 * ft.scale);
            ctx.font = `900 ${fontSize}px "Outfit", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(6, 8, 20, 0.85)';
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    drawCanvasHUD(ctx, engine, state, theme) {
        const ringsLeft = engine.getAliveRingCount();
        const avgSpeed = engine.getAverageBallSpeed();

        // Top-left compact HUD pill: RINGS LEFT
        this.drawHudPill(ctx, 14, 14, `RINGS LEFT`, `${ringsLeft} / ${engine.totalRings}`, theme.accent, 'left');

        // Top-right compact HUD pill: SPEED / SIZE / BALLS depending on mode
        if (engine.mode === 'grow') {
            this.drawHudPill(ctx, ARENA_W - 14, 14, `BALL SIZE`, `${Math.round(engine.getMaxBallRadius())}px • ${avgSpeed}`, '#fde047', 'right');
        } else if (engine.mode === 'multiply') {
            this.drawHudPill(ctx, ARENA_W - 14, 14, `BALLS • SPD`, `${engine.balls.length}x • ${avgSpeed}`, '#f472b6', 'right');
        } else if (engine.mode === 'duel') {
            const r = DUEL_RIVALRIES[state.rivalryId] || DUEL_RIVALRIES.messi_ronaldo;
            const dScore = state.duelScores[state.rivalryId] || { a: 0, b: 0 };
            this.drawHudPill(
                ctx,
                ARENA_W - 14,
                14,
                r.title.toUpperCase(),
                `${r.a.emoji} ${dScore.a} - ${dScore.b} ${r.b.emoji}`,
                '#fde047',
                'right'
            );
        } else {
            this.drawHudPill(ctx, ARENA_W - 14, 14, `SPEED`, `${avgSpeed} px/s`, '#38bdf8', 'right');
        }

        // Active modifier / chaos ribbon at bottom-center of canvas
        if (state.activeChaosLabel) {
            ctx.save();
            const text = state.activeChaosLabel;
            ctx.font = '800 12px "Outfit", sans-serif';
            const tw = ctx.measureText(text).width + 26;
            const bx = ARENA_W / 2 - tw / 2;
            const by = ARENA_H - 38;
            ctx.fillStyle = 'rgba(10, 12, 32, 0.78)';
            ctx.strokeStyle = theme.accent;
            ctx.lineWidth = 1.5;
            this.roundRect(ctx, bx, by, tw, 24, 12);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fef9c3';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, ARENA_W / 2, by + 12.5);
            ctx.restore();
        }
    }

    drawHudPill(ctx, anchorX, y, label, value, accentColor, align = 'left') {
        ctx.save();
        ctx.font = '800 9.5px "Outfit", sans-serif';
        const lw = ctx.measureText(label).width;
        ctx.font = '900 14px "Space Grotesk", "Outfit", sans-serif';
        const vw = ctx.measureText(value).width;
        const w = Math.max(96, Math.max(lw, vw) + 22);
        const h = 38;
        const x = align === 'right' ? anchorX - w : anchorX;

        ctx.fillStyle = 'rgba(8, 10, 26, 0.68)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        this.roundRect(ctx, x, y, w, h, 11);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = align === 'right' ? 'right' : 'left';
        const tx = align === 'right' ? x + w - 11 : x + 11;

        ctx.font = '800 9.5px "Outfit", sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.textBaseline = 'top';
        ctx.fillText(label, tx, y + 6);

        ctx.font = '900 13.5px "Space Grotesk", "Outfit", sans-serif';
        ctx.fillStyle = accentColor;
        ctx.fillText(value, tx, y + 19);

        ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }
}
