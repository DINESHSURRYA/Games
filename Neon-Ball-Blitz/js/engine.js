// Neon Ball Blitz — Sub-Stepped 2D Multiball Brick-Breaker Physics & Wave Engine

let ARENA_W = 440;
const ARENA_H = 620;
let COLS = 7;
const ROWS = 9;
const BOARD_PAD_X = 12;
const BOARD_TOP = 36;
let CELL_W = (ARENA_W - BOARD_PAD_X * 2) / COLS;
const CELL_H = 54;
const DANGER_LINE_Y = BOARD_TOP + 8 * CELL_H; // Row 8 crosses this -> Breach!
const LAUNCH_Y = 588;
const BALL_R = 6.5;

function setBlitzArenaWidth(width) {
    ARENA_W = Math.max(440, Math.round(width || 440));
    COLS = ARENA_W <= 460 ? 7 : Math.max(7, Math.round((ARENA_W - BOARD_PAD_X * 2) / 60));
    CELL_W = (ARENA_W - BOARD_PAD_X * 2) / COLS;
}

class BlitzEngine {
    constructor() {
        this.bricks = [];
        this.nodes = [];
        this.balls = [];
        this.nextId = 1;
        this.slideOffset = 0; // animated descent interpolation in pixels
    }

    reset() {
        this.bricks = [];
        this.nodes = [];
        this.balls = [];
        this.nextId = 1;
        this.slideOffset = 0;
    }

    cellRect(col, row, spanC = 1, spanR = 1) {
        const pad = 3.5;
        return {
            x: BOARD_PAD_X + col * CELL_W + pad,
            y: BOARD_TOP + row * CELL_H + pad - this.slideOffset,
            w: CELL_W * spanC - pad * 2,
            h: CELL_H * spanR - pad * 2
        };
    }

    cellCenter(col, row) {
        return {
            x: BOARD_PAD_X + (col + 0.5) * CELL_W,
            y: BOARD_TOP + (row + 0.5) * CELL_H - this.slideOffset
        };
    }

    syncPositions() {
        for (const b of this.bricks) {
            const rc = this.cellRect(b.col, b.row, b.spanC, b.spanR);
            b.x = rc.x;
            b.y = rc.y;
            b.w = rc.w;
            b.h = rc.h;
        }
        for (const n of this.nodes) {
            const c = this.cellCenter(n.col, n.row);
            n.x = c.x;
            n.y = c.y;
        }
    }

