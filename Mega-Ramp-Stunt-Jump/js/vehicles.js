// Mega Ramp Stunt Jump — 6 Iconic Stunt Vehicles & 4 Sky Worlds + Canvas Vector Art

const VEHICLES = {
    supercar: {
        id: 'supercar',
        name: 'Apex GT',
        fullName: 'Apex GT Supercar',
        emoji: '🏎️',
        tag: 'AERO SPEED',
        desc: 'Blazing top speed & smooth aero glide',
        primary: '#ff2e4c',
        secondary: '#181825',
        accent: '#facc15',
        mass: 1.0,
        rampAccel: 1.15,
        topSpeed: 1.18,
        boostPower: 1.15,
        flipTorque: 1.2,
        aeroLift: 0.14,
        smashRadius: 1.0,
        bounce: 0.56,
        width: 82,
        height: 30,
        wheelRadius: 12,
        exhaustX: -42,
        exhaustY: -4
    },
    monster: {
        id: 'monster',
        name: 'Crusher X',
        fullName: 'Crusher Monster Truck',
        emoji: '🛻',
        tag: 'MEGA SMASH',
        desc: 'Giant tires, massive smash mass',
        primary: '#22c55e',
        secondary: '#111827',
        accent: '#a3e635',
        mass: 2.15,
        rampAccel: 1.02,
        topSpeed: 1.04,
        boostPower: 1.18,
        flipTorque: 1.05,
        aeroLift: 0.04,
        smashRadius: 1.48,
        bounce: 0.68,
        width: 88,
        height: 54,
        wheelRadius: 21,
        exhaustX: -44,
        exhaustY: -18
    },
    bus: {
        id: 'bus',
        name: 'Turbo Bus',
        fullName: 'Turbo School Bus',
        emoji: '🚌',
        tag: 'PIN CRUSHER',
        desc: 'Hilarious heavy bowling-pin destroyer!',
        primary: '#facc15',
        secondary: '#1e293b',
        accent: '#f97316',
        mass: 2.65,
        rampAccel: 0.96,
        topSpeed: 1.02,
        boostPower: 1.24,
        flipTorque: 0.85,
        aeroLift: 0.03,
        smashRadius: 1.65,
        bounce: 0.45,
        width: 118,
        height: 46,
        wheelRadius: 14,
        exhaustX: -62,
        exhaustY: -14
    },
    bike: {
        id: 'bike',
        name: 'Nitro Bike',
        fullName: 'Nitro Superbike',
        emoji: '🏍️',
        tag: 'TRIPLE FLIP',
        desc: 'Crazy mid-air triple & quad backflips!',
        primary: '#06b6d4',
        secondary: '#0f172a',
        accent: '#f472b6',
        mass: 0.65,
        rampAccel: 1.22,
        topSpeed: 1.14,
        boostPower: 1.2,
        flipTorque: 2.15,
        aeroLift: 0.1,
        smashRadius: 0.85,
        bounce: 0.58,
        width: 66,
        height: 36,
        wheelRadius: 12,
        exhaustX: -34,
        exhaustY: -6
    },
    f1: {
        id: 'f1',
        name: 'Hyper F1',
        fullName: 'Hyper F1 Racer',
        emoji: '🏁',
        tag: 'EXTREME ACCEL',
        desc: 'Extreme ramp acceleration & rocket speed',
        primary: '#ec4899',
        secondary: '#f8fafc',
        accent: '#fde047',
        mass: 0.9,
        rampAccel: 1.32,
        topSpeed: 1.26,
        boostPower: 1.22,
        flipTorque: 1.35,
        aeroLift: 0.16,
        smashRadius: 1.0,
        bounce: 0.5,
        width: 92,
        height: 26,
        wheelRadius: 12,
        exhaustX: -46,
        exhaustY: -6
    },
    tank: {
        id: 'tank',
        name: 'Cyber Tank',
        fullName: 'Cyber Tank',
        emoji: '🪖',
        tag: 'BLAST IMPACT',
        desc: 'Unstoppable armor & explosive shockwave!',
        primary: '#475569',
        secondary: '#0f172a',
        accent: '#00f5d4',
        mass: 3.3,
        rampAccel: 0.94,
        topSpeed: 1.0,
        boostPower: 1.3,
        flipTorque: 0.78,
        aeroLift: 0.02,
        smashRadius: 1.9,
        bounce: 0.36,
        width: 96,
        height: 44,
        wheelRadius: 13,
        exhaustX: -50,
        exhaustY: -12,
        explosiveLanding: true
    }
};

