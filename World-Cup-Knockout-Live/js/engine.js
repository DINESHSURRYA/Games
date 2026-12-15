// World Cup Knockout Live — 2v2 AI Mini-Pitch Football Engine & Penalty Shootout Simulator

const PITCH_W = 840;
const PITCH_H = 540;

const FIELD = {
    left: 58,
    right: 782,
    top: 76,
    bottom: 496,
    width: 724,
    height: 420,
    cx: 420,
    cy: 286,
    goalDepth: 38,
    goalNormalH: 138,
    goalGiantH: 232
};

class MatchEngine {
    constructor(callbacks = {}) {
        this.cb = callbacks;
        this.resetState();
    }

    resetState() {
        this.teamA = null;
        this.teamB = null;
        this.roundLabel = 'ROUND OF 16';
        this.phase = 'idle'; // 'idle' | 'kickoff' | 'playing' | 'goal' | 'penalty' | 'finished'
        this.phaseTimer = 0;

        this.matchDuration = 28;
        this.timeLeft = 28;
        this.totalElapsed = 0;
        this.extraTimeAdded = false;

        this.scoreA = 0;
        this.scoreB = 0;
        this.shotsA = 0;
        this.shotsB = 0;
        this.savesCount = 0;

        this.superA = 35; // 0..100
        this.superB = 35;

        this.speedMultiplier = 1;
        this.goalHeight = FIELD.goalNormalH;

        // Chaos modifiers
        this.chaos = {
            multiball: 0,
            giantgoals: 0,
            iceturf: 0,
            tornado: 0,
            goldengoal: false
        };
        this.tornadoAngle = 0;

        this.players = [];
        this.balls = [];
        this.lastTouchTeam = null;
        this.lastScorer = null;
        this.lastGoalSide = null;
        this.goalBannerText = '';

        // Net ripple animation states
        this.netRippleL = 0;
        this.netRippleR = 0;
        this.netImpactYL = FIELD.cy;
        this.netImpactYR = FIELD.cy;

        // Penalty shootout state
        this.pen = null;

        // Anti-stall tracker
        this.stallTimer = 0;
        this.hitstop = 0;
    }

    startMatch(teamA, teamB, roundLabel, options = {}) {
        this.resetState();
        this.teamA = teamA;
        this.teamB = teamB;
        this.roundLabel = roundLabel || 'ROUND OF 16';
        this.speedMultiplier = options.speed2x ? 2 : 1;
        this.matchDuration = options.duration || 28;
        this.timeLeft = this.matchDuration;

        this._spawnPlayers();
        this._spawnMainBall();

        if (options.penaltyOnly) {
            this.startPenaltyShootout(true);
            return;
        }

        this.phase = 'kickoff';
        this.phaseTimer = 0.55;
        this._emit('whistle', { kind: 'kickoff' });
        this._emit('commentary', {
            text: `⚽ KICKOFF! ${teamA.name} vs ${teamB.name} (${this.roundLabel})`,
            epic: false
        });
    }

    _spawnPlayers() {
        const ratingA = (this.teamA.rating || 88) / 90;
        const ratingB = (this.teamB.rating || 88) / 90;

        this.players = [
            // Team A (attacks RIGHT)
            {
                id: 'A_GK', side: 'A', role: 'keeper', team: this.teamA,
                name: this.teamA.keeper.name, num: this.teamA.keeper.num,
                x: FIELD.left + 48, y: FIELD.cy, vx: 0, vy: 0,
                homeX: FIELD.left + 44, homeY: FIELD.cy,
                r: 21, facing: 0, skill: ratingA,
                dashCd: 0, dashTime: 0, kickCd: 0, trails: []
            },
            {
                id: 'A_ST', side: 'A', role: 'striker', team: this.teamA,
                name: this.teamA.striker.name, num: this.teamA.striker.num,
                x: FIELD.cx - 86, y: FIELD.cy + (Math.random() - 0.5) * 32, vx: 0, vy: 0,
                homeX: FIELD.cx - 75, homeY: FIELD.cy,
                r: 22, facing: 0, skill: ratingA,
                dashCd: 0, dashTime: 0, kickCd: 0, trails: []
            },
            // Team B (attacks LEFT)
            {
                id: 'B_GK', side: 'B', role: 'keeper', team: this.teamB,
                name: this.teamB.keeper.name, num: this.teamB.keeper.num,
                x: FIELD.right - 48, y: FIELD.cy, vx: 0, vy: 0,
                homeX: FIELD.right - 44, homeY: FIELD.cy,
                r: 21, facing: Math.PI, skill: ratingB,
                dashCd: 0, dashTime: 0, kickCd: 0, trails: []
            },
            {
                id: 'B_ST', side: 'B', role: 'striker', team: this.teamB,
                name: this.teamB.striker.name, num: this.teamB.striker.num,
                x: FIELD.cx + 86, y: FIELD.cy + (Math.random() - 0.5) * 32, vx: 0, vy: 0,
                homeX: FIELD.cx + 75, homeY: FIELD.cy,
                r: 22, facing: Math.PI, skill: ratingB,
                dashCd: 0, dashTime: 0, kickCd: 0, trails: []
            }
        ];
    }

    _resetPositionsForKickoff() {
        const jitter = (Math.random() - 0.5) * 28;
        for (const p of this.players) {
            p.vx = 0;
            p.vy = 0;
            p.dashTime = 0;
            p.trails = [];
            if (p.side === 'A') {
                p.x = p.role === 'keeper' ? FIELD.left + 46 : FIELD.cx - 86;
                p.y = p.role === 'keeper' ? FIELD.cy : FIELD.cy + jitter;
                p.facing = 0;
            } else {
                p.x = p.role === 'keeper' ? FIELD.right - 46 : FIELD.cx + 86;
                p.y = p.role === 'keeper' ? FIELD.cy : FIELD.cy - jitter;
                p.facing = Math.PI;
            }
        }
        this._spawnMainBall();
        if (this.chaos.multiball > 0) {
            this._ensureMultiballs();
        }
    }