    spawnWave(wave, mode, perks = {}, forceTreasureBoss = false) {
        const occupied = new Set();
        const isBossWave = forceTreasureBoss ||
            (mode === 'bossrush' ? wave % 2 === 0 : (wave > 0 && wave % 5 === 0));

        // Base HP scales smoothly with wave & mode
        const modeScale = mode === 'swarm' ? 2.4 : (mode === 'bossrush' ? 1.35 : 1.0);
        const baseHp = Math.max(2, Math.round((wave * 1.45 + Math.pow(wave, 1.18) * 0.65) * modeScale));

        // 1. Spawn 2x2 Armored Boss Brick if Boss Wave!
        if (isBossWave) {
            // Choose a 2-column slot with minimal overlap on rows 0-1, absorbing any overlapped tile cleanly
            let bestCol = 2;
            let bestOverlap = Infinity;
            for (let c = 1; c <= COLS - 3; c++) {
                const overlapCount = this.bricks.filter(
                    (b) => b.row <= 1 && b.row + b.spanR > 0 && b.col < c + 2 && b.col + b.spanC > c
                ).length;
                if (overlapCount < bestOverlap || (overlapCount === bestOverlap && Math.random() < 0.4)) {
                    bestOverlap = overlapCount;
                    bestCol = c;
                }
            }
            const bossCol = bestCol;
            let absorbedHp = 0;
            this.bricks = this.bricks.filter((b) => {
                const overlaps = b.row <= 1 && b.row + b.spanR > 0 && b.col < bossCol + 2 && b.col + b.spanC > bossCol;
                if (overlaps) absorbedHp += b.hp;
                return !overlaps;
            });
            this.nodes = this.nodes.filter(
                (n) => !(n.row <= 1 && n.col >= bossCol && n.col < bossCol + 2)
            );

            const bossHp = Math.round(baseHp * (forceTreasureBoss ? 4.5 : 5.2)) + absorbedHp;
            this.bricks.push({
                id: this.nextId++,
                kind: 'boss',
                col: bossCol,
                row: 0,
                spanC: 2,
                spanR: 2,
                hp: bossHp,
                maxHp: bossHp,
                hitFlash: 0,
                isTreasureBoss: Boolean(forceTreasureBoss),
                x: 0, y: 0, w: 0, h: 0
            });
            occupied.add(`${bossCol},0`);
            occupied.add(`${bossCol + 1},0`);
            occupied.add(`${bossCol},1`);
            occupied.add(`${bossCol + 1},1`);
        }

        // 2. Guaranteed +1 Ball Pickup Node in Row 0 (keeps the snowball rolling!)
        const freeRow0 = [];
        for (let c = 0; c < COLS; c++) {
            if (!occupied.has(`${c},0`)) freeRow0.push(c);
        }
        if (freeRow0.length > 0 && !forceTreasureBoss) {
            const ballCol = freeRow0.splice(Math.floor(Math.random() * freeRow0.length), 1)[0];
            occupied.add(`${ballCol},0`);
            this.nodes.push({
                id: this.nextId++,
                kind: 'plusball',
                col: ballCol,
                row: 0,
                r: 13,
                pulse: Math.random() * Math.PI * 2,
                usedThisTurn: false,
                x: 0, y: 0
            });
        }

        // 3. Special Node (Laser H/V or Splitter Prism) chance
        const specialChance = 0.34 + (perks.specialLuck || 0) * 0.14;
        if (freeRow0.length > 1 && Math.random() < specialChance && !forceTreasureBoss) {
            const specCol = freeRow0.splice(Math.floor(Math.random() * freeRow0.length), 1)[0];
            occupied.add(`${specCol},0`);
            const roll = Math.random();
            const kind = roll < 0.38 ? 'splitter' : (roll < 0.7 ? 'laser_h' : 'laser_v');
            this.nodes.push({
                id: this.nextId++,
                kind,
                col: specCol,
                row: 0,
                r: 14,
                pulse: Math.random() * Math.PI * 2,
                usedThisTurn: false,
                x: 0, y: 0
            });
        }

        // 4. Populate Bricks (Rectangles, 45° Triangles, and Explosive Bomb Bricks)
        if (!forceTreasureBoss) {
            const targetBricks = Math.min(freeRow0.length, Math.max(2, 3 + Math.floor(Math.random() * 3)));
            for (let i = 0; i < targetBricks && freeRow0.length > 0; i++) {
                const c = freeRow0.splice(Math.floor(Math.random() * freeRow0.length), 1)[0];
                occupied.add(`${c},0`);

                const bombChance = 0.09 + (perks.specialLuck || 0) * 0.05;
                const triChance = wave >= 2 ? 0.22 : 0;
                let kind = 'rect';
                const r = Math.random();
                if (r < bombChance) {
                    kind = 'bomb';
                } else if (r < bombChance + triChance) {
                    const tris = ['tri_tl', 'tri_tr', 'tri_bl', 'tri_br'];
                    kind = tris[Math.floor(Math.random() * tris.length)];
                }

                const variance = 0.8 + Math.random() * 0.45;
                const isHeavy = Math.random() < 0.18 && wave >= 3 && kind === 'rect';
                const hp = Math.max(1, Math.round(baseHp * variance * (isHeavy ? 1.85 : 1.0)));

                this.bricks.push({
                    id: this.nextId++,
                    kind,
                    col: c,
                    row: 0,
                    spanC: 1,
                    spanR: 1,
                    hp,
                    maxHp: hp,
                    hitFlash: 0,
                    isTreasureBoss: false,
                    x: 0, y: 0, w: 0, h: 0
                });
            }
        }

        this.syncPositions();
    }

    advanceRows(rowsToShift = 1) {
        // Remove triggered special nodes from previous turn
        this.nodes = this.nodes.filter((n) => !n.usedThisTurn);

        for (const b of this.bricks) {
            b.row += rowsToShift;
        }
        for (const n of this.nodes) {
            n.row += rowsToShift;
        }
        // Remove nodes that fell past the danger line
        this.nodes = this.nodes.filter((n) => n.row < 8);
        this.slideOffset = CELL_H * rowsToShift;
        this.syncPositions();
    }

