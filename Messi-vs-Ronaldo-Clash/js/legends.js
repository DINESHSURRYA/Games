// Messi vs Ronaldo Clash — Full-Screen 16:9 Widescreen Legend Profiles & Stadium Themes

const ARENA_W = 1280;
const ARENA_H = 720;

const PITCH_LEFT = 76;
const PITCH_RIGHT = ARENA_W - 76;   // 1204
const PITCH_TOP = 64;
const PITCH_BOTTOM = ARENA_H - 64;  // 656
const PITCH_W = PITCH_RIGHT - PITCH_LEFT; // 1128
const PITCH_H = PITCH_BOTTOM - PITCH_TOP; // 592

const BASE_GOAL_H = 214;
const GIANT_GOAL_H = 326;
const GOAL_DEPTH = 48;
const PLAYER_RADIUS = 33;
const BALL_RADIUS = 17;

const LEGENDS = {
    messi: {
        id: 'messi',
        name: 'Lionel Messi',
        shortName: 'MESSI',
        tag: 'LM10',
        number: '10',
        nickname: 'La Pulga',
        flag: '🇦🇷',
        imgSrc: 'messi.jpg',
        primary: '#38bdf8',
        secondary: '#ffffff',
        accent: '#00f5d4',
        ring: '#7dd3fc',
        darkBg: '#082f49',
        trailColors: ['#00f5d4', '#38bdf8', '#fde047'],
        stats: {
            speed: 475,
            accel: 2950,
            shotPower: 890,
            curvePower: 560,
            dribbleMagnet: 1.42,
            dashSpeed: 880
        },
        ultimate: {
            name: 'La Pulga Curve',
            icon: '✨',
            callout: 'ANKARA MESSI! ✨🐐',
            sub: 'Wicked banana curveball + silky speed burst!'
        },
        goalCallouts: ['ANKARA MESSI! ✨', 'LA PULGA MAGIC! 🐐', 'TOP BINS LM10! 🔵', 'PURE GENIUS! ✨']
    },
    ronaldo: {
        id: 'ronaldo',
        name: 'Cristiano Ronaldo',
        shortName: 'RONALDO',
        tag: 'CR7',
        number: '7',
        nickname: 'Mr. Champions League',
        flag: '🇵🇹',
        imgSrc: 'ronaldo.jpg',
        primary: '#f43f5e',
        secondary: '#facc15',
        accent: '#fb923c',
        ring: '#fda4af',
        darkBg: '#4c0519',
        trailColors: ['#f43f5e', '#f97316', '#facc15'],
        stats: {
            speed: 500,
            accel: 2680,
            shotPower: 1020,
            curvePower: 320,
            dribbleMagnet: 1.15,
            dashSpeed: 950
        },
        ultimate: {
            name: 'CR7 Knuckleball',
            icon: '🔥',
            callout: 'SIIIUUUUUU!! 🔥👑',
            sub: 'Supersonic wobbling rocket that blasts defenders!'
        },
        goalCallouts: ['SIIIUUUUUU!! 🔥👑', 'CR7 ROCKET! 🚀', 'MR. CLUTCH! 🔴', 'UNSTOPPABLE! 💥']
    }
};

const STADIUMS = {
    clasico: {
        id: 'clasico',
        name: 'El Clásico',
        icon: '🏟️',
        tagline: 'Camp Nou vs Bernabéu Floodlight Showdown!',
        grassA: '#0d4f2e',
        grassB: '#105d36',
        outerBg: '#061913',
        lineColor: 'rgba(255, 255, 255, 0.46)',
        glowLeft: '#38bdf8',
        glowRight: '#f43f5e',
        netColor: 'rgba(226, 232, 240, 0.58)',
        isRain: false,
        isCyber: false
    },
    worldcup: {
        id: 'worldcup',
        name: 'World Cup',
        icon: '🏆',
        tagline: 'Golden Lusail Final — The Ultimate GOAT Crown!',
        grassA: '#13552d',
        grassB: '#176436',
        outerBg: '#191104',
        lineColor: 'rgba(254, 240, 138, 0.54)',
        glowLeft: '#facc15',
        glowRight: '#38bdf8',
        netColor: 'rgba(254, 240, 138, 0.62)',
        isRain: false,
        isCyber: false
    },
    cyber: {
        id: 'cyber',
        name: 'Cyber Cage',
        icon: '⚡',
        tagline: 'Neon Street Futsal — Hyper Glow Arena!',
        grassA: '#0b1028',
        grassB: '#10183a',
        outerBg: '#050816',
        lineColor: 'rgba(0, 245, 212, 0.62)',
        glowLeft: '#00f5d4',
        glowRight: '#f72585',
        netColor: 'rgba(0, 245, 212, 0.58)',
        isRain: false,
        isCyber: true
    },
    rain: {
        id: 'rain',
        name: 'UCL Rain',
        icon: '🌧️',
        tagline: 'Champions League Storm — Slick Turf & Thunder!',
        grassA: '#0a362e',
        grassB: '#0d4339',
        outerBg: '#04121b',
        lineColor: 'rgba(186, 230, 253, 0.52)',
        glowLeft: '#38bdf8',
        glowRight: '#818cf8',
        netColor: 'rgba(186, 230, 253, 0.6)',
        isRain: true,
        isCyber: false
    }
};

const STADIUM_ORDER = ['clasico', 'worldcup', 'cyber', 'rain'];

const AI_PRESETS = {
    rookie: {
        id: 'rookie',
        label: 'Rookie',
        speedMult: 0.72,
        shotError: 72,
        aggression: 0.64,
        ultChance: 0.4,
        keeperSkill: 0.42
    },
    pro: {
        id: 'pro',
        label: 'Pro',
        speedMult: 0.9,
        shotError: 34,
        aggression: 0.85,
        ultChance: 0.74,
        keeperSkill: 0.64
    },
    goat: {
        id: 'goat',
        label: 'GOAT',
        speedMult: 1.04,
        shotError: 14,
        aggression: 0.96,
        ultChance: 0.95,
        keeperSkill: 0.8
    }
};
