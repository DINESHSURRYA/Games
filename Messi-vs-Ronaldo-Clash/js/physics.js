// Messi vs Ronaldo Clash — Full-Screen Horizontal 2D Football Physics, AI & Shootout Engine

class MatchSimulation {
    constructor() {
        this.resetArena('messi', 'ronaldo');
    }

    createPlayer(side, legendId) {
        const isLeft = side === 'left';
        return {
            side, // 'left' | 'right'
            legendId,
            x: isLeft ? PITCH_LEFT + 205 : PITCH_RIGHT - 205,
            y: ARENA_H / 2,
            vx: 0,
            vy: 0,
            facing: isLeft ? 0 : Math.PI,
            radius: PLAYER_RADIUS,
            ult: 35,
            dashTimer: 0,
            dashCooldown: 0,
            kickAnim: 0,
            auraTimer: 0,
            stunTimer: 0,
            speedBoostTimer: 0,
            shieldTimer: 0,
            afterimages: [],
            goals: 0,
            shots: 0,
            saves: 0,
            ultsUsed: 0
        };
    }

    createBall(x = ARENA_W / 2, y = ARENA_H / 2, isExtra = false) {
        return {
            id: Math.random().toString(36).slice(2),
            x,
            y,
            vx: 0,
            vy: 0,
            radius: BALL_RADIUS,
            spin: 0,
            rot: 0,
            isExtra,
            superOwner: null,
            superType: null,
            knuckleTime: 0,
            lastTouchSide: null,
            lastTouchLegend: null,
            trail: [],
            hitCooldown: 0
        };
    }

    resetArena(leftLegend = 'messi', rightLegend = 'ronaldo') {
        this.pLeft = this.createPlayer('left', leftLegend);
        this.pRight = this.createPlayer('right', rightLegend);
        this.balls = [this.createBall(ARENA_W / 2, ARENA_H / 2, false)];
        this.pickups = [];
        this.pickupSpawnTimer = 5.2;

        this.chaos = {
            multiballTimer: 0,
            giantGoalTimer: 0,
            tornadoTimer: 0,
            tornadoX: ARENA_W / 2,
            tornadoY: ARENA_H / 2,
            tornadoAngle: 0,
            iceTimer: 0
        };

        this.netRippleLeft = 0;
        this.netRippleRight = 0;
        this.goalFreezeTimer = 0;
        this.lastScorerSide = null;

        this.matchDuration = 90;
        this.timeLeft = 90;
        this.overtime = false;

        this.resetShootout(leftLegend, rightLegend);
    }

    resetPositionsForKickoff(concedingSide = null) {
        this.pLeft.x = PITCH_LEFT + 205;
        this.pLeft.y = ARENA_H / 2;
        this.pLeft.vx = 0;
        this.pLeft.vy = 0;
        this.pLeft.facing = 0;
        this.pLeft.stunTimer = 0;
        this.pLeft.dashTimer = 0;

        this.pRight.x = PITCH_RIGHT - 205;
        this.pRight.y = ARENA_H / 2;
        this.pRight.vx = 0;
        this.pRight.vy = 0;
        this.pRight.facing = Math.PI;
        this.pRight.stunTimer = 0;
        this.pRight.dashTimer = 0;

        const mainBall = this.createBall(ARENA_W / 2, ARENA_H / 2, false);
        if (concedingSide === 'left') mainBall.x -= 48;
        else if (concedingSide === 'right') mainBall.x += 48;

        this.balls = [mainBall];
        if (this.chaos.multiballTimer > 0) {
            this.spawnExtraBalls(2);
        }
    }

    get goalHeight() {
        return this.chaos.giantGoalTimer > 0 ? GIANT_GOAL_H : BASE_GOAL_H;
    }

    get goalTop() {
        return (ARENA_H - this.goalHeight) / 2;
    }

    get goalBottom() {
        return (ARENA_H + this.goalHeight) / 2;
    }

    spawnExtraBalls(count = 2) {
        for (let i = 0; i < count; i++) {
            const b = this.createBall(
                ARENA_W / 2 + (Math.random() - 0.5) * 60,
                ARENA_H / 2 + (i === 0 ? -115 : 115),
                true
            );
            b.vx = (Math.random() > 0.5 ? 1 : -1) * (240 + Math.random() * 140);
            b.vy = (Math.random() - 0.5) * 320;
            this.balls.push(b);
        }
    }