    hasBreached() {
        return this.bricks.some((b) => b.row + b.spanR > 8);
    }

    hasDangerRow() {
        return this.bricks.some((b) => b.row + b.spanR >= 8);
    }

    spawnBall(x, y, angle, speed, opts = {}) {
        const ball = {
            id: this.nextId++,
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: BALL_R,
            speed,
            isClone: Boolean(opts.isClone),
            returning: false,
            returnTargetX: x,
            trail: [{ x, y }],
            wallBouncesSinceHit: 0,
            bumperUsed: false,
            nodeCooldowns: new Map(),
            dmgMult: opts.dmgMult || 1
        };
        this.balls.push(ball);
        return ball;
    }

    // =========================================================================
    // SUB-STEPPED CONTINUOUS PHYSICS STEP (ZERO TUNNELING!)
    // =========================================================================
    stepBalls(dt, perks, callbacks) {
        const maxStepDist = 4.5;
        const leftWall = BOARD_PAD_X;
        const rightWall = ARENA_W - BOARD_PAD_X;
        const topWall = BOARD_TOP;

        // Decay hit flashes & pulse animations
        for (const b of this.bricks) {
            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 6.5);
        }
        for (const n of this.nodes) {
            n.pulse += dt * 4.2;
        }

        const deadBalls = new Set();

        for (const ball of this.balls) {
            // Smooth glide animation for returned balls gathering at next launch point
            if (ball.returning) {
                const dx = ball.returnTargetX - ball.x;
                if (Math.abs(dx) < 16) {
                    ball.x = ball.returnTargetX;
                    deadBalls.add(ball.id);
                } else {
                    ball.x += Math.sign(dx) * Math.min(Math.abs(dx), 960 * dt);
                }
                ball.y = LAUNCH_Y;
                continue;
            }

            // Decay per-node retrigger cooldowns
            for (const [nid, rem] of ball.nodeCooldowns.entries()) {
                if (rem - dt <= 0) ball.nodeCooldowns.delete(nid);
                else ball.nodeCooldowns.set(nid, rem - dt);
            }

            const totalDist = Math.hypot(ball.vx, ball.vy) * dt;
            const steps = Math.max(1, Math.ceil(totalDist / maxStepDist));
            const subDt = dt / steps;

            for (let s = 0; s < steps; s++) {
                ball.x += ball.vx * subDt;
                ball.y += ball.vy * subDt;

                // 1. Arena Walls
                if (ball.x - ball.r < leftWall) {
                    ball.x = leftWall + ball.r;
                    ball.vx = Math.abs(ball.vx);
                    this.guardShallowAngle(ball);
                } else if (ball.x + ball.r > rightWall) {
                    ball.x = rightWall - ball.r;
                    ball.vx = -Math.abs(ball.vx);
                    this.guardShallowAngle(ball);
                }

                if (ball.y - ball.r < topWall) {
                    ball.y = topWall + ball.r;
                    ball.vy = Math.abs(ball.vy);
                }

                // 2. Optional Plasma Side Bumpers Perk (saves stray balls near bottom walls!)
                if (perks.bumpers > 0 && !ball.bumperUsed && ball.vy > 0 && ball.y > DANGER_LINE_Y + 12 && ball.y < LAUNCH_Y - 18) {
                    if (ball.x < leftWall + 30) {
                        ball.bumperUsed = true;
                        ball.vx = Math.abs(ball.vx) * 0.9 + 180;
                        ball.vy = -Math.abs(ball.vy);
                        this.normalizeSpeed(ball);
                        if (callbacks.onBumper) callbacks.onBumper(ball.x, ball.y);
                    } else if (ball.x > rightWall - 30) {
                        ball.bumperUsed = true;
                        ball.vx = -(Math.abs(ball.vx) * 0.9 + 180);
                        ball.vy = -Math.abs(ball.vy);
                        this.normalizeSpeed(ball);
                        if (callbacks.onBumper) callbacks.onBumper(ball.x, ball.y);
                    }
                }

                // 3. Floor Landing
                if (ball.y >= LAUNCH_Y && ball.vy > 0) {
                    ball.y = LAUNCH_Y;
                    if (ball.isClone) {
                        deadBalls.add(ball.id);
                    } else if (callbacks.onFloorHit) {
                        callbacks.onFloorHit(ball);
                    }
                    break;
                }

                // 4. Interactive Pass-Through Nodes (+Ball, Laser H/V, Splitter)
                for (let ni = this.nodes.length - 1; ni >= 0; ni--) {
                    const n = this.nodes[ni];
                    const dx = ball.x - n.x;
                    const dy = ball.y - n.y;
                    const hitR = ball.r + n.r;
                    if (dx * dx + dy * dy <= hitR * hitR) {
                        if (n.kind === 'plusball') {
                            this.nodes.splice(ni, 1);
                            if (callbacks.onPickupBall) callbacks.onPickupBall(n);
                        } else if (!ball.nodeCooldowns.has(n.id)) {
                            ball.nodeCooldowns.set(n.id, 0.24);
                            n.usedThisTurn = true;
                            if (callbacks.onTriggerNode) callbacks.onTriggerNode(n, ball);
                        }
                    }
                }

                // 5. Brick Collisions (Rect / Boss / Bomb / 45° Triangles)
                let collidedBrick = null;
                let hitNorm = null;

                for (let bi = 0; bi < this.bricks.length; bi++) {
                    const b = this.bricks[bi];
                    if (b.hp <= 0) continue;
                    const hit = b.kind.startsWith('tri_')
                        ? this.collideCircleTriangle(ball, b)
                        : this.collideCircleRect(ball, b);
                    if (hit) {
                        collidedBrick = b;
                        hitNorm = hit;
                        break;
                    }
                }

                if (collidedBrick && hitNorm) {
                    ball.wallBouncesSinceHit = 0;
                    const destroyed = callbacks.onBrickHit
                        ? callbacks.onBrickHit(collidedBrick, ball, hitNorm)
                        : false;

                    // Ghost Overkill Pierce perk: if brick shattered, blast straight through!
                    const pierced = destroyed && perks.pierce > 0;
                    if (!pierced) {
                        ball.x += hitNorm.nx * hitNorm.pen;
                        ball.y += hitNorm.ny * hitNorm.pen;

                        const dot = ball.vx * hitNorm.nx + ball.vy * hitNorm.ny;
                        if (dot < 0) {
                            ball.vx -= 2 * dot * hitNorm.nx;
                            ball.vy -= 2 * dot * hitNorm.ny;
                            this.normalizeSpeed(ball);
                        }
                    }
                }
            }

            // Record luminous comet trail
            ball.trail.push({ x: ball.x, y: ball.y });
            if (ball.trail.length > 9) ball.trail.shift();
        }