const VEHICLE_ORDER = ['supercar', 'monster', 'bus', 'bike', 'f1', 'tank'];

const WORLDS = {
    sunset: {
        id: 'sunset',
        name: 'Sunset',
        fullName: 'Los Santos Sunset',
        emoji: '🌅',
        tagline: 'Los Santos Sunset — Colossal Sky Ramp!',
        skyTop: '#160b30',
        skyMid: '#7c2459',
        skyHorizon: '#ff7a3d',
        sunColor: '#fde047',
        sunGlow: 'rgba(255, 138, 61, 0.55)',
        cloudColor: 'rgba(255, 198, 158, 0.32)',
        mountainFar: '#3d1545',
        mountainNear: '#220c31',
        cityColor: '#160824',
        windowColor: '#fde047',
        waterTop: '#0e7490',
        waterDeep: '#082f49',
        waterFoam: '#67e8f9',
        rampDeck: '#1f2937',
        rampEdge: '#fb923c',
        rampGlow: '#facc15',
        trussColor: '#475569',
        isLava: false,
        isIce: false,
        isNeon: false
    },
    neon: {
        id: 'neon',
        name: 'Neon Sky',
        fullName: 'Neon Skyway',
        emoji: '🌆',
        tagline: 'Neon Skyway — Synthwave Cyberpunk Stunts!',
        skyTop: '#040514',
        skyMid: '#180a44',
        skyHorizon: '#b5179e',
        sunColor: '#ff4d9e',
        sunGlow: 'rgba(247, 37, 133, 0.52)',
        cloudColor: 'rgba(76, 201, 240, 0.18)',
        mountainFar: '#1b0f47',
        mountainNear: '#10082c',
        cityColor: '#09061a',
        windowColor: '#00f5d4',
        waterTop: '#1e1b4b',
        waterDeep: '#090720',
        waterFoam: '#00f5d4',
        rampDeck: '#0f172a',
        rampEdge: '#00f5d4',
        rampGlow: '#f72585',
        trussColor: '#312e81',
        isLava: false,
        isIce: false,
        isNeon: true
    },
    volcano: {
        id: 'volcano',
        name: 'Volcano',
        fullName: 'Volcano Canyon',
        emoji: '🌋',
        tagline: 'Volcano Canyon — Leap Over Molten Lava!',
        skyTop: '#140507',
        skyMid: '#4c1111',
        skyHorizon: '#ea580c',
        sunColor: '#fb923c',
        sunGlow: 'rgba(239, 68, 68, 0.55)',
        cloudColor: 'rgba(120, 53, 15, 0.35)',
        mountainFar: '#3a0d0e',
        mountainNear: '#210708',
        cityColor: '#180506',
        windowColor: '#f97316',
        waterTop: '#dc2626',
        waterDeep: '#7f1d1d',
        waterFoam: '#fde047',
        rampDeck: '#27272a',
        rampEdge: '#f97316',
        rampGlow: '#ef4444',
        trussColor: '#52525b',
        isLava: true,
        isIce: false,
        isNeon: false
    },
    glacier: {
        id: 'glacier',
        name: 'Glacier',
        fullName: 'Alpine Glacier',
        emoji: '❄️',
        tagline: 'Alpine Glacier — Aurora Borealis Mega Jump!',
        skyTop: '#041428',
        skyMid: '#0d3659',
        skyHorizon: '#38bdf8',
        sunColor: '#e0f2fe',
        sunGlow: 'rgba(52, 211, 153, 0.45)',
        cloudColor: 'rgba(224, 242, 254, 0.34)',
        mountainFar: '#164e63',
        mountainNear: '#0e334a',
        cityColor: '#0a2538',
        windowColor: '#7dd3fc',
        waterTop: '#0284c7',
        waterDeep: '#082f49',
        waterFoam: '#e0f2fe',
        rampDeck: '#1e293b',
        rampEdge: '#38bdf8',
        rampGlow: '#34d399',
        trussColor: '#64748b',
        isLava: false,
        isIce: true,
        isNeon: false
    }
};

const WORLD_ORDER = ['sunset', 'neon', 'volcano', 'glacier'];

/**
 * Draw crisp Canvas side-profile artwork for each of the 6 stunt vehicles.
 * Local coordinates: origin (0, 0) is bottom-center of wheel contact line,
 * +X points right (forward), -Y points UP in Canvas coordinates.
 */
