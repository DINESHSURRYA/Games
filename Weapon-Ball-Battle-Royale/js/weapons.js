// Weapon Ball Battle Royale — Weapons, Scaling Perks, Procedural Weapon & Flag Renderers, & Themes

const WEAPON_ORDER = ['sword', 'spear', 'scythe', 'hammer', 'cannon', 'shield'];

const WEAPONS = {
    sword: {
        id: 'sword',
        name: 'Katana',
        emoji: '⚔️',
        shortName: 'Katana',
        tagline: '+2 DMG every hit',
        perkDesc: 'Razor Arc • +2 DMG per hit',
        color: '#38bdf8',
        colorDark: '#0284c7',
        glow: '#7dd3fc',
        bladeColor: '#e2e8f0',
        hp: 105,
        damage: 8,
        speed: 225,
        spinSpeed: 4.3,
        reach: 46,
        bladeWidth: 11,
        knockback: 230,
        hitCooldown: 0.24,
        hitScaleDmg: 2,
        scaleLabel: (f) => `DMG ${Math.round(f.damage)}`
    },
    spear: {
        id: 'spear',
        name: 'Lance',
        emoji: '🔱',
        shortName: 'Lance',
        tagline: '+15% Speed per hit',
        perkDesc: 'Long Reach • +15% SPD/hit',
        color: '#facc15',
        colorDark: '#ca8a04',
        glow: '#fef08a',
        bladeColor: '#fde68a',
        hp: 96,
        damage: 9,
        speed: 245,
        spinSpeed: 3.7,
        reach: 64,
        bladeWidth: 10,
        knockback: 260,
        hitCooldown: 0.27,
        hitScaleSpeed: 0.15,
        scaleLabel: (f) => `SPD ${Math.round((f.speedBoost || 1) * 100)}%`
    },
    scythe: {
        id: 'scythe',
        name: 'Reaper',
        emoji: '🌙',
        shortName: 'Reaper',
        tagline: 'Dual-Edge + Bleed',
        perkDesc: 'Dual Blade • Stacking Bleed',
        color: '#c084fc',
        colorDark: '#7e22ce',
        glow: '#e9d5ff',
        bladeColor: '#f3e8ff',
        hp: 100,
        damage: 7,
        speed: 230,
        spinSpeed: 5.0,
        reach: 48,
        bladeWidth: 13,
        knockback: 195,
        hitCooldown: 0.22,
        dualBlade: true,
        bleedDps: 4.5,
        bleedDuration: 3.0,
        scaleLabel: (f) => `BLEED x${f.perkStacks || 0}`
    },
    hammer: {
        id: 'hammer',
        name: 'Titan Maul',
        emoji: '🔨',
        shortName: 'Maul',
        tagline: 'Mega Knockback + Stun',
        perkDesc: 'Crushing Blow • Stuns 0.65s',
        color: '#fb923c',
        colorDark: '#c2410c',
        glow: '#fed7aa',
        bladeColor: '#94a3b8',
        hp: 122,
        damage: 14,
        speed: 195,
        spinSpeed: 3.1,
        reach: 45,
        bladeWidth: 18,
        knockback: 460,
        hitCooldown: 0.34,
        stunDuration: 0.65,
        scaleLabel: (f) => `STUNS ${f.perkStacks || 0}`
    },
    cannon: {
        id: 'cannon',
        name: 'Plasma Cannon',
        emoji: '🔫',
        shortName: 'Cannon',
        tagline: 'Fires Energy Bolts!',
        perkDesc: 'Auto-Fire Plasma Projectiles',
        color: '#f43f5e',
        colorDark: '#be123c',
        glow: '#fda4af',
        bladeColor: '#475569',
        hp: 94,
        damage: 7,
        projectileDamage: 8,
        speed: 220,
        spinSpeed: 2.8,
        reach: 34,
        bladeWidth: 14,
        knockback: 185,
        hitCooldown: 0.3,
        fireInterval: 0.92,
        projectileSpeed: 420,
        scaleLabel: (f) => `SHOTS ${f.perkStacks || 0}`
    },
    shield: {
        id: 'shield',
        name: 'Aegis Spikes',
        emoji: '🛡️',
        shortName: 'Aegis',
        tagline: 'Reflects & Grows Larger!',
        perkDesc: 'Blocks Front • Reflects & Grows',
        color: '#22c55e',
        colorDark: '#15803d',
        glow: '#86efac',
        bladeColor: '#bbf7d0',
        hp: 132,
        damage: 7,
        speed: 205,
        spinSpeed: 3.6,
        reach: 36,
        bladeWidth: 20,
        knockback: 310,
        hitCooldown: 0.28,
        reflectRatio: 0.55,
        growPerBlock: 1.8,
        scaleLabel: (f) => `SIZE +${Math.round((f.growthBonus || 0))}`
    }
};