    _spawnMainBall() {
        this.balls = [this._createBall(FIELD.cx, FIELD.cy, false)];
    }

    _createBall(x, y, isBonus = false) {
        return {
            x, y,
            vx: (Math.random() - 0.5) * (isBonus ? 260 : 50),
            vy: (Math.random() - 0.5) * (isBonus ? 220 : 50),
            r: isBonus ? 11.5 : 13,
            spin: 0,
            rot: 0,
            isSuper: false,
            isBonus,
            superColor: '#fde047',
            lastTouch: null,
            trails: []
        };
    }

    _ensureMultiballs() {
        while (this.balls.length < 3) {
            const angle = Math.random() * Math.PI * 2;
            const b = this._createBall(
                FIELD.cx + Math.cos(angle) * 42,
                FIELD.cy + Math.sin(angle) * 42,
                true
            );
            this.balls.push(b);
        }
    }

    // Tactical Powers
    toggleSpeed2x() {
        this.speedMultiplier = this.speedMultiplier === 2 ? 1 : 2;
        this._emit('power', { type: 'speed2x', active: this.speedMultiplier === 2 });
        return this.speedMultiplier === 2;
    }

    triggerSuperKickBoth() {
        this.superA = 100;
        this.superB = 100;
        if (this.phase === 'playing' && this.balls.length > 0) {
            const b = this.balls[0];
            // Find closest striker & blast the ball toward opponent goal!
            let closest = this.players[1];
            let bestD = Infinity;
            for (const p of this.players) {
                const d = Math.hypot(b.x - p.x, b.y - p.y);
                if (d < bestD) { bestD = d; closest = p; }
            }
            const targetX = closest.side === 'A' ? FIELD.right : FIELD.left;
            const targetY = FIELD.cy + (Math.random() - 0.5) * (this.goalHeight * 0.65);
            const ang = Math.atan2(targetY - b.y, targetX - b.x);
            b.vx = Math.cos(ang) * 760;
            b.vy = Math.sin(ang) * 760;
            b.spin = (Math.random() - 0.5) * 14;
            b.isSuper = true;
            b.superColor = closest.team.accent || '#fde047';
            b.lastTouch = closest;
            this.hitstop = 0.05;
            this._emit('supershot', { x: b.x, y: b.y, team: closest.team, player: closest });
        }
        this._emit('commentary', { text: '🔥 SUPER SHOT OVERCHARGE! BOTH TEAMS MAXED!', epic: true });
    }

    triggerExtraTime() {
        if (this.phase === 'playing' || this.phase === 'kickoff' || this.phase === 'goal') {
            this.timeLeft = Math.min(60, this.timeLeft + 15);
            this.extraTimeAdded = true;
            this._emit('power', { type: 'extratime' });
            this._emit('commentary', { text: '⏱️ +15s EXTRA TIME! SUDDEN DRAMA!', epic: true });
            return true;
        }
        if (this.phase === 'penalty' && this.pen) {
            this.pen.hype = true;
            this._emit('power', { type: 'extratime' });
            this._emit('commentary', { text: '⚡ PENALTY PRESSURE MAXED!', epic: true });
            return true;
        }
        return false;
    }

    // Streamer Chaos Deck [1-5]
    triggerChaos(type) {
        if (this.phase === 'finished') return false;
        switch (type) {
            case 'multiball':
                this.chaos.multiball = 12;
                if (this.phase === 'playing' || this.phase === 'kickoff') {
                    this._ensureMultiballs();
                }
                this._emit('chaos', { type, label: '⚽ 3-BALL MADNESS!' });
                this._emit('commentary', { text: '⚽ CHAOS: 3-BALL MADNESS UNLEASHED!', epic: true });
                return true;
            case 'giantgoals':
                this.chaos.giantgoals = 12;
                this._emit('chaos', { type, label: '🥅 GIANT GOALS!' });
                this._emit('commentary', { text: '🥅 CHAOS: GIANT GOALS! SHOOT ON SIGHT!', epic: true });
                return true;
            case 'iceturf':
                this.chaos.iceturf = 12;
                this._emit('chaos', { type, label: '🧊 SLIPPERY ICE PITCH!' });
                this._emit('commentary', { text: '🧊 CHAOS: SLIPPERY ICE PITCH ACTIVATED!', epic: true });
                return true;
            case 'tornado':
                this.chaos.tornado = 12;
                this._emit('chaos', { type, label: '🌪️ MIDFIELD VORTEX!' });
                this._emit('commentary', { text: '🌪️ CHAOS: MIDFIELD TORNADO VORTEX!', epic: true });
                return true;
            case 'goldengoal':
                this.chaos.goldengoal = true;
                this._emit('chaos', { type, label: '⚡ GOLDEN GOAL — NEXT GOAL WINS!' });
                this._emit('commentary', { text: '⚡ GOLDEN GOAL! NEXT GOAL WINS IMMEDIATELY!', epic: true });
                return true;
            default:
                return false;
        }
    }

