// Neon Ball Blitz — 4 Switchable Arcade Themes & 10 Synergistic Roguelike Perks

const THEMES = {
    cyber: {
        id: 'cyber',
        name: 'Cyber Synth',
        icon: '⚡',
        tagline: 'Multiball Brick-Breaker Overdrive!',
        bgTop: '#07081a',
        bgBottom: '#170a2e',
        gridColor: 'rgba(56, 189, 248, 0.08)',
        borderGlow: '#00f5d4',
        accent: '#f72585',
        ballCore: '#ffffff',
        ballGlow: '#00f5d4',
        trailColor: '#00f5d4',
        brickPalette: [
            '#00f5d4', '#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fb7185', '#f97316', '#facc15'
        ],
        bossColor1: '#f43f5e',
        bossColor2: '#7c3aed'
    },
    lava: {
        id: 'lava',
        name: 'Lava Core',
        icon: '🌋',
        tagline: 'Molten Multiball Mayhem!',
        bgTop: '#160608',
        bgBottom: '#2d0c09',
        gridColor: 'rgba(251, 146, 60, 0.09)',
        borderGlow: '#f97316',
        accent: '#facc15',
        ballCore: '#fef9c3',
        ballGlow: '#fb923c',
        trailColor: '#f97316',
        brickPalette: [
            '#fde047', '#facc15', '#fb923c', '#f97316', '#ef4444', '#dc2626', '#be123c', '#a855f7'
        ],
        bossColor1: '#facc15',
        bossColor2: '#b91c1c'
    },
    cosmic: {
        id: 'cosmic',
        name: 'Cosmic Nova',
        icon: '🌌',
        tagline: 'Shatter Galactic Fortresses!',
        bgTop: '#040615',
        bgBottom: '#0c1638',
        gridColor: 'rgba(168, 85, 247, 0.09)',
        borderGlow: '#a855f7',
        accent: '#38bdf8',
        ballCore: '#f0f9ff',
        ballGlow: '#a855f7',
        trailColor: '#38bdf8',
        brickPalette: [
            '#2dd4bf', '#38bdf8', '#60a5fa', '#818cf8', '#a855f7', '#d946ef', '#ec4899', '#fde047'
        ],
        bossColor1: '#38bdf8',
        bossColor2: '#9333ea'
    },
    stadium: {
        id: 'stadium',
        name: 'Stadium Pro',
        icon: '⚽',
        tagline: 'Power-Shot Football Brick Blitz!',
        bgTop: '#04160e',
        bgBottom: '#0b2b1d',
        gridColor: 'rgba(34, 197, 94, 0.1)',
        borderGlow: '#22c55e',
        accent: '#facc15',
        ballCore: '#ffffff',
        ballGlow: '#4ade80',
        trailColor: '#facc15',
        soccerBall: true,
        brickPalette: [
            '#4ade80', '#22c55e', '#10b981', '#38bdf8', '#facc15', '#fb923c', '#f43f5e', '#c084fc'
        ],
        bossColor1: '#facc15',
        bossColor2: '#15803d'
    }
};

const THEME_ORDER = ['cyber', 'lava', 'cosmic', 'stadium'];

// Synergistic Roguelike Perks offered after Bosses & Milestone Waves!
const PERK_CATALOG = [
    {
        id: 'extra_balls',
        icon: '⚪',
        name: 'Swarm Surge',
        badge: 'MULTIBALL',
        desc: 'Permanently gain +5 extra balls in every single volley!',
        color: '#00f5d4',
        apply(g) { g.ballCount += 5; }
    },
    {
        id: 'fireball',
        icon: '🔥',
        name: 'Fireball Splash',
        badge: 'SPLASH DMG',
        desc: 'Balls erupt on impact, dealing fiery splash damage to neighboring bricks!',
        color: '#f97316',
        apply(g) { g.perks.fireball = (g.perks.fireball || 0) + 1; }
    },
    {
        id: 'lightning',
        icon: '⚡',
        name: 'Chain Lightning',
        badge: 'ARC ZAP',
        desc: 'Hits have +22% chance to arc electric bolts across 2 nearby bricks!',
        color: '#38bdf8',
        apply(g) { g.perks.lightning = (g.perks.lightning || 0) + 1; }
    },
    {
        id: 'crit',
        icon: '💥',
        name: 'Hyper Crits',
        badge: '3X DAMAGE',
        desc: 'Gain +20% Crit Chance for explosive 3X damage hits + mini shockwaves!',
        color: '#f43f5e',
        apply(g) { g.perks.crit = (g.perks.crit || 0) + 1; }
    },
    {
        id: 'pierce',
        icon: '👻',
        name: 'Ghost Overkill',
        badge: 'PIERCE',
        desc: 'When a ball shatters a brick, it blasts straight through without bouncing!',
        color: '#c084fc',
        apply(g) { g.perks.pierce = (g.perks.pierce || 0) + 1; }
    },
    {
        id: 'power_dmg',
        icon: '💪',
        name: 'Heavy Titanium',
        badge: '+1 BASE DMG',
        desc: 'Every single ball permanently deals +1 extra base damage per bounce!',
        color: '#facc15',
        apply(g) { g.perks.baseDamage = (g.perks.baseDamage || 1) + 1; }
    },
    {
        id: 'bumpers',
        icon: '🛡️',
        name: 'Plasma Bumpers',
        badge: 'PINBALL',
        desc: 'Activates bouncy glowing shields on the lower side walls to save stray balls!',
        color: '#22c55e',
        apply(g) { g.perks.bumpers = (g.perks.bumpers || 0) + 1; }
    },
    {
        id: 'splitter_luck',
        icon: '🔀',
        name: 'Prism Chaos',
        badge: 'SPLITTERS',
        desc: 'Spawns extra Splitter Prisms & Bombs on future waves + gain +2 Balls!',
        color: '#ec4899',
        apply(g) {
            g.perks.specialLuck = (g.perks.specialLuck || 0) + 1;
            g.ballCount += 2;
        }
    },
    {
        id: 'overclock',
        icon: '🚀',
        name: 'Hyper Overclock',
        badge: 'SPEED + AIM',
        desc: '+18% ball speed, longer double-bounce aim laser, and +3 extra balls!',
        color: '#60a5fa',
        apply(g) {
            g.perks.speedLevel = (g.perks.speedLevel || 0) + 1;
            g.ballCount += 3;
        }
    },
    {
        id: 'supply_drop',
        icon: '🎁',
        name: 'Tactical Refill',
        badge: 'POWER-UPS',
        desc: 'Instantly refill +1 to ALL 3 Power-Ups (Nuke, 2X Volley, Plasma) + +3 Balls!',
        color: '#fde047',
        apply(g) {
            g.powers.nuke = Math.min(5, g.powers.nuke + 1);
            g.powers.doubleVolley = Math.min(5, g.powers.doubleVolley + 1);
            g.powers.plasma = Math.min(5, g.powers.plasma + 1);
            g.ballCount += 3;
        }
    }
];