// 16 Country Flag Fighters for Battle Royale
const COUNTRIES = [
    { code: 'USA', name: 'USA', color: '#3b82f6' },
    { code: 'JPN', name: 'Japan', color: '#ef4444' },
    { code: 'BRA', name: 'Brazil', color: '#22c55e' },
    { code: 'GER', name: 'Germany', color: '#facc15' },
    { code: 'IND', name: 'India', color: '#f97316' },
    { code: 'FRA', name: 'France', color: '#2563eb' },
    { code: 'GBR', name: 'UK', color: '#dc2626' },
    { code: 'KOR', name: 'S. Korea', color: '#60a5fa' },
    { code: 'CAN', name: 'Canada', color: '#ef4444' },
    { code: 'ITA', name: 'Italy', color: '#16a34a' },
    { code: 'ESP', name: 'Spain', color: '#eab308' },
    { code: 'MEX', name: 'Mexico', color: '#15803d' },
    { code: 'AUS', name: 'Australia', color: '#1d4ed8' },
    { code: 'TUR', name: 'Turkey', color: '#dc2626' },
    { code: 'ARG', name: 'Argentina', color: '#38bdf8' },
    { code: 'SWE', name: 'Sweden', color: '#eab308' }
];

// 4 Visual Arena Themes
const THEME_ORDER = ['neon', 'colosseum', 'volcano', 'cyber'];

const THEMES = {
    neon: {
        id: 'neon',
        name: 'Neon Arena',
        shortName: 'Neon',
        icon: '⚡',
        tagline: 'Hyper-Glow Synthwave Weapon Pit!',
        bgTop: '#07081c',
        bgBottom: '#170a36',
        floorTop: '#0b0e26',
        floorBottom: '#160d33',
        gridColor: 'rgba(56, 189, 248, 0.11)',
        ringColor: '#00f5d4',
        dangerFill: 'rgba(244, 63, 94, 0.22)',
        dangerStroke: '#f43f5e',
        accent: '#00f5d4',
        glow: '#f72585',
        ambientParticle: '#38bdf8'
    },
    colosseum: {
        id: 'colosseum',
        name: 'Colosseum',
        shortName: 'Colosseum',
        icon: '🏛️',
        tagline: 'Imperial Golden Gladiator Arena!',
        bgTop: '#1b1107',
        bgBottom: '#331d0b',
        floorTop: '#2a1b0e',
        floorBottom: '#1a1007',
        gridColor: 'rgba(250, 204, 21, 0.11)',
        ringColor: '#facc15',
        dangerFill: 'rgba(220, 38, 38, 0.24)',
        dangerStroke: '#ef4444',
        accent: '#facc15',
        glow: '#f97316',
        ambientParticle: '#fde047'
    },
    volcano: {
        id: 'volcano',
        name: 'Volcano Pit',
        shortName: 'Volcano',
        icon: '🌋',
        tagline: 'Molten Magma Forge Showdown!',
        bgTop: '#1b0707',
        bgBottom: '#3b0c0c',
        floorTop: '#240b09',
        floorBottom: '#140505',
        gridColor: 'rgba(251, 146, 60, 0.12)',
        ringColor: '#fb923c',
        dangerFill: 'rgba(239, 68, 68, 0.3)',
        dangerStroke: '#f97316',
        accent: '#fb923c',
        glow: '#ef4444',
        ambientParticle: '#fb923c'
    },
    cyber: {
        id: 'cyber',
        name: 'Cyber Grid',
        shortName: 'Cyber',
        icon: '💠',
        tagline: 'Matrix Circuit Overdrive Arena!',
        bgTop: '#031317',
        bgBottom: '#07242c',
        floorTop: '#051a20',
        floorBottom: '#030f14',
        gridColor: 'rgba(34, 197, 94, 0.12)',
        ringColor: '#22c55e',
        dangerFill: 'rgba(244, 63, 94, 0.24)',
        dangerStroke: '#ec4899',
        accent: '#22c55e',
        glow: '#06b6d4',
        ambientParticle: '#4ade80'
    }
};