function drawVehicle(ctx, vehicleId, opts = {}) {
    const v = VEHICLES[vehicleId] || VEHICLES.supercar;
    const wheelAngle = opts.wheelAngle || 0;
    const boosting = Boolean(opts.boosting);
    const superBoost = Boolean(opts.superBoost);
    const scale = opts.scale || 1;
    const time = opts.time || 0;

    ctx.save();
    ctx.scale(scale, scale);

    // Exhaust Rocket Afterburner Flame Cone (drawn behind vehicle)
    if (boosting || superBoost) {
        const flameLen = (superBoost ? 86 : 54) + Math.sin(time * 55) * 14;
        const flameH = superBoost ? 19 : 13;
        const ex = v.exhaustX;
        const ey = v.exhaustY;

        ctx.save();
        ctx.translate(ex, ey);

        // Outer neon/orange plasma jet
        const grad = ctx.createLinearGradient(0, 0, -flameLen, 0);
        if (superBoost) {
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.25, '#38bdf8');
            grad.addColorStop(0.65, '#a855f7');
            grad.addColorStop(1, 'rgba(236, 72, 153, 0)');
        } else {
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.22, '#fde047');
            grad.addColorStop(0.6, '#f97316');
            grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(2, -flameH * 0.55);
        ctx.quadraticCurveTo(-flameLen * 0.55, -flameH * 0.85, -flameLen, 0);
        ctx.quadraticCurveTo(-flameLen * 0.55, flameH * 0.85, 2, flameH * 0.55);
        ctx.closePath();
        ctx.fill();

        // Inner white-hot shock diamond core
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.moveTo(0, -flameH * 0.25);
        ctx.lineTo(-flameLen * 0.48, 0);
        ctx.lineTo(0, flameH * 0.25);
        ctx.closePath();
        ctx.fill();

        // Shock rings for super afterburner
        if (superBoost) {
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
            ctx.lineWidth = 2;
            for (let i = 1; i <= 2; i++) {
                const rx = -18 * i - ((time * 180) % 18);
                ctx.beginPath();
                ctx.ellipse(rx, 0, 3, flameH * (0.45 - i * 0.1), 0, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // Helper to draw a spinning wheel with rim spokes
    const drawWheel = (wx, wy, r, rimColor = '#e2e8f0', knobby = false) => {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(wheelAngle);

        // Tire
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        if (knobby) {
            ctx.fillStyle = '#1e293b';
            for (let i = 0; i < 10; i++) {
                const a = (i / 10) * Math.PI * 2;
                ctx.save();
                ctx.rotate(a);
                ctx.fillRect(r - 3, -3, 5, 6);
                ctx.restore();
            }
        }

        // Tire sidewall ring
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
        ctx.stroke();

        // Alloy rim
        ctx.fillStyle = rimColor;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
        ctx.fill();

        // Spokes
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.5, r * 0.12);
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
            ctx.stroke();
        }

        // Center hub cap
        ctx.fillStyle = v.accent;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    };

    if (vehicleId === 'supercar') {
        // Underbody glow
        ctx.fillStyle = 'rgba(255, 46, 76, 0.25)';
        ctx.fillRect(-36, -6, 72, 4);

        // Rear GT Wing
        ctx.fillStyle = '#181825';
        ctx.fillRect(-40, -28, 4, 12);
        ctx.fillStyle = v.primary;
        ctx.beginPath();
        ctx.moveTo(-46, -30);
        ctx.lineTo(-30, -27);
        ctx.lineTo(-32, -23);
        ctx.lineTo(-45, -25);
        ctx.closePath();
        ctx.fill();

        // Main sleek wedge chassis
        const bodyGrad = ctx.createLinearGradient(0, -30, 0, -4);
        bodyGrad.addColorStop(0, '#ff5c74');
        bodyGrad.addColorStop(0.5, v.primary);
        bodyGrad.addColorStop(1, '#9f1239');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-40, -7);
        ctx.lineTo(-42, -18);
        ctx.lineTo(-24, -22);
        ctx.lineTo(-6, -30);
        ctx.lineTo(14, -29);
        ctx.lineTo(30, -18);
        ctx.lineTo(43, -13);
        ctx.lineTo(41, -6);
        ctx.closePath();
        ctx.fill();

        // Racing gold stripe
        ctx.fillStyle = v.accent;
        ctx.fillRect(-39, -14, 79, 2.5);

        // Tinted aerodynamic glass canopy
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-16, -21);
        ctx.lineTo(-3, -28);
        ctx.lineTo(12, -27);
        ctx.lineTo(24, -19);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.beginPath();
        ctx.moveTo(-4, -27);
        ctx.lineTo(9, -26);
        ctx.lineTo(19, -20);
        ctx.lineTo(2, -20);
        ctx.closePath();
        ctx.fill();

        // Headlight & tail light
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(36, -15, 6, 3.5);
        ctx.fillStyle = '#ff0040';
        ctx.fillRect(-42, -17, 4, 4);

        // Side air intake
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-14, -16);
        ctx.lineTo(-2, -16);
        ctx.lineTo(-6, -10);
        ctx.lineTo(-17, -10);
        ctx.closePath();
        ctx.fill();

        drawWheel(-24, -12, 12, '#facc15');
        drawWheel(24, -12, 12, '#facc15');
    } else if (vehicleId === 'monster') {
        // Chrome suspension struts & shocks
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-26, -21);
        ctx.lineTo(-14, -36);
        ctx.moveTo(26, -21);
        ctx.lineTo(14, -36);
        ctx.moveTo(-26, -21);
        ctx.lineTo(26, -21);
        ctx.stroke();

        // Neon shock springs
        ctx.strokeStyle = v.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-24, -24);
        ctx.lineTo(-24, -36);
        ctx.moveTo(24, -24);
        ctx.lineTo(24, -36);
        ctx.stroke();

        // Lifted pickup truck body
        const bodyGrad = ctx.createLinearGradient(0, -64, 0, -32);
        bodyGrad.addColorStop(0, '#4ade80');
        bodyGrad.addColorStop(0.55, '#16a34a');
        bodyGrad.addColorStop(1, '#14532d');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-44, -33);
        ctx.lineTo(-44, -48);
        ctx.lineTo(-16, -48);
        ctx.lineTo(-10, -62);
        ctx.lineTo(14, -62);
        ctx.lineTo(24, -49);
        ctx.lineTo(44, -47);
        ctx.lineTo(44, -33);
        ctx.closePath();
        ctx.fill();

        // Flame decal
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(42, -41);
        ctx.lineTo(20, -45);
        ctx.lineTo(25, -40);
        ctx.lineTo(8, -42);
        ctx.lineTo(16, -36);
        ctx.lineTo(42, -36);
        ctx.closePath();
        ctx.fill();

        // Roll bar & roof lights
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-28, -48);
        ctx.lineTo(-14, -61);
        ctx.stroke();

        // Cab window
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-8, -59);
        ctx.lineTo(12, -59);
        ctx.lineTo(20, -49);
        ctx.lineTo(-8, -49);
        ctx.closePath();
        ctx.fill();

        // Headlight & grille
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(40, -44, 5, 6);

        // Giant knobby monster tires
        drawWheel(-27, -21, 21, '#a3e635', true);
        drawWheel(27, -21, 21, '#a3e635', true);
    } else if (vehicleId === 'bus') {
        // Rear jet turbine strapped to school bus!
        ctx.fillStyle = '#475569';
        ctx.fillRect(-62, -22, 12, 16);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-65, -20, 4, 12);

        // Iconic yellow school bus chassis
        const busGrad = ctx.createLinearGradient(0, -52, 0, -10);
        busGrad.addColorStop(0, '#fde047');
        busGrad.addColorStop(0.65, '#eab308');
        busGrad.addColorStop(1, '#ca8a04');
        ctx.fillStyle = busGrad;
        ctx.beginPath();
        ctx.roundRect(-55, -50, 96, 39, [7, 7, 3, 3]);
        ctx.fill();

        // Front hood nose
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.roundRect(38, -32, 20, 21, [3, 6, 3, 3]);
        ctx.fill();

        // Black safety stripes
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-55, -24, 96, 4);
        ctx.fillRect(-55, -18, 96, 2);

        // Row of bus windows
        ctx.fillStyle = '#0f172a';
        for (let i = 0; i < 6; i++) {
            ctx.fillRect(-49 + i * 14, -45, 10, 14);
            ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
            ctx.fillRect(-48 + i * 14, -44, 4, 12);
            ctx.fillStyle = '#0f172a';
        }
        // Windshield
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(36, -46);
        ctx.lineTo(43, -46);
        ctx.lineTo(45, -32);
        ctx.lineTo(36, -32);
        ctx.closePath();
        ctx.fill();

        // Flashing roof beacon
        const blink = Math.sin(time * 16) > 0;
        ctx.fillStyle = blink ? '#ef4444' : '#f97316';
        ctx.fillRect(28, -54, 8, 4);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(54, -27, 4, 6);

        drawWheel(-34, -14, 14, '#e2e8f0');
        drawWheel(34, -14, 14, '#e2e8f0');
    } else if (vehicleId === 'bike') {
        // Rear swingarm & forks
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-22, -12);
        ctx.lineTo(-2, -20);
        ctx.moveTo(22, -12);
        ctx.lineTo(12, -31);
        ctx.stroke();

        // Superbike aerodynamic fairing
        const bikeGrad = ctx.createLinearGradient(0, -32, 0, -10);
        bikeGrad.addColorStop(0, '#22d3ee');
        bikeGrad.addColorStop(1, '#0284c7');
        ctx.fillStyle = bikeGrad;
        ctx.beginPath();
        ctx.moveTo(-26, -24);
        ctx.lineTo(-6, -22);
        ctx.lineTo(10, -32);
        ctx.lineTo(28, -24);
        ctx.lineTo(18, -14);
        ctx.lineTo(-8, -14);
        ctx.closePath();
        ctx.fill();

        // Accent neon pink stripe
        ctx.strokeStyle = v.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-22, -22);
        ctx.lineTo(23, -24);
        ctx.stroke();

        // Stunt rider tucked in aero position
        // Torso
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(-3, -34, 14, 7, -0.35, 0, Math.PI * 2);
        ctx.fill();
        // Rider stripe
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-12, -31);
        ctx.lineTo(6, -37);
        ctx.stroke();
        // Helmet
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(10, -40, 8, 0, Math.PI * 2);
        ctx.fill();
        // Visor
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(12, -40, 6, -0.5, 0.7);
        ctx.lineTo(11, -39);
        ctx.closePath();
        ctx.fill();

        drawWheel(-22, -12, 12, '#38bdf8');
        drawWheel(22, -12, 12, '#38bdf8');
    } else if (vehicleId === 'f1') {
        // Rear DRS Wing
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-45, -28, 6, 17);
        ctx.fillStyle = v.primary;
        ctx.fillRect(-48, -30, 14, 5);

        // Low-slung F1 monocoque & nosecone
        const f1Grad = ctx.createLinearGradient(-44, -22, 48, -8);
        f1Grad.addColorStop(0, '#be185d');
        f1Grad.addColorStop(0.5, '#ec4899');
        f1Grad.addColorStop(1, '#f8fafc');
        ctx.fillStyle = f1Grad;
        ctx.beginPath();
        ctx.moveTo(-42, -9);
        ctx.lineTo(-40, -18);
        ctx.lineTo(-14, -24);
        ctx.lineTo(4, -21);
        ctx.lineTo(46, -11);
        ctx.lineTo(46, -7);
        ctx.closePath();
        ctx.fill();

        // Front aero wing
        ctx.fillStyle = v.accent;
        ctx.fillRect(38, -11, 12, 4);

        // Driver helmet + Halo
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(-4, -23, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, -22);
        ctx.quadraticCurveTo(0, -30, 10, -20);
        ctx.stroke();

        // Speed livery accents
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-26, -15, 42, 3);

        drawWheel(-28, -12, 12.5, '#fde047');
        drawWheel(26, -12, 12, '#fde047');
    } else if (vehicleId === 'tank') {
        // Armored tracks housing
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-48, -22, 96, 22, 11);
        ctx.fill();
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Road wheels inside treads
        for (let i = -34; i <= 34; i += 17) {
            drawWheel(i, -11, 8.5, '#38bdf8');
        }

        // Sloped Cyber Armor Hull
        const hullGrad = ctx.createLinearGradient(0, -38, 0, -18);
        hullGrad.addColorStop(0, '#64748b');
        hullGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = hullGrad;
        ctx.beginPath();
        ctx.moveTo(-46, -20);
        ctx.lineTo(-38, -32);
        ctx.lineTo(36, -32);
        ctx.lineTo(48, -22);
        ctx.lineTo(44, -18);
        ctx.closePath();
        ctx.fill();

        // Turret + Plasma Cannon Barrel
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(-22, -32);
        ctx.lineTo(-14, -46);
        ctx.lineTo(16, -46);
        ctx.lineTo(24, -32);
        ctx.closePath();
        ctx.fill();

        // Long main cannon barrel
        ctx.fillStyle = '#94a3b8';
        ctx.save();
        ctx.translate(16, -40);
        ctx.rotate(-0.12);
        ctx.fillRect(0, -4, 42, 7);
        ctx.fillStyle = '#00f5d4';
        ctx.fillRect(36, -5, 8, 9);
        ctx.restore();

        // Glowing Cyber Energy Core
        ctx.fillStyle = '#00f5d4';
        ctx.fillRect(-10, -41, 18, 4);
        ctx.fillRect(-32, -27, 64, 3);
    }

    ctx.restore();
}
