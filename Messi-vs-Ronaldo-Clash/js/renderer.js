// Messi vs Ronaldo Clash — Full-Screen 100vw×100vh HD Stadium Canvas Renderer

class StadiumRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(2, window.devicePixelRatio || 1);
        this.viewW = window.innerWidth;
        this.viewH = window.innerHeight;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        this.time = 0;
        this.shake = 0;
        this.particles = [];
        this.shockwaves = [];
        this.banners = [];
        this.rainDrops = [];
        this.crowdFlashes = [];

        this._initWeatherAndCrowd();
        this.portraits = {};
        this._loadPortraits();
        this.resize();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        this.viewW = Math.max(320, rect.width || window.innerWidth);
        this.viewH = Math.max(240, rect.height || window.innerHeight);
        this.dpr = Math.min(2, window.devicePixelRatio || 1);

        this.canvas.width = Math.round(this.viewW * this.dpr);
        this.canvas.height = Math.round(this.viewH * this.dpr);

        // Fit 1280x720 arena maximizing screen usage while keeping entire pitch + both goals visible
        const scaleX = this.viewW / ARENA_W;
        const scaleY = this.viewH / ARENA_H;
        this.scale = Math.min(scaleX, scaleY);
        this.offsetX = (this.viewW - ARENA_W * this.scale) / 2;
        this.offsetY = (this.viewH - ARENA_H * this.scale) / 2;
    }

    clientToArena(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const lx = clientX - rect.left;
        const ly = clientY - rect.top;
        return {
            x: (lx - this.offsetX) / this.scale,
            y: (ly - this.offsetY) / this.scale
        };
    }

    _loadPortraits() {
        Object.values(LEGENDS).forEach((leg) => {
            const img = new Image();
            img.onload = () => { this.portraits[leg.id] = { img, loaded: true }; };
            img.onerror = () => { this.portraits[leg.id] = { img: null, loaded: false }; };
            img.src = leg.imgSrc;
        });
    }

    _initWeatherAndCrowd() {
        for (let i = 0; i < 65; i++) {
            this.rainDrops.push({
                x: Math.random() * ARENA_W,
                y: Math.random() * ARENA_H,
                len: 14 + Math.random() * 18,
                speed: 480 + Math.random() * 280
            });
        }
        for (let i = 0; i < 26; i++) {
            this.crowdFlashes.push({
                side: i % 2 === 0 ? 'top' : 'bottom',
                x: 60 + Math.random() * (ARENA_W - 120),
                phase: Math.random() * Math.PI * 2,
                speed: 1.8 + Math.random() * 2.5
            });
        }
    }

    addShake(amount = 10) {
        this.shake = Math.min(26, Math.max(this.shake, amount));
    }

    spawnBurst(x, y, colors, count = 28, speed = 340) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = (0.28 + Math.random() * 0.9) * speed;
            this.particles.push({
                x,
                y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                size: 3.5 + Math.random() * 5.5,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 0.45 + Math.random() * 0.55,
                maxLife: 1.0,
                shape: Math.random() > 0.45 ? 'circle' : 'rect',
                rot: Math.random() * Math.PI
            });
        }
    }

    spawnGoalConfetti(xPos, legendId) {
        const leg = LEGENDS[legendId];
        const colors = [leg.primary, leg.secondary, '#facc15', '#ffffff', leg.accent];
        this.spawnBurst(xPos, ARENA_H / 2, colors, 82, 540);
        this.spawnShockwave(xPos, ARENA_H / 2, leg.primary, 280);
        this.spawnShockwave(xPos, ARENA_H / 2, '#facc15', 190);
        this.addShake(18);
    }

    spawnShockwave(x, y, color = '#ffffff', maxR = 140) {
        this.shockwaves.push({ x, y, r: 14, maxR, color, alpha: 0.94 });
    }

    showBanner(title, subtitle = '', color = '#facc15', duration = 1.65) {
        this.banners = [{ title, subtitle, color, life: duration, maxLife: duration }];
    }

    updateFX(dt, stadium) {
        this.time += dt;
        this.shake = Math.max(0, this.shake - dt * 40);

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vx *= Math.pow(0.18, dt);
            pt.vy *= Math.pow(0.18, dt);
            pt.rot += dt * 7;
            pt.life -= dt;
            if (pt.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5) + 55 * dt;
            sw.alpha -= dt * 1.9;
            if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.banners.length - 1; i >= 0; i--) {
            this.banners[i].life -= dt;
            if (this.banners[i].life <= 0) this.banners.splice(i, 1);
        }

        if (stadium && stadium.isRain) {
            for (const drop of this.rainDrops) {
                drop.x -= drop.speed * 0.25 * dt;
                drop.y += drop.speed * dt;
                if (drop.y > ARENA_H + 20) {
                    drop.y = -20;
                    drop.x = Math.random() * (ARENA_W + 120);
                }
            }
        }
    }

    render(sim, mode, stadiumId, leftLegendId, rightLegendId) {
        const ctx = this.ctx;
        const stadium = STADIUMS[stadiumId] || STADIUMS.clasico;

        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        // Full-bleed viewport background (fills 100% of screen edge-to-edge — zero black bars!)
        ctx.fillStyle = stadium.outerBg;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        // Dual side stadium floodlight ambient glows across full viewport
        const leftGlow = ctx.createRadialGradient(0, this.viewH / 2, 20, 0, this.viewH / 2, this.viewW * 0.48);
        leftGlow.addColorStop(0, stadium.glowLeft + '32');
        leftGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = leftGlow;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        const rightGlow = ctx.createRadialGradient(this.viewW, this.viewH / 2, 20, this.viewW, this.viewH / 2, this.viewW * 0.48);
        rightGlow.addColorStop(0, stadium.glowRight + '32');
        rightGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = rightGlow;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        // Transform into logical 1280x720 arena space
        ctx.save();
        let sx = 0, sy = 0;
        if (this.shake > 0.2) {
            sx = (Math.random() - 0.5) * this.shake;
            sy = (Math.random() - 0.5) * this.shake;
        }
        ctx.translate(this.offsetX + sx * this.scale, this.offsetY + sy * this.scale);
        ctx.scale(this.scale, this.scale);

        // 1. Stadium Pitch & Turf
        this._drawPitch(ctx, sim, stadium, mode);

        // 2. Left & Right 3D Rippling Goals
        const gH = mode === 'shootout' ? BASE_GOAL_H : sim.goalHeight;
        this._drawGoal(ctx, 'left', gH, sim.netRippleLeft, stadium, LEGENDS[leftLegendId]);
        this._drawGoal(ctx, 'right', gH, sim.netRippleRight, stadium, LEGENDS[rightLegendId]);

        if (mode === 'shootout') {
            this._drawShootoutLayer(ctx, sim, stadium);
        } else {
            this._drawMatchLayer(ctx, sim, stadium);
        }

        // 3. Shockwaves, Particles & Rain
        this._drawEffects(ctx, stadium);

        // 4. Broadcast Goal / Chaos Banner
        this._drawBanners(ctx);

        ctx.restore();
    }

    _drawPitch(ctx, sim, stadium, mode) {
        // Camera flashbulbs along top & bottom stadium stands
        for (const f of this.crowdFlashes) {
            const pulse = Math.pow(Math.max(0, Math.sin(this.time * f.speed + f.phase)), 14);
            if (pulse > 0.1) {
                const fy = f.side === 'top' ? 24 : ARENA_H - 24;
                ctx.fillStyle = `rgba(255,255,255,${pulse * 0.85})`;
                ctx.beginPath();
                ctx.arc(f.x, fy, 2.6 + pulse * 3.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Pitch clipped interior
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(PITCH_LEFT, PITCH_TOP, PITCH_W, PITCH_H, 14);
        ctx.clip();

        // Vertical mowed stadium turf stripes
        const stripeCount = 16;
        const stripeW = PITCH_W / stripeCount;
        for (let i = 0; i < stripeCount; i++) {
            ctx.fillStyle = i % 2 === 0 ? stadium.grassA : stadium.grassB;
            ctx.fillRect(PITCH_LEFT + i * stripeW, PITCH_TOP, stripeW + 1, PITCH_H);
        }

        // Ice Pitch Chaos overlay
        if (mode !== 'shootout' && sim.chaos.iceTimer > 0) {
            const iceGrad = ctx.createLinearGradient(PITCH_LEFT, PITCH_TOP, PITCH_RIGHT, PITCH_BOTTOM);
            iceGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
            iceGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.36)');
            iceGrad.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
            ctx.fillStyle = iceGrad;
            ctx.fillRect(PITCH_LEFT, PITCH_TOP, PITCH_W, PITCH_H);
        }

        // Cyber grid
        if (stadium.isCyber) {
            ctx.strokeStyle = 'rgba(0, 245, 212, 0.08)';
            ctx.lineWidth = 1;
            for (let x = PITCH_LEFT; x <= PITCH_RIGHT; x += 48) {
                ctx.beginPath(); ctx.moveTo(x, PITCH_TOP); ctx.lineTo(x, PITCH_BOTTOM); ctx.stroke();
            }
            for (let y = PITCH_TOP; y <= PITCH_BOTTOM; y += 48) {
                ctx.beginPath(); ctx.moveTo(PITCH_LEFT, y); ctx.lineTo(PITCH_RIGHT, y); ctx.stroke();
            }
        }

        // Subtle stadium corner floodlight spotlight cones
        [[PITCH_LEFT, PITCH_TOP, stadium.glowLeft], [PITCH_LEFT, PITCH_BOTTOM, stadium.glowLeft],
         [PITCH_RIGHT, PITCH_TOP, stadium.glowRight], [PITCH_RIGHT, PITCH_BOTTOM, stadium.glowRight]].forEach(([cx, cy, col]) => {
            const sg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340);
            sg.addColorStop(0, col + '22');
            sg.addColorStop(1, 'transparent');
            ctx.fillStyle = sg;
            ctx.fillRect(PITCH_LEFT, PITCH_TOP, PITCH_W, PITCH_H);
        });

        // Crisp Pitch Lines
        ctx.strokeStyle = stadium.lineColor;
        ctx.lineWidth = 3;

        const midX = ARENA_W / 2;
        const midY = ARENA_H / 2;

        // Halfway line & Center Circle
        ctx.beginPath();
        ctx.moveTo(midX, PITCH_TOP);
        ctx.lineTo(midX, PITCH_BOTTOM);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(midX, midY, 84, 0, Math.PI * 2);
        ctx.stroke();

        // Center watermark
        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.font = '900 28px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GOAT CLASH', midX, midY);

        ctx.fillStyle = stadium.lineColor;
        ctx.beginPath();
        ctx.arc(midX, midY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Left & Right Penalty Boxes
        const boxW = 165;
        const boxH = 340;
        const boxY = (ARENA_H - boxH) / 2;
        ctx.strokeRect(PITCH_LEFT, boxY, boxW, boxH);
        ctx.strokeRect(PITCH_RIGHT - boxW, boxY, boxW, boxH);

        // 6-yard boxes
        const sixW = 62;
        const sixH = 190;
        const sixY = (ARENA_H - sixH) / 2;
        ctx.strokeRect(PITCH_LEFT, sixY, sixW, sixH);
        ctx.strokeRect(PITCH_RIGHT - sixW, sixY, sixW, sixH);

        // Penalty spots & arcs
        ctx.beginPath();
        ctx.arc(PITCH_LEFT + 118, midY, 5, 0, Math.PI * 2);
        ctx.arc(PITCH_RIGHT - 118, midY, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(PITCH_LEFT + 118, midY, 68, -0.32 * Math.PI, 0.32 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(PITCH_RIGHT - 118, midY, 68, 0.68 * Math.PI, 1.32 * Math.PI);
        ctx.stroke();

        // Corner arcs
        const cb = 24;
        ctx.beginPath(); ctx.arc(PITCH_LEFT, PITCH_TOP, cb, 0, Math.PI / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(PITCH_RIGHT, PITCH_TOP, cb, Math.PI / 2, Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(PITCH_LEFT, PITCH_BOTTOM, cb, -Math.PI / 2, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(PITCH_RIGHT, PITCH_BOTTOM, cb, Math.PI, Math.PI * 1.5); ctx.stroke();

        ctx.restore();

        // Outer Pitch Border
        ctx.strokeStyle = stadium.lineColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(PITCH_LEFT, PITCH_TOP, PITCH_W, PITCH_H, 14);
        ctx.stroke();
    }

    _drawGoal(ctx, side, goalH, ripple, stadium, defenderLegend) {
        const gTop = (ARENA_H - goalH) / 2;
        const gBot = (ARENA_H + goalH) / 2;
        const isLeft = side === 'left';
        const lineX = isLeft ? PITCH_LEFT : PITCH_RIGHT;
        const backX = isLeft ? PITCH_LEFT - GOAL_DEPTH : PITCH_RIGHT + GOAL_DEPTH;
        const bulge = Math.sin(this.time * 24) * ripple * 11;

        ctx.save();
        const grad = ctx.createLinearGradient(lineX, 0, backX, 0);
        grad.addColorStop(0, defenderLegend.primary + '38');
        grad.addColorStop(1, defenderLegend.primary + '08');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lineX, gTop);
        ctx.lineTo(backX + (isLeft ? -bulge : bulge), gTop + 10);
        ctx.lineTo(backX + (isLeft ? -bulge : bulge), gBot - 10);
        ctx.lineTo(lineX, gBot);
        ctx.closePath();
        ctx.fill();

        // Net mesh
        ctx.strokeStyle = stadium.netColor;
        ctx.lineWidth = 1.2;
        const rows = Math.floor(goalH / 16);
        for (let i = 1; i < rows; i++) {
            const t = i / rows;
            const y1 = gTop + t * goalH;
            const y2 = (gTop + 10) + t * (goalH - 20);
            ctx.beginPath();
            ctx.moveTo(lineX, y1);
            ctx.lineTo(backX + (isLeft ? -bulge : bulge), y2);
            ctx.stroke();
        }
        for (let c = 1; c <= 3; c++) {
            const rx = lineX + (backX - lineX) * (c / 3) + (isLeft ? -bulge : bulge) * (c / 3);
            ctx.beginPath();
            ctx.moveTo(rx, gTop + c * 3);
            ctx.lineTo(rx, gBot - c * 3);
            ctx.stroke();
        }

        // Goal Frame
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4.5;
        ctx.shadowColor = defenderLegend.primary;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(lineX, gTop);
        ctx.lineTo(backX, gTop + 10);
        ctx.lineTo(backX, gBot - 10);
        ctx.lineTo(lineX, gBot);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Posts
        [gTop, gBot].forEach((py) => {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(lineX, py, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = defenderLegend.primary;
            ctx.lineWidth = 2.5;
            ctx.stroke();
        });
        ctx.restore();
    }

    _drawMatchLayer(ctx, sim) {
        if (sim.chaos.tornadoTimer > 0) {
            this._drawTornado(ctx, sim.chaos.tornadoX, sim.chaos.tornadoY, sim.chaos.tornadoAngle);
        }

        if (sim.pLeft.shieldTimer > 0) {
            this._drawGoalShield(ctx, PITCH_LEFT + 18, sim.goalTop, sim.goalBottom, LEGENDS[sim.pLeft.legendId].primary);
        }
        if (sim.pRight.shieldTimer > 0) {
            this._drawGoalShield(ctx, PITCH_RIGHT - 18, sim.goalTop, sim.goalBottom, LEGENDS[sim.pRight.legendId].primary);
        }

        for (const pk of sim.pickups) this._drawPickup(ctx, pk);

        this._drawPlayer(ctx, sim.pLeft);
        this._drawPlayer(ctx, sim.pRight);

        for (const b of sim.balls) this._drawBall(ctx, b);
    }

    _drawGoalShield(ctx, x, gTop, gBot, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.moveTo(x, gTop + 14);
        ctx.lineTo(x, gBot - 14);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, gTop + 18);
        ctx.lineTo(x, gBot - 18);
        ctx.stroke();
        ctx.restore();
    }

    _drawTornado(ctx, x, y, angle) {
        ctx.save();
        ctx.translate(x, y);
        for (let ring = 0; ring < 4; ring++) {
            const r = 28 + ring * 28;
            ctx.strokeStyle = `rgba(192, 132, 252, ${0.58 - ring * 0.11})`;
            ctx.lineWidth = 4.5 - ring * 0.6;
            ctx.beginPath();
            ctx.arc(0, 0, r, angle + ring * 1.1, angle + ring * 1.1 + Math.PI * 1.35);
            ctx.stroke();
        }
        ctx.fillStyle = 'rgba(216, 180, 254, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawPickup(ctx, pk) {
        const pulse = 1 + Math.sin(pk.pulse) * 0.1;
        const cfg = pk.type === 'ult'
            ? { color: '#facc15', icon: '⚡' }
            : pk.type === 'speed'
                ? { color: '#00f5d4', icon: '🔥' }
                : { color: '#60a5fa', icon: '🛡️' };

        ctx.save();
        ctx.translate(pk.x, pk.y);
        ctx.scale(pulse, pulse);

        ctx.fillStyle = cfg.color + '33';
        ctx.beginPath();
        ctx.arc(0, 0, pk.radius + 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(10, 14, 28, 0.9)';
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = cfg.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, pk.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.font = '20px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cfg.icon, 0, 1);
        ctx.restore();
    }

    _drawPlayer(ctx, p) {
        const leg = LEGENDS[p.legendId];

        for (const ghost of p.afterimages) {
            ctx.save();
            ctx.globalAlpha = ghost.alpha * 0.45;
            ctx.fillStyle = leg.primary;
            ctx.beginPath();
            ctx.arc(ghost.x, ghost.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.save();
        ctx.translate(p.x, p.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
        ctx.beginPath();
        ctx.ellipse(0, 10, p.radius * 0.98, p.radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ultimate Ready / Active Aura Ring
        if (p.auraTimer > 0 || p.ult >= 100) {
            const auraPulse = 6 + Math.sin(this.time * 12) * 3.5;
            ctx.strokeStyle = p.ult >= 100 ? '#facc15' : leg.accent;
            ctx.lineWidth = 3.5;
            ctx.shadowColor = p.ult >= 100 ? '#facc15' : leg.primary;
            ctx.shadowBlur = 22;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius + auraPulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // Animated Kicking Boot
        const bootDist = p.radius + 5 + p.kickAnim * 14;
        const bx = Math.cos(p.facing) * bootDist;
        const by = Math.sin(p.facing) * bootDist;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(p.facing);
        ctx.fillStyle = p.ult >= 100 ? '#facc15' : leg.secondary;
        ctx.strokeStyle = leg.primary;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-6, -9, 14, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Circular Portrait Token
        const portrait = this.portraits[leg.id];
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius - 2, 0, Math.PI * 2);
        ctx.clip();

        if (portrait && portrait.loaded && portrait.img) {
            const img = portrait.img;
            const size = (p.radius - 2) * 2;
            const aspect = img.width / img.height;
            let dw = size, dh = size, ox = -size / 2, oy = -size / 2;
            if (aspect > 1) {
                dw = size * aspect;
                ox = -dw / 2;
            } else {
                dh = size / aspect;
                oy = -dh * 0.34;
            }
            ctx.drawImage(img, ox, oy, dw, dh);
        } else {
            const bg = ctx.createLinearGradient(-p.radius, -p.radius, p.radius, p.radius);
            bg.addColorStop(0, leg.primary);
            bg.addColorStop(1, leg.darkBg);
            ctx.fillStyle = bg;
            ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 24px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(leg.number, 0, 1);
        }
        ctx.restore();

        // Glowing Team Ring
        ctx.strokeStyle = leg.primary;
        ctx.lineWidth = 4;
        ctx.shadowColor = leg.primary;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius - 1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Radial GOAT Ultimate Arc
        const ultFrac = Math.max(0, Math.min(1, p.ult / 100));
        if (ultFrac > 0.02) {
            ctx.strokeStyle = ultFrac >= 1 ? '#facc15' : leg.accent;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius + 4.5, -Math.PI / 2, -Math.PI / 2 + ultFrac * Math.PI * 2);
            ctx.stroke();
        }

        // Jersey Pill Tag underneath player
        const badgeY = p.radius + 13;
        ctx.fillStyle = 'rgba(7, 10, 22, 0.9)';
        ctx.strokeStyle = leg.primary;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-27, badgeY - 9, 54, 18, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(leg.tag, 0, badgeY + 0.5);

        if (p.stunTimer > 0) {
            for (let i = 0; i < 3; i++) {
                const a = this.time * 10 + (i * Math.PI * 2) / 3;
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(Math.cos(a) * 24, -p.radius - 6 + Math.sin(a) * 6, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    _drawBall(ctx, b) {
        if (b.trail.length > 1) {
            for (let i = 0; i < b.trail.length; i++) {
                const t = i / b.trail.length;
                const pt = b.trail[i];
                let col = `rgba(255, 255, 255, ${t * 0.26})`;
                if (pt.superOwner === 'messi') col = `rgba(0, 245, 212, ${t * 0.65})`;
                else if (pt.superOwner === 'ronaldo') col = `rgba(249, 115, 22, ${t * 0.7})`;
                else if (b.isExtra) col = `rgba(250, 204, 21, ${t * 0.45})`;
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, b.radius * (0.35 + t * 0.72), 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.save();
        ctx.translate(b.x, b.y);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.beginPath();
        ctx.ellipse(2, 6, b.radius * 0.95, b.radius * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();

        if (b.superOwner) {
            ctx.shadowColor = b.superOwner === 'messi' ? '#00f5d4' : '#f97316';
            ctx.shadowBlur = 26;
        }

        const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, b.radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.75, b.isExtra ? '#fef08a' : '#e2e8f0');
        grad.addColorStop(1, b.isExtra ? '#eab308' : '#94a3b8');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.rotate(b.rot);

        ctx.fillStyle = b.superOwner === 'messi'
            ? '#0284c7'
            : b.superOwner === 'ronaldo'
                ? '#dc2626'
                : '#0f172a';

        this._drawPentagon(ctx, 0, 0, 5.8);
        for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5;
            this._drawPentagon(ctx, Math.cos(a) * 14.5, Math.sin(a) * 14.5, 5.2);
        }
        ctx.restore();

        ctx.strokeStyle = b.superOwner ? '#facc15' : 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = b.superOwner ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    _drawPentagon(ctx, x, y, r) {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
            const px = x + Math.cos(a) * r;
            const py = y + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
    }

    // =========================================================================
    // HORIZONTAL SHOOTOUT RENDER LAYER
    // =========================================================================
    _drawShootoutLayer(ctx, sim) {
        const s = sim.shootout;
        const leftLeg = LEGENDS[s.leftLegend];
        const rightLeg = LEGENDS[s.rightLegend];

        this._drawShootoutHeader(ctx, s, leftLeg, rightLeg);

        // Free-Kick Neon Defender Wall
        if (s.hasWall) {
            ctx.save();
            ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.roundRect(s.wallX - 14, s.wallY - s.wallH / 2, 28, s.wallH, 12);
            ctx.fill();
            ctx.stroke();
            ctx.shadowBlur = 0;

            [-26, 0, 26].forEach((oy) => {
                ctx.fillStyle = '#fecdd3';
                ctx.beginPath();
                ctx.arc(s.wallX, s.wallY + oy, 9, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.fillStyle = '#fff';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('WALL', s.wallX, s.wallY - s.wallH / 2 - 12);
            ctx.restore();
        }

        // Left Striker Aiming Curved Arc
        if (s.phase === 'aim' && s.turn === 'left') {
            this._drawShootoutAimArc(ctx, s, leftLeg);
        }

        // Right Shooting -> Interactive Left Goalkeeper Dive Zones
        if (s.turn === 'right' && (s.phase === 'aim' || s.phase === 'flight')) {
            const gTop = (ARENA_H - BASE_GOAL_H) / 2;
            const zoneH = BASE_GOAL_H / 3;
            const labels = ['⬆ TOP', '● STAY', '⬇ LOW'];
            [-1, 0, 1].forEach((dir, idx) => {
                const zy = gTop + idx * zoneH;
                const chosen = s.playerDiveChoice === dir;
                ctx.save();
                ctx.fillStyle = chosen ? 'rgba(56, 189, 248, 0.44)' : 'rgba(255, 255, 255, 0.1)';
                ctx.strokeStyle = chosen ? '#38bdf8' : 'rgba(255, 255, 255, 0.26)';
                ctx.lineWidth = chosen ? 3 : 1.5;
                ctx.beginPath();
                ctx.roundRect(PITCH_LEFT + 14, zy + 4, 72, zoneH - 8, 10);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#fff';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(labels[idx], PITCH_LEFT + 50, zy + zoneH / 2);
                ctx.restore();
            });

            ctx.save();
            ctx.fillStyle = 'rgba(10, 14, 28, 0.88)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(ARENA_W / 2 - 175, ARENA_H - 110, 350, 40, 20);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 14px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🧤 PICK YOUR DIVE! (W / S / Space or Click)', ARENA_W / 2, ARENA_H - 90);
            ctx.restore();
        }

        const keeperObj = {
            x: s.keeperX,
            y: s.keeperY,
            radius: 30,
            facing: s.turn === 'left' ? Math.PI : 0,
            legendId: s.turn === 'left' ? s.rightLegend : s.leftLegend,
            side: s.turn === 'left' ? 'right' : 'left',
            ult: 0,
            kickAnim: 0,
            auraTimer: s.keeperDiving ? 0.5 : 0,
            stunTimer: 0,
            afterimages: []
        };
        const strikerObj = {
            x: s.strikerX,
            y: s.strikerY,
            radius: 32,
            facing: s.turn === 'left' ? 0 : Math.PI,
            legendId: s.turn === 'left' ? s.leftLegend : s.rightLegend,
            side: s.turn === 'left' ? 'left' : 'right',
            ult: s.charging ? s.power * 100 : 100,
            kickAnim: s.phase === 'flight' ? 0.8 : 0,
            auraTimer: s.charging ? 0.5 : 0,
            stunTimer: 0,
            afterimages: []
        };

        this._drawPlayer(ctx, keeperObj);
        this._drawPlayer(ctx, strikerObj);
        this._drawBall(ctx, s.ball);
    }

    _drawShootoutAimArc(ctx, s, leg) {
        const startX = s.ball.x;
        const startY = s.ball.y;
        const endX = PITCH_RIGHT - 8;
        const endY = s.aimY;
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2 - s.curve * 140;

        ctx.save();
        ctx.strokeStyle = leg.primary;
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        ctx.shadowColor = leg.primary;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(midX, midY, endX, endY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(endX - 6, endY, 15 + Math.sin(this.time * 8) * 2.5, 0, Math.PI * 2);
        ctx.stroke();

        // Power & Curve Bar below Striker
        const barW = 210;
        const bx = s.strikerX - barW / 2 + 20;
        const by = s.strikerY + 62;
        ctx.fillStyle = 'rgba(7, 10, 24, 0.88)';
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, 16, 8);
        ctx.fill();
        ctx.stroke();

        const pGrad = ctx.createLinearGradient(bx, by, bx + barW, by);
        pGrad.addColorStop(0, '#38bdf8');
        pGrad.addColorStop(0.65, '#facc15');
        pGrad.addColorStop(1, '#f43f5e');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.roundRect(bx + 2, by + 2, (barW - 4) * s.power, 12, 6);
        ctx.fill();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 12.5px Outfit, sans-serif';
        ctx.textAlign = 'center';
        const curveTxt = Math.abs(s.curve) < 0.08 ? 'STRAIGHT' : (s.curve < 0 ? '⬆ TOP CURVE' : '⬇ LOW CURVE');
        ctx.fillText(
            `${s.hasWall ? 'FREE KICK' : 'PENALTY'} • ${curveTxt} • Hold Space / Click!`,
            bx + barW / 2,
            by + 32
        );
        ctx.restore();
    }

    _drawShootoutHeader(ctx, s, leftLeg, rightLeg) {
        ctx.save();
        ctx.fillStyle = 'rgba(8, 12, 26, 0.86)';
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(ARENA_W / 2 - 200, ARENA_H - 54, 400, 38, 19);
        ctx.fill();
        ctx.stroke();

        ctx.font = '800 12px Outfit, sans-serif';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = leftLeg.primary;
        ctx.textAlign = 'left';
        ctx.fillText(leftLeg.tag, ARENA_W / 2 - 182, ARENA_H - 35);
        for (let i = 0; i < 5; i++) {
            const res = s.leftHistory[i];
            ctx.fillStyle = res === 'goal' ? '#4ade80' : res === 'miss' ? '#f43f5e' : 'rgba(255,255,255,0.2)';
            ctx.beginPath();
            ctx.arc(ARENA_W / 2 - 125 + i * 20, ARENA_H - 35, 6, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#facc15';
        ctx.textAlign = 'center';
        ctx.fillText(s.round > 5 ? `SD #${s.round - 5}` : `ROUND ${s.round}/5`, ARENA_W / 2, ARENA_H - 35);

        for (let i = 0; i < 5; i++) {
            const res = s.rightHistory[i];
            ctx.fillStyle = res === 'goal' ? '#4ade80' : res === 'miss' ? '#f43f5e' : 'rgba(255,255,255,0.2)';
            ctx.beginPath();
            ctx.arc(ARENA_W / 2 + 48 + i * 20, ARENA_H - 35, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = rightLeg.primary;
        ctx.textAlign = 'right';
        ctx.fillText(rightLeg.tag, ARENA_W / 2 + 182, ARENA_H - 35);
        ctx.restore();
    }

    _drawEffects(ctx, stadium) {
        for (const sw of this.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sw.alpha);
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (const pt of this.particles) {
            const a = Math.max(0, pt.life / pt.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.fillStyle = pt.color;
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.rot);
            if (pt.shape === 'rect') {
                ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.65);
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, pt.size * 0.55, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        if (stadium && stadium.isRain) {
            ctx.save();
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
            ctx.lineWidth = 1.6;
            for (const d of this.rainDrops) {
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x - d.len * 0.25, d.y + d.len);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    _drawBanners(ctx) {
        if (this.banners.length === 0) return;
        const b = this.banners[0];
        const t = b.life / b.maxLife;
        const alpha = t < 0.2 ? t / 0.2 : t > 0.88 ? (1 - t) / 0.12 : 1;
        const scale = t > 0.85 ? 0.86 + ((1 - t) / 0.15) * 0.18 : 1;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(ARENA_W / 2, ARENA_H / 2 - 18);
        ctx.scale(scale, scale);

        ctx.fillStyle = 'rgba(7, 10, 24, 0.92)';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.roundRect(-260, -52, 520, 104, 24);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = b.color;
        ctx.font = '900 34px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.title, 0, b.subtitle ? -13 : 0);

        if (b.subtitle) {
            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 16px Outfit, sans-serif';
            ctx.fillText(b.subtitle, 0, 22);
        }
        ctx.restore();
    }
}