/**
 * Draws a crisp vector country flag clipped inside a circle of radius `r` centered at (0, 0).
 */
function drawFlag(ctx, code, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    const w = r * 2;
    const h = r * 2;
    const x0 = -r;
    const y0 = -r;

    switch (code) {
        case 'USA': {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#dc2626';
            const stripes = 9;
            for (let i = 0; i < stripes; i += 2) {
                ctx.fillRect(x0, y0 + (i * h) / stripes, w, h / stripes + 0.5);
            }
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(x0, y0, w * 0.52, h * 0.54);
            ctx.fillStyle = '#ffffff';
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    ctx.beginPath();
                    ctx.arc(x0 + w * (0.12 + col * 0.14), y0 + h * (0.14 + row * 0.14), r * 0.055, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            break;
        }
        case 'JPN': {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'BRA': {
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.68);
            ctx.lineTo(r * 0.82, 0);
            ctx.lineTo(0, r * 0.68);
            ctx.lineTo(-r * 0.82, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#1d4ed8';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.5, r * 0.09);
            ctx.beginPath();
            ctx.arc(0, r * 0.25, r * 0.4, -Math.PI * 0.78, -Math.PI * 0.22);
            ctx.stroke();
            break;
        }
        case 'GER': {
            ctx.fillStyle = '#111827';
            ctx.fillRect(x0, y0, w, h / 3);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0, y0 + h / 3, w, h / 3);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(x0, y0 + (2 * h) / 3, w, h / 3 + 1);
            break;
        }
        case 'IND': {
            ctx.fillStyle = '#f97316';
            ctx.fillRect(x0, y0, w, h / 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x0, y0 + h / 3, w, h / 3);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(x0, y0 + (2 * h) / 3, w, h / 3 + 1);
            ctx.strokeStyle = '#1d4ed8';
            ctx.lineWidth = Math.max(1.4, r * 0.08);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.stroke();
            break;
        }
        case 'FRA': {
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(x0, y0, w / 3, h);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x0 + w / 3, y0, w / 3, h);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0 + (2 * w) / 3, y0, w / 3 + 1, h);
            break;
        }
        case 'GBR': {
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(x0, y0, w, h);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = r * 0.36;
            ctx.beginPath();
            ctx.moveTo(-r, -r); ctx.lineTo(r, r);
            ctx.moveTo(r, -r); ctx.lineTo(-r, r);
            ctx.stroke();
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = r * 0.14;
            ctx.beginPath();
            ctx.moveTo(-r, -r); ctx.lineTo(r, r);
            ctx.moveTo(r, -r); ctx.lineTo(-r, r);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r * 0.26, y0, r * 0.52, h);
            ctx.fillRect(x0, -r * 0.26, w, r * 0.52);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(-r * 0.15, y0, r * 0.3, h);
            ctx.fillRect(x0, -r * 0.15, w, r * 0.3);
            break;
        }
        case 'KOR': {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.42, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#2563eb';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.42, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(-r * 0.21, 0, r * 0.21, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#2563eb';
            ctx.beginPath();
            ctx.arc(r * 0.21, 0, r * 0.21, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'CAN': {
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0, y0, w * 0.28, h);
            ctx.fillRect(x0 + w * 0.72, y0, w * 0.28 + 1, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x0 + w * 0.28, y0, w * 0.44, h);
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.38);
            ctx.lineTo(r * 0.14, -r * 0.1);
            ctx.lineTo(r * 0.34, -r * 0.12);
            ctx.lineTo(r * 0.18, r * 0.12);
            ctx.lineTo(r * 0.24, r * 0.26);
            ctx.lineTo(0, r * 0.16);
            ctx.lineTo(-r * 0.24, r * 0.26);
            ctx.lineTo(-r * 0.18, r * 0.12);
            ctx.lineTo(-r * 0.34, -r * 0.12);
            ctx.lineTo(-r * 0.14, -r * 0.1);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'ITA': {
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(x0, y0, w / 3, h);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x0 + w / 3, y0, w / 3, h);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0 + (2 * w) / 3, y0, w / 3 + 1, h);
            break;
        }
        case 'ESP': {
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0, y0, w, h * 0.26);
            ctx.fillRect(x0, y0 + h * 0.74, w, h * 0.26 + 1);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(x0, y0 + h * 0.26, w, h * 0.48);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(-r * 0.35, -r * 0.18, r * 0.24, r * 0.34);
            break;
        }
        case 'MEX': {
            ctx.fillStyle = '#15803d';
            ctx.fillRect(x0, y0, w / 3, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x0 + w / 3, y0, w / 3, h);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0 + (2 * w) / 3, y0, w / 3 + 1, h);
            ctx.fillStyle = '#92400e';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'AUS': {
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0, y0, w * 0.5, h * 0.48);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x0 + w * 0.2, y0, w * 0.1, h * 0.48);
            ctx.fillRect(x0, y0 + h * 0.19, w * 0.5, h * 0.1);
            ctx.fillStyle = '#ffffff';
            const stars = [[0.42, -0.35], [0.55, 0.05], [0.25, 0.35], [-0.35, 0.38], [0.42, 0.42]];
            for (const [sx, sy] of stars) {
                ctx.beginPath();
                ctx.arc(sx * r, sy * r, r * 0.08, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
        }
        case 'TUR': {
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-r * 0.14, 0, r * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(-r * 0.03, 0, r * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(r * 0.3, 0, r * 0.12, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'ARG': {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x0, y0, w, h / 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x0, y0 + h / 3, w, h / 3);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x0, y0 + (2 * h) / 3, w, h / 3 + 1);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'SWE': {
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(x0, y0, w, h);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-r * 0.38, y0, r * 0.3, h);
            ctx.fillRect(x0, -r * 0.15, w, r * 0.3);
            break;
        }
        default: {
            ctx.fillStyle = '#6366f1';
            ctx.fillRect(x0, y0, w, h);
            break;
        }
    }

    ctx.restore();
}

