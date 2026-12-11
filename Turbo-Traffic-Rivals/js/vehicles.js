// Turbo Traffic Rivals — Supercars, Superbikes & 4 Highway Worlds

const VEHICLES = {
    // SUPERCARS (Wide drift stability, Nitro Traffic Smash!)
    apex_gt: {
        id: 'apex_gt',
        type: 'car',
        name: 'Apex GT',
        tag: 'SUPERCAR',
        icon: '🏎️',
        primary: '#ef4444',
        secondary: '#991b1b',
        accent: '#fde047',
        glow: '#f43f5e',
        w: 46,
        h: 84,
        hitW: 38,
        hitH: 72,
        maxSpeed: 315,
        nitroMax: 410,
        handling: 490,
        nitroRate: 1.0,
        startShield: 0,
        perkDesc: 'Balanced Drift & Nitro Smash'
    },
    cyber_lambo: {
        id: 'cyber_lambo',
        type: 'car',
        name: 'Cyber Huracan',
        tag: 'HYPERCAR',
        icon: '🏎️',
        primary: '#06b6d4',
        secondary: '#1d4ed8',
        accent: '#00f5d4',
        glow: '#38bdf8',
        w: 46,
        h: 86,
        hitW: 36,
        hitH: 72,
        maxSpeed: 335,
        nitroMax: 445,
        handling: 555,
        nitroRate: 1.15,
        startShield: 0,
        perkDesc: 'Hyper-Snap Steering & Big Nitro'
    },
    titan_muscle: {
        id: 'titan_muscle',
        type: 'car',
        name: 'Titan V8',
        tag: 'ARMORED CAR',
        icon: '🚘',
        primary: '#f59e0b',
        secondary: '#78350f',
        accent: '#fef08a',
        glow: '#facc15',
        w: 50,
        h: 88,
        hitW: 40,
        hitH: 74,
        maxSpeed: 305,
        nitroMax: 405,
        handling: 455,
        nitroRate: 0.95,
        startShield: 1,
        perkDesc: 'Starts With +1 Armor Shield!'
    },

    // SUPERBIKES (Razor-thin hitbox for Lane Splitting + 2X Wheelie Multiplier!)
    ninja_r1: {
        id: 'ninja_r1',
        type: 'bike',
        name: 'Ninja ZX-10',
        tag: 'SUPERBIKE',
        icon: '🏍️',
        primary: '#22c55e',
        secondary: '#14532d',
        accent: '#bef264',
        glow: '#4ade80',
        w: 24,
        h: 68,
        hitW: 19,
        hitH: 54,
        maxSpeed: 330,
        nitroMax: 435,
        handling: 620,
        nitroRate: 1.12,
        startShield: 0,
        perkDesc: 'Razor Lane-Split & Instant Lean'
    },
    ducati_pulse: {
        id: 'ducati_pulse',
        type: 'bike',
        name: 'Ducati Pulse',
        tag: 'STUNT MOTO',
        icon: '🏍️',
        primary: '#f43f5e',
        secondary: '#881337',
        accent: '#ffffff',
        glow: '#fb7185',
        w: 24,
        h: 68,
        hitW: 19,
        hitH: 54,
        maxSpeed: 345,
        nitroMax: 455,
        handling: 600,
        nitroRate: 1.25,
        startShield: 0,
        perkDesc: '2.5X Wheelie Score & Fast Nitro'
    },
    phantom_tron: {
        id: 'phantom_tron',
        type: 'bike',
        name: 'Phantom Volt',
        tag: 'LIGHTCYCLE',
        icon: '⚡',
        primary: '#a855f7',
        secondary: '#3b0764',
        accent: '#00f5d4',
        glow: '#c084fc',
        w: 24,
        h: 70,
        hitW: 18,
        hitH: 54,
        maxSpeed: 350,
        nitroMax: 465,
        handling: 650,
        nitroRate: 1.2,
        startShield: 1,
        perkDesc: 'Neon Ribbon Trail + 1 Shield!'
    }
};

const CAR_IDS = ['apex_gt', 'cyber_lambo', 'titan_muscle'];
const BIKE_IDS = ['ninja_r1', 'ducati_pulse', 'phantom_tron'];

const WORLDS = {
    tokyo: {
        id: 'tokyo',
        name: 'Neon Tokyo',
        icon: '🌃',
        tagline: 'Midnight Neon Expressway!',
        shoulderBg: '#0b0e24',
        asphaltTop: '#14172b',
        asphaltBot: '#1d213a',
        railColor: '#00f5d4',
        laneDash: 'rgba(255, 255, 255, 0.42)',
        centerLine: '#facc15',
        accent: '#f72585',
        propKind: 'neonlamp',
        night: true
    },
    miami: {
        id: 'miami',
        name: 'Miami Sunset',
        icon: '🌅',
        tagline: 'Synthwave Coastal Rush!',
        shoulderBg: '#2c1138',
        asphaltTop: '#241838',
        asphaltBot: '#331d47',
        railColor: '#fb7185',
        laneDash: 'rgba(254, 240, 138, 0.45)',
        centerLine: '#f97316',
        accent: '#facc15',
        propKind: 'palm',
        night: true
    },
    canyon: {
        id: 'canyon',
        name: 'Red Canyon',
        icon: '🏜️',
        tagline: 'Desert Muscle & Moto Chase!',
        shoulderBg: '#4c1d13',
        asphaltTop: '#292524',
        asphaltBot: '#3a3330',
        railColor: '#f59e0b',
        laneDash: 'rgba(255, 255, 255, 0.5)',
        centerLine: '#fbbf24',
        accent: '#f97316',
        propKind: 'cactus',
        night: false
    },
    alpine: {
        id: 'alpine',
        name: 'Alpine Frost',
        icon: '❄️',
        tagline: 'Blizzard High-Speed Freeway!',
        shoulderBg: '#0c1f38',
        asphaltTop: '#16243b',
        asphaltBot: '#1e3250',
        railColor: '#38bdf8',
        laneDash: 'rgba(224, 242, 254, 0.5)',
        centerLine: '#60a5fa',
        accent: '#38bdf8',
        propKind: 'pine',
        night: true
    }
};

const WORLD_ORDER = ['tokyo', 'miami', 'canyon', 'alpine'];

const TRAFFIC_CATALOG = [
    { kind: 'sedan',  w: 44, h: 78, colors: ['#64748b', '#3b82f6', '#e2e8f0', '#10b981', '#8b5cf6'], speedBase: 115, weight: 38 },
    { kind: 'coupe',  w: 44, h: 76, colors: ['#ec4899', '#f97316', '#06b6d4', '#eab308'], speedBase: 145, weight: 25 },
    { kind: 'taxi',   w: 44, h: 78, colors: ['#facc15'], speedBase: 125, weight: 14 },
    { kind: 'van',    w: 48, h: 96, colors: ['#cbd5e1', '#38bdf8', '#f87171'], speedBase: 100, weight: 14 },
    { kind: 'truck',  w: 54, h: 138, colors: ['#94a3b8', '#ef4444', '#0284c7'], speedBase: 84, weight: 9 }
];
