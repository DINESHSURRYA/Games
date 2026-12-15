// Mega Merge Drop — High-DPI Procedural 2D Canvas Renderer & Particle FX Engine

class MergeRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.particles = [];
        this.shockwaves = [];
        this.floatingTexts = [];
        this.laserBeams = [];
        this.lightningArcs = [];
        this.stars = Array.from({ length: 34 }, () => ({
            x: Math.random() * ARENA_W,
            y: Math.random() * ARENA_H,
            r: 0.7 + Math.random() * 1.8,
            speed: 0.5 + Math.random() * 1.5,
            phase: Math.random() * Math.PI * 2
        }));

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
        this.floatingTexts = [];
        this.laserBeams = [];
        this.lightningArcs = [];
        this.shakeMag = 0;
    }

    addShake(amount) {
        this.shakeMag = Math.min(18, Math.max(this.shakeMag, amount));
    }

    spawnMergeFX(x, y, r, color1, color2, tier, combo, points, isSupernova = false) {
        const count = isSupernova ? 85 : Math.min(44, 14 + tier * 3 + combo * 3);
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const speed = (isSupernova ? 140 : 65) + Math.random() * (isSupernova ? 360 : 185 + tier * 16);
            this.particles.push({
                x: x + (Math.random() - 0.5) * r * 0.4,
                y: y + (Math.random() - 0.5) * r * 0.4,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed - 40,
                size: (isSupernova ? 4 : 2.5) + Math.random() * (isSupernova ? 7 : 4.8),
                color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? color1 : color2),
                life: 1.0,
                decay: (isSupernova ? 0.65 : 1.3) + Math.random() * 0.7,
                shape: i % 4 === 0 ? 'star' : 'circle'
            });
        }

        // Expanding shockwave ring
        this.shockwaves.push({
            x,
            y,
            r: r * 0.45,
            maxR: isSupernova ? 320 : r * 2.35 + combo * 10,
            color: isSupernova ? '#fde047' : color1,
            lineWidth: isSupernova ? 10 : 4 + tier * 0.4,
            life: 1.0
        });

        if (isSupernova) {
            this.shockwaves.push({
                x, y, r: 20, maxR: 250, color: '#ffffff', lineWidth: 7, life: 1.0
            });
        }

        // Floating kinetic score text
        const comboLabel = combo >= 6 ? `GODLIKE x${combo}!` :
                           combo === 5 ? `INSANE x5!` :
                           combo === 4 ? `MEGA x4!` :
                           combo === 3 ? `TRIPLE x3!` :
                           combo === 2 ? `DOUBLE x2!` : '';

        this.spawnFloatingText(
            x,
            y - r * 0.3,
            `+${points}`,
            combo >= 2 ? '#fde047' : '#ffffff',
            1 + Math.min(0.55, tier * 0.05 + combo * 0.06)
        );

        if (comboLabel) {
            this.spawnFloatingText(x, y - r * 0.3 - 26, comboLabel, '#ff5ea8', 1.15 + Math.min(0.4, combo * 0.08));
        }

        if (isSupernova) {
            this.spawnFloatingText(ARENA_W / 2, ARENA_H * 0.42, '🌟 SUPERNOVA +5000! 🌟', '#fde047', 1.45);
        }
    }

    spawnLaserFX(x, y, color = '#f43f5e') {
        this.laserBeams.push({
            x1: ARENA_W / 2,
            y1: 0,
            x2: x,
            y2: y,
            color,
            life: 1.0
        });
        for (let i = 0; i < 28; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = 90 + Math.random() * 240;
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp,
                size: 3 + Math.random() * 4,
                color: i % 2 === 0 ? '#ffffff' : color,
                life: 1.0,
                decay: 1.8 + Math.random() * 0.8,
                shape: 'circle'
            });
        }
        this.shockwaves.push({ x, y, r: 10, maxR: 95, color, lineWidth: 5, life: 1.0 });
    }

    spawnFloatingText(x, y, text, color = '#ffffff', scale = 1.0) {
        const clampedX = Math.max(76, Math.min(ARENA_W - 76, x));
        const clampedY = Math.max(84, Math.min(ARENA_H - 40, y));
        this.floatingTexts.push({
            x: clampedX,
            y: clampedY,
            vy: -58,
            text,
            color,
            scale,
            life: 1.0
        });
    }

    updateFX(dt) {
        this.time += dt;

        if (this.shakeMag > 0.1) {
            this.shakeMag *= Math.pow(0.0018, dt);
        } else {
            this.shakeMag = 0;
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
            p.vx *= 0.985;
            p.life -= p.decay * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.life -= dt * 2.4;
            sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 10);
            if (sw.life <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy * dt;
            ft.vy *= 0.96;
            ft.life -= dt * 0.92;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }

        for (let i = this.laserBeams.length - 1; i >= 0; i--) {
            this.laserBeams[i].life -= dt * 3.8;
            if (this.laserBeams[i].life <= 0) this.laserBeams.splice(i, 1);
        }
    }

    render(state) {
        const ctx = this.ctx;
        const theme = THEMES[state.themeId];
        ctx.save();

        // Screen shake offset
        if (this.shakeMag > 0.2) {
            const sx = (Math.random() - 0.5) * 2 * this.shakeMag;
            const sy = (Math.random() - 0.5) * 2 * this.shakeMag;
            ctx.translate(sx, sy);
        }

        // 1. Arena Backdrop Gradient
        const bgGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
        bgGrad.addColorStop(0, theme.bgTop);
        bgGrad.addColorStop(1, theme.bgBottom);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);

        // Subtle animated starfield / bokeh particles
        for (const s of this.stars) {
            const alpha = 0.14 + 0.2 * Math.sin(this.time * s.speed + s.phase);
            ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Fever rainbow pulse overlay inside jar
        if (state.feverTimer > 0) {
            const hue = (this.time * 140) % 360;
            const fGrad = ctx.createRadialGradient(ARENA_W / 2, ARENA_H / 2, 40, ARENA_W / 2, ARENA_H / 2, 340);
            fGrad.addColorStop(0, `hsla(${hue}, 95%, 60%, 0.05)`);
            fGrad.addColorStop(1, `hsla(${(hue + 70) % 360}, 95%, 55%, 0.22)`);
            ctx.fillStyle = fGrad;
            ctx.fillRect(WALL_LEFT, DANGER_Y, WALL_RIGHT - WALL_LEFT, FLOOR_Y - DANGER_Y);
        }

        // Zero-G / Magnet subtle visual cues
        if (state.modifiers.zeroG) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
            ctx.fillRect(WALL_LEFT, 0, WALL_RIGHT - WALL_LEFT, FLOOR_Y);
        }

        // 2. Inner Glass Jar Cavity
        ctx.save();
        ctx.fillStyle = 'rgba(6, 7, 18, 0.42)';
        ctx.beginPath();
        ctx.roundRect(WALL_LEFT, DANGER_Y - 12, WALL_RIGHT - WALL_LEFT, FLOOR_Y - (DANGER_Y - 12), [4, 4, 16, 16]);
        ctx.fill();

        // Neon glass wall outline
        const borderColor = state.dangerTimer > 0
            ? `rgba(239, 68, 68, ${0.55 + 0.4 * Math.sin(this.time * 16)})`
            : (state.feverTimer > 0 ? `hsl(${(this.time * 180) % 360}, 95%, 65%)` : theme.jarGlow);
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(WALL_LEFT, DANGER_Y - 12);
        ctx.lineTo(WALL_LEFT, FLOOR_Y - 14);
        ctx.quadraticCurveTo(WALL_LEFT, FLOOR_Y, WALL_LEFT + 14, FLOOR_Y);
        ctx.lineTo(WALL_RIGHT - 14, FLOOR_Y);
        ctx.quadraticCurveTo(WALL_RIGHT, FLOOR_Y, WALL_RIGHT, FLOOR_Y - 14);
        ctx.lineTo(WALL_RIGHT, DANGER_Y - 12);
        ctx.stroke();
        ctx.restore();

        // 3. Danger Line (Dashed Animated Laser)
        const isDanger = state.dangerTimer > 0;
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -this.time * (isDanger ? 58 : 18);
        ctx.strokeStyle = isDanger
            ? `rgba(239, 68, 68, ${0.65 + 0.35 * Math.sin(this.time * 18)})`
            : 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = isDanger ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(WALL_LEFT + 2, DANGER_Y);
        ctx.lineTo(WALL_RIGHT - 2, DANGER_Y);
        ctx.stroke();

        // Danger Line micro label
        ctx.setLineDash([]);
        ctx.font = '700 10px Outfit, sans-serif';
        ctx.fillStyle = isDanger ? '#fca5a5' : 'rgba(255,255,255,0.28)';
        ctx.textAlign = 'right';
        ctx.fillText(isDanger ? '⚠ DANGER LINE ⚠' : 'LIMIT LINE', WALL_RIGHT - 8, DANGER_Y - 6);
        ctx.restore();

        // 4. Aim Drop Laser & Current Ready Orb (when not game over & not targeting a powerup)
        if (!state.isGameOver && !state.armedPower) {
            const curTier = state.currentTier;
            const curR = TIER_RADII[curTier];
            const aimX = Math.max(WALL_LEFT + curR, Math.min(WALL_RIGHT - curR, state.aimX));

            // Vertical dashed aim guide
            ctx.save();
            const guideGrad = ctx.createLinearGradient(0, SPAWN_Y, 0, FLOOR_Y);
            guideGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
            guideGrad.addColorStop(1, 'rgba(255,255,255,0.03)');
            ctx.strokeStyle = guideGrad;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 6]);
            ctx.beginPath();
            ctx.moveTo(aimX, SPAWN_Y + curR);
            ctx.lineTo(aimX, FLOOR_Y);
            ctx.stroke();
            ctx.restore();

            // Aim rail indicator pill at top
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.beginPath();
            ctx.roundRect(aimX - 18, 6, 36, 7, 4);
            ctx.fill();

            // Ready Orb preview on the rail
            if (state.dropCooldown <= 0.08) {
                const hoverY = SPAWN_Y + Math.sin(this.time * 5.2) * 2.2;
                this.drawOrb(ctx, {
                    x: aimX,
                    y: hoverY,
                    r: curR,
                    tier: curTier,
                    angle: 0,
                    scale: 1,
                    blinkDur: 0,
                    happyTimer: 0,
                    impactFlash: 0,
                    vy: 0,
                    isMystery: state.currentIsMystery
                }, theme, false, false);
            }
        }

        // 5. Magnet Arcs between matching orbs when Magnet Chaos is active
        if (state.modifiers.magnet) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 2;
            for (let i = 0; i < state.orbs.length; i++) {
                for (let j = i + 1; j < state.orbs.length; j++) {
                    const a = state.orbs[i];
                    const b = state.orbs[j];
                    if (a.tier !== b.tier) continue;
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const d = Math.hypot(dx, dy);
                    if (d < (a.r + b.r) * 3.1) {
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo((a.x + b.x) / 2 + (Math.random() - 0.5) * 10, (a.y + b.y) / 2 + (Math.random() - 0.5) * 10);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }
            }
            ctx.restore();
        }

        // 6. All Active Physics Orbs
        for (const orb of state.orbs) {
            const isThreatened = orb.graceTimer <= 0 && (orb.y - orb.r < DANGER_Y + 24);
            const isHovered = state.armedPower && state.hoveredOrb && state.hoveredOrb.id === orb.id;
            this.drawOrb(ctx, orb, theme, isThreatened, isHovered, state.armedPower);
        }

        // 7. Shockwaves
        for (const sw of this.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sw.life);
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = Math.max(1, sw.lineWidth * sw.life);
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 8. Laser Snipe Beams
        for (const lb of this.laserBeams) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, lb.life);
            ctx.strokeStyle = lb.color;
            ctx.lineWidth = 12 * lb.life;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(lb.x1, lb.y1);
            ctx.lineTo(lb.x2, lb.y2);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4 * lb.life;
            ctx.stroke();
            ctx.restore();
        }

        // 9. Particles
        for (const p of this.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            if (p.shape === 'star') {
                this.drawStar(ctx, p.x, p.y, 4, p.size, p.size * 0.45);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, Math.max(0.8, p.size * p.life), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 10. Floating Kinetic Texts
        for (const ft of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, ft.life * 1.4);
            const popScale = ft.scale * (1 + (1 - Math.min(1, ft.life * 1.8)) * 0.15);
            ctx.translate(ft.x, ft.y);
            ctx.scale(popScale, popScale);
            ctx.font = '900 20px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 5;
            ctx.strokeStyle = 'rgba(10, 8, 22, 0.85)';
            ctx.strokeText(ft.text, 0, 0);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, 0, 0);
            ctx.restore();
        }

        // 11. Active Chaos Banner Watermark inside top of jar
        if (state.activeChaosLabel) {
            ctx.save();
            ctx.fillStyle = 'rgba(12, 10, 28, 0.72)';
            ctx.beginPath();
            ctx.roundRect(ARENA_W / 2 - 125, DANGER_Y + 10, 250, 28, 999);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.font = '800 12px Outfit, sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(state.activeChaosLabel, ARENA_W / 2, DANGER_Y + 24);
            ctx.restore();
        }

        ctx.restore();
    }

    drawOrb(ctx, orb, theme, isThreatened, isHovered, armedPower = null) {
        const spec = theme.tiers[orb.tier];
        const r = orb.r * orb.scale;

        ctx.save();
        ctx.translate(orb.x, orb.y);

        // Tier 10/11 golden or mystery glowing aura
        if (spec.crown || orb.isMystery) {
            const pulse = 1 + 0.08 * Math.sin(this.time * 7);
            const aura = ctx.createRadialGradient(0, 0, r * 0.75, 0, 0, r * 1.28 * pulse);
            aura.addColorStop(0, spec.crown ? 'rgba(250, 204, 21, 0.55)' : 'rgba(168, 85, 247, 0.55)');
            aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.28 * pulse, 0, Math.PI * 2);
            ctx.fill();
        }

        // Rotate surface texture with physical angular velocity
        ctx.save();
        ctx.rotate(orb.angle);

        // Saturn / Uranus outer back ring
        if (spec.pattern === 'saturn' || spec.pattern === 'ringed') {
            ctx.save();
            ctx.rotate(-0.28);
            ctx.strokeStyle = spec.pattern === 'saturn' ? 'rgba(253, 224, 71, 0.65)' : 'rgba(153, 246, 228, 0.5)';
            ctx.lineWidth = Math.max(3, r * 0.13);
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 1.32, r * 0.34, 0, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Main 3D sphere radial gradient
        const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.12, 0, 0, r);
        grad.addColorStop(0, spec.rim);
        grad.addColorStop(0.28, spec.c1);
        grad.addColorStop(1, spec.c2);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Clip interior for theme surface markings
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();
        this.drawPattern(ctx, spec, r, orb.tier);
        ctx.restore();

        // Crisp rim stroke
        ctx.strokeStyle = isThreatened ? 'rgba(248, 113, 113, 0.95)' : 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = Math.max(1.5, r * 0.045);
        ctx.beginPath();
        ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
        ctx.stroke();

        // Glossy top-left specular highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.34, r * 0.28, r * 0.16, -0.55, 0, Math.PI * 2);
        ctx.fill();

        // Fruit stem / leaf or Royal Crown on top
        if (spec.pattern === 'cherry' || spec.pattern === 'apple' || spec.pattern === 'pear') {
            ctx.strokeStyle = '#65a30d';
            ctx.lineWidth = Math.max(2, r * 0.09);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.86);
            ctx.quadraticCurveTo(r * 0.16, -r * 1.15, r * 0.28, -r * 1.05);
            ctx.stroke();
        } else if (spec.pattern === 'strawberry' || spec.pattern === 'pineapple') {
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.moveTo(-r * 0.36, -r * 0.85);
            ctx.lineTo(-r * 0.14, -r * 1.14);
            ctx.lineTo(0, -r * 0.94);
            ctx.lineTo(r * 0.14, -r * 1.14);
            ctx.lineTo(r * 0.36, -r * 0.85);
            ctx.closePath();
            ctx.fill();
        }

        // Front Saturn ring arc
        if (spec.pattern === 'saturn' || spec.pattern === 'ringed') {
            ctx.save();
            ctx.rotate(-0.28);
            ctx.strokeStyle = spec.pattern === 'saturn' ? 'rgba(254, 240, 138, 0.88)' : 'rgba(153, 246, 228, 0.72)';
            ctx.lineWidth = Math.max(3, r * 0.13);
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 1.32, r * 0.34, 0, 0, Math.PI);
            ctx.stroke();
            ctx.restore();
        }

        // Impact flash shimmer on fresh merge
        if (orb.impactFlash > 0.02) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(orb.impactFlash * 0.55).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore(); // end rotation

        // Expressive Face OR Neon Number Badge (upright-tilted slightly so it stays adorable!)
        ctx.save();
        ctx.rotate(Math.sin(orb.angle) * 0.22);
        if (spec.face && r >= 16) {
            this.drawFace(ctx, r, orb, isThreatened);
        } else if (!spec.face) {
            ctx.font = `900 ${Math.max(11, Math.round(r * 0.56))}px Space Grotesk, Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(0,0,0,0.65)';
            ctx.strokeText(spec.short, 0, 1);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(spec.short, 0, 1);
        }

        // Little golden crown on Tier 11!
        if (spec.crown) {
            const cw = r * 0.44;
            const ch = r * 0.26;
            const cy = -r * 0.78;
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-cw, cy + ch);
            ctx.lineTo(-cw * 1.1, cy - ch * 0.3);
            ctx.lineTo(-cw * 0.4, cy + ch * 0.25);
            ctx.lineTo(0, cy - ch * 0.85);
            ctx.lineTo(cw * 0.4, cy + ch * 0.25);
            ctx.lineTo(cw * 1.1, cy - ch * 0.3);
            ctx.lineTo(cw, cy + ch);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();

        // Targeting Crosshair when Laser Snipe or Magic Evolve is armed
        if (isHovered && armedPower) {
            const targetColor = armedPower === 'laser' ? '#f43f5e' : '#facc15';
            ctx.strokeStyle = targetColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(-r - 10, 0); ctx.lineTo(-r + 4, 0);
            ctx.moveTo(r - 4, 0); ctx.lineTo(r + 10, 0);
            ctx.moveTo(0, -r - 10); ctx.lineTo(0, -r + 4);
            ctx.moveTo(0, r - 4); ctx.lineTo(0, r + 10);
            ctx.stroke();
        }

        ctx.restore();
    }

    drawPattern(ctx, spec, r) {
        const p = spec.pattern;

        if (p === 'strawberry') {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
            const pts = [[-0.45,-0.25],[0.42,-0.3],[-0.38,0.35],[0.4,0.32],[0,0.55],[-0.15,-0.55],[0.2,-0.52]];
            for (const [px, py] of pts) {
                ctx.beginPath();
                ctx.ellipse(px * r, py * r, r * 0.06, r * 0.09, 0.2, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (p === 'melon' || p === 'kingmelon') {
            ctx.strokeStyle = p === 'kingmelon' ? 'rgba(22, 163, 74, 0.45)' : 'rgba(20, 83, 45, 0.55)';
            ctx.lineWidth = Math.max(4, r * 0.12);
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.arc(i * r * 0.42, 0, r * 0.95, -1.2, 1.2);
                ctx.stroke();
            }
        } else if (p === 'pineapple') {
            ctx.strokeStyle = 'rgba(146, 64, 14, 0.28)';
            ctx.lineWidth = 2;
            const step = r * 0.38;
            for (let d = -r * 2; d <= r * 2; d += step) {
                ctx.beginPath(); ctx.moveTo(d, -r); ctx.lineTo(d + r, r); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(d, -r); ctx.lineTo(d - r, r); ctx.stroke();
            }
        } else if (p === 'craters' || p === 'mars') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
            const craters = [[-0.38,-0.22,0.18],[0.34,0.28,0.22],[0.15,-0.45,0.12],[-0.25,0.44,0.15]];
            for (const [cx, cy, cr] of craters) {
                ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2); ctx.fill();
            }
        } else if (p === 'earth') {
            ctx.fillStyle = 'rgba(34, 197, 94, 0.72)';
            ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.12, r * 0.36, r * 0.26, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(r * 0.34, r * 0.25, r * 0.3, r * 0.22, -0.3, 0, Math.PI * 2); ctx.fill();
        } else if (p === 'bands' || p === 'jupiter') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.fillRect(-r, -r * 0.45, r * 2, r * 0.18);
            ctx.fillRect(-r, r * 0.12, r * 2, r * 0.16);
            if (p === 'jupiter') {
                ctx.fillStyle = 'rgba(185, 28, 28, 0.65)';
                ctx.beginPath(); ctx.ellipse(r * 0.32, r * 0.24, r * 0.24, r * 0.14, 0.1, 0, Math.PI * 2); ctx.fill();
            }
        } else if (p === 'gem' || p === 'prism') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            const sides = p === 'prism' ? 8 : 6;
            for (let i = 0; i < sides; i++) {
                const a = (i / sides) * Math.PI * 2;
                const px = Math.cos(a) * r * 0.72;
                const py = Math.sin(a) * r * 0.72;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
        } else if (p === 'pulsar' || p === 'supernova') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
            ctx.lineWidth = 2.5;
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + this.time * 0.8;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(Math.cos(a + 0.5) * r * 0.6, Math.sin(a + 0.5) * r * 0.6, Math.cos(a) * r, Math.sin(a) * r);
                ctx.stroke();
            }
        } else if (p === 'tennis') {
            ctx.strokeStyle = 'rgba(255,255,255,0.82)';
            ctx.lineWidth = Math.max(2, r * 0.08);
            ctx.beginPath(); ctx.arc(-r * 0.85, 0, r * 0.72, -0.9, 0.9); ctx.stroke();
            ctx.beginPath(); ctx.arc(r * 0.85, 0, r * 0.72, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
        } else if (p === 'baseball' || p === 'cricket') {
            ctx.strokeStyle = p === 'baseball' ? '#dc2626' : '#fef08a';
            ctx.lineWidth = Math.max(2, r * 0.07);
            ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.arc(-r * 0.75, 0, r * 0.7, -0.9, 0.9); ctx.stroke();
            ctx.beginPath(); ctx.arc(r * 0.75, 0, r * 0.7, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
            ctx.setLineDash([]);
        } else if (p === 'basketball') {
            ctx.strokeStyle = 'rgba(30, 14, 4, 0.65)';
            ctx.lineWidth = Math.max(2, r * 0.06);
            ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
            ctx.beginPath(); ctx.arc(-r * 0.85, 0, r * 0.75, -1, 1); ctx.stroke();
            ctx.beginPath(); ctx.arc(r * 0.85, 0, r * 0.75, Math.PI - 1, Math.PI + 1); ctx.stroke();
        } else if (p === 'soccer' || p === 'goldball') {
            ctx.fillStyle = p === 'goldball' ? 'rgba(180, 83, 9, 0.35)' : 'rgba(15, 23, 42, 0.85)';
            this.drawPolygon(ctx, 0, 0, 5, r * 0.34);
            ctx.fill();
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
                this.drawPolygon(ctx, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 5, r * 0.28);
                ctx.fill();
            }
        } else if (p === 'eightball') {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
            ctx.fill();
        } else if (p === 'bowling') {
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(-r * 0.16, -r * 0.18, r * 0.1, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.16, -r * 0.18, r * 0.1, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.12, 0, Math.PI * 2); ctx.fill();
        }
    }

    drawFace(ctx, r, orb, isThreatened) {
        const eyeX = r * 0.26;
        const eyeY = -r * 0.04;
        const eyeR = Math.max(2, r * 0.11);
        const fallingFast = orb.vy > 270;

        // Rosy cheeks
        ctx.fillStyle = 'rgba(255, 110, 150, 0.35)';
        ctx.beginPath(); ctx.ellipse(-eyeX * 1.45, eyeY + r * 0.16, r * 0.13, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(eyeX * 1.45, eyeY + r * 0.16, r * 0.13, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();

        // Eyes
        ctx.fillStyle = '#181326';
        ctx.strokeStyle = '#181326';
        ctx.lineWidth = Math.max(1.8, r * 0.065);
        ctx.lineCap = 'round';

        if (orb.happyTimer > 0) {
            // Joyful ^ ^ arcs on merge!
            ctx.beginPath(); ctx.arc(-eyeX, eyeY + eyeR * 0.2, eyeR * 1.15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
            ctx.beginPath(); ctx.arc(eyeX, eyeY + eyeR * 0.2, eyeR * 1.15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        } else if (orb.blinkDur > 0) {
            // Blinking - -
            ctx.beginPath(); ctx.moveTo(-eyeX - eyeR, eyeY); ctx.lineTo(-eyeX + eyeR, eyeY); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(eyeX - eyeR, eyeY); ctx.lineTo(eyeX + eyeR, eyeY); ctx.stroke();
        } else {
            // Expressive glossy eyes
            ctx.beginPath(); ctx.arc(-eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(-eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2); ctx.fill();
        }

        // Mouth
        const mouthY = eyeY + r * 0.22;
        if (isThreatened) {
            // Nervous wavy O mouth + blue sweat drop!
            ctx.fillStyle = '#181326';
            ctx.beginPath(); ctx.ellipse(0, mouthY, r * 0.11, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(r * 0.45, -r * 0.34);
            ctx.quadraticCurveTo(r * 0.56, -r * 0.15, r * 0.45, -r * 0.12);
            ctx.quadraticCurveTo(r * 0.34, -r * 0.15, r * 0.45, -r * 0.34);
            ctx.fill();
        } else if (fallingFast) {
            // Surprised "O" while dropping
            ctx.fillStyle = '#181326';
            ctx.beginPath(); ctx.arc(0, mouthY, r * 0.1, 0, Math.PI * 2); ctx.fill();
        } else {
            // Cute smile
            ctx.beginPath();
            ctx.arc(0, mouthY - r * 0.05, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
            ctx.stroke();
        }
    }

    drawPolygon(ctx, cx, cy, sides, r) {
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
    }

    drawStar(ctx, cx, cy, spikes, outerR, innerR) {
        let rot = (Math.PI / 2) * 3;
        const step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerR);
        for (let i = 0; i < spikes; i++) {
            ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
            rot += step;
            ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
            rot += step;
        }
        ctx.closePath();
    }

    renderPreviewOrb(canvas, tier, themeId) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        if (tier === null || tier === undefined) {
            ctx.strokeStyle = 'rgba(255,255,255,0.18)';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, 14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            return;
        }

        const theme = THEMES[themeId];
        const previewR = Math.min(17, 10 + tier * 1.4);
        this.drawOrb(ctx, {
            x: w / 2,
            y: h / 2 + 1,
            r: previewR,
            tier,
            angle: 0,
            scale: 1,
            blinkDur: 0,
            happyTimer: 0,
            impactFlash: 0,
            vy: 0
        }, theme, false, false);
    }
}
