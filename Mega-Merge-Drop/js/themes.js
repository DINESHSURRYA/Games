// Mega Merge Drop — Theme & Tier Definitions (4 Themes × 11 Evolution Tiers)

const TIER_RADII = [17, 23, 30, 38, 47, 57, 68, 80, 93, 108, 124];
const TIER_POINTS = [2, 6, 14, 28, 50, 88, 145, 230, 360, 560, 1000];

const THEMES = {
    fruits: {
        id: 'fruits',
        name: 'Juicy Fruits',
        icon: '🍉',
        tagline: 'Classic Viral Suika Merge!',
        bgTop: '#160d2b',
        bgBottom: '#2b1046',
        jarGlow: '#ff5ea8',
        accent: '#ff7b54',
        tiers: [
            { name: 'Cherry',      short: 'CH', c1: '#ff5c7c', c2: '#b80f38', rim: '#ff9eb2', pattern: 'cherry',     face: true },
            { name: 'Strawberry',  short: 'SB', c1: '#ff4757', c2: '#c0182b', rim: '#ff8a95', pattern: 'strawberry', face: true },
            { name: 'Grape',       short: 'GR', c1: '#a855f7', c2: '#5b21b6', rim: '#d8b4fe', pattern: 'grape',      face: true },
            { name: 'Tangerine',   short: 'TN', c1: '#fbbf24', c2: '#d97706', rim: '#fde68a', pattern: 'citrus',     face: true },
            { name: 'Orange',      short: 'OR', c1: '#fb923c', c2: '#c2410c', rim: '#fed7aa', pattern: 'orange',     face: true },
            { name: 'Apple',       short: 'AP', c1: '#ef4444', c2: '#991b1b', rim: '#fca5a5', pattern: 'apple',      face: true },
            { name: 'Pear',        short: 'PR', c1: '#bef264', c2: '#4d7c0f', rim: '#ecfccb', pattern: 'pear',       face: true },
            { name: 'Peach',       short: 'PC', c1: '#fda4af', c2: '#e11d48', rim: '#ffe4e6', pattern: 'peach',      face: true },
            { name: 'Pineapple',   short: 'PN', c1: '#facc15', c2: '#a16207', rim: '#fef08a', pattern: 'pineapple',  face: true },
            { name: 'Melon',       short: 'ML', c1: '#4ade80', c2: '#15803d', rim: '#bbf7d0', pattern: 'melon',      face: true },
            { name: 'King Melon',  short: '👑', c1: '#fde047', c2: '#16a34a', rim: '#fef9c3', pattern: 'kingmelon',  face: true, crown: true }
        ]
    },

    cosmic: {
        id: 'cosmic',
        name: 'Cosmic Planets',
        icon: '🪐',
        tagline: 'Merge Worlds Into a Supernova!',
        bgTop: '#050817',
        bgBottom: '#101538',
        jarGlow: '#38bdf8',
        accent: '#a855f7',
        tiers: [
            { name: 'Moon',        short: 'MN', c1: '#e2e8f0', c2: '#64748b', rim: '#f8fafc', pattern: 'craters',   face: true },
            { name: 'Mercury',     short: 'MC', c1: '#cbd5e1', c2: '#475569', rim: '#e2e8f0', pattern: 'craters',   face: true },
            { name: 'Mars',        short: 'MR', c1: '#f97316', c2: '#9a3412', rim: '#fdba74', pattern: 'mars',      face: true },
            { name: 'Venus',       short: 'VN', c1: '#fcd34d', c2: '#b45309', rim: '#fef08a', pattern: 'bands',     face: true },
            { name: 'Earth',       short: 'EA', c1: '#38bdf8', c2: '#1d4ed8', rim: '#bae6fd', pattern: 'earth',     face: true },
            { name: 'Neptune',     short: 'NP', c1: '#60a5fa', c2: '#1e3a8a', rim: '#93c5fd', pattern: 'bands',     face: true },
            { name: 'Uranus',      short: 'UR', c1: '#2dd4bf', c2: '#0f766e', rim: '#99f6e4', pattern: 'ringed',    face: true },
            { name: 'Saturn',      short: 'ST', c1: '#fbbf24', c2: '#92400e', rim: '#fde68a', pattern: 'saturn',    face: true },
            { name: 'Jupiter',     short: 'JP', c1: '#fb923c', c2: '#7c2d12', rim: '#fed7aa', pattern: 'jupiter',   face: true },
            { name: 'Neutron Star',short: 'NS', c1: '#c084fc', c2: '#581c87', rim: '#f3e8ff', pattern: 'pulsar',    face: true },
            { name: 'Supernova',   short: '🌟', c1: '#fef08a', c2: '#db2777', rim: '#ffffff', pattern: 'supernova', face: true, crown: true }
        ]
    },

    neon: {
        id: 'neon',
        name: 'Neon Cyber',
        icon: '💎',
        tagline: 'Hyper-Glow Electric Gems!',
        bgTop: '#060714',
        bgBottom: '#130b2e',
        jarGlow: '#00f5d4',
        accent: '#f72585',
        tiers: [
            { name: 'Spark',       short: '2',   c1: '#00f5d4', c2: '#0077b6', rim: '#90f1ef', pattern: 'gem',   face: false },
            { name: 'Pulse',       short: '4',   c1: '#38bdf8', c2: '#1d4ed8', rim: '#bae6fd', pattern: 'gem',   face: false },
            { name: 'Volt',        short: '8',   c1: '#a855f7', c2: '#5b21b6', rim: '#e9d5ff', pattern: 'gem',   face: false },
            { name: 'Laser',       short: '16',  c1: '#f43f5e', c2: '#9f1239', rim: '#fecdd3', pattern: 'gem',   face: false },
            { name: 'Flare',       short: '32',  c1: '#fb923c', c2: '#c2410c', rim: '#fed7aa', pattern: 'gem',   face: false },
            { name: 'Solar',       short: '64',  c1: '#facc15', c2: '#a16207', rim: '#fef08a', pattern: 'gem',   face: false },
            { name: 'Matrix',      short: '128', c1: '#22c55e', c2: '#15803d', rim: '#bbf7d0', pattern: 'gem',   face: false },
            { name: 'Plasma',      short: '256', c1: '#06b6d4', c2: '#0e7490', rim: '#cffafe', pattern: 'gem',   face: false },
            { name: 'Nova',        short: '512', c1: '#ec4899', c2: '#9d174d', rim: '#fbcfe8', pattern: 'gem',   face: false },
            { name: 'Quantum',     short: '1K',  c1: '#8b5cf6', c2: '#312e81', rim: '#ddd6fe', pattern: 'pulsar',face: false },
            { name: 'Hyper 2048',  short: '2K',  c1: '#ffffff', c2: '#f59e0b', rim: '#fef08a', pattern: 'prism', face: false, crown: true }
        ]
    },

    sports: {
        id: 'sports',
        name: 'Sports Arena',
        icon: '⚽',
        tagline: 'From Ping Pong to Golden Ballon d\'Or!',
        bgTop: '#071a12',
        bgBottom: '#0d2e20',
        jarGlow: '#22c55e',
        accent: '#facc15',
        tiers: [
            { name: 'Ping Pong',   short: 'PP', c1: '#fef08a', c2: '#eab308', rim: '#ffffff', pattern: 'plain',      face: true },
            { name: 'Golf',        short: 'GF', c1: '#f8fafc', c2: '#94a3b8', rim: '#ffffff', pattern: 'golf',       face: true },
            { name: 'Tennis',      short: 'TN', c1: '#bef264', c2: '#65a30d', rim: '#ecfccb', pattern: 'tennis',     face: true },
            { name: 'Baseball',    short: 'BB', c1: '#f8fafc', c2: '#cbd5e1', rim: '#ffffff', pattern: 'baseball',   face: true },
            { name: 'Cricket',     short: 'CR', c1: '#dc2626', c2: '#7f1d1d', rim: '#fca5a5', pattern: 'cricket',    face: true },
            { name: '8-Ball',      short: '8',  c1: '#334155', c2: '#090d16', rim: '#94a3b8', pattern: 'eightball',  face: false },
            { name: 'Volleyball',  short: 'VB', c1: '#fde047', c2: '#2563eb', rim: '#fef9c3', pattern: 'volleyball', face: true },
            { name: 'Basketball',  short: 'BK', c1: '#f97316', c2: '#9a3412', rim: '#fdba74', pattern: 'basketball', face: true },
            { name: 'Bowling',     short: 'BW', c1: '#7c3aed', c2: '#2e1065', rim: '#c4b5fd', pattern: 'bowling',    face: false },
            { name: 'Football',    short: '⚽', c1: '#ffffff', c2: '#cbd5e1', rim: '#ffffff', pattern: 'soccer',     face: false },
            { name: 'Ballon d\'Or',short: '🏆', c1: '#fef08a', c2: '#b45309', rim: '#ffffff', pattern: 'goldball',   face: true, crown: true }
        ]
    }
};

const THEME_ORDER = ['fruits', 'cosmic', 'neon', 'sports'];