        if (deadBalls.size > 0) {
            this.balls = this.balls.filter((b) => !deadBalls.has(b.id));
        }

        // Prune shattered bricks
        this.bricks = this.bricks.filter((b) => b.hp > 0);
    }

    guardShallowAngle(ball) {
        ball.wallBouncesSinceHit++;
        const minVy = ball.wallBouncesSinceHit >= 5 ? 165 : 92;
        if (Math.abs(ball.vy) < minVy) {
            const sign = ball.wallBouncesSinceHit >= 5 ? 1 : (ball.vy >= 0 ? 1 : -1);
            ball.vy = sign * minVy;
            this.normalizeSpeed(ball);
        }
    }

    normalizeSpeed(ball) {
        const mag = Math.hypot(ball.vx, ball.vy);
        if (mag > 0.001) {
            ball.vx = (ball.vx / mag) * ball.speed;
            ball.vy = (ball.vy / mag) * ball.speed;
        }
    }

    collideCircleRect(ball, b) {
        const closestX = Math.max(b.x, Math.min(ball.x, b.x + b.w));
        const closestY = Math.max(b.y, Math.min(ball.y, b.y + b.h));
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;
        const d2 = dx * dx + dy * dy;
        if (d2 >= ball.r * ball.r) return null;

        const d = Math.sqrt(d2);
        if (d > 0.0001) {
            return { nx: dx / d, ny: dy / d, pen: ball.r - d };
        }
        // Center fell inside rect — push out along shallowest axis
        const penL = ball.x - b.x;
        const penR = b.x + b.w - ball.x;
        const penT = ball.y - b.y;
        const penB = b.y + b.h - ball.y;
        const m = Math.min(penL, penR, penT, penB);
        if (m === penL) return { nx: -1, ny: 0, pen: ball.r + penL };
        if (m === penR) return { nx: 1, ny: 0, pen: ball.r + penR };
        if (m === penT) return { nx: 0, ny: -1, pen: ball.r + penT };
        return { nx: 0, ny: 1, pen: ball.r + penB };
    }

    getTriangleVertices(b) {
        const x1 = b.x, y1 = b.y, x2 = b.x + b.w, y2 = b.y + b.h;
        switch (b.kind) {
            case 'tri_tl': return [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x1, y: y2 }];
            case 'tri_tr': return [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }];
            case 'tri_bl': return [{ x: x1, y: y1 }, { x: x1, y: y2 }, { x: x2, y: y2 }];
            default:       return [{ x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }]; // tri_br
        }
    }

    collideCircleTriangle(ball, b) {
        // Quick AABB reject
        if (ball.x + ball.r < b.x || ball.x - ball.r > b.x + b.w ||
            ball.y + ball.r < b.y || ball.y - ball.r > b.y + b.h) {
            return null;
        }
        const verts = this.getTriangleVertices(b);
        let bestDistSq = Infinity;
        let bestCx = 0;
        let bestCy = 0;

        for (let i = 0; i < 3; i++) {
            const p1 = verts[i];
            const p2 = verts[(i + 1) % 3];
            const ex = p2.x - p1.x;
            const ey = p2.y - p1.y;
            const lenSq = ex * ex + ey * ey;
            const t = lenSq > 0 ? Math.max(0, Math.min(1, ((ball.x - p1.x) * ex + (ball.y - p1.y) * ey) / lenSq)) : 0;
            const cx = p1.x + t * ex;
            const cy = p1.y + t * ey;
            const dx = ball.x - cx;
            const dy = ball.y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestDistSq) {
                bestDistSq = d2;
                bestCx = cx;
                bestCy = cy;
            }
        }

        if (bestDistSq >= ball.r * ball.r) return null;
        const d = Math.sqrt(bestDistSq);
        if (d > 0.0001) {
            return { nx: (ball.x - bestCx) / d, ny: (ball.y - bestCy) / d, pen: ball.r - d };
        }
        return { nx: 0, ny: 1, pen: ball.r };
    }

    // Crisp Raycast Aim Bounce Predictor (1 or 2 predicted bounces!)
    predictAim(startX, startY, angle, maxBounces = 1) {
        const pts = [{ x: startX, y: startY }];
        let x = startX;
        let y = startY;
        let dx = Math.cos(angle);
        let dy = Math.sin(angle);
        let bounces = 0;
        const step = 4;
        const maxSteps = 230;
        const leftWall = BOARD_PAD_X + BALL_R;
        const rightWall = ARENA_W - BOARD_PAD_X - BALL_R;
        const topWall = BOARD_TOP + BALL_R;

        for (let i = 0; i < maxSteps; i++) {
            x += dx * step;
            y += dy * step;

            let hit = false;
            if (x <= leftWall) {
                x = leftWall; dx = Math.abs(dx); hit = true;
            } else if (x >= rightWall) {
                x = rightWall; dx = -Math.abs(dx); hit = true;
            } else if (y <= topWall) {
                y = topWall; dy = Math.abs(dy); hit = true;
            } else {
                const probe = { x, y, r: BALL_R };
                for (const b of this.bricks) {
                    if (b.hp <= 0) continue;
                    const res = b.kind.startsWith('tri_')
                        ? this.collideCircleTriangle(probe, b)
                        : this.collideCircleRect(probe, b);
                    if (res) {
                        const dot = dx * res.nx + dy * res.ny;
                        if (dot < 0) {
                            dx -= 2 * dot * res.nx;
                            dy -= 2 * dot * res.ny;
                        }
                        hit = true;
                        break;
                    }
                }
            }

            if (hit) {
                pts.push({ x, y });
                bounces++;
                if (bounces > maxBounces) break;
            }

            if (bounces >= maxBounces && i > 40 && pts.length >= 2) {
                // Short graceful tail after final bounce
                const last = pts[pts.length - 1];
                if (Math.hypot(x - last.x, y - last.y) > 90) {
                    pts.push({ x, y });
                    break;
                }
            }
        }

        if (pts.length === 1) pts.push({ x, y });
        return pts;
    }
}
