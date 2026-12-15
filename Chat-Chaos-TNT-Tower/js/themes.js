// Chat Chaos TNT Tower — Voxel Biomes, Block Material Catalog & Simulated Live Chat

const BIOME_ORDER = ['overworld', 'nether', 'end', 'tundra'];

const BIOMES = {
    overworld: {
        id: 'overworld',
        name: 'Emerald Overworld',
        shortName: 'Overworld',
        icon: '🌿',
        tagline: 'Live Chat TNT Rain on the Emerald Fortress!',
        skyTop: '#0f2952',
        skyMid: '#1e5799',
        skyBottom: '#65b7e8',
        horizonGlow: 'rgba(134, 239, 172, 0.28)',
        hillFar: '#1e4d3a',
        hillNear: '#153b2b',
        groundTop: '#22c55e',
        groundBody: '#5c3c24',
        bedrock: '#1e293b',
        accent: '#22c55e',
        glow: '#ef4444',
        ambientType: 'clouds',
        grassTop: '#34d399',
        grassTrim: '#15803d',
        dirtColor: '#7c4a26'
    },
    nether: {
        id: 'nether',
        name: 'Nether Magma',
        shortName: 'Nether',
        icon: '🔥',
        tagline: 'Molten Basalt Keep Under Blazing Magma Storms!',
        skyTop: '#1c0505',
        skyMid: '#4c0d0d',
        skyBottom: '#8f1d14',
        horizonGlow: 'rgba(251, 146, 60, 0.35)',
        hillFar: '#3d1010',
        hillNear: '#270a0a',
        groundTop: '#f97316',
        groundBody: '#431407',
        bedrock: '#1c1917',
        accent: '#f97316',
        glow: '#facc15',
        ambientType: 'embers',
        grassTop: '#ef4444',
        grassTrim: '#991b1b',
        dirtColor: '#571c1c'
    },
    end: {
        id: 'end',
        name: 'End Void',
        shortName: 'End Void',
        icon: '🔮',
        tagline: 'Obsidian Citadel Floating in the Starlit End Void!',
        skyTop: '#060312',
        skyMid: '#15082e',
        skyBottom: '#2d1157',
        horizonGlow: 'rgba(192, 132, 252, 0.30)',
        hillFar: '#1f0c3f',
        hillNear: '#130728',
        groundTop: '#d8b4fe',
        groundBody: '#3b2e5a',
        bedrock: '#0f0720',
        accent: '#c084fc',
        glow: '#38bdf8',
        ambientType: 'stars',
        grassTop: '#c084fc',
        grassTrim: '#7e22ce',
        dirtColor: '#4c3f6e'
    },
    tundra: {
        id: 'tundra',
        name: 'Frost Tundra',
        shortName: 'Tundra',
        icon: '❄️',
        tagline: 'Aurora Glacial Spire Braving Explosive Frostfall!',
        skyTop: '#061529',
        skyMid: '#0f3057',
        skyBottom: '#266185',
        horizonGlow: 'rgba(56, 189, 248, 0.32)',
        hillFar: '#163c59',
        hillNear: '#0e283d',
        groundTop: '#e0f2fe',
        groundBody: '#335c7d',
        bedrock: '#0f172a',
        accent: '#38bdf8',
        glow: '#2dd4bf',
        ambientType: 'snow',
        grassTop: '#bae6fd',
        grassTrim: '#38bdf8',
        dirtColor: '#476b87'
    }
};

