// Ring Escape Ball Battle — Visual Themes, Musical Scales & Duel Rivalries

const THEME_ORDER = ['cyber', 'solar', 'inferno', 'aurora'];

const THEMES = {
    cyber: {
        id: 'cyber',
        name: 'Cyber Synth',
        shortName: 'Cyber',
        icon: '💠',
        tagline: 'Hypnotic Neon Ring Escape & Musical Synth!',
        canvasTop: '#060718',
        canvasMid: '#0c0d2b',
        canvasBottom: '#160b34',
        centerAura: 'rgba(0, 245, 212, 0.14)',
        gridColor: 'rgba(56, 189, 248, 0.06)',
        accent: '#00f5d4',
        secondary: '#f72585',
        ringPalette: [
            '#00f5d4', '#00bbf9', '#4cc9f0', '#7209b7', '#b5179e',
            '#f72585', '#ff4d6d', '#ff9e00', '#fee440', '#9ef01a',
            '#38bdf8', '#c084fc'
        ],
        ballColors: ['#00f5d4', '#f72585', '#fee440', '#4cc9f0', '#c084fc', '#ff7b54']
    },
    solar: {
        id: 'solar',
        name: 'Solar Gold',
        shortName: 'Solar',
        icon: '☀️',
        tagline: 'Radiant Golden Orbits & Royal Harmonics!',
        canvasTop: '#140c04',
        canvasMid: '#211306',
        canvasBottom: '#2d1607',
        centerAura: 'rgba(250, 204, 21, 0.16)',
        gridColor: 'rgba(251, 191, 36, 0.06)',
        accent: '#facc15',
        secondary: '#fb923c',
        ringPalette: [
            '#fef08a', '#facc15', '#fbbf24', '#f59e0b', '#fb923c',
            '#f97316', '#ea580c', '#fb7185', '#fde047', '#fcd34d',
            '#fdba74', '#fef9c3'
        ],
        ballColors: ['#fef08a', '#fb923c', '#38bdf8', '#f472b6', '#facc15', '#a3e635']
    },
    inferno: {
        id: 'inferno',
        name: 'Crimson Inferno',
        shortName: 'Inferno',
        icon: '🔥',
        tagline: 'Blazing Magma Rings & Explosive Shatters!',
        canvasTop: '#150408',
        canvasMid: '#24070e',
        canvasBottom: '#330a12',
        centerAura: 'rgba(244, 63, 94, 0.16)',
        gridColor: 'rgba(248, 113, 113, 0.06)',
        accent: '#ff4d6d',
        secondary: '#ff7b00',
        ringPalette: [
            '#ffccd5', '#ff758f', '#ff4d6d', '#e63946', '#ff5400',
            '#ff6d00', '#ff8500', '#ff9e00', '#ffb703', '#fb5607',
            '#ff006e', '#ffd166'
        ],
        ballColors: ['#ffd166', '#ff4d6d', '#00f5d4', '#ff9e00', '#ffffff', '#ff006e']
    },
    aurora: {
        id: 'aurora',
        name: 'Aurora Prism',
        shortName: 'Aurora',
        icon: '🌌',
        tagline: 'Celestial Northern Lights & Dream Chords!',
        canvasTop: '#03111c',
        canvasMid: '#071d2c',
        canvasBottom: '#131135',
        centerAura: 'rgba(52, 211, 153, 0.15)',
        gridColor: 'rgba(110, 231, 183, 0.06)',
        accent: '#34d399',
        secondary: '#818cf8',
        ringPalette: [
            '#6ee7b7', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8',
            '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9',
            '#f472b6', '#5eead4'
        ],
        ballColors: ['#6ee7b7', '#e879f9', '#38bdf8', '#fde047', '#a78bfa', '#fb7185']
    }
};

// 4 Hypnotic Musical Scales with exact frequency tables in Hz
const SCALE_ORDER = ['pentatonic', 'synthwave', 'arcade', 'chill'];