    // Interactive click shockwave on pitch
    triggerInteractivePulse(wx, wy) {
        if (this.phase !== 'playing' && this.phase !== 'kickoff') return false;
        const radius = 210;
        let hitSomething = false;

        for (const b of this.balls) {
            const dx = b.x - wx;
            const dy = b.y - wy;
            const dist = Math.hypot(dx, dy);
            if (dist < radius) {
                const factor = 1 - dist / radius;
                const ang = dist > 2 ? Math.atan2(dy, dx) : (Math.random() * Math.PI * 2);
                const push = 320 + factor * 460;
                b.vx += Math.cos(ang) * push;
                b.vy += Math.sin(ang) * push;
                b.spin += (Math.random() - 0.5) * 10;
                if (factor > 0.55) {
                    b.isSuper = true;
                    b.superColor = '#fde047';
                }
                hitSomething = true;
            }
        }
        for (const p of this.players) {
            const dx = p.x - wx;
            const dy = p.y - wy;
            const dist = Math.hypot(dx, dy);
            if (dist < radius * 0.85) {
                const factor = 1 - dist / (radius * 0.85);
                const ang = dist > 2 ? Math.atan2(dy, dx) : 0;
                p.vx += Math.cos(ang) * (180 + factor * 240);
                p.vy += Math.sin(ang) * (180 + factor * 240);
            }
        }

        this._emit('shockwave', { x: wx, y: wy, hit: hitSomething });
        return true;
    }

    // Main simulation tick
    step(rawDt) {
        if (this.phase === 'idle' || this.phase === 'finished') return;

        // Net ripple decay always runs smoothly
        this.netRippleL = Math.max(0, this.netRippleL - rawDt * 2.4);
        this.netRippleR = Math.max(0, this.netRippleR - rawDt * 2.4);

        if (this.hitstop > 0) {
            this.hitstop -= rawDt;
            return;
        }

        const dt = rawDt * this.speedMultiplier;
        this.totalElapsed += dt;

        // Smooth goal mouth height transition
        const targetGoalH = this.chaos.giantgoals > 0 ? FIELD.goalGiantH : FIELD.goalNormalH;
        this.goalHeight += (targetGoalH - this.goalHeight) * Math.min(1, dt * 8);

        // Update timed chaos modifiers
        if (this.chaos.multiball > 0) {
            this.chaos.multiball = Math.max(0, this.chaos.multiball - dt);
            if (this.chaos.multiball === 0 && this.balls.length > 1) {
                this.balls = [this.balls[0]];
            }
        }
        if (this.chaos.giantgoals > 0) {
            this.chaos.giantgoals = Math.max(0, this.chaos.giantgoals - dt);
        }
        if (this.chaos.iceturf > 0) {
            this.chaos.iceturf = Math.max(0, this.chaos.iceturf - dt);
        }
        if (this.chaos.tornado > 0) {
            this.chaos.tornado = Math.max(0, this.chaos.tornado - dt);
            this.tornadoAngle += dt * 7.5;
        }

        if (this.phase === 'kickoff') {
            this.phaseTimer -= dt;
            if (this.phaseTimer <= 0) {
                this.phase = 'playing';
                // Subtle random kickoff tap so action starts instantly
                if (this.balls[0]) {
                    const dir = Math.random() < 0.5 ? -1 : 1;
                    this.balls[0].vx = dir * 130;
                    this.balls[0].vy = (Math.random() - 0.5) * 90;
                }
            }
            return;
        }

        if (this.phase === 'goal') {
            this.phaseTimer -= dt;
            // Let ball settle softly inside net
            for (const b of this.balls) {
                b.x += b.vx * dt * 0.25;
                b.y += b.vy * dt * 0.25;
                b.vx *= 0.9;
                b.vy *= 0.9;
            }
            if (this.phaseTimer <= 0) {
                if (this.chaos.goldengoal) {
                    this._finishMatch(this.lastGoalSide, false);
                    return;
                }
                if (this.timeLeft <= 0) {
                    this._handleFullTime();
                    return;
                }
                this._resetPositionsForKickoff();
                this.phase = 'kickoff';
                this.phaseTimer = 0.45;
                this._emit('whistle', { kind: 'kickoff' });
            }
            return;
        }

        if (this.phase === 'penalty') {
            this._stepPenalty(dt);
            return;
        }

        // Playing phase
        if (!this.chaos.goldengoal) {
            this.timeLeft = Math.max(0, this.timeLeft - dt);
        }

        // Passive super charge trickle
        this.superA = Math.min(100, this.superA + dt * 6.5);
        this.superB = Math.min(100, this.superB + dt * 6.5);

        // Substep physics twice for rock-solid collisions even at 2X speed
        const subDt = dt / 2;
        for (let s = 0; s < 2; s++) {
            this._stepAI(subDt);
            this._stepPlayers(subDt);
            const scored = this._stepBalls(subDt);
            if (scored) return;
        }

        if (!this.chaos.goldengoal && this.timeLeft <= 0) {
            this._handleFullTime();
        }
    }