    spawnPickup() {
        if (this.pickups.length >= 2) return;
        const types = ['ult', 'speed', 'shield'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.pickups.push({
            id: Math.random().toString(36).slice(2),
            type,
            x: PITCH_LEFT + 260 + Math.random() * (PITCH_W - 520),
            y: PITCH_TOP + 85 + Math.random() * (PITCH_H - 170),
            radius: 22,
            life: 11,
            pulse: Math.random() * Math.PI * 2
        });
    }

    triggerChaos(type, callbacks) {
        if (type === 'multiball') {
            this.chaos.multiballTimer = 12;
            const extrasNeeded = Math.max(0, 3 - this.balls.length);
            if (extrasNeeded > 0) this.spawnExtraBalls(extrasNeeded);
            callbacks.onBanner('⚽ MULTI-BALL MADNESS!', '3 live footballs on the pitch!', '#00f5d4');
        } else if (type === 'giant_goals') {
            this.chaos.giantGoalTimer = 10;
            callbacks.onBanner('🥅 GIANT GOALS!', 'Goal mouths widened +55% for 10s!', '#facc15');
        } else if (type === 'tornado') {
            this.chaos.tornadoTimer = 10;
            this.chaos.tornadoX = ARENA_W / 2;
            this.chaos.tornadoY = ARENA_H / 2;
            callbacks.onBanner('🌪️ PITCH TORNADO!', 'Swirling midfield vortex bends every shot!', '#c084fc');
        } else if (type === 'full_ult') {
            this.pLeft.ult = 100;
            this.pRight.ult = 100;
            callbacks.onBanner('⚡ DOUBLE GOAT OVERDRIVE!', 'Both Legends at 100% SUPER SHOT!', '#f43f5e');
        } else if (type === 'ice_pitch') {
            this.chaos.iceTimer = 10;
            callbacks.onBanner('❄️ TURBO ICE PITCH!', 'Zero friction ping-pong chaos for 10s!', '#38bdf8');
        }
    }

    // =========================================================================
    // 1v1 / 2P / AUTO BATTLE MATCH STEP
    // =========================================================================
    stepMatch(dt, controls, callbacks) {
        this.netRippleLeft = Math.max(0, this.netRippleLeft - dt * 1.9);
        this.netRippleRight = Math.max(0, this.netRippleRight - dt * 1.9);

        if (this.chaos.multiballTimer > 0) {
            this.chaos.multiballTimer = Math.max(0, this.chaos.multiballTimer - dt);
            if (this.chaos.multiballTimer === 0 && this.balls.length > 1) {
                this.balls = [this.balls[0]];
            }
        }
        if (this.chaos.giantGoalTimer > 0) {
            this.chaos.giantGoalTimer = Math.max(0, this.chaos.giantGoalTimer - dt);
        }
        if (this.chaos.iceTimer > 0) {
            this.chaos.iceTimer = Math.max(0, this.chaos.iceTimer - dt);
        }
        if (this.chaos.tornadoTimer > 0) {
            this.chaos.tornadoTimer = Math.max(0, this.chaos.tornadoTimer - dt);
            this.chaos.tornadoAngle += dt * 7.5;
            this.chaos.tornadoX = ARENA_W / 2 + Math.cos(this.chaos.tornadoAngle * 0.22) * 145;
            this.chaos.tornadoY = ARENA_H / 2 + Math.sin(this.chaos.tornadoAngle * 0.3) * 155;
        }

        if (this.goalFreezeTimer > 0) {
            this.goalFreezeTimer -= dt;
            this._updateBallsVisualOnly(dt);
            if (this.goalFreezeTimer <= 0) {
                if (this.overtime) {
                    callbacks.onMatchEnd();
                    return;
                }
                const conceding = this.lastScorerSide === 'left' ? 'right' : 'left';
                this.resetPositionsForKickoff(conceding);
            }
            return;
        }

        if (!this.overtime) {
            this.timeLeft = Math.max(0, this.timeLeft - dt);
            if (this.timeLeft <= 0) {
                if (this.pLeft.goals === this.pRight.goals) {
                    this.overtime = true;
                    callbacks.onOvertime();
                } else {
                    callbacks.onMatchEnd();
                    return;
                }
            }
        }

        this.pLeft.ult = Math.min(100, this.pLeft.ult + dt * 5.6);
        this.pRight.ult = Math.min(100, this.pRight.ult + dt * 5.6);

        this.pickupSpawnTimer -= dt;
        if (this.pickupSpawnTimer <= 0) {
            this.spawnPickup();
            this.pickupSpawnTimer = 6.0 + Math.random() * 2.5;
        }
        for (let i = this.pickups.length - 1; i >= 0; i--) {
            const pk = this.pickups[i];
            pk.life -= dt;
            pk.pulse += dt * 5;
            if (pk.life <= 0) this.pickups.splice(i, 1);
        }

        this._updatePlayer(this.pLeft, controls.left, dt, callbacks);
        this._updatePlayer(this.pRight, controls.right, dt, callbacks);
        this._resolvePlayerCollision();
        this._checkPickups(callbacks);
        this._updateBalls(dt, callbacks);
    }

    _updatePlayer(p, ctrl, dt, callbacks) {
        const legend = LEGENDS[p.legendId];
        p.dashCooldown = Math.max(0, p.dashCooldown - dt);
        p.kickAnim = Math.max(0, p.kickAnim - dt * 5.2);
        p.auraTimer = Math.max(0, p.auraTimer - dt);
        p.stunTimer = Math.max(0, p.stunTimer - dt);
        p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
        p.shieldTimer = Math.max(0, p.shieldTimer - dt);

        for (let i = p.afterimages.length - 1; i >= 0; i--) {
            p.afterimages[i].alpha -= dt * 3.8;
            if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
        }

        const speedBoost = (p.speedBoostTimer > 0 ? 1.28 : 1) * (p.auraTimer > 0 ? 1.22 : 1);
        const maxSpeed = legend.stats.speed * speedBoost * (ctrl.speedMult || 1);
        const isIce = this.chaos.iceTimer > 0;

        if (p.stunTimer > 0) {
            p.vx *= Math.pow(0.08, dt);
            p.vy *= Math.pow(0.08, dt);
        } else if (p.dashTimer > 0) {
            p.dashTimer -= dt;
            p.afterimages.push({ x: p.x, y: p.y, alpha: 0.55 });
        } else {
            let ix = 0, iy = 0;
            if (ctrl.targetX !== null && ctrl.targetY !== null && ctrl.targetX !== undefined) {
                const dx = ctrl.targetX - p.x;
                const dy = ctrl.targetY - p.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 5) {
                    const strength = Math.min(1, dist / 34);
                    ix = (dx / dist) * strength;
                    iy = (dy / dist) * strength;
                }
            } else {
                ix = ctrl.mx || 0;
                iy = ctrl.my || 0;
                const len = Math.hypot(ix, iy);
                if (len > 1) { ix /= len; iy /= len; }
            }

            const accel = legend.stats.accel * (isIce ? 0.45 : 1.0);
            if (Math.hypot(ix, iy) > 0.05) {
                p.vx += ix * accel * dt;
                p.vy += iy * accel * dt;
                const curSpd = Math.hypot(p.vx, p.vy);
                if (curSpd > maxSpeed) {
                    p.vx = (p.vx / curSpd) * maxSpeed;
                    p.vy = (p.vy / curSpd) * maxSpeed;
                }
                p.facing = Math.atan2(iy, ix);
            } else {
                const damping = isIce ? Math.pow(0.58, dt) : Math.pow(0.0008, dt);
                p.vx *= damping;
                p.vy *= damping;
            }
        }

        if (ctrl.dash && p.dashCooldown <= 0 && p.stunTimer <= 0) {
            const nearestBall = this._nearestBallTo(p.x, p.y);
            let dirX = ctrl.mx || 0;
            let dirY = ctrl.my || 0;
            if (Math.hypot(dirX, dirY) < 0.1 && nearestBall) {
                const dx = nearestBall.x - p.x;
                const dy = nearestBall.y - p.y;
                const d = Math.hypot(dx, dy) || 1;
                dirX = dx / d;
                dirY = dy / d;
            }
            const dl = Math.hypot(dirX, dirY) || 1;
            p.vx = (dirX / dl) * legend.stats.dashSpeed;
            p.vy = (dirY / dl) * legend.stats.dashSpeed;
            p.facing = Math.atan2(dirY, dirX);
            p.dashTimer = 0.2;
            p.dashCooldown = 1.6;
            callbacks.onDash(p);
        }

        if (ctrl.shoot && p.stunTimer <= 0) {
            this.performKick(p, ctrl, false, callbacks);
        }
        if (ctrl.powerKick && p.stunTimer <= 0) {
            this.performKick(p, ctrl, true, callbacks);
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const pad = p.radius + 3;
        if (p.x < PITCH_LEFT + pad) { p.x = PITCH_LEFT + pad; p.vx = Math.max(0, p.vx); }
        if (p.x > PITCH_RIGHT - pad) { p.x = PITCH_RIGHT - pad; p.vx = Math.min(0, p.vx); }
        if (p.y < PITCH_TOP + pad) { p.y = PITCH_TOP + pad; p.vy = Math.max(0, p.vy); }
        if (p.y > PITCH_BOTTOM - pad) { p.y = PITCH_BOTTOM - pad; p.vy = Math.min(0, p.vy); }
    }

    performKick(p, ctrl, forcePower, callbacks) {
        const legend = LEGENDS[p.legendId];
        const ball = this._nearestBallTo(p.x, p.y);
        const reach = p.radius + BALL_RADIUS + 34;
        const targetGoalX = p.side === 'left' ? PITCH_RIGHT + 14 : PITCH_LEFT - 14;
        const useUlt = !forcePower && p.ult >= 100;

        if (!ball || Math.hypot(ball.x - p.x, ball.y - p.y) > reach) {
            if (!(useUlt && ball && Math.hypot(ball.x - p.x, ball.y - p.y) <= reach + 68)) {
                p.kickAnim = 0.7;
                return false;
            }
        }

        p.kickAnim = 1.0;
        p.shots++;

        // Aim vertically inside opponent goal mouth (top/bottom corners!)
        const goalHalf = this.goalHeight * 0.43;
        let aimY = ARENA_H / 2;
        if (ctrl && typeof ctrl.aimOffset === 'number') {
            aimY += ctrl.aimOffset * goalHalf;
        } else if (ctrl && Math.abs(ctrl.my || 0) > 0.1) {
            aimY += ctrl.my * goalHalf;
        } else {
            aimY += Math.max(-1, Math.min(1, (ball.y - p.y) / 36)) * goalHalf * 0.85;
        }

        const dx = targetGoalX - ball.x;
        const dy = aimY - ball.y;
        const dist = Math.hypot(dx, dy) || 1;
        const dirX = dx / dist;
        const dirY = dy / dist;

        let speed = legend.stats.shotPower;
        let spin = 0;

        if (useUlt) {
            p.ult = 0;
            p.ultsUsed++;
            p.auraTimer = 3.2;

            if (p.legendId === 'messi') {
                // La Pulga Banana Curve!
                speed = legend.stats.shotPower * 1.44;
                const curveDir = ball.y > ARENA_H / 2 ? -1 : 1;
                spin = curveDir * 780 * (p.side === 'left' ? 1 : -1);
                const outAngle = Math.atan2(dirY, dirX) - (p.side === 'left' ? curveDir : -curveDir) * 0.3;
                ball.vx = Math.cos(outAngle) * speed;
                ball.vy = Math.sin(outAngle) * speed;
                ball.spin = spin;
                ball.superOwner = 'messi';
                ball.superType = 'curve';
                ball.knuckleTime = 0;
            } else {
                // CR7 Knuckleball Rocket!
                speed = legend.stats.shotPower * 1.58;
                ball.vx = dirX * speed;
                ball.vy = dirY * speed;
                ball.spin = (Math.random() > 0.5 ? 1 : -1) * 160;
                ball.superOwner = 'ronaldo';
                ball.superType = 'knuckle';
                ball.knuckleTime = 1.4;

                const rival = p.side === 'left' ? this.pRight : this.pLeft;
                const rDist = Math.hypot(rival.x - p.x, rival.y - p.y);
                if (rDist < 230) {
                    const rx = (rival.x - p.x) / (rDist || 1);
                    const ry = (rival.y - p.y) / (rDist || 1);
                    rival.vx = rx * 560;
                    rival.vy = ry * 560;
                    rival.stunTimer = 0.44;
                }
            }

            ball.lastTouchSide = p.side;
            ball.lastTouchLegend = p.legendId;
            ball.hitCooldown = 0.08;
            callbacks.onSuperShot(p, ball);
            return true;
        }

        if (forcePower) {
            speed *= 1.35;
            ball.superOwner = p.legendId;
            ball.superType = 'power';
        } else {
            ball.superOwner = null;
            ball.superType = null;
            p.ult = Math.min(100, p.ult + 12);
        }

        spin = Math.max(-340, Math.min(340, (p.side === 'left' ? 1 : -1) * p.vy * 0.65 * (legend.stats.curvePower / 420)));

        ball.vx = dirX * speed;
        ball.vy = dirY * speed + p.vy * 0.2;
        ball.spin = spin;
        ball.knuckleTime = 0;
        ball.lastTouchSide = p.side;
        ball.lastTouchLegend = p.legendId;
        ball.hitCooldown = 0.07;

        callbacks.onKick(p, ball, forcePower);
        return true;
    }

    _resolvePlayerCollision() {
        const a = this.pLeft;
        const b = this.pRight;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + b.radius;
        if (dist > 0.001 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const relVx = b.vx - a.vx;
            const relVy = b.vy - a.vy;
            const sep = relVx * nx + relVy * ny;
            if (sep < 0) {
                const imp = -sep * 0.72;
                a.vx -= nx * imp;
                a.vy -= ny * imp;
                b.vx += nx * imp;
                b.vy += ny * imp;
            }
        }
    }

    _checkPickups(callbacks) {
        const players = [this.pLeft, this.pRight];
        for (let i = this.pickups.length - 1; i >= 0; i--) {
            const pk = this.pickups[i];
            let taken = false;
            for (const p of players) {
                if (Math.hypot(p.x - pk.x, p.y - pk.y) < p.radius + pk.radius) {
                    if (pk.type === 'ult') p.ult = Math.min(100, p.ult + 38);
                    else if (pk.type === 'speed') p.speedBoostTimer = 4.5;
                    else if (pk.type === 'shield') p.shieldTimer = 3.8;
                    callbacks.onPickup(p, pk);
                    taken = true;
                    break;
                }
            }
            if (taken) this.pickups.splice(i, 1);
        }
    }

    _updateBallsVisualOnly(dt) {
        for (const b of this.balls) {
            b.x += b.vx * dt * 0.42;
            b.y += b.vy * dt * 0.42;
            b.vx *= Math.pow(0.06, dt);
            b.vy *= Math.pow(0.06, dt);
            b.rot += Math.hypot(b.vx, b.vy) * dt * 0.022;
            b.trail.push({ x: b.x, y: b.y, superOwner: b.superOwner });
            if (b.trail.length > 20) b.trail.shift();
        }
    }

    _updateBalls(dt, callbacks) {
        const isIce = this.chaos.iceTimer > 0;
        const players = [this.pLeft, this.pRight];
        const gTop = this.goalTop;
        const gBot = this.goalBottom;

        for (let bi = this.balls.length - 1; bi >= 0; bi--) {
            const b = this.balls[bi];
            b.hitCooldown = Math.max(0, b.hitCooldown - dt);

            const spd = Math.hypot(b.vx, b.vy);
            if (spd > 30 && Math.abs(b.spin) > 4) {
                const perpX = -b.vy / spd;
                const perpY = b.vx / spd;
                b.vx += perpX * b.spin * dt;
                b.vy += perpY * b.spin * dt;
                b.spin *= Math.pow(0.45, dt);
            }

            // Knuckleball erratic vertical wobble!
            if (b.knuckleTime > 0 && spd > 260) {
                b.knuckleTime -= dt;
                const wobble = Math.sin(b.knuckleTime * 29) * 680;
                b.vy += wobble * dt;
            }

            // Midfield Tornado vortex
            if (this.chaos.tornadoTimer > 0) {
                const tdx = this.chaos.tornadoX - b.x;
                const tdy = this.chaos.tornadoY - b.y;
                const tdist = Math.hypot(tdx, tdy);
                if (tdist < 190 && tdist > 5) {
                    const pull = (1 - tdist / 190) * 840;
                    b.vx += ((-tdy / tdist) * pull + (tdx / tdist) * pull * 0.25) * dt;
                    b.vy += ((tdx / tdist) * pull + (tdy / tdist) * pull * 0.25) * dt;
                }
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            const drag = isIce ? Math.pow(0.87, dt) : Math.pow(0.36, dt);
            b.vx *= drag;
            b.vy *= drag;

            const maxBallSpd = 1480;
            const curSpd = Math.hypot(b.vx, b.vy);
            if (curSpd > maxBallSpd) {
                b.vx = (b.vx / curSpd) * maxBallSpd;
                b.vy = (b.vy / curSpd) * maxBallSpd;
            }
            if (curSpd < 210 && b.superOwner) {
                b.superOwner = null;
                b.superType = null;
            }

            b.rot += curSpd * dt * 0.028;
            b.trail.push({ x: b.x, y: b.y, superOwner: b.superOwner });
            if (b.trail.length > (b.superOwner ? 24 : 13)) b.trail.shift();

            // Player-Ball Collisions & Soft Dribble Magnet
            let touchingBoth = 0;
            for (const p of players) {
                const legend = LEGENDS[p.legendId];
                const dx = b.x - p.x;
                const dy = b.y - p.y;
                const dist = Math.hypot(dx, dy);
                const minDist = p.radius + b.radius;

                if (dist < minDist + 20 && curSpd < 380 && p.stunTimer <= 0 && b.hitCooldown <= 0) {
                    const leadX = p.x + Math.cos(p.facing) * (minDist + 3);
                    const leadY = p.y + Math.sin(p.facing) * (minDist + 3);
                    const pull = 3.2 * legend.stats.dribbleMagnet;
                    b.vx += (leadX - b.x) * pull * dt * 4.6;
                    b.vy += (leadY - b.y) * pull * dt * 4.6;
                }

                if (dist < minDist && dist > 0.0001) {
                    touchingBoth++;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    b.x = p.x + nx * (minDist + 0.5);
                    b.y = p.y + ny * (minDist + 0.5);

                    const pSpd = Math.hypot(p.vx, p.vy);
                    const wasFastEnemyShot = curSpd > 520 && b.lastTouchSide && b.lastTouchSide !== p.side;

                    const relVx = b.vx - p.vx;
                    const relVy = b.vy - p.vy;
                    const impact = relVx * nx + relVy * ny;

                    if (impact < 0) {
                        const bounce = p.dashTimer > 0 ? 1.32 : 0.86;
                        b.vx -= (1 + bounce) * impact * nx;
                        b.vy -= (1 + bounce) * impact * ny;
                        b.vx += p.vx * (p.dashTimer > 0 ? 0.65 : 0.42);
                        b.vy += p.vy * (p.dashTimer > 0 ? 0.65 : 0.42);
                    } else {
                        b.vx += nx * (150 + pSpd * 0.4);
                        b.vy += ny * (150 + pSpd * 0.4);
                    }

                    const nearOwnGoal = p.side === 'left'
                        ? p.x < PITCH_LEFT + 260
                        : p.x > PITCH_RIGHT - 260;
                    if (wasFastEnemyShot && nearOwnGoal && b.hitCooldown <= 0) {
                        p.saves++;
                        p.ult = Math.min(100, p.ult + 22);
                        b.superOwner = null;
                        b.superType = null;
                        callbacks.onSave(p, b);
                    } else if (b.hitCooldown <= 0) {
                        p.ult = Math.min(100, p.ult + 4.5);
                        callbacks.onTouch(p, b, Math.min(1, (Math.abs(impact) + pSpd) / 680));
                    }

                    b.lastTouchSide = p.side;
                    b.lastTouchLegend = p.legendId;
                    b.hitCooldown = 0.06;
                }
            }

            if (touchingBoth >= 2) {
                const vertDir = b.y < ARENA_H / 2 ? 1 : -1;
                b.vy = vertDir * 520;
                b.vx = (Math.random() - 0.5) * 340;
            }

            // Active Goal Energy Shields
            if (this.pLeft.shieldTimer > 0 && b.vx < 0 && b.x - b.radius <= PITCH_LEFT + 18 && b.x > PITCH_LEFT - 10) {
                if (b.y > gTop + 12 && b.y < gBot - 12) {
                    b.x = PITCH_LEFT + 18 + b.radius;
                    b.vx = Math.abs(b.vx) * 1.06 + 160;
                    callbacks.onPostClang(PITCH_LEFT + 18, b.y);
                }
            }
            if (this.pRight.shieldTimer > 0 && b.vx > 0 && b.x + b.radius >= PITCH_RIGHT - 18 && b.x < PITCH_RIGHT + 10) {
                if (b.y > gTop + 12 && b.y < gBot - 12) {
                    b.x = PITCH_RIGHT - 18 - b.radius;
                    b.vx = -Math.abs(b.vx) * 1.06 - 160;
                    callbacks.onPostClang(PITCH_RIGHT - 18, b.y);
                }
            }

            // Top & Bottom Sidelines
            if (b.y - b.radius < PITCH_TOP) {
                b.y = PITCH_TOP + b.radius;
                b.vy = Math.abs(b.vy) * 0.86;
            } else if (b.y + b.radius > PITCH_BOTTOM) {
                b.y = PITCH_BOTTOM - b.radius;
                b.vy = -Math.abs(b.vy) * 0.86;
            }

            // Corner Bevel Bumpers
            const cornerSize = 36;
            if (b.x < PITCH_LEFT + cornerSize && b.y < PITCH_TOP + cornerSize) {
                b.vx += 240 * dt * 10; b.vy += 240 * dt * 10;
            } else if (b.x > PITCH_RIGHT - cornerSize && b.y < PITCH_TOP + cornerSize) {
                b.vx -= 240 * dt * 10; b.vy += 240 * dt * 10;
            } else if (b.x < PITCH_LEFT + cornerSize && b.y > PITCH_BOTTOM - cornerSize) {
                b.vx += 240 * dt * 10; b.vy -= 240 * dt * 10;
            } else if (b.x > PITCH_RIGHT - cornerSize && b.y > PITCH_BOTTOM - cornerSize) {
                b.vx -= 240 * dt * 10; b.vy -= 240 * dt * 10;
            }

            // 4 Metallic Goalposts
            const posts = [
                { x: PITCH_LEFT, y: gTop },
                { x: PITCH_LEFT, y: gBot },
                { x: PITCH_RIGHT, y: gTop },
                { x: PITCH_RIGHT, y: gBot }
            ];
            for (const post of posts) {
                const pdx = b.x - post.x;
                const pdy = b.y - post.y;
                const pdist = Math.hypot(pdx, pdy);
                const pMin = b.radius + 9;
                if (pdist < pMin && pdist > 0.001) {
                    const nx = pdx / pdist;
                    const ny = pdy / pdist;
                    b.x = post.x + nx * pMin;
                    b.y = post.y + ny * pMin;
                    const dot = b.vx * nx + b.vy * ny;
                    if (dot < 0) {
                        b.vx -= 1.88 * dot * nx;
                        b.vy -= 1.88 * dot * ny;
                        callbacks.onPostClang(post.x, post.y);
                    }
                }
            }

            // Right Goal Line & Goal Detection (Scored by Left Player!)
            const inGoalY = b.y > gTop + b.radius * 0.35 && b.y < gBot - b.radius * 0.35;
            if (b.x + b.radius > PITCH_RIGHT) {
                if (inGoalY) {
                    if (b.x > PITCH_RIGHT + b.radius * 0.3) {
                        this.pLeft.goals++;
                        this.netRippleRight = 1.0;
                        this.lastScorerSide = 'left';
                        this.pLeft.ult = Math.min(100, this.pLeft.ult + 22);
                        this.pRight.ult = Math.min(100, this.pRight.ult + 32);

                        if (b.isExtra && this.balls.length > 1) {
                            this.balls.splice(bi, 1);
                            callbacks.onGoal('left', this.pLeft.legendId, b, true);
                        } else {
                            this.goalFreezeTimer = 1.45;
                            callbacks.onGoal('left', this.pLeft.legendId, b, false);
                            return;
                        }
                    }
                } else {
                    b.x = PITCH_RIGHT - b.radius;
                    b.vx = -Math.abs(b.vx) * 0.86;
                }
            }

            // Left Goal Line & Goal Detection (Scored by Right Player!)
            if (b.x - b.radius < PITCH_LEFT) {
                if (inGoalY) {
                    if (b.x < PITCH_LEFT - b.radius * 0.3) {
                        this.pRight.goals++;
                        this.netRippleLeft = 1.0;
                        this.lastScorerSide = 'right';
                        this.pRight.ult = Math.min(100, this.pRight.ult + 22);
                        this.pLeft.ult = Math.min(100, this.pLeft.ult + 32);

                        if (b.isExtra && this.balls.length > 1) {
                            this.balls.splice(bi, 1);
                            callbacks.onGoal('right', this.pRight.legendId, b, true);
                        } else {
                            this.goalFreezeTimer = 1.45;
                            callbacks.onGoal('right', this.pRight.legendId, b, false);
                            return;
                        }
                    }
                } else {
                    b.x = PITCH_LEFT + b.radius;
                    b.vx = Math.abs(b.vx) * 0.86;
                }
            }
        }
    }

    _nearestBallTo(x, y) {
        let best = null;
        let bestD = Infinity;
        for (const b of this.balls) {
            const d = Math.hypot(b.x - x, b.y - y);
            if (d < bestD) { bestD = d; best = b; }
        }
        return best;
    }

    // =========================================================================
    // SMART AI CONTROLLER (Works for Left OR Right — full Auto Battle!)
    // =========================================================================
    computeAIControls(p, difficultyKey = 'pro') {
        const preset = AI_PRESETS[difficultyKey] || AI_PRESETS.pro;
        const ball = this._nearestBallTo(p.x, p.y);
        const ctrl = { mx: 0, my: 0, targetX: null, targetY: null, shoot: false, dash: false, powerKick: false, speedMult: preset.speedMult, aimOffset: 0 };
        if (!ball) return ctrl;

        const isLeft = p.side === 'left';
        const ownGoalX = isLeft ? PITCH_LEFT : PITCH_RIGHT;
        const attackDir = isLeft ? 1 : -1; // +1 attacks right, -1 attacks left
        const rival = isLeft ? this.pRight : this.pLeft;

        const leadT = 0.14 + (1 - preset.aggression) * 0.08;
        const predX = Math.max(PITCH_LEFT + 30, Math.min(PITCH_RIGHT - 30, ball.x + ball.vx * leadT));
        const predY = Math.max(PITCH_TOP + 30, Math.min(PITCH_BOTTOM - 30, ball.y + ball.vy * leadT));

        const ballBehind = isLeft ? (predX < p.x - 14) : (predX > p.x + 14);
        const ballHeadingOwnGoal = isLeft
            ? (ball.vx < -200 && ball.x < ARENA_W * 0.65)
            : (ball.vx > 200 && ball.x > ARENA_W * 0.35);

        let tx = predX;
        let ty = predY;

        if (ballHeadingOwnGoal) {
            tx = isLeft
                ? Math.max(PITCH_LEFT + 54, Math.min(predX - 18, PITCH_LEFT + 210))
                : Math.min(PITCH_RIGHT - 54, Math.max(predX + 18, PITCH_RIGHT - 210));
            ty = predY * 0.74 + (ARENA_H / 2) * 0.26;
        } else if (ballBehind) {
            const sideOffset = p.y < predY ? -64 : 64;
            tx = ownGoalX + attackDir * 78;
            ty = Math.max(PITCH_TOP + 45, Math.min(PITCH_BOTTOM - 45, predY + sideOffset));
        } else {
            tx = predX - attackDir * 34;
            ty = predY;
        }

        if (this.pickups.length > 0 && !ballHeadingOwnGoal) {
            for (const pk of this.pickups) {
                if (Math.hypot(pk.x - p.x, pk.y - p.y) < 135) {
                    tx = pk.x;
                    ty = pk.y;
                    break;
                }
            }
        }

        ctrl.targetX = tx;
        ctrl.targetY = ty;

        const distToBall = Math.hypot(ball.x - p.x, ball.y - p.y);
        const inStrikePos = isLeft ? (ball.x >= p.x - 12) : (ball.x <= p.x + 12);
        if (distToBall < p.radius + BALL_RADIUS + 26 && inStrikePos) {
            const openSide = rival.y > ARENA_H / 2 ? -0.78 : 0.78;
            const jitter = ((Math.random() - 0.5) * preset.shotError) / 90;
            ctrl.aimOffset = Math.max(-1, Math.min(1, openSide + jitter));

            if (p.ult >= 100 && Math.random() < preset.ultChance) {
                ctrl.shoot = true;
            } else if (Math.random() < 0.28 * preset.aggression) {
                ctrl.shoot = true;
            } else if (Math.random() < 0.04 * preset.aggression) {
                ctrl.powerKick = true;
            }
        }

        if (p.dashCooldown <= 0 && distToBall > 75 && distToBall < 200) {
            if (ballHeadingOwnGoal || (Math.random() < 0.025 * preset.aggression && !ballBehind)) {
                ctrl.dash = true;
            }
        }

        return ctrl;
    }

    // =========================================================================
    // HORIZONTAL FULL-SCREEN PENALTY & FREE-KICK SHOOTOUT (5 ROUNDS + SD)
    // =========================================================================
    resetShootout(leftLegend = 'messi', rightLegend = 'ronaldo') {
        this.shootout = {
            leftLegend,
            rightLegend,
            round: 1,
            maxRounds: 5,
            turn: 'left', // 'left' shoots at Right Goal | 'right' shoots at Left Goal
            phase: 'aim', // 'aim' | 'flight' | 'result' | 'done'
            leftHistory: [],
            rightHistory: [],
            leftScore: 0,
            rightScore: 0,
            aimY: ARENA_H / 2,
            curve: 0, // -1 .. +1
            power: 0.72,
            charging: false,
            chargeDir: 1,
            hasWall: false,
            wallX: 775,
            wallY: ARENA_H / 2,
            wallH: 98,
            keeperX: PITCH_RIGHT - 48,
            keeperY: ARENA_H / 2,
            keeperTargetY: ARENA_H / 2,
            keeperDiving: false,
            keeperDiveDir: 0,
            strikerX: 430,
            strikerY: ARENA_H / 2,
            aiTimer: 0,
            aiChosenY: ARENA_H / 2,
            aiChosenCurve: 0,
            autoLeftTimer: 0,
            autoLeftTargetY: ARENA_H / 2,
            autoLeftCurve: 0,
            autoLeftPower: 0.85,
            autoKeeperDecided: false,
            playerDiveChoice: null, // -1 up | 0 center | 1 down
            ball: this.createBall(468, ARENA_H / 2, false),
            resultTimer: 0,
            resultText: '',
            resultSub: '',
            resultColor: '#facc15',
            winner: null
        };
        this._setupShootoutTurn();
    }

    _setupShootoutTurn() {
        const s = this.shootout;
        s.phase = 'aim';
        s.charging = false;
        s.power = 0.66;
        s.chargeDir = 1;
        s.curve = 0;
        s.aimY = ARENA_H / 2;
        s.keeperDiving = false;
        s.keeperDiveDir = 0;
        s.playerDiveChoice = null;
        s.hasWall = (s.round % 2 === 0);
        s.wallY = ARENA_H / 2 + (s.round % 4 === 0 ? -52 : 52);

        if (s.turn === 'left') {
            s.keeperX = PITCH_RIGHT - 48;
            s.keeperY = ARENA_H / 2;
            s.keeperTargetY = ARENA_H / 2;
            s.strikerX = s.hasWall ? 385 : 460;
            s.strikerY = ARENA_H / 2;
            s.wallX = 775;
            s.ball = this.createBall(s.strikerX + 38, ARENA_H / 2, false);

            // Auto-play plan for Left AI
            const gHalf = BASE_GOAL_H * 0.42;
            const zones = [-0.84, 0, 0.84];
            let pick = zones[Math.floor(Math.random() * zones.length)];
            if (s.hasWall) pick = s.wallY > ARENA_H / 2 ? -0.82 : 0.82;
            s.autoLeftTargetY = ARENA_H / 2 + pick * gHalf + (Math.random() - 0.5) * 18;
            s.autoLeftCurve = s.hasWall
                ? (s.wallY > ARENA_H / 2 ? -0.78 : 0.78)
                : ((Math.random() - 0.5) * 1.3);
            s.autoLeftPower = 0.75 + Math.random() * 0.23;
            s.autoLeftTimer = 1.05;
        } else {
            s.keeperX = PITCH_LEFT + 48;
            s.keeperY = ARENA_H / 2;
            s.keeperTargetY = ARENA_H / 2;
            s.strikerX = s.hasWall ? ARENA_W - 385 : ARENA_W - 460;
            s.strikerY = ARENA_H / 2;
            s.wallX = ARENA_W - 775;
            s.ball = this.createBall(s.strikerX - 38, ARENA_H / 2, false);
            s.aiTimer = 1.25;
            s.autoKeeperDecided = false;

            const gHalf = BASE_GOAL_H * 0.42;
            const zones = [-0.82, 0, 0.82];
            const pick = zones[Math.floor(Math.random() * zones.length)];
            s.aiChosenY = ARENA_H / 2 + pick * gHalf + (Math.random() - 0.5) * 20;
            s.aiChosenCurve = (Math.random() - 0.5) * 1.4;
        }
    }

    fireLeftShootoutKick(difficultyKey, callbacks) {
        const s = this.shootout;
        if (s.phase !== 'aim' || s.turn !== 'left') return;
        const legend = LEGENDS[s.leftLegend];
        const preset = AI_PRESETS[difficultyKey] || AI_PRESETS.pro;

        s.phase = 'flight';
        s.charging = false;

        const targetX = PITCH_RIGHT + 20;
        const targetY = s.aimY;
        const dx = targetX - s.ball.x;
        const dy = targetY - s.ball.y;
        const speed = 820 + s.power * 460 + (legend.id === 'ronaldo' ? 85 : 0);

        const curveStrength = s.curve * (legend.id === 'messi' ? 620 : 420);
        const leadAngle = Math.atan2(dy, dx) - s.curve * 0.18;

        s.ball.vx = Math.cos(leadAngle) * speed;
        s.ball.vy = Math.sin(leadAngle) * speed;
        s.ball.spin = curveStrength;
        s.ball.superOwner = s.power > 0.82 ? s.leftLegend : null;
        s.ball.superType = legend.id === 'messi' ? 'curve' : 'knuckle';
        s.ball.knuckleTime = (legend.id === 'ronaldo' && s.power > 0.82) ? 0.9 : 0;

        const readsCorrectly = Math.random() < preset.keeperSkill;
        const gHalf = BASE_GOAL_H * 0.44;
        if (readsCorrectly) {
            s.keeperTargetY = Math.max(ARENA_H / 2 - gHalf, Math.min(ARENA_H / 2 + gHalf, targetY + (Math.random() - 0.5) * 44));
        } else {
            const wrongDir = targetY >= ARENA_H / 2 ? -1 : 1;
            s.keeperTargetY = ARENA_H / 2 + wrongDir * gHalf * 0.85;
        }
        s.keeperDiving = true;
        s.keeperDiveDir = Math.sign(s.keeperTargetY - s.keeperY);

        callbacks.onShootoutKick(s.leftLegend, s.power > 0.82);
    }

    setPlayerKeeperDive(dir) {
        const s = this.shootout;
        if (s.turn !== 'right' || (s.phase !== 'aim' && s.phase !== 'flight')) return;
        s.playerDiveChoice = dir; // -1 up, 0 center, +1 down
        const gHalf = BASE_GOAL_H * 0.42;
        s.keeperTargetY = ARENA_H / 2 + dir * gHalf;
        s.keeperDiving = true;
        s.keeperDiveDir = dir;
    }

    stepShootout(dt, difficultyKey, callbacks, autoBoth = false) {
        const s = this.shootout;
        this.netRippleLeft = Math.max(0, this.netRippleLeft - dt * 1.9);
        this.netRippleRight = Math.max(0, this.netRippleRight - dt * 1.9);

        if (s.phase === 'done') return;

        if (s.phase === 'aim') {
            if (s.turn === 'left') {
                if (autoBoth) {
                    s.autoLeftTimer -= dt;
                    s.aimY += (s.autoLeftTargetY - s.aimY) * Math.min(1, dt * 6.5);
                    s.curve += (s.autoLeftCurve - s.curve) * Math.min(1, dt * 6.5);
                    s.power += (s.autoLeftPower - s.power) * Math.min(1, dt * 4.5);
                    s.charging = true;
                    if (s.autoLeftTimer <= 0) {
                        this.fireLeftShootoutKick(difficultyKey, callbacks);
                    }
                } else if (s.charging) {
                    s.power += s.chargeDir * dt * 1.45;
                    if (s.power >= 1) { s.power = 1; s.chargeDir = -1; }
                    if (s.power <= 0.35) { s.power = 0.35; s.chargeDir = 1; }
                }
            } else {
                s.aiTimer -= dt;
                if (autoBoth && !s.autoKeeperDecided && s.aiTimer <= 0.25) {
                    s.autoKeeperDecided = true;
                    const preset = AI_PRESETS[difficultyKey] || AI_PRESETS.pro;
                    const reads = Math.random() < preset.keeperSkill;
                    const trueDir = s.aiChosenY < ARENA_H * 0.42 ? -1 : s.aiChosenY > ARENA_H * 0.58 ? 1 : 0;
                    const dirs = [-1, 0, 1];
                    this.setPlayerKeeperDive(reads ? trueDir : dirs[Math.floor(Math.random() * dirs.length)]);
                }
                if (s.keeperDiving) {
                    s.keeperY += (s.keeperTargetY - s.keeperY) * Math.min(1, dt * 10);
                }
                if (s.aiTimer <= 0) {
                    s.phase = 'flight';
                    const dx = (PITCH_LEFT - 20) - s.ball.x;
                    const dy = s.aiChosenY - s.ball.y;
                    const speed = 960 + (s.rightLegend === 'ronaldo' ? 110 : 50);
                    const angle = Math.atan2(dy, dx) + s.aiChosenCurve * 0.14;
                    s.ball.vx = Math.cos(angle) * speed;
                    s.ball.vy = Math.sin(angle) * speed;
                    s.ball.spin = s.aiChosenCurve * 420;
                    s.ball.superOwner = s.rightLegend;
                    callbacks.onShootoutKick(s.rightLegend, true);
                }
            }
            return;
        }

        if (s.phase === 'flight') {
            const b = s.ball;
            const spd = Math.hypot(b.vx, b.vy);
            if (spd > 20 && Math.abs(b.spin) > 2) {
                b.vx += (-b.vy / spd) * b.spin * dt;
                b.vy += (b.vx / spd) * b.spin * dt;
            }
            if (b.knuckleTime > 0) {
                b.knuckleTime -= dt;
                b.vy += Math.sin(b.knuckleTime * 30) * 540 * dt;
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.rot += spd * dt * 0.032;
            b.trail.push({ x: b.x, y: b.y, superOwner: b.superOwner });
            if (b.trail.length > 24) b.trail.shift();

            const kSpeed = s.turn === 'left' ? 460 : 590;
            const kdy = s.keeperTargetY - s.keeperY;
            if (Math.abs(kdy) > 2) {
                s.keeperY += Math.sign(kdy) * Math.min(Math.abs(kdy), kSpeed * dt);
            }

            // Free-kick Neon Wall collision
            if (s.hasWall) {
                if (Math.abs(b.x - s.wallX) < b.radius + 14 && Math.abs(b.y - s.wallY) < s.wallH / 2 + b.radius * 0.6) {
                    b.vx = -b.vx * 0.45;
                    b.vy *= 0.6;
                    this._resolveShootoutShot(false, 'BLOCKED BY WALL!', 'Bend more curve around the defenders!', '#fb923c', callbacks);
                    return;
                }
            }

            // Keeper save collision
            const saveReachX = 30;
            const saveReachY = s.turn === 'left' ? 38 : 44;
            if (Math.abs(b.x - s.keeperX) < saveReachX + b.radius * 0.5 && Math.abs(b.y - s.keeperY) < saveReachY + b.radius * 0.5) {
                b.vx = -b.vx * 0.5;
                b.vy += (Math.random() - 0.5) * 320;
                const saver = s.turn === 'left' ? LEGENDS[s.rightLegend].shortName : LEGENDS[s.leftLegend].shortName;
                this._resolveShootoutShot(false, '🧤 INSANE SAVE!', `${saver} tips it away!`, '#38bdf8', callbacks, true);
                return;
            }

            const gTop = (ARENA_H - BASE_GOAL_H) / 2;
            const gBot = (ARENA_H + BASE_GOAL_H) / 2;

            if (s.turn === 'left' && b.x >= PITCH_RIGHT - 2) {
                if (b.y > gTop + 8 && b.y < gBot - 8) {
                    const isTopBins = Math.abs(b.y - ARENA_H / 2) > BASE_GOAL_H * 0.3;
                    this.netRippleRight = 1.0;
                    const leg = LEGENDS[s.leftLegend];
                    this._resolveShootoutShot(
                        true,
                        isTopBins ? `🔥 TOP BINS! ${leg.tag}!` : `⚽ GOOOAL! ${leg.shortName}!`,
                        isTopBins ? 'Unstoppable corner finish!' : leg.ultimate.callout,
                        leg.primary,
                        callbacks
                    );
                } else {
                    const hitPost = Math.abs(b.y - gTop) < 22 || Math.abs(b.y - gBot) < 22;
                    this._resolveShootoutShot(false, hitPost ? '💥 OFF THE POST!' : '❌ WIDE OF GOAL!', 'So close — adjust your angle!', '#f43f5e', callbacks, false, hitPost);
                }
            } else if (s.turn === 'right' && b.x <= PITCH_LEFT + 2) {
                if (b.y > gTop + 8 && b.y < gBot - 8) {
                    this.netRippleLeft = 1.0;
                    const leg = LEGENDS[s.rightLegend];
                    this._resolveShootoutShot(true, `⚽ ${leg.shortName} SCORES!`, 'Fired past the keeper!', leg.primary, callbacks);
                } else {
                    this._resolveShootoutShot(false, '❌ RIVAL MISSES!', 'Blasted wide of the target!', '#4ade80', callbacks);
                }
            }
            return;
        }

        if (s.phase === 'result') {
            s.resultTimer -= dt;
            s.ball.x += s.ball.vx * dt * 0.35;
            s.ball.y += s.ball.vy * dt * 0.35;
            s.ball.vx *= Math.pow(0.08, dt);
            s.ball.vy *= Math.pow(0.08, dt);
            if (s.resultTimer <= 0) {
                this._advanceShootoutTurn(callbacks);
            }
        }
    }

    _resolveShootoutShot(scored, title, sub, color, callbacks, isSave = false, hitPost = false) {
        const s = this.shootout;
        s.phase = 'result';
        s.resultTimer = 1.45;
        s.resultText = title;
        s.resultSub = sub;
        s.resultColor = color;

        if (s.turn === 'left') {
            s.leftHistory.push(scored ? 'goal' : 'miss');
            if (scored) s.leftScore++;
        } else {
            s.rightHistory.push(scored ? 'goal' : 'miss');
            if (scored) s.rightScore++;
        }

        callbacks.onShootoutResult(scored, s.turn, title, sub, color, isSave, hitPost);
    }

    _advanceShootoutTurn(callbacks) {
        const s = this.shootout;
        if (s.turn === 'left') {
            s.turn = 'right';
        } else {
            const lTaken = s.leftHistory.length;
            const rTaken = s.rightHistory.length;
            const remL = Math.max(0, s.maxRounds - lTaken);
            const remR = Math.max(0, s.maxRounds - rTaken);

            if (lTaken >= s.maxRounds && rTaken >= s.maxRounds && lTaken === rTaken) {
                if (s.leftScore !== s.rightScore) {
                    s.phase = 'done';
                    s.winner = s.leftScore > s.rightScore ? 'left' : 'right';
                    callbacks.onShootoutEnd(s.winner);
                    return;
                }
            } else if (lTaken < s.maxRounds) {
                if (s.leftScore > s.rightScore + remR) {
                    s.phase = 'done';
                    s.winner = 'left';
                    callbacks.onShootoutEnd('left');
                    return;
                }
                if (s.rightScore > s.leftScore + remL) {
                    s.phase = 'done';
                    s.winner = 'right';
                    callbacks.onShootoutEnd('right');
                    return;
                }
            }
            s.round++;
            s.turn = 'left';
        }
        this._setupShootoutTurn();
    }
}