// Block Material Catalog (used in tower blueprint, renderer, and Block Catalog sidebar)
const BLOCK_CATALOG = {
    grass: {
        id: 'grass',
        name: 'Turf Block',
        short: 'Grass',
        hp: 2,
        points: 15,
        color: '#7c4a26',
        top: '#34d399',
        light: '#a16236',
        dark: '#4a2b14',
        badge: '🟩',
        desc: 'Outer layer'
    },
    stone: {
        id: 'stone',
        name: 'Cobblestone',
        short: 'Stone',
        hp: 3,
        points: 25,
        color: '#64748b',
        top: '#94a3b8',
        light: '#cbd5e1',
        dark: '#334155',
        badge: '🪨',
        desc: 'Sturdy masonry'
    },
    brick: {
        id: 'brick',
        name: 'Fortress Brick',
        short: 'Brick',
        hp: 4,
        points: 35,
        color: '#b4533c',
        top: '#d97757',
        light: '#ea9b80',
        dark: '#7c2d12',
        badge: '🧱',
        desc: 'Reinforced wall'
    },
    gold: {
        id: 'gold',
        name: 'Gold Vault',
        short: 'Gold',
        hp: 5,
        points: 75,
        color: '#eab308',
        top: '#fef08a',
        light: '#fde047',
        dark: '#a16207',
        badge: '🟨',
        desc: 'Bonus loot!'
    },
    diamond: {
        id: 'diamond',
        name: 'Diamond Armor',
        short: 'Diamond',
        hp: 7,
        points: 120,
        color: '#06b6d4',
        top: '#a5f3fc',
        light: '#67e8f9',
        dark: '#0e7490',
        badge: '💎',
        desc: 'Blast-resistant'
    },
    obsidian: {
        id: 'obsidian',
        name: 'Obsidian Wall',
        short: 'Obsidian',
        hp: 12,
        points: 180,
        color: '#2e1065',
        top: '#6b21a8',
        light: '#7e22ce',
        dark: '#14052e',
        badge: '🟪',
        desc: 'Ultra-armored'
    },
    tnt: {
        id: 'tnt',
        name: 'Chain TNT',
        short: 'TNT',
        hp: 1,
        points: 50,
        color: '#dc2626',
        top: '#fca5a5',
        light: '#f87171',
        dark: '#7f1d1d',
        badge: '🧨',
        desc: 'Chain-reacts!'
    },
    core: {
        id: 'core',
        name: 'Diamond Core',
        short: 'Core',
        hp: 100,
        points: 500,
        color: '#38bdf8',
        top: '#e0f2fe',
        light: '#7dd3fc',
        dark: '#0284c7',
        badge: '💠',
        desc: 'Protect at all costs!'
    }
};

const BLOCK_CATALOG_ORDER = ['grass', 'stone', 'brick', 'gold', 'diamond', 'obsidian', 'tnt', 'core'];

// Fun Simulated Live Viewers for Chat Chaos Feed & Floating Name Badges
const LIVE_VIEWERS = [
    { name: 'TNT_King99', color: '#f87171', badge: '👑' },
    { name: 'PixelSteve', color: '#38bdf8', badge: '⛏️' },
    { name: 'CraftyLuna', color: '#f472b6', badge: '✨' },
    { name: 'MagmaMike', color: '#fb923c', badge: '🔥' },
    { name: 'RedstoneRiya', color: '#ef4444', badge: '⚡' },
    { name: 'BlockBuster', color: '#facc15', badge: '💥' },
    { name: 'CreeperCarl', color: '#4ade80', badge: '💣' },
    { name: 'DiamondDev', color: '#22d3ee', badge: '💎' },
    { name: 'ObsidianOG', color: '#c084fc', badge: '🛡️' },
    { name: 'FrostByte', color: '#7dd3fc', badge: '❄️' },
    { name: 'NetherNova', color: '#fb7185', badge: '☄️' },
    { name: 'AnvilAndy', color: '#94a3b8', badge: '🔨' },
    { name: 'VoxelVibe', color: '#a3e635', badge: '🎮' },
    { name: 'BoomQueen', color: '#fde047', badge: '🧨' },
    { name: 'BuilderBen', color: '#34d399', badge: '🧱' },
    { name: 'ChaosChimp', color: '#f97316', badge: '🐒' }
];

const CHAT_COMMANDS = {
    tnt: { cmd: '!tnt', label: '5× TNT Pack', emoji: '🧨', color: '#ef4444', hype: 'DROP THE TNT!!' },
    nuke: { cmd: '!nuke', label: 'MEGA NUKE', emoji: '☢️', color: '#a3e635', hype: 'INCOMING MEGA NUKE!!' },
    anvil: { cmd: '!anvil', label: 'Anvil Rain', emoji: '🔨', color: '#94a3b8', hype: 'HEAVY ANVILS FROM ABOVE!' },
    meteor: { cmd: '!meteor', label: 'Fire Meteors', emoji: '☄️', color: '#f97316', hype: 'METEOR SHOWER!!' },
    creeper: { cmd: '!creeper', label: 'Creeper Swarm', emoji: '👾', color: '#22c55e', hype: 'SSSSSS... CREEPERS!!' },
    rebuild: { cmd: '!rebuild', label: 'Chat Repair', emoji: '🛠️', color: '#38bdf8', hype: 'CHAT HELPS REBUILD!' }
};

const VIEWER_REACTIONS = [
    'WHOA THAT CHAIN REACTION!! 🤯',
    'HERO IS SPEEDRUNNING REBUILDS!! ⛏️',
    'HOLD THE DIAMOND CORE!! 💎',
    'BOOM!! +1000 SATISFACTION 🔥',
    'BRO THE CRATER IS MASSIVE 💀',
    'SPAM !tnt IN CHAT!! 🧨🧨',
    'W HERO CLUTCH REPAIR!! 🏆',
    'OBSIDIAN DOME SAVED IT!! 🛡️'
];

function pickRandomViewer() {
    return LIVE_VIEWERS[Math.floor(Math.random() * LIVE_VIEWERS.length)];
}