    _stepAI(dt) {
        if (this.balls.length === 0) return;
        const primaryBall = this.balls[0];

        for (const p of this.players) {
            p.dashCd = Math.max(0, p.dashCd - dt);
            p.dashTime = Math.max(0, p.dashTime - dt);
            p.kickCd = Math.max(0, p.kickCd - dt);

            // Pick nearest ball (important in Multiball!)
            let targetBall = primaryBall;
            let bestDist = Infinity;
            for (const b of this.balls) {
                // Keepers prioritize balls closest to their own goal
                const ownGoalX = p.side === 'A' ? FIELD.left : FIELD.right;
                const scoreDist = p.role === 'keeper'
                    ? Math.abs(b.x - ownGoalX) + Math.hypot(b.x - p.x, b.y - p.y) * 0.4
                    : Math.hypot(b.x - p.x, b.y - p.y);
                if (scoreDist < bestDist) {
                    bestDist = scoreDist;
                    targetBall = b;
                }
            }

            const attackDir = p.side === 'A' ? 1 : -1;
            const oppGoalX = p.side === 'A' ? FIELD.right : FIELD.left;
            const ownGoalX = p.side === 'A' ? FIELD.left : FIELD.right;
            const goalHalf = this.goalHeight * 0.5;

            let tx = targetBall.x;
            let ty = targetBall.y;

            if (p.role === 'keeper') {
                // Smart goalkeeper: guard the goal box, intercept threats, rush loose balls in box
                const ballThreatX = p.side === 'A' ? targetBall.x < FIELD.cx - 40 : targetBall.x > FIELD.cx + 40;
                const ballInBox = Math.abs(targetBall.x - ownGoalX) < 155 && Math.abs(targetBall.y - FIELD.cy) < goalHalf + 60;

                if (ballInBox) {
                    tx = targetBall.x - attackDir * 8;
                    ty = targetBall.y;
                } else {
                    // Predict ball Y when approaching goal
                    const guardX = ownGoalX + attackDir * (ballThreatX ? 56 : 92);
                    let predY = targetBall.y;
                    if ((p.side === 'A' && targetBall.vx < -60) || (p.side === 'B' && targetBall.vx > 60)) {
                        const tReach = Math.min(0.65, Math.abs(guardX - targetBall.x) / Math.max(80, Math.abs(targetBall.vx)));
                        predY = targetBall.y + targetBall.vy * tReach;
                    }
                    tx = guardX;
                    ty = Math.max(FIELD.cy - goalHalf + 18, Math.min(FIELD.cy + goalHalf - 18, predY));
                }

                // Keeper dive dash when fast shot approaches
                const shotIncoming = (p.side === 'A' && targetBall.vx < -280 && targetBall.x < FIELD.cx)
                    || (p.side === 'B' && targetBall.vx > 280 && targetBall.x > FIELD.cx);
                if (shotIncoming && p.dashCd <= 0 && Math.abs(ty - p.y) > 26) {
                    p.dashTime = 0.22;
                    p.dashCd = 1.65;
                }
            } else {
                // Striker AI: position slightly behind the ball relative to opponent goal to drive shots cleanly!
                const dxGoal = oppGoalX - targetBall.x;
                const dyGoal = (FIELD.cy + Math.sin(this.totalElapsed * 2.1 + (p.side === 'A' ? 0 : 2)) * (goalHalf * 0.52)) - targetBall.y;
                const dGoal = Math.max(1, Math.hypot(dxGoal, dyGoal));
                const behindX = targetBall.x - (dxGoal / dGoal) * 26;
                const behindY = targetBall.y - (dyGoal / dGoal) * 26;

                const distToBall = Math.hypot(targetBall.x - p.x, targetBall.y - p.y);
                const onRightSide = p.side === 'A' ? (p.x < targetBall.x + 8) : (p.x > targetBall.x - 8);

                if (onRightSide || distToBall < 42) {
                    // Charge through the ball!
                    tx = targetBall.x + targetBall.vx * 0.08;
                    ty = targetBall.y + targetBall.vy * 0.08;
                } else {
                    // Loop around behind ball to avoid own-goal deflection
                    tx = behindX;
                    ty = behindY + (p.y < targetBall.y ? -28 : 28);
                }

                // Aggressive dash to strike or chase breakaway
                if (p.dashCd <= 0 && distToBall < 145 && distToBall > 34) {
                    p.dashTime = 0.24;
                    p.dashCd = 1.85;
                }
            }

            // Clamp target inside pitch
            tx = Math.max(FIELD.left + p.r, Math.min(FIELD.right - p.r, tx));
            ty = Math.max(FIELD.top + p.r, Math.min(FIELD.bottom - p.r, ty));

            const dx = tx - p.x;
            const dy = ty - p.y;
            const dist = Math.hypot(dx, dy);
            const ice = this.chaos.iceturf > 0;

            const baseSpeed = (p.role === 'keeper' ? 275 : 312) * (0.9 + p.skill * 0.14);
            const maxSpeed = p.dashTime > 0 ? baseSpeed * 1.62 : baseSpeed;
            const accel = ice ? 460 : (p.dashTime > 0 ? 1850 : 1220);

            if (dist > 3) {
                const desiredVx = (dx / dist) * Math.min(maxSpeed, dist * 7.5);
                const desiredVy = (dy / dist) * Math.min(maxSpeed, dist * 7.5);
                p.vx += (desiredVx - p.vx) * Math.min(1, (accel / Math.max(1, maxSpeed)) * dt * 2.2);
                p.vy += (desiredVy - p.vy) * Math.min(1, (accel / Math.max(1, maxSpeed)) * dt * 2.2);
            } else {
                const damp = ice ? 0.985 : 0.86;
                p.vx *= Math.pow(damp, dt * 60);
                p.vy *= Math.pow(damp, dt * 60);
            }

            // Facing direction toward ball
            p.facing = Math.atan2(targetBall.y - p.y, targetBall.x - p.x);
        }
    }