/**
 * Draws a procedural Canvas weapon attached to an orb of radius `orbRadius`.
 * Assumes context is already translated to orb center and rotated to `weaponAngle`.
 */
function drawWeapon(ctx, weaponId, orbRadius, reach, options = {}) {
    const w = WEAPONS[weaponId] || WEAPONS.sword;
    const isBoss = Boolean(options.isBoss);
    const berserk = Boolean(options.berserk);
    const overclock = Boolean(options.overclock);
    const scale = options.scale || 1;

    ctx.save();
    if (scale !== 1) ctx.scale(scale, scale);

    const startX = orbRadius * 0.72;
    const tipX = orbRadius + reach;

    if (berserk || overclock || isBoss) {
        ctx.shadowColor = berserk ? '#f43f5e' : (isBoss ? '#facc15' : w.glow);
        ctx.shadowBlur = berserk ? 16 : 11;
    }

    switch (weaponId) {
        case 'sword': {
            // Hilt
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(startX - 5, -3.5, 11, 7);
            // Golden crossguard (tsuba)
            ctx.fillStyle = '#facc15';
            ctx.fillRect(startX + 4, -8.5, 4.5, 17);
            // Curved katana blade
            const bladeGrad = ctx.createLinearGradient(startX + 8, 0, tipX, 0);
            bladeGrad.addColorStop(0, '#cbd5e1');
            bladeGrad.addColorStop(0.65, '#f8fafc');
            bladeGrad.addColorStop(1, w.glow);
            ctx.fillStyle = bladeGrad;
            ctx.beginPath();
            ctx.moveTo(startX + 8, -4.5);
            ctx.quadraticCurveTo(startX + reach * 0.65, -5.8, tipX + 4, -1.5);
            ctx.lineTo(tipX - 2, 4.2);
            ctx.quadraticCurveTo(startX + reach * 0.6, 3.2, startX + 8, 3.8);
            ctx.closePath();
            ctx.fill();
            // Glowing edge highlight
            ctx.strokeStyle = berserk ? '#fda4af' : w.color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(startX + 9, -4);
            ctx.quadraticCurveTo(startX + reach * 0.65, -5.2, tipX + 3, -1.5);
            ctx.stroke();
            break;
        }
        case 'spear': {
            // Long golden shaft
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(startX - 4, 0);
            ctx.lineTo(tipX - 18, 0);
            ctx.stroke();

            // Wrap grip bands
            ctx.fillStyle = '#facc15';
            ctx.fillRect(startX + 6, -3.5, 5, 7);
            ctx.fillRect(tipX - 24, -4.5, 6, 9);

            // Long piercing lance head
            const tipGrad = ctx.createLinearGradient(tipX - 20, 0, tipX + 5, 0);
            tipGrad.addColorStop(0, '#facc15');
            tipGrad.addColorStop(0.5, '#fef9c3');
            tipGrad.addColorStop(1, '#ffffff');
            ctx.fillStyle = tipGrad;
            ctx.beginPath();
            ctx.moveTo(tipX - 20, -7.5);
            ctx.lineTo(tipX + 6, 0);
            ctx.lineTo(tipX - 20, 7.5);
            ctx.lineTo(tipX - 15, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#ca8a04';
            ctx.lineWidth = 1.3;
            ctx.stroke();
            break;
        }
        case 'scythe': {
            // Draw single or dual scythe edges (two opposite crescents)
            const drawSingleScythe = (dir) => {
                ctx.save();
                if (dir < 0) ctx.rotate(Math.PI);
                // Shaft
                ctx.strokeStyle = '#4c1d95';
                ctx.lineWidth = 4.8;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(startX - 3, 0);
                ctx.lineTo(tipX - 6, 0);
                ctx.stroke();

                // Crescent reaper blade
                const sGrad = ctx.createLinearGradient(tipX - 20, -24, tipX + 6, 18);
                sGrad.addColorStop(0, '#c084fc');
                sGrad.addColorStop(0.55, '#f5f3ff');
                sGrad.addColorStop(1, '#a855f7');
                ctx.fillStyle = sGrad;
                ctx.beginPath();
                ctx.moveTo(tipX - 8, -3);
                ctx.quadraticCurveTo(tipX + 10, -2, tipX + 2, 22);
                ctx.quadraticCurveTo(tipX - 6, 12, tipX - 15, 3);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = '#f0abfc';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.restore();
            };
            drawSingleScythe(1);
            drawSingleScythe(-1);
            break;
        }
        case 'hammer': {
            // Heavy steel handle
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(startX - 4, 0);
            ctx.lineTo(tipX - 12, 0);
            ctx.stroke();

            // Massive Titan Maul head
            const hx = tipX - 14;
            const headGrad = ctx.createLinearGradient(hx, -17, hx + 18, 17);
            headGrad.addColorStop(0, '#475569');
            headGrad.addColorStop(0.5, '#cbd5e1');
            headGrad.addColorStop(1, '#334155');
            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.roundRect(hx, -16, 19, 32, 4);
            ctx.fill();

            // Glowing magma core stripe on hammer
            ctx.fillStyle = '#fb923c';
            ctx.fillRect(hx + 6, -15, 6, 30);
            ctx.strokeStyle = '#fde68a';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(hx + 0.5, -15.5, 18, 31);
            break;
        }
        case 'cannon': {
            // Mounted heavy plasma barrel
            const bx = startX - 2;
            const len = Math.max(24, reach - 2);
            const cGrad = ctx.createLinearGradient(bx, -9, bx, 9);
            cGrad.addColorStop(0, '#334155');
            cGrad.addColorStop(0.5, '#94a3b8');
            cGrad.addColorStop(1, '#1e293b');
            ctx.fillStyle = cGrad;
            ctx.beginPath();
            ctx.roundRect(bx, -8.5, len, 17, 4);
            ctx.fill();

            // Energy coils
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(bx + 6, -6, 4.5, 12);
            ctx.fillRect(bx + 14, -6, 4.5, 12);

            // Glowing plasma muzzle
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.arc(bx + len, 0, 5.5, -Math.PI / 2, Math.PI / 2);
            ctx.fill();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(bx, -8.5, len, 17);
            break;
        }
        case 'shield': {
            // Curved spiked Aegis arc mounted in front of the orb
            const arcR = orbRadius + Math.max(10, reach * 0.42);
            const span = 0.92;
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, arcR, -span, span);
            ctx.stroke();

            ctx.strokeStyle = '#86efac';
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.arc(0, 0, arcR, -span + 0.08, span - 0.08);
            ctx.stroke();

            // 5 deadly spikes along the front arc
            ctx.fillStyle = '#f8fafc';
            for (let i = -2; i <= 2; i++) {
                const a = (i / 2) * (span * 0.85);
                const bx = Math.cos(a) * (arcR + 3);
                const by = Math.sin(a) * (arcR + 3);
                const tx = Math.cos(a) * (arcR + 13);
                const ty = Math.sin(a) * (arcR + 13);
                const px = -Math.sin(a) * 4;
                const py = Math.cos(a) * 4;
                ctx.beginPath();
                ctx.moveTo(bx + px, by + py);
                ctx.lineTo(tx, ty);
                ctx.lineTo(bx - px, by - py);
                ctx.closePath();
                ctx.fill();
            }
            break;
        }
    }

    ctx.restore();
}
