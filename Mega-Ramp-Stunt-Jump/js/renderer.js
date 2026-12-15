// Mega Ramp Stunt Jump — High-DPI Cinematic Canvas Renderer

class StuntRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 960;
        this.height = 600;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.resize();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const w = Math.max(300, Math.round(rect.width || 960));
        const h = Math.max(240, Math.round(rect.height || 600));
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (this.canvas.width !== Math.round(w * this.dpr) || this.canvas.height !== Math.round(h * this.dpr)) {
            this.canvas.width = Math.round(w * this.dpr);
            this.canvas.height = Math.round(h * this.dpr);
        }
        this.width = w;
        this.height = h;
    }

    render(engine) {
        this.resize();
        const ctx = this.ctx;
        const W = this.width;
        const H = this.height;
        const world = WORLDS[engine.worldId] || WORLDS.sunset;
        const cam = engine.camera;
        const time = engine.simTime;

        ctx.save();
        ctx.scale(this.dpr, this.dpr);

        // Adaptive zoom adjustment for narrow portrait screens (9:16 Shorts)
        const aspectBoost = W < H ? Math.max(0.62, W / 560) : Math.min(1.2, W / 900);
        const zoom = cam.zoom * aspectBoost;

        const shakeX = cam.shake > 0.2 ? (Math.random() - 0.5) * cam.shake * 1.4 : 0;
        const shakeY = cam.shake > 0.2 ? (Math.random() - 0.5) * cam.shake * 1.4 : 0;

        // World -> Screen mapping (worldY = 0 is ocean/canyon surface)
        const worldToScreenX = (wx) => W * 0.42 + (wx - cam.x) * zoom + shakeX;
        const worldToScreenY = (wy) => H * 0.64 - (wy - cam.y) * zoom + shakeY;

        // 1. Vibrant Sky Gradient + Celestial Body + Aurora/Stars
        this._drawSky(ctx, W, H, world, cam, time);

        // 2. Multi-Layer Parallax Mountains, Cityscape & Clouds
        this._drawParallaxBackdrop(ctx, W, H, world, cam, time, worldToScreenY(0));

        // 3. Ocean / Canyon / Lava / Ice Floor + Distance Meter Ruler
        this._drawGroundAndRuler(ctx, W, H, world, engine, worldToScreenX, worldToScreenY, zoom, time);

        // 4. Floating Bullseye Ocean Target Platforms
        if (engine.targets.length > 0) {
            this._drawBullseyeTargets(ctx, engine, worldToScreenX, worldToScreenY, zoom, time);
        }

        // 5. Colossal Steel-and-Neon Mega Sky Ramp + Animated Boost Pads
        this._drawMegaRamp(ctx, engine, world, worldToScreenX, worldToScreenY, zoom, time);

        // 6. Spinning Windmill Stunt Towers
        this._drawWindmills(ctx, engine, world, worldToScreenX, worldToScreenY, zoom);

        // 7. Flaming Hoops — Back Half (gives 3D fly-through depth!)
        this._drawFlamingRings(ctx, engine, worldToScreenX, worldToScreenY, zoom, time, 'back');

        // 8. Explosive Red Barrels & Giant Bowling Pins
        this._drawBarrels(ctx, engine, worldToScreenX, worldToScreenY, zoom, time);
        this._drawBowlingPins(ctx, engine, worldToScreenX, worldToScreenY, zoom);

        // 9. Trajectory Guidance Arc in Bullseye Mode
        if (engine.mode === 'bullseye' && engine.phase === 'air') {
            this._drawTrajectoryPreview(ctx, engine, worldToScreenX, worldToScreenY);
        }

        // 10. Vehicle Motion Trail / Nitro Ribbon
        this._drawTrail(ctx, engine, worldToScreenX, worldToScreenY, zoom);

        // 11. The Stunt Vehicle!
        this._drawPlayerVehicle(ctx, engine, worldToScreenX, worldToScreenY, zoom, time);

        // 12. Flaming Hoops — Front Half (vehicle flies THROUGH the hoop!)
        this._drawFlamingRings(ctx, engine, worldToScreenX, worldToScreenY, zoom, time, 'front');

        // 13. Shockwaves, Explosion & Fire Particles, Floating Callouts
        this._drawEffects(ctx, engine, worldToScreenX, worldToScreenY, zoom);

        // 14. Cinematic Speed Lines & Altitude Telemetry Accent
        this._drawCinematicOverlay(ctx, W, H, engine, time);

        // Screen flash on explosions
        if (cam.flashAlpha > 0.01) {
            ctx.fillStyle = cam.flashColor;
            ctx.globalAlpha = cam.flashAlpha;
            ctx.fillRect(0, 0, W, H);
            ctx.globalAlpha = 1;
        }

        ctx.restore();
    }

    _drawSky(ctx, W, H, world, cam, time) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
        skyGrad.addColorStop(0, world.skyTop);
        skyGrad.addColorStop(0.55, world.skyMid);
        skyGrad.addColorStop(1, world.skyHorizon);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, H);

        // Twinkling upper-atmosphere stars
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        for (let i = 0; i < 36; i++) {
            const sx = ((i * 197.3 - cam.x * 0.015) % W + W) % W;
            const sy = (i * 41.7) % (H * 0.45);
            const alpha = 0.25 + 0.5 * Math.sin(time * 2.4 + i);
            ctx.globalAlpha = alpha;
            ctx.fillRect(sx, sy, i % 3 === 0 ? 2.5 : 1.5, i % 3 === 0 ? 2.5 : 1.5);
        }
        ctx.globalAlpha = 1;

        // Aurora Borealis ribbon in Alpine Glacier world!
        if (world.isIce) {
            ctx.save();
            const auroraGrad = ctx.createLinearGradient(0, H * 0.05, W, H * 0.35);
            auroraGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
            auroraGrad.addColorStop(0.35, 'rgba(52, 211, 153, 0.24)');
            auroraGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.26)');
            auroraGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
            ctx.fillStyle = auroraGrad;
            ctx.beginPath();
            ctx.moveTo(0, H * 0.22);
            for (let x = 0; x <= W; x += 40) {
                const y = H * 0.16 + Math.sin(x * 0.008 + time * 0.8) * 28;
                ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H * 0.34);
            ctx.lineTo(0, H * 0.34);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // Giant glowing Sunset / Synthwave Sun
        const sunX = W * 0.74;
        const sunY = H * 0.3;
        const sunR = Math.min(W, H) * 0.125;

        const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.8);
        halo.addColorStop(0, world.sunGlow);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.clip();
        const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
        sunGrad.addColorStop(0, '#ffffff');
        sunGrad.addColorStop(0.35, world.sunColor);
        sunGrad.addColorStop(1, world.skyHorizon);
        ctx.fillStyle = sunGrad;
        ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

        // Synthwave stripes across Neon Sun
        if (world.isNeon) {
            ctx.fillStyle = world.skyMid;
            for (let s = 0; s < 5; s++) {
                ctx.fillRect(sunX - sunR, sunY + sunR * 0.12 + s * 11, sunR * 2, 3 + s * 0.8);
            }
        }
        ctx.restore();
    }

    _drawParallaxBackdrop(ctx, W, H, world, cam, time, groundY) {
        const horizonY = Math.min(H * 0.88, Math.max(H * 0.42, groundY));

        // Drifting stylized clouds
        ctx.fillStyle = world.cloudColor;
        for (let i = 0; i < 8; i++) {
            const cx = (((i * 290 - cam.x * 0.05 + time * 8) % (W + 320)) + (W + 320)) % (W + 320) - 160;
            const cy = H * 0.14 + (i % 4) * (H * 0.09);
            ctx.beginPath();
            ctx.ellipse(cx, cy, 70 + (i % 3) * 24, 18 + (i % 2) * 8, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + 38, cy - 8, 42, 16, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Far Mountain Range
        ctx.fillStyle = world.mountainFar;
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 120);
        const stepFar = 110;
        const offsetFar = (cam.x * 0.08) % stepFar;
        for (let x = -stepFar; x <= W + stepFar * 2; x += stepFar) {
            const idx = Math.floor((x + cam.x * 0.08) / stepFar);
            const hPeak = 95 + Math.abs(Math.sin(idx * 1.7) * 95) + Math.abs(Math.cos(idx * 0.6) * 45);
            ctx.lineTo(x - offsetFar, horizonY - hPeak);
        }
        ctx.lineTo(W + stepFar, horizonY + 120);
        ctx.closePath();
        ctx.fill();

        // Snow caps on Glacier mountains or glowing magma vents on Volcano!
        if (world.isIce || world.isLava) {
            ctx.strokeStyle = world.isIce ? 'rgba(224, 242, 254, 0.55)' : 'rgba(249, 115, 22, 0.55)';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // Near Skyline / City Silhouettes (Sunset & Neon) or Volcanic Cliffs
        ctx.fillStyle = world.cityColor;
        const bStep = 64;
        const bOff = (cam.x * 0.16) % bStep;
        for (let x = -bStep; x <= W + bStep; x += bStep) {
            const idx = Math.floor((x + cam.x * 0.16) / bStep);
            const bh = 38 + Math.abs(Math.sin(idx * 2.91)) * 96;
            const bw = 42 + (Math.abs(idx * 17) % 20);
            const bx = x - bOff;
            const by = horizonY - bh;
            ctx.fillRect(bx, by, bw, bh + 120);

            // Lit skyscraper windows in Sunset / Neon worlds
            if (!world.isIce && !world.isLava && bh > 62) {
                ctx.fillStyle = world.windowColor;
                ctx.globalAlpha = 0.42;
                for (let wy = by + 10; wy < horizonY - 8; wy += 12) {
                    for (let wx = bx + 6; wx < bx + bw - 8; wx += 10) {
                        if ((idx + wx + wy) % 3 !== 0) {
                            ctx.fillRect(wx, wy, 4, 6);
                        }
                    }
                }
                ctx.globalAlpha = 1;
                ctx.fillStyle = world.cityColor;
            }
        }
    }

    _drawGroundAndRuler(ctx, W, H, world, engine, wx2s, wy2s, zoom, time) {
        const floorY = wy2s(0);
        if (floorY > H + 40) return;

        // Water / Molten Lava / Neon Grid Ocean Fill
        const waterGrad = ctx.createLinearGradient(0, floorY, 0, H);
        waterGrad.addColorStop(0, world.waterTop);
        waterGrad.addColorStop(1, world.waterDeep);
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, floorY, W, Math.max(0, H - floorY));

        // Animated top wave foam / lava crest
        ctx.strokeStyle = world.waterFoam;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let sx = 0; sx <= W; sx += 18) {
            const wave = Math.sin(sx * 0.04 + time * 4.5 + engine.camera.x * 0.02) * 3.5;
            if (sx === 0) ctx.moveTo(sx, floorY + wave);
            else ctx.lineTo(sx, floorY + wave);
        }
        ctx.stroke();

        // Synthwave Neon Grid Lines on floor
        if (world.isNeon) {
            ctx.strokeStyle = 'rgba(0, 245, 212, 0.22)';
            ctx.lineWidth = 1;
            for (let row = 1; row <= 5; row++) {
                const gy = floorY + row * row * 8;
                if (gy < H) {
                    ctx.beginPath();
                    ctx.moveTo(0, gy);
                    ctx.lineTo(W, gy);
                    ctx.stroke();
                }
            }
        }

        // Crisp Distance Meter Ruler along Ocean / Canyon Floor every 50m (500 world units)!
        const minMeters = Math.max(0, Math.floor((engine.camera.x - RAMP_END_X - W / zoom) / 500) * 50);
        const maxMeters = Math.max(200, Math.ceil((engine.camera.x - RAMP_END_X + W / zoom) / 500) * 50);
        ctx.font = '800 12px "Space Grotesk", Outfit, sans-serif';
        ctx.textAlign = 'center';

        for (let m = minMeters; m <= maxMeters; m += 50) {
            const wx = RAMP_END_X + m * UNITS_PER_METER;
            const sx = wx2s(wx);
            if (sx < -60 || sx > W + 60) continue;

            const isMajor = m % 100 === 0;
            // Buoy pole
            ctx.strokeStyle = isMajor ? '#fde047' : 'rgba(255, 255, 255, 0.45)';
            ctx.lineWidth = isMajor ? 2.5 : 1.5;
            ctx.beginPath();
            ctx.moveTo(sx, floorY);
            ctx.lineTo(sx, floorY + (isMajor ? 22 : 13));
            ctx.stroke();

            if (isMajor || zoom > 0.42) {
                ctx.fillStyle = isMajor ? '#fde047' : 'rgba(248, 250, 252, 0.78)';
                ctx.fillText(`${m}m`, sx, floorY + (isMajor ? 36 : 26));
            }
        }
    }

    _drawBullseyeTargets(ctx, engine, wx2s, wy2s, zoom, time) {
        const floorY = wy2s(0);
        for (const t of engine.targets) {
            const cx = wx2s(t.x);
            const halfW = (t.width * 0.5) * zoom;
            if (cx + halfW < -40 || cx - halfW > this.width + 40) continue;

            const bob = Math.sin(time * 3 + t.phase) * 3;
            const py = floorY + bob;

            // Floating barge base
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.roundRect(cx - halfW, py - 8 * zoom, halfW * 2, 18 * zoom, 8);
            ctx.fill();

            // Concentric Bullseye Rings (100 / 250 / 500 / 1000)
            const zones = [
                { frac: 1.0, color: '#38bdf8' },
                { frac: 0.7, color: '#a855f7' },
                { frac: 0.4, color: '#f43f5e' },
                { frac: 0.16, color: '#fde047' }
            ];
            for (const z of zones) {
                const zw = halfW * z.frac;
                ctx.fillStyle = z.color;
                ctx.fillRect(cx - zw, py - 9 * zoom, zw * 2, 10 * zoom);
            }

            // Glowing vertical laser beacon on the center 1000pt bullseye!
            const beamGrad = ctx.createLinearGradient(cx, py - 240 * zoom, cx, py);
            beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
            beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0.34)');
            ctx.fillStyle = beamGrad;
            ctx.fillRect(cx - halfW * 0.14, py - 240 * zoom, halfW * 0.28, 240 * zoom);

            // Floating Label
            ctx.fillStyle = '#fde047';
            ctx.font = `900 ${Math.max(11, Math.round(14 * zoom))}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(`🎯 ${t.label}`, cx, py - 18 * zoom);
        }
    }

    _drawMegaRamp(ctx, engine, world, wx2s, wy2s, zoom, time) {
        const startSX = wx2s(RAMP_START_X - 90);
        const endSX = wx2s(RAMP_END_X + 20);
        if (endSX < -80 || startSX > this.width + 80) return;

        const floorY = wy2s(0);

        // 1. Massive Steel Truss Support Pillars down to the ocean!
        ctx.strokeStyle = world.trussColor;
        ctx.lineWidth = Math.max(2, 5 * zoom);
        for (let px = 40; px <= RAMP_END_X; px += 150) {
            const sx = wx2s(px);
            const sy = wy2s(engine.getRampY(px));
            ctx.beginPath();
            ctx.moveTo(sx, sy + 8 * zoom);
            ctx.lineTo(sx, floorY + 20);
            ctx.stroke();

            // Cross-bracing X trusses
            if (px + 150 <= RAMP_END_X) {
                const nx = wx2s(px + 150);
                const ny = wy2s(engine.getRampY(px + 150));
                ctx.lineWidth = Math.max(1.2, 2.2 * zoom);
                ctx.beginPath();
                ctx.moveTo(sx, sy + 28 * zoom);
                ctx.lineTo(nx, floorY);
                ctx.moveTo(nx, ny + 28 * zoom);
                ctx.lineTo(sx, floorY);
                ctx.stroke();
                ctx.lineWidth = Math.max(2, 5 * zoom);
            }
        }

        // 2. Sweeping Mega Ramp Deck Polygon
        ctx.beginPath();
        const step = 20;
        for (let wx = RAMP_START_X - 70; wx <= RAMP_END_X; wx += step) {
            const sx = wx2s(wx);
            const sy = wy2s(engine.getRampY(wx));
            if (wx === RAMP_START_X - 70) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        for (let wx = RAMP_END_X; wx >= RAMP_START_X - 70; wx -= step) {
            const sx = wx2s(wx);
            const sy = wy2s(engine.getRampY(wx)) + 28 * zoom;
            ctx.lineTo(sx, sy);
        }
        ctx.closePath();

        const deckGrad = ctx.createLinearGradient(0, wy2s(520), 0, wy2s(65));
        deckGrad.addColorStop(0, world.rampDeck);
        deckGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = deckGrad;
        ctx.fill();

        // Neon top surface racing strip
        ctx.strokeStyle = engine.mods.superRamp ? '#fde047' : world.rampEdge;
        ctx.lineWidth = Math.max(3, 6 * zoom);
        ctx.beginPath();
        for (let wx = RAMP_START_X - 70; wx <= RAMP_END_X; wx += step) {
            const sx = wx2s(wx);
            const sy = wy2s(engine.getRampY(wx));
            if (wx === RAMP_START_X - 70) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // 3. Animated Chevron Turbo Boost Pads on the Ramp!
        for (const pad of engine.boostPads) {
            const sx = wx2s(pad.x);
            const sy = wy2s(engine.getRampY(pad.x));
            const ang = -engine.getRampAngle(pad.x);

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(ang);

            const glowColor = engine.mods.superRamp ? '#fde047' : (pad.triggered ? '#4ade80' : '#38bdf8');
            ctx.strokeStyle = glowColor;
            ctx.lineWidth = Math.max(2, 3.5 * zoom);

            for (let c = -1; c <= 1; c++) {
                const shift = ((time * 70) % 24) * zoom;
                const cx = c * 14 * zoom + shift * 0.35;
                ctx.beginPath();
                ctx.moveTo(cx - 6 * zoom, -10 * zoom);
                ctx.lineTo(cx + 4 * zoom, -3 * zoom);
                ctx.lineTo(cx - 6 * zoom, 4 * zoom);
                ctx.stroke();
            }
            ctx.restore();
        }

        // 4. Launch Lip Twin Flame Jets!
        const lipX = wx2s(RAMP_END_X);
        const lipY = wy2s(engine.getRampY(RAMP_END_X));
        const flameH = (26 + Math.sin(time * 24) * 8) * zoom;
        const jetGrad = ctx.createLinearGradient(lipX, lipY, lipX, lipY - flameH);
        jetGrad.addColorStop(0, '#fde047');
        jetGrad.addColorStop(0.5, '#f97316');
        jetGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(lipX - 8 * zoom, lipY);
        ctx.lineTo(lipX, lipY - flameH);
        ctx.lineTo(lipX + 8 * zoom, lipY);
        ctx.closePath();
        ctx.fill();
    }

    _drawWindmills(ctx, engine, world, wx2s, wy2s, zoom) {
        const floorY = wy2s(0);
        for (const wm of engine.windmills) {
            const sx = wx2s(wm.x);
            const sy = wy2s(wm.y);
            if (sx < -220 || sx > this.width + 220) continue;

            // Tower pillar
            ctx.strokeStyle = world.trussColor;
            ctx.lineWidth = Math.max(3, 10 * zoom);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx, floorY + 12);
            ctx.stroke();

            // 4 Spinning Neon Stunt Blades
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(-wm.angle);
            const bl = wm.bladeLen * zoom;

            for (let b = 0; b < 4; b++) {
                ctx.save();
                ctx.rotate((b * Math.PI) / 2);
                ctx.fillStyle = b % 2 === 0 ? '#f43f5e' : '#38bdf8';
                ctx.beginPath();
                ctx.roundRect(6 * zoom, -8 * zoom, bl, 16 * zoom, 5);
                ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillRect(bl * 0.72, -6 * zoom, bl * 0.2, 12 * zoom);
                ctx.restore();
            }

            // Center Hub
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.arc(0, 0, 14 * zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, 0, 6 * zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    _drawFlamingRings(ctx, engine, wx2s, wy2s, zoom, time, half) {
        for (const ring of engine.rings) {
            const sx = wx2s(ring.x);
            const sy = wy2s(ring.y);
            const r = ring.radius * zoom;
            if (sx + r < -40 || sx - r > this.width + 40) continue;

            const rx = r * 0.34;
            const ry = r;
            const startAng = half === 'back' ? Math.PI * 0.5 : -Math.PI * 0.5;
            const endAng = half === 'back' ? Math.PI * 1.5 : Math.PI * 0.5;

            ctx.save();
            ctx.translate(sx, sy);

            // Outer fiery aura
            ctx.strokeStyle = ring.hit
                ? 'rgba(74, 222, 128, 0.85)'
                : (ring.bonus ? '#f472b6' : '#f97316');
            ctx.lineWidth = Math.max(4, 11 * zoom);
            ctx.shadowColor = ring.hit ? '#4ade80' : '#f97316';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, startAng, endAng);
            ctx.stroke();

            // Inner white-hot gold ring core
            ctx.strokeStyle = ring.hit ? '#bbf7d0' : '#fef08a';
            ctx.lineWidth = Math.max(2, 4 * zoom);
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, startAng, endAng);
            ctx.stroke();

            // Flickering flame tongues around unhit rings
            if (!ring.hit && half === 'front') {
                ctx.fillStyle = '#fb923c';
                for (let f = 0; f < 5; f++) {
                    const fa = -Math.PI * 0.4 + (f / 4) * Math.PI * 0.8;
                    const fx = Math.cos(fa) * rx;
                    const fy = Math.sin(fa) * ry;
                    const flick = (7 + Math.sin(time * 22 + f + ring.pulse) * 4) * zoom;
                    ctx.beginPath();
                    ctx.arc(fx, fy - flick * 0.5, Math.max(2.5, 5 * zoom), 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.restore();
        }
    }

    _drawBarrels(ctx, engine, wx2s, wy2s, zoom, time) {
        for (const b of engine.barrels) {
            if (b.exploded) continue;
            const sx = wx2s(b.x);
            const sy = wy2s(b.y);
            if (sx < -60 || sx > this.width + 60) continue;

            const w = 26 * zoom;
            const h = 36 * zoom;

            // Floating balloon string if mid-air barrel!
            if (b.floating) {
                const bob = Math.sin(time * 4 + b.x * 0.01) * 5 * zoom;
                ctx.strokeStyle = 'rgba(255,255,255,0.6)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(sx, sy - h * 0.5);
                ctx.lineTo(sx, sy - h * 1.45 + bob);
                ctx.stroke();

                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(sx, sy - h * 1.7 + bob, 11 * zoom, 0, Math.PI * 2);
                ctx.fill();
            }

            // Iconic GTA Explosive Red Barrel
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.roundRect(sx - w * 0.5, sy - h * 0.5, w, h, 4);
            ctx.fill();

            // Yellow hazard band + ribs
            ctx.fillStyle = '#fde047';
            ctx.fillRect(sx - w * 0.5, sy - h * 0.14, w, h * 0.28);
            ctx.fillStyle = '#7f1d1d';
            ctx.fillRect(sx - w * 0.52, sy - h * 0.45, w * 1.04, 3 * zoom);
            ctx.fillRect(sx - w * 0.52, sy + h * 0.36, w * 1.04, 3 * zoom);
        }
    }

    _drawBowlingPins(ctx, engine, wx2s, wy2s, zoom) {
        for (const p of engine.pins) {
            const sx = wx2s(p.x);
            const sy = wy2s(p.y + p.h * 0.5);
            if (sx < -80 || sx > this.width + 80) continue;

            const pw = p.w * zoom;
            const ph = p.h * zoom;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(-p.angle);

            // Pin silhouette (classic curvy giant bowling pin!)
            ctx.fillStyle = p.knocked ? '#fef9c3' : '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(-pw * 0.35, ph * 0.5);
            ctx.quadraticCurveTo(-pw * 0.58, ph * 0.08, -pw * 0.22, -ph * 0.18);
            ctx.quadraticCurveTo(-pw * 0.32, -ph * 0.42, 0, -ph * 0.5);
            ctx.quadraticCurveTo(pw * 0.32, -ph * 0.42, pw * 0.22, -ph * 0.18);
            ctx.quadraticCurveTo(pw * 0.58, ph * 0.08, pw * 0.35, ph * 0.5);
            ctx.closePath();
            ctx.fill();

            // Neon double stripes around neck
            ctx.fillStyle = p.stripeColor;
            ctx.fillRect(-pw * 0.25, -ph * 0.24, pw * 0.5, ph * 0.075);
            ctx.fillRect(-pw * 0.27, -ph * 0.13, pw * 0.54, ph * 0.065);

            // Subtle glossy outline
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.lineWidth = Math.max(1, 1.5 * zoom);
            ctx.stroke();

            ctx.restore();
        }
    }

    _drawTrajectoryPreview(ctx, engine, wx2s, wy2s) {
        // Dotted parabolic landing indicator in Bullseye mode
        const g = engine.mods.lowG > 0 ? BASE_GRAVITY * 0.44 : BASE_GRAVITY;
        let px = engine.car.x;
        let py = engine.car.y;
        let vx = engine.car.vx;
        let vy = engine.car.vy;

        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
        const stepDt = 0.12;
        for (let i = 0; i < 24; i++) {
            vy -= g * stepDt;
            px += vx * stepDt;
            py += vy * stepDt;
            if (py <= 0) {
                const lx = wx2s(px);
                const ly = wy2s(0);
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(lx, ly, 10, 0, Math.PI * 2);
                ctx.stroke();
                break;
            }
            ctx.beginPath();
            ctx.arc(wx2s(px), wy2s(py), Math.max(2, 4 - i * 0.12), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _drawTrail(ctx, engine, wx2s, wy2s, zoom) {
        const trail = engine.car.trail;
        if (trail.length < 2) return;

        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const frac = i / trail.length;
            ctx.strokeStyle = p1.superBoost
                ? `rgba(56, 189, 248, ${frac * 0.75})`
                : p1.boost
                    ? `rgba(251, 146, 60, ${frac * 0.65})`
                    : `rgba(255, 255, 255, ${frac * 0.25})`;
            ctx.lineWidth = Math.max(2, (p1.boost ? 14 : 6) * frac * zoom * engine.car.scale);
            ctx.beginPath();
            ctx.moveTo(wx2s(p0.x), wy2s(p0.y));
            ctx.lineTo(wx2s(p1.x), wy2s(p1.y));
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawPlayerVehicle(ctx, engine, wx2s, wy2s, zoom, time) {
        const sx = wx2s(engine.car.x);
        const sy = wy2s(engine.car.y);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(-engine.car.angle);

        // Giant Mode / Low-G Aura Ring
        if (engine.mods.giant > 0 || engine.mods.lowG > 0) {
            ctx.strokeStyle = engine.mods.giant > 0 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(192, 132, 252, 0.55)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, -18 * zoom * engine.car.scale, 62 * zoom * engine.car.scale, 36 * zoom * engine.car.scale, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        drawVehicle(ctx, engine.vehicleId, {
            wheelAngle: engine.car.wheelAngle,
            boosting: engine.car.boosting,
            superBoost: engine.mods.superAfterburner > 0,
            scale: zoom * engine.car.scale,
            time
        });

        ctx.restore();
    }

    _drawEffects(ctx, engine, wx2s, wy2s, zoom) {
        // Shockwave rings
        for (const s of engine.shockwaves) {
            const alpha = Math.max(0, s.life / s.maxLife);
            ctx.save();
            ctx.strokeStyle = s.color;
            ctx.globalAlpha = alpha * 0.85;
            ctx.lineWidth = Math.max(2, 6 * alpha * zoom);
            ctx.beginPath();
            ctx.arc(wx2s(s.x), wy2s(s.y), s.radius * zoom, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Particles
        for (const p of engine.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            const sx = wx2s(p.x);
            const sy = wy2s(p.y);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            if (p.type === 'streak') {
                ctx.fillRect(sx, sy, 26 * zoom, Math.max(2, p.size * zoom));
            } else if (p.type === 'confetti') {
                ctx.translate(sx, sy);
                ctx.rotate(p.life * 8);
                ctx.fillRect(-p.size * 0.5 * zoom, -p.size * 0.3 * zoom, p.size * zoom, p.size * 0.6 * zoom);
            } else {
                ctx.beginPath();
                ctx.arc(sx, sy, Math.max(1.5, p.size * alpha * zoom), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Floating Comic Stunt Popups
        ctx.save();
        ctx.textAlign = 'center';
        for (const pop of engine.popups) {
            const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
            const sx = wx2s(pop.x);
            const sy = wy2s(pop.y);
            ctx.globalAlpha = alpha;
            ctx.font = '900 18px Outfit, sans-serif';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(8, 10, 24, 0.85)';
            ctx.strokeText(pop.text, sx, sy);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, sx, sy);
        }
        ctx.restore();
    }

    _drawCinematicOverlay(ctx, W, H, engine, time) {
        const kmh = engine.getSpeedKmh();

        // Anime/Arcade Speed Lines at Extreme Velocity (> 280 km/h)
        if (kmh > 280 && (engine.phase === 'ramp' || engine.phase === 'air')) {
            const intensity = Math.min(0.42, (kmh - 280) / 700);
            ctx.save();
            ctx.strokeStyle = `rgba(255, 255, 255, ${intensity})`;
            ctx.lineWidth = 2;
            for (let i = 0; i < 14; i++) {
                const ly = ((i * 73 + time * 180) % H);
                const lx = ((i * 211 - time * 1600) % W + W) % W;
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.lineTo(lx + 70 + (i % 4) * 25, ly);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Compact Altitude Gauge on right edge during flight
        if (engine.phase === 'air') {
            const altM = Math.max(0, Math.round(engine.car.y / UNITS_PER_METER));
            const barH = Math.min(150, H * 0.34);
            const bx = W - 26;
            const by = H * 0.5 - barH * 0.5;
            const fillFrac = Math.min(1, altM / 120);

            ctx.save();
            ctx.fillStyle = 'rgba(10, 12, 28, 0.52)';
            ctx.beginPath();
            ctx.roundRect(bx - 5, by - 20, 22, barH + 36, 10);
            ctx.fill();

            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(bx + 2, by, 8, barH);

            const altGrad = ctx.createLinearGradient(0, by + barH, 0, by);
            altGrad.addColorStop(0, '#38bdf8');
            altGrad.addColorStop(1, '#fde047');
            ctx.fillStyle = altGrad;
            ctx.fillRect(bx + 2, by + barH * (1 - fillFrac), 8, barH * fillFrac);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 10px "Space Grotesk", Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('ALT', bx + 6, by - 7);
            ctx.fillStyle = '#fde047';
            ctx.fillText(`${altM}m`, bx + 6, by + barH + 12);
            ctx.restore();
        }
    }
}