const MUSICAL_SCALES = {
    pentatonic: {
        id: 'pentatonic',
        name: 'Pentatonic Bliss',
        shortName: 'Pentatonic',
        icon: '🎵',
        waveform: 'triangle',
        overtone: 'sine',
        attack: 0.005,
        decay: 0.28,
        notes: [
            { name: 'C4', hz: 261.63 },
            { name: 'D4', hz: 293.66 },
            { name: 'E4', hz: 329.63 },
            { name: 'G4', hz: 392.00 },
            { name: 'A4', hz: 440.00 },
            { name: 'C5', hz: 523.25 },
            { name: 'D5', hz: 587.33 },
            { name: 'E5', hz: 659.25 },
            { name: 'G5', hz: 783.99 },
            { name: 'A5', hz: 880.00 },
            { name: 'C6', hz: 1046.50 },
            { name: 'D6', hz: 1174.66 },
            { name: 'E6', hz: 1318.51 }
        ],
        chordIntervals: [0, 2, 4, 5]
    },
    synthwave: {
        id: 'synthwave',
        name: 'Synthwave Minor',
        shortName: 'Synthwave',
        icon: '🎹',
        waveform: 'sawtooth',
        overtone: 'triangle',
        attack: 0.006,
        decay: 0.30,
        notes: [
            { name: 'A3', hz: 220.00 },
            { name: 'C4', hz: 261.63 },
            { name: 'D4', hz: 293.66 },
            { name: 'E4', hz: 329.63 },
            { name: 'G4', hz: 392.00 },
            { name: 'A4', hz: 440.00 },
            { name: 'B4', hz: 493.88 },
            { name: 'C5', hz: 523.25 },
            { name: 'E5', hz: 659.25 },
            { name: 'G5', hz: 783.99 },
            { name: 'A5', hz: 880.00 },
            { name: 'B5', hz: 987.77 },
            { name: 'C6', hz: 1046.50 }
        ],
        chordIntervals: [0, 1, 3, 5]
    },
    arcade: {
        id: 'arcade',
        name: 'Arcade Chiptune',
        shortName: 'Arcade',
        icon: '🕹️',
        waveform: 'square',
        overtone: 'triangle',
        attack: 0.003,
        decay: 0.18,
        notes: [
            { name: 'C4', hz: 261.63 },
            { name: 'E4', hz: 329.63 },
            { name: 'F4', hz: 349.23 },
            { name: 'G4', hz: 392.00 },
            { name: 'B4', hz: 493.88 },
            { name: 'C5', hz: 523.25 },
            { name: 'D5', hz: 587.33 },
            { name: 'E5', hz: 659.25 },
            { name: 'G5', hz: 783.99 },
            { name: 'B5', hz: 987.77 },
            { name: 'C6', hz: 1046.50 },
            { name: 'E6', hz: 1318.51 },
            { name: 'G6', hz: 1567.98 }
        ],
        chordIntervals: [0, 1, 3, 5]
    },
    chill: {
        id: 'chill',
        name: 'Chill Lydian',
        shortName: 'Chill',
        icon: '🌙',
        waveform: 'sine',
        overtone: 'sine',
        attack: 0.012,
        decay: 0.42,
        notes: [
            { name: 'F3', hz: 174.61 },
            { name: 'A3', hz: 220.00 },
            { name: 'C4', hz: 261.63 },
            { name: 'D4', hz: 293.66 },
            { name: 'E4', hz: 329.63 },
            { name: 'G4', hz: 392.00 },
            { name: 'A4', hz: 440.00 },
            { name: 'B4', hz: 493.88 },
            { name: 'C5', hz: 523.25 },
            { name: 'E5', hz: 659.25 },
            { name: 'G5', hz: 783.99 },
            { name: 'A5', hz: 880.00 },
            { name: 'B5', hz: 987.77 }
        ],
        chordIntervals: [0, 1, 2, 4]
    }
};

// 1v1 Duel Rivalry Presets
const RIVALRY_ORDER = ['messi_ronaldo', 'fire_ice', 'india_brazil', 'cyber_gold'];

const DUEL_RIVALRIES = {
    messi_ronaldo: {
        id: 'messi_ronaldo',
        title: 'Messi vs Ronaldo',
        short: '🐐 vs 👑',
        a: { name: 'MESSI', short: 'M10', emoji: '🐐', color: '#38bdf8', glow: '#7dd3fc', rim: '#ffffff' },
        b: { name: 'RONALDO', short: 'CR7', emoji: '👑', color: '#f43f5e', glow: '#fda4af', rim: '#fde047' }
    },
    fire_ice: {
        id: 'fire_ice',
        title: 'Fire vs Ice',
        short: '🔥 vs ❄️',
        a: { name: 'FIRE', short: 'FIR', emoji: '🔥', color: '#ff5400', glow: '#ffb703', rim: '#fef08a' },
        b: { name: 'ICE', short: 'ICE', emoji: '❄️', color: '#00bbf9', glow: '#90e0ef', rim: '#ffffff' }
    },
    india_brazil: {
        id: 'india_brazil',
        title: 'India vs Brazil',
        short: '🇮🇳 vs 🇧🇷',
        a: { name: 'INDIA', short: 'IND', emoji: '🇮🇳', color: '#ff9933', glow: '#ffd166', rim: '#22c55e' },
        b: { name: 'BRAZIL', short: 'BRA', emoji: '🇧🇷', color: '#22c55e', glow: '#facc15', rim: '#38bdf8' }
    },
    cyber_gold: {
        id: 'cyber_gold',
        title: 'Cyber vs Gold',
        short: '⚡ vs 🏆',
        a: { name: 'CYBER', short: 'CYB', emoji: '⚡', color: '#00f5d4', glow: '#4cc9f0', rim: '#f72585' },
        b: { name: 'GOLD', short: 'GLD', emoji: '🏆', color: '#facc15', glow: '#fde047', rim: '#fb923c' }
    }
};

const GAME_MODES = {
    escape: {
        id: 'escape',
        name: '10-Ring Escape',
        short: 'Escape',
        icon: '🌀',
        ringCount: 10,
        subtitle: 'Bounce & ascend musical notes through 10 spinning neon rings!'
    },
    grow: {
        id: 'grow',
        name: 'Growing Ball',
        short: 'Grow',
        icon: '🎈',
        ringCount: 9,
        subtitle: 'Ball grows +2.5px & faster on every bounce — escape or overfill!'
    },
    multiply: {
        id: 'multiply',
        name: 'Multiply Chaos',
        short: 'Multiply',
        icon: '✨',
        ringCount: 10,
        subtitle: 'Each shattered ring spawns 2× glowing musical balls (up to 48)!'
    },
    duel: {
        id: 'duel',
        name: '1v1 Ring Duel',
        short: '1v1 Duel',
        icon: '⚔️',
        ringCount: 10,
        subtitle: '2 rival balls race through 10 spinning rings for the crown!'
    }
};
