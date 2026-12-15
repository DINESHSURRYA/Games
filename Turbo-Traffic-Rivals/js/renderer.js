// Turbo Traffic Rivals — High-DPI Neon Highway, Supercar, Superbike & FX Renderer

class HighwayRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.particles = [];
        this.shockwaves = [];
        this.floatingTexts = [];
        this.ribbonTrail = [];
        this.snowflakes = Array.from({ length: 36 }, () => ({
            x: Math.random() * ARENA_W,
            y: Math.random() * ARENA_H,
            r: 1 + Math.random() * 2,
            sp: 140 + Math.random() * 190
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
        this.ribbonTrail = [];
        this.shakeMag = 0;
    }

    addShake(amount) {
        this.shakeMag = Math.min(18, Math.max(this.shakeMag, amount));
    }

    spawnSparks(x, y, color = '#fde047', count = 16, big = false) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = (big ? 110 : 60) + Math.random() * (big ? 280 : 180);
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp + 60,
                size: (big ? 3.5 : 2) + Math.random() * (big ? 4.5 : 3),
                color: i % 3 === 0 ? '#ffffff' : color,
                life: 1.0,
                decay: (big ? 1.1 : 2.1) + Math.random() * 0.9
            });
        }
    }

    spawnShockwave(x, y, maxR, color, lineWidth = 6) {
        this.shockwaves.push({ x, y, r: 10, maxR, color, lineWidth, life: 1.0 });
    }

    spawnFloatingText(x, y, text, color = '#fde047', scale = 1.0) {
        const cx = Math.max(76, Math.min(ARENA_W - 76, x));
        const cy = Math.max(66, Math.min(ARENA_H - 60, y));
        this.floatingTexts.push({ x: cx, y: cy, vy: -64, text, color, scale, life: 1.0 });
    }

    updateFX(dt, state) {
        this.time += dt;
        if (this.shakeMag > 0.1) this.shakeMag *= Math.pow(0.0014, dt);
        else this.shakeMag = 0;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= p.decay * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const s = this.shockwaves[i];
            s.life -= dt * 2.6;
            s.r += (s.maxR - s.r) * Math.min(1, dt * 11);
            if (s.life <= 0) this.shockwaves.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const f = this.floatingTexts[i];
            f.y += f.vy * dt;
            f.vy *= 0.95;
            f.life -= dt * 1.05;
            if (f.life <= 0) this.floatingTexts.splice(i, 1);
        }

        // Ribbon trail behind Lightcycle / Nitro vehicles
        if (state && state.running) {
            this.ribbonTrail.push({ x: state.playerX, y: PLAYER_Y + state.vehicle.h * 0.42 });
            if (this.ribbonTrail.length > 16) this.ribbonTrail.shift();
            const dy = state.speedKmh * 2.5 * dt;
            for (const pt of this.ribbonTrail) pt.y += dy;

            // Tail scrape sparks during Bike Wheelie!
            if (state.wheelieActive && Math.random() < 0.75) {
                this.particles.push({
                    x: state.playerX + (Math.random() - 0.5) * 6,
                    y: PLAYER_Y + state.vehicle.h * 0.46,
                    vx: (Math.random() - 0.5) * 65,
                    vy: 160 + Math.random() * 130,
                    size: 2.2 + Math.random() * 2.2,
                    color: Math.random() < 0.5 ? '#fde047' : '#f97316',
                    life: 0.7,
                    decay: 2.8
                });
            }
        }

        // Alpine snow
        for (const fl of this.snowflakes) {
            fl.y += fl.sp * dt;
            fl.x += Math.sin(this.time * 2 + fl.y * 0.02) * 28 * dt;
            if (fl.y > ARENA_H) { fl.y = -5; fl.x = Math.random() * ARENA_W; }
        }
    }

    render(state) {
        const ctx = this.ctx;
        const world = WORLDS[state.worldId];
        ctx.save();

        if (this.shakeMag > 0.2) {
            ctx.translate((Math.random() - 0.5) * 2 * this.shakeMag, (Math.random() - 0.5) * 2 * this.shakeMag);
        }

        // 1. Shoulders & Scenic Edge Background
        ctx.fillStyle = world.shoulderBg;
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);

        // Roadside Props (Neon Lamps / Palms / Cacti / Pines)
        for (const p of state.props) {
            this.drawRoadProp(ctx, p, world);
        }

        // 2. 4-Lane Asphalt Highway Surface
        const roadGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
        roadGrad.addColorStop(0, world.asphaltTop);
        roadGrad.addColorStop(1, world.asphaltBot);
        ctx.fillStyle = roadGrad;
        ctx.fillRect(ROAD_LEFT, 0, ROAD_W, ARENA_H);

        // Subtle asphalt rumble strips along guardrails
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(ROAD_LEFT, 0, 6, ARENA_H);
        ctx.fillRect(ROAD_RIGHT - 6, 0, 6, ARENA_H);

        // Glowing Guard Rails
        ctx.strokeStyle = world.railColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ROAD_LEFT, 0); ctx.lineTo(ROAD_LEFT, ARENA_H);
        ctx.moveTo(ROAD_RIGHT, 0); ctx.lineTo(ROAD_RIGHT, ARENA_H);
        ctx.stroke();

        // Lane Dividers (scrolling at live road speed!)
        for (let l = 1; l < LANE_COUNT; l++) {
            const x = ROAD_LEFT + l * LANE_W;
            if (state.mode === 'twoway' && l === LANE_COUNT / 2) {
                // Solid Double-Yellow Center Line separating Oncoming traffic!
                ctx.strokeStyle = world.centerLine;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(x - 3, 0); ctx.lineTo(x - 3, ARENA_H);
                ctx.moveTo(x + 3, 0); ctx.lineTo(x + 3, ARENA_H);
                ctx.stroke();
            } else {
                ctx.save();
                ctx.strokeStyle = world.laneDash;
                ctx.lineWidth = 3;
                ctx.setLineDash([34, 32]);
                ctx.lineDashOffset = -(state.roadScroll * 1.98);
                ctx.beginPath();
                ctx.moveTo(x, -66); ctx.lineTo(x, ARENA_H + 66);
                ctx.stroke();
                ctx.restore();
            }
        }

        // Oncoming directional arrows subtly painted on left 2 lanes in Two-Way mode
        if (state.mode === 'twoway') {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
            for (let lane = 0; lane < LANE_COUNT / 2; lane++) {
                const lx = ROAD_LEFT + (lane + 0.5) * LANE_W;
                const y = ((state.roadScroll * 3.2 + lane * 140) % (ARENA_H + 120)) - 60;
                ctx.beginPath();
                ctx.moveTo(lx, y + 18);
                ctx.lineTo(lx - 12, y - 6);
                ctx.lineTo(lx + 12, y - 6);
                ctx.closePath();
                ctx.fill();
            }
        }

        // 3. Pickups (Coins, Shields, Magnets, Nitro Cells)
        for (const pk of state.pickups) {
            this.drawPickup(ctx, pk);
        }

        // 4. Traffic Vehicles (Cars, Vans, Semi-Trucks, Police Interceptors)
        for (const t of state.traffic) {
            this.drawTrafficCar(ctx, t, world);
        }

        // 5. Glowing Trail Ribbon behind Player (Lightcycle / Nitro / Wheelie)
        if (this.ribbonTrail.length > 2 && (state.nitroActive || state.vehicle.id === 'phantom_tron' || state.wheelieActive)) {
            ctx.save();
            ctx.strokeStyle = state.nitroActive ? '#38bdf8' : state.vehicle.glow;
            ctx.lineWidth = state.vehicle.type === 'bike' ? 8 : 14;
            ctx.lineCap = 'round';
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.moveTo(this.ribbonTrail[0].x, this.ribbonTrail[0].y);
            for (let i = 1; i < this.ribbonTrail.length; i++) {
                ctx.lineTo(this.ribbonTrail[i].x, this.ribbonTrail[i].y);
            }
            ctx.stroke();
            ctx.restore();
        }

        // 6. Player Vehicle (Supercar OR Superbike!)
        this.drawPlayerVehicle(ctx, state, world);

        // 7. Shockwaves & Particles
        for (const s of this.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life);
            ctx.strokeStyle = s.color;
            ctx.lineWidth = Math.max(1.5, s.lineWidth * s.life);
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        for (const p of this.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.8, p.size * p.life), 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // 8. High-Speed Nitro Streaks / Alpine Snow / Bullet-Time Tint
        if (state.nitroActive || state.speedKmh > 270) {
            ctx.save();
            ctx.strokeStyle = state.nitroActive ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.14)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 12; i++) {
                const lx = i < 6 ? 8 + i * 7 : ARENA_W - 8 - (i - 6) * 7;
                const ly = ((this.time * 1200 + i * 97) % (ARENA_H + 120)) - 60;
                ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 48); ctx.stroke();
            }
            ctx.restore();
        }

        if (state.worldId === 'alpine') {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
            for (const fl of this.snowflakes) {
                ctx.beginPath(); ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2); ctx.fill();
            }
        }

        if (state.slowMoTimer > 0) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
            ctx.fillRect(0, 0, ARENA_W, ARENA_H);
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.fillStyle = '#bae6fd';
            ctx.textAlign = 'center';
            ctx.fillText(`⏱️ BULLET TIME (${state.slowMoTimer.toFixed(1)}s)`, ARENA_W / 2, 26);
        }

        // 9. Floating Kinetic Stunt Texts
        for (const f of this.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, f.life * 1.4);
            ctx.translate(f.x, f.y);
            ctx.scale(f.scale, f.scale);
            ctx.font = '900 18px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(8, 10, 22, 0.9)';
            ctx.strokeText(f.text, 0, 0);
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, 0, 0);
            ctx.restore();
        }

        ctx.restore();
    }

    drawRoadProp(ctx, p, world) {
        const propOffset = Math.max(18, Math.round(ROAD_LEFT * 0.48));
        const x = p.side < 0 ? propOffset : ARENA_W - propOffset;
        ctx.save();
        ctx.translate(x, p.y);
        if (world.propKind === 'neonlamp') {
            const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
            g.addColorStop(0, world.railColor);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        } else if (world.propKind === 'palm') {
            ctx.fillStyle = '#f43f5e';
            for (let i = 0; i < 5; i++) {
                ctx.rotate((Math.PI * 2) / 5);
                ctx.beginPath(); ctx.ellipse(9, 0, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
            }
        } else if (world.propKind === 'cactus') {
            ctx.fillStyle = '#15803d';
            ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath(); ctx.arc(-2, -2, 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    drawPickup(ctx, pk) {
        const bob = Math.sin(pk.pulse) * 2.2;
        ctx.save();
        ctx.translate(pk.x, pk.y);

        if (pk.kind === 'coin') {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#fef9c3';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, pk.r + bob * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#92400e';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('$', 0, 0.5);
        } else {
            const col = pk.kind === 'shield' ? '#38bdf8' : (pk.kind === 'magnet' ? '#f472b6' : '#00f5d4');
            const ico = pk.kind === 'shield' ? '🛡️' : (pk.kind === 'magnet' ? '🧲' : '⚡');
            ctx.fillStyle = `${col}33`;
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, pk.r + bob * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.font = '15px Outfit, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(ico, 0, 1);
        }
        ctx.restore();
    }

    drawTrafficCar(ctx, t, world) {
        ctx.save();
        ctx.translate(t.x, t.y);
        if (t.smashed) ctx.rotate(t.rot);
        if (t.oncoming) ctx.rotate(Math.PI); // Facing straight down toward the player!

        const hw = t.w / 2;
        const hh = t.h / 2;

        // Headlight beams on oncoming vehicles or night highways
        if (world.night && !t.smashed) {
            const beamGrad = ctx.createLinearGradient(0, -hh, 0, -hh - 95);
            beamGrad.addColorStop(0, t.oncoming ? 'rgba(255, 250, 210, 0.48)' : 'rgba(255, 255, 255, 0.22)');
            beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(-hw + 4, -hh);
            ctx.lineTo(-hw - 16, -hh - 95);
            ctx.lineTo(hw + 16, -hh - 95);
            ctx.lineTo(hw - 4, -hh);
            ctx.closePath();
            ctx.fill();
        }

        // Drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath(); ctx.roundRect(-hw + 3, -hh + 5, t.w, t.h, 10); ctx.fill();

        // Car / Truck body
        ctx.fillStyle = t.color;
        ctx.beginPath(); ctx.roundRect(-hw, -hh, t.w, t.h, t.kind === 'truck' ? 6 : 11); ctx.fill();

        if (t.kind === 'truck') {
            // Semi-truck trailer + cab seam
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.roundRect(-hw + 3, -hh + 34, t.w - 6, t.h - 38, 4); ctx.fill();
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-hw + 5, -hh + 10, t.w - 10, 14); // windshield
        } else {
            // Windshield & rear window
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.beginPath(); ctx.roundRect(-hw + 5, -hh + 15, t.w - 10, 16, 4); ctx.fill();
            ctx.beginPath(); ctx.roundRect(-hw + 6, hh - 24, t.w - 12, 11, 3); ctx.fill();
        }

        if (t.kind === 'taxi') {
            ctx.fillStyle = '#111827';
            ctx.fillRect(-10, -4, 20, 7);
        }

        // Police Interceptor Flashing Red & Blue Siren Bar!
        if (t.isPolice) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-hw + 2, -10, t.w - 4, 22);
            const flash = Math.sin(t.sirenPhase) > 0;
            ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
            ctx.fillRect(-14, -4, 13, 6);
            ctx.fillStyle = flash ? '#3b82f6' : '#ef4444';
            ctx.fillRect(1, -4, 13, 6);

            // Flashing siren glow aura
            const sGrad = ctx.createRadialGradient(flash ? -8 : 8, 0, 2, flash ? -8 : 8, 0, 42);
            sGrad.addColorStop(0, flash ? 'rgba(239, 68, 68, 0.58)' : 'rgba(59, 130, 246, 0.58)');
            sGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sGrad;
            ctx.beginPath(); ctx.arc(flash ? -8 : 8, 0, 42, 0, Math.PI * 2); ctx.fill();
        }

        // Tail lights & headlights
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-hw + 4, -hh, 8, 4);
        ctx.fillRect(hw - 12, -hh, 8, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-hw + 4, hh - 4, 9, 4);
        ctx.fillRect(hw - 13, hh - 4, 9, 4);

        ctx.restore();
    }

    drawPlayerVehicle(ctx, state, world) {
        const v = state.vehicle;
        const hw = v.w / 2;
        const hh = v.h / 2;

        ctx.save();
        ctx.translate(state.playerX, PLAYER_Y);
        ctx.rotate(state.leanAngle);

        // Bike Wheelie visual lift & stretch!
        if (v.type === 'bike' && state.wheelieActive) {
            ctx.scale(1.08, 1.15);
        }

        // Headlight Light Cone
        if (world.night) {
            const cone = ctx.createLinearGradient(0, -hh, 0, -hh - 170);
            cone.addColorStop(0, state.nitroActive ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 255, 230, 0.34)');
            cone.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = cone;
            ctx.beginPath();
            ctx.moveTo(-hw * 0.7, -hh);
            ctx.lineTo(-hw * 2.4, -hh - 170);
            ctx.lineTo(hw * 2.4, -hh - 170);
            ctx.lineTo(hw * 0.7, -hh);
            ctx.closePath();
            ctx.fill();
        }

        // Neon Underglow
        const ug = ctx.createRadialGradient(0, 0, 6, 0, 0, hh * 1.25);
        ug.addColorStop(0, state.nitroActive ? 'rgba(56, 189, 248, 0.52)' : `${v.glow}55`);
        ug.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ug;
        ctx.beginPath(); ctx.ellipse(0, 0, hw * 1.7, hh * 1.25, 0, 0, Math.PI * 2); ctx.fill();

        // Exhaust Flame(s) during Nitro or Acceleration
        if (state.nitroActive || state.speedKmh > 235) {
            const fLen = (state.nitroActive ? 42 : 16) + Math.random() * 14;
            ctx.fillStyle = state.nitroActive ? '#38bdf8' : '#f97316';
            if (v.type === 'car') {
                ctx.beginPath(); ctx.moveTo(-11, hh); ctx.lineTo(-7, hh + fLen); ctx.lineTo(-3, hh); ctx.fill();
                ctx.beginPath(); ctx.moveTo(3, hh); ctx.lineTo(7, hh + fLen); ctx.lineTo(11, hh); ctx.fill();
            } else {
                ctx.beginPath(); ctx.moveTo(-5, hh); ctx.lineTo(0, hh + fLen); ctx.lineTo(5, hh); ctx.fill();
            }
        }

        if (v.type === 'car') {
            // === SUPERCAR CHASSIS ===
            const bodyGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
            bodyGrad.addColorStop(0, v.primary);
            bodyGrad.addColorStop(1, v.secondary);
            ctx.fillStyle = bodyGrad;
            ctx.beginPath(); ctx.roundRect(-hw, -hh, v.w, v.h, [14, 14, 9, 9]); ctx.fill();

            // Racing center stripe
            ctx.fillStyle = v.accent;
            ctx.fillRect(-3.5, -hh + 2, 7, v.h - 4);

            // Sleek tinted cockpit windshield
            ctx.fillStyle = '#090d1b';
            ctx.beginPath();
            ctx.moveTo(-hw + 6, -hh + 22);
            ctx.lineTo(hw - 6, -hh + 22);
            ctx.lineTo(hw - 9, hh - 26);
            ctx.lineTo(-hw + 9, hh - 26);
            ctx.closePath();
            ctx.fill();

            // GT Rear Spoiler Wing
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(-hw - 2, hh - 10, v.w + 4, 6);
            ctx.fillStyle = v.accent;
            ctx.fillRect(-hw - 2, hh - 10, 4, 6);
            ctx.fillRect(hw - 2, hh - 10, 4, 6);

            // Sharp LED Headlights & Tail Lights
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-hw + 5, -hh + 2, 10, 5);
            ctx.fillRect(hw - 15, -hh + 2, 10, 5);
            ctx.fillStyle = '#ff2a54';
            ctx.fillRect(-hw + 4, hh - 4, 12, 4);
            ctx.fillRect(hw - 16, hh - 4, 12, 4);
        } else {
            // === SUPERBIKE CHASSIS & RIDER ===
            // Front & Rear slick racing tires
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.roundRect(-5.5, -hh, 11, 18, 4); ctx.fill();
            ctx.beginPath(); ctx.roundRect(-6.5, hh - 18, 13, 18, 4); ctx.fill();

            // Handlebar clip-ons
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-hw - 2, -hh + 17); ctx.lineTo(hw + 2, -hh + 17); ctx.stroke();

            // Aerodynamic fairing body
            const bikeGrad = ctx.createLinearGradient(0, -hh, 0, hh);
            bikeGrad.addColorStop(0, v.primary);
            bikeGrad.addColorStop(1, v.secondary);
            ctx.fillStyle = bikeGrad;
            ctx.beginPath();
            ctx.moveTo(0, -hh + 4);
            ctx.quadraticCurveTo(hw, -hh + 18, hw * 0.72, hh - 10);
            ctx.lineTo(-hw * 0.72, hh - 10);
            ctx.quadraticCurveTo(-hw, -hh + 18, 0, -hh + 4);
            ctx.fill();

            // Accent trim
            ctx.strokeStyle = v.accent;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Tucked Racer Jacket + Helmet + Visor
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.ellipse(0, 6, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(0, -4, 7.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = v.glow;
            ctx.beginPath(); ctx.arc(0, -7, 5, Math.PI, Math.PI * 2); ctx.fill();
        }

        // Active Energy Shield Dome
        if (state.shields > 0) {
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.55 + 0.35 * Math.sin(this.time * 9)})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(0, 0, hw + 13, hh + 12, 0, 0, Math.PI * 2); ctx.stroke();
        }

        // Coin Magnet Pulse Ring
        if (state.magnetTimer > 0) {
            ctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.arc(0, 0, 44 + Math.sin(this.time * 10) * 4, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.restore();
    }
}