    _stepPlayers(dt) {
        const ice = this.chaos.iceturf > 0;
        for (const p of this.players) {
            // Tornado swirl influence on players
            if (this.chaos.tornado > 0) {
                const dx = FIELD.cx - p.x;
                const dy = FIELD.cy - p.y;
                const d = Math.hypot(dx, dy);
                if (d < 220 && d > 8) {
                    const pull = (1 - d / 220) * 340;
                    p.vx += ((dx / d) * pull * 0.45 - (dy / d) * pull * 0.95) * dt;
                    p.vy += ((dy / d) * pull * 0.45 + (dx / d) * pull * 0.95) * dt;
                }
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // Slight ice damping
            if (ice) {
                p.vx *= Math.pow(0.992, dt * 60);
                p.vy *= Math.pow(0.992, dt * 60);
            }

            // Keep players in pitch
            if (p.x < FIELD.left + p.r) { p.x = FIELD.left + p.r; p.vx = Math.abs(p.vx) * 0.4; }
            if (p.x > FIELD.right - p.r) { p.x = FIELD.right - p.r; p.vx = -Math.abs(p.vx) * 0.4; }
            if (p.y < FIELD.top + p.r) { p.y = FIELD.top + p.r; p.vy = Math.abs(p.vy) * 0.4; }
            if (p.y > FIELD.bottom - p.r) { p.y = FIELD.bottom - p.r; p.vy = -Math.abs(p.vy) * 0.4; }

            // Dash afterimage trail
            if (p.dashTime > 0) {
                p.trails.push({ x: p.x, y: p.y, alpha: 0.55 });
                if (p.trails.length > 6) p.trails.shift();
            }
            for (let i = p.trails.length - 1; i >= 0; i--) {
                p.trails[i].alpha -= dt * 3.2;
                if (p.trails[i].alpha <= 0) p.trails.splice(i, 1);
            }
        }

        // Player-to-player elastic separation
        for (let i = 0; i < this.players.length; i++) {
            for (let j = i + 1; j < this.players.length; j++) {
                const a = this.players[i];
                const b = this.players[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.hypot(dx, dy);
                const minD = a.r + b.r;
                if (d < minD && d > 0.01) {
                    const nx = dx / d;
                    const ny = dy / d;
                    const pen = (minD - d) * 0.5;
                    a.x -= nx * pen;
                    a.y -= ny * pen;
                    b.x += nx * pen;
                    b.y += ny * pen;

                    const relVn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
                    if (relVn < 0) {
                        const imp = -relVn * 0.85;
                        a.vx -= nx * imp;
                        a.vy -= ny * imp;
                        b.vx += nx * imp;
                        b.vy += ny * imp;
                    }
                }
            }
        }
    }

    _stepBalls(dt) {
        const ice = this.chaos.iceturf > 0;
        const goalTop = FIELD.cy - this.goalHeight * 0.5;
        const goalBot = FIELD.cy + this.goalHeight * 0.5;

        for (let bi = 0; bi < this.balls.length; bi++) {
            const b = this.balls[bi];

            // Magnus curveball spin force
            if (Math.abs(b.spin) > 0.1) {
                const speed = Math.hypot(b.vx, b.vy);
                if (speed > 40) {
                    const nx = -b.vy / speed;
                    const ny = b.vx / speed;
                    b.vx += nx * b.spin * 26 * dt;
                    b.vy += ny * b.spin * 26 * dt;
                }
                b.spin *= Math.pow(0.97, dt * 60);
            }

            // Midfield Vortex Chaos
            if (this.chaos.tornado > 0) {
                const dx = FIELD.cx - b.x;
                const dy = FIELD.cy - b.y;
                const d = Math.hypot(dx, dy);
                if (d < 240 && d > 6) {
                    const f = (1 - d / 240) * 580;
                    b.vx += ((dx / d) * f * 0.42 - (dy / d) * f * 1.15) * dt;
                    b.vy += ((dy / d) * f * 0.42 + (dx / d) * f * 1.15) * dt;
                }
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            // Turf rolling friction
            const friction = ice ? 0.9965 : 0.986;
            b.vx *= Math.pow(friction, dt * 60);
            b.vy *= Math.pow(friction, dt * 60);

            const speed = Math.hypot(b.vx, b.vy);
            if (speed > 860) {
                const s = 860 / speed;
                b.vx *= s;
                b.vy *= s;
            }
            if (speed < 280) {
                b.isSuper = false;
            }
            b.rot += (speed * dt) / Math.max(1, b.r);

            // Ball trail history
            b.trails.push({ x: b.x, y: b.y, r: b.r, isSuper: b.isSuper, color: b.superColor, alpha: 0.85 });
            if (b.trails.length > (b.isSuper ? 16 : 9)) b.trails.shift();
            for (const tr of b.trails) tr.alpha *= 0.88;

            // Player-to-ball collision & smart kicking
            for (const p of this.players) {
                const dx = b.x - p.x;
                const dy = b.y - p.y;
                const dist = Math.hypot(dx, dy);
                const minD = b.r + p.r;
                if (dist < minD && dist > 0.01) {
                    const nx = dx / dist;
                    const ny = dy / dist;
                    b.x = p.x + nx * (minD + 0.8);
                    b.y = p.y + ny * (minD + 0.8);

                    const wasFastOppShot = b.lastTouch && b.lastTouch.side !== p.side && speed > 360;
                    const oppGoalX = p.side === 'A' ? FIELD.right : FIELD.left;
                    const isSuperReady = p.role === 'striker' && ((p.side === 'A' && this.superA >= 100) || (p.side === 'B' && this.superB >= 100));

                    if (p.kickCd <= 0) {
                        p.kickCd = 0.14;
                        // Aim intelligently toward opponent goal corners!
                        const aimTargetY = FIELD.cy + (Math.random() - 0.5) * (this.goalHeight * 0.78);
                        const goalAng = Math.atan2(aimTargetY - b.y, oppGoalX - b.x);
                        const contactAng = Math.atan2(ny, nx);

                        // Blend contact normal with aimed shot vector
                        const aimWeight = p.role === 'keeper' ? 0.55 : 0.78;
                        let shotVx = Math.cos(goalAng) * aimWeight + Math.cos(contactAng) * (1 - aimWeight);
                        let shotVy = Math.sin(goalAng) * aimWeight + Math.sin(contactAng) * (1 - aimWeight);
                        const norm = Math.max(0.01, Math.hypot(shotVx, shotVy));
                        shotVx /= norm;
                        shotVy /= norm;

                        let kickPower = p.role === 'keeper' ? 465 : (470 + Math.random() * 115) * (0.94 + p.skill * 0.1);
                        if (p.dashTime > 0) kickPower *= 1.18;

                        // Heroic keeper save detection!
                        if (p.role === 'keeper' && wasFastOppShot) {
                            this.savesCount++;
                            if (p.side === 'A') this.superA = Math.min(100, this.superA + 22);
                            else this.superB = Math.min(100, this.superB + 22);
                            this._emit('save', { x: b.x, y: b.y, player: p, team: p.team });
                            this._emit('commentary', {
                                text: `🧤 HEROIC SAVE by ${p.name} (${p.team.code})!`,
                                epic: false
                            });
                        }

                        // Unleash SUPER SHOT when striker gauge is 100%!
                        if (isSuperReady) {
                            if (p.side === 'A') this.superA = 0;
                            else this.superB = 0;
                            kickPower = 770;
                            b.isSuper = true;
                            b.superColor = p.team.accent || '#fde047';
                            b.spin = (Math.random() - 0.5) * 16;
                            this.hitstop = 0.045;
                            this._emit('supershot', { x: b.x, y: b.y, player: p, team: p.team });
                            this._emit('commentary', {
                                text: `⚡ ${p.name} UNLEASHES A SUPER SHOT!`,
                                epic: true
                            });
                        } else {
                            b.isSuper = false;
                            b.spin = (Math.random() - 0.5) * 8;
                            this._emit('kick', { x: b.x, y: b.y, power: kickPower / 520 });
                        }

                        b.vx = shotVx * kickPower + p.vx * 0.22;
                        b.vy = shotVy * kickPower + p.vy * 0.22;
                        b.lastTouch = p;
                        this.lastTouchTeam = p.side;

                        if (p.side === 'A') {
                            this.shotsA++;
                            this.superA = Math.min(100, this.superA + 14);
                        } else {
                            this.shotsB++;
                            this.superB = Math.min(100, this.superB + 14);
                        }
                    }
                }
            }

            // Top & bottom touchline bounces
            if (b.y - b.r < FIELD.top) {
                b.y = FIELD.top + b.r;
                b.vy = Math.abs(b.vy) * 0.86;
                this._emit('kick', { x: b.x, y: b.y, power: 0.35 });
            }
            if (b.y + b.r > FIELD.bottom) {
                b.y = FIELD.bottom - b.r;
                b.vy = -Math.abs(b.vy) * 0.86;
                this._emit('kick', { x: b.x, y: b.y, power: 0.35 });
            }

            // Goalpost circular collisions (4 posts!)
            const posts = [
                { x: FIELD.left, y: goalTop },
                { x: FIELD.left, y: goalBot },
                { x: FIELD.right, y: goalTop },
                { x: FIELD.right, y: goalBot }
            ];
            for (const post of posts) {
                const dx = b.x - post.x;
                const dy = b.y - post.y;
                const dist = Math.hypot(dx, dy);
                const minD = b.r + 7;
                if (dist < minD && dist > 0.01) {
                    const nx = dx / dist;
                    const ny = dy / dist;
                    b.x = post.x + nx * minD;
                    b.y = post.y + ny * minD;
                    const dot = b.vx * nx + b.vy * ny;
                    if (dot < 0) {
                        b.vx -= 1.85 * dot * nx;
                        b.vy -= 1.85 * dot * ny;
                        this._emit('post', { x: post.x, y: post.y });
                    }
                }
            }

            // Left / Right walls vs Goal Mouths!
            const inGoalMouthY = b.y > goalTop + 4 && b.y < goalBot - 4;

            if (b.x - b.r < FIELD.left) {
                if (inGoalMouthY) {
                    if (b.x < FIELD.left - 8) {
                        // GOAL FOR TEAM B!
                        this.netRippleL = 1.0;
                        this.netImpactYL = b.y;
                        this._scoreGoal('B', b);
                        return true;
                    }
                } else {
                    b.x = FIELD.left + b.r;
                    b.vx = Math.abs(b.vx) * 0.84;
                    // Gentle anti-corner nudge toward play
                    if (b.y < FIELD.top + 60) b.vy += 65;
                    if (b.y > FIELD.bottom - 60) b.vy -= 65;
                }
            }

            if (b.x + b.r > FIELD.right) {
                if (inGoalMouthY) {
                    if (b.x > FIELD.right + 8) {
                        // GOAL FOR TEAM A!
                        this.netRippleR = 1.0;
                        this.netImpactYR = b.y;
                        this._scoreGoal('A', b);
                        return true;
                    }
                } else {
                    b.x = FIELD.right - b.r;
                    b.vx = -Math.abs(b.vx) * 0.84;
                    if (b.y < FIELD.top + 60) b.vy += 65;
                    if (b.y > FIELD.bottom - 60) b.vy -= 65;
                }
            }
        }

        // Anti-stall detector on main ball
        const main = this.balls[0];
        if (main && Math.hypot(main.vx, main.vy) < 35) {
            this.stallTimer += dt;
            if (this.stallTimer > 1.3) {
                this.stallTimer = 0;
                const ang = Math.atan2(FIELD.cy - main.y, FIELD.cx - main.x) + (Math.random() - 0.5) * 0.8;
                main.vx += Math.cos(ang) * 260;
                main.vy += Math.sin(ang) * 260;
            }
        } else {
            this.stallTimer = 0;
        }

        return false;
    }

    _scoreGoal(scoringSide, ball) {
        if (scoringSide === 'A') this.scoreA++;
        else this.scoreB++;

        const team = scoringSide === 'A' ? this.teamA : this.teamB;
        const striker = team.striker;
        const isSuper = !!ball.isSuper;
        const isGolden = !!this.chaos.goldengoal;

        this.lastScorer = striker;
        this.lastGoalSide = scoringSide;
        this.goalBannerText = isGolden
            ? `⚡ GOLDEN GOAL! ${team.name.toUpperCase()} WINS!`
            : isSuper
                ? `🔥 SUPER GOAL! ${striker.name} (${team.code})`
                : `⚽ GOAL! ${striker.name} (${team.code})`;

        this.phase = 'goal';
        this.phaseTimer = isGolden ? 1.55 : 1.3;

        // Reset losing team's super bar boost so matches stay nail-bitingly close!
        if (scoringSide === 'A') this.superB = Math.min(100, this.superB + 35);
        else this.superA = Math.min(100, this.superA + 35);

        if (this.cb.onGoal) {
            this.cb.onGoal({
                side: scoringSide,
                team,
                scorer: striker,
                x: ball.x,
                y: ball.y,
                isSuper,
                isGolden,
                scoreA: this.scoreA,
                scoreB: this.scoreB
            });
        }
    }

    _handleFullTime() {
        this._emit('whistle', { kind: 'fulltime' });
        if (this.scoreA !== this.scoreB) {
            this._finishMatch(this.scoreA > this.scoreB ? 'A' : 'B', false);
        } else {
            this.startPenaltyShootout(false);
        }
    }

    // ==================== PENALTY SHOOTOUT ENGINE ====================
    startPenaltyShootout(instantMode = false) {
        this.phase = 'penalty';
        this.chaos.multiball = 0;
        this.chaos.tornado = 0;
        this.chaos.giantgoals = 0;
        this.chaos.goldengoal = false;
        this.balls = [this._createBall(FIELD.cx + 150, FIELD.cy, false)];
        this.balls[0].vx = 0;
        this.balls[0].vy = 0;

        this.pen = {
            turn: 'A', // 'A' or 'B' shooting
            round: 1,
            maxRounds: 3, // Best of 3 + sudden death for thrilling broadcast pace!
            resultsA: [], // Array of true (goal) | false (miss/save)
            resultsB: [],
            scoreA: 0,
            scoreB: 0,
            subPhase: 'intro', // 'intro' | 'aiming' | 'flight' | 'result'
            timer: instantMode ? 0.65 : 1.05,
            aimY: FIELD.cy,
            aimDir: 1,
            aimSpeed: 280,
            targetY: FIELD.cy,
            keeperY: FIELD.cy,
            keeperTargetY: FIELD.cy,
            keeperDiveX: FIELD.right - 26,
            shooterX: FIELD.cx + 75,
            shooterY: FIELD.cy,
            ballX: FIELD.cx + 140,
            ballY: FIELD.cy,
            ballVx: 0,
            ballVy: 0,
            ballSpin: 0,
            ballTrail: [],
            lastOutcome: '',
            lastWasGoal: false,
            hype: false
        };

        this._emit('pen_start', { instantMode });
        this._emit('commentary', {
            text: instantMode
                ? `🎯 PENALTY CUP! ${this.teamA.code} vs ${this.teamB.code} — STEP UP TO THE SPOT!`
                : `😱 TIED ${this.scoreA}-${this.scoreB}! PENALTY SHOOTOUT TIME!`,
            epic: true
        });
    }

    _setupNextPenaltyKick() {
        const pen = this.pen;
        const goalHalf = FIELD.goalNormalH * 0.5;
        pen.subPhase = 'aiming';
        pen.timer = 0.85;
        pen.aimY = FIELD.cy + (Math.random() - 0.5) * 60;
        pen.aimDir = Math.random() < 0.5 ? 1 : -1;
        pen.aimSpeed = 290 + Math.random() * 110;
        pen.keeperY = FIELD.cy;
        pen.keeperDiveX = FIELD.right - 22;
        pen.shooterX = FIELD.cx + 68;
        pen.shooterY = FIELD.cy + (Math.random() - 0.5) * 16;
        pen.ballX = FIELD.cx + 148;
        pen.ballY = FIELD.cy;
        pen.ballVx = 0;
        pen.ballVy = 0;
        pen.ballTrail = [];
        pen.lastOutcome = '';
        pen.goalTop = FIELD.cy - goalHalf;
        pen.goalBot = FIELD.cy + goalHalf;

        this._emit('pen_beat', {});
    }

    _stepPenalty(dt) {
        const pen = this.pen;
        if (!pen) return;

        const goalHalf = FIELD.goalNormalH * 0.5;
        const goalTop = FIELD.cy - goalHalf;
        const goalBot = FIELD.cy + goalHalf;

        if (pen.subPhase === 'intro') {
            pen.timer -= dt;
            if (pen.timer <= 0) {
                this._setupNextPenaltyKick();
            }
            return;
        }

        if (pen.subPhase === 'aiming') {
            pen.timer -= dt;
            // Oscillate target reticle inside goal mouth
            pen.aimY += pen.aimDir * pen.aimSpeed * dt;
            if (pen.aimY < goalTop + 16) { pen.aimY = goalTop + 16; pen.aimDir = 1; }
            if (pen.aimY > goalBot - 16) { pen.aimY = goalBot - 16; pen.aimDir = -1; }

            // Striker run-up toward spot
            const runProg = 1 - Math.max(0, pen.timer / 0.85);
            pen.shooterX = (FIELD.cx + 68) + runProg * 66;
            pen.shooterY = FIELD.cy + Math.sin(runProg * Math.PI) * 10;

            if (pen.timer <= 0) {
                // Shoot!
                const shootingTeam = pen.turn === 'A' ? this.teamA : this.teamB;
                const defendingTeam = pen.turn === 'A' ? this.teamB : this.teamA;

                // Determine target & keeper dive based on ratings + exciting drama
                const shootBias = (shootingTeam.rating - defendingTeam.rating) * 0.004;
                const willScore = Math.random() < Math.max(0.56, Math.min(0.84, 0.72 + shootBias));

                const corners = [goalTop + 20, FIELD.cy, goalBot - 20];
                const chosenCorner = corners[Math.floor(Math.random() * corners.length)];
                pen.targetY = chosenCorner + (Math.random() - 0.5) * 18;

                if (willScore) {
                    // Keeper dives opposite or slightly too late
                    const wrongCorner = pen.targetY < FIELD.cy ? goalBot - 22 : goalTop + 22;
                    pen.keeperTargetY = Math.random() < 0.72 ? wrongCorner : (pen.targetY + (pen.targetY < FIELD.cy ? 46 : -46));
                } else {
                    // Keeper reads it cleanly!
                    pen.keeperTargetY = pen.targetY;
                }

                pen.expectedGoal = willScore;
                const dx = (FIELD.right + 12) - pen.ballX;
                const dy = pen.targetY - pen.ballY;
                const dist = Math.hypot(dx, dy);
                const shotSpeed = 680;
                pen.ballVx = (dx / dist) * shotSpeed;
                pen.ballVy = (dy / dist) * shotSpeed;
                pen.ballSpin = (pen.targetY < FIELD.cy ? -1 : 1) * 5;
                pen.subPhase = 'flight';
                pen.timer = 0.7;

                this._emit('supershot', { x: pen.ballX, y: pen.ballY, team: shootingTeam, player: shootingTeam.striker });
            }
            return;
        }

        if (pen.subPhase === 'flight') {
            pen.ballX += pen.ballVx * dt;
            pen.ballY += pen.ballVy * dt;
            pen.ballTrail.push({ x: pen.ballX, y: pen.ballY, alpha: 0.9 });
            if (pen.ballTrail.length > 14) pen.ballTrail.shift();
            for (const tr of pen.ballTrail) tr.alpha *= 0.88;

            // Keeper dives rapidly toward keeperTargetY
            pen.keeperY += (pen.keeperTargetY - pen.keeperY) * Math.min(1, dt * 10);

            // Check goal line crossing
            if (pen.ballX >= FIELD.right - 16) {
                const shootingTeam = pen.turn === 'A' ? this.teamA : this.teamB;
                const defendingTeam = pen.turn === 'A' ? this.teamB : this.teamA;

                if (!pen.expectedGoal) {
                    // SAVED!
                    pen.ballVx = -240;
                    pen.ballVy = (Math.random() - 0.5) * 220;
                    pen.lastWasGoal = false;
                    pen.lastOutcome = `🧤 SAVED BY ${defendingTeam.keeper.name}!`;
                    if (pen.turn === 'A') pen.resultsA.push(false);
                    else pen.resultsB.push(false);
                    this.savesCount++;
                    this._emit('pen_save', { x: pen.ballX, y: pen.ballY, team: defendingTeam });
                    this._emit('commentary', {
                        text: `🧤 PENALTY SAVED! ${defendingTeam.keeper.name} (${defendingTeam.code}) DENIES ${shootingTeam.striker.name}!`,
                        epic: true
                    });
                } else {
                    // SCORED!
                    this.netRippleR = 1.0;
                    this.netImpactYR = pen.ballY;
                    pen.lastWasGoal = true;
                    pen.lastOutcome = `⚽ TOP BINS! ${shootingTeam.striker.name} SCORES!`;
                    if (pen.turn === 'A') {
                        pen.resultsA.push(true);
                        pen.scoreA++;
                    } else {
                        pen.resultsB.push(true);
                        pen.scoreB++;
                    }
                    this._emit('pen_goal', { x: pen.ballX, y: pen.ballY, team: shootingTeam });
                    this._emit('commentary', {
                        text: `⚽ PENALTY GOAL! ${shootingTeam.striker.name} (${shootingTeam.code}) — [${pen.scoreA}-${pen.scoreB}]`,
                        epic: false
                    });
                }

                pen.subPhase = 'result';
                pen.timer = 0.95;
            }
            return;
        }

        if (pen.subPhase === 'result') {
            pen.timer -= dt;
            pen.ballX += pen.ballVx * dt * 0.25;
            pen.ballY += pen.ballVy * dt * 0.25;
            pen.ballVx *= 0.88;
            pen.ballVy *= 0.88;

            if (pen.timer <= 0) {
                // Check if shootout is mathematically decided!
                const kicksA = pen.resultsA.length;
                const kicksB = pen.resultsB.length;

                if (kicksA <= pen.maxRounds && kicksB <= pen.maxRounds) {
                    const remA = pen.maxRounds - kicksA;
                    const remB = pen.maxRounds - kicksB;
                    if (pen.scoreA > pen.scoreB + remB) {
                        this._finishMatch('A', true);
                        return;
                    }
                    if (pen.scoreB > pen.scoreA + remA) {
                        this._finishMatch('B', true);
                        return;
                    }
                } else if (kicksA === kicksB && pen.scoreA !== pen.scoreB) {
                    // Sudden death winner!
                    this._finishMatch(pen.scoreA > pen.scoreB ? 'A' : 'B', true);
                    return;
                }

                // Switch kicker
                if (pen.turn === 'A') {
                    pen.turn = 'B';
                } else {
                    pen.turn = 'A';
                    pen.round++;
                }
                this._setupNextPenaltyKick();
            }
        }
    }

    _finishMatch(winnerSide, wentToPenalties) {
        this.phase = 'finished';
        const winner = winnerSide === 'A' ? this.teamA : this.teamB;
        const loser = winnerSide === 'A' ? this.teamB : this.teamA;
        const penA = this.pen ? this.pen.scoreA : 0;
        const penB = this.pen ? this.pen.scoreB : 0;

        if (this.cb.onMatchEnd) {
            this.cb.onMatchEnd({
                winnerSide,
                winner,
                loser,
                scoreA: this.scoreA,
                scoreB: this.scoreB,
                penA,
                penB,
                wentToPenalties
            });
        }
    }

    getBroadcastMinute() {
        if (this.phase === 'penalty') return 'PEN';
        if (this.chaos.goldengoal) return 'GG';
        const progress = Math.max(0, Math.min(1, 1 - this.timeLeft / this.matchDuration));
        const min = Math.floor(progress * 90);
        return this.extraTimeAdded ? `${90 + Math.max(1, Math.round((this.timeLeft / 15) * 15))}'` : `${String(min).padStart(2, '0')}'`;
    }

    _emit(type, payload) {
        if (this.cb.onEvent) this.cb.onEvent(type, payload);
    }
}
