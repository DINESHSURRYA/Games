// Countryball Marble Race — 32 Nations, Procedural Canvas Flag Renderer & 4 Arena Themes

const COUNTRIES = [
    { code: 'IND', name: 'India',        accent: '#ff9933', secondary: '#138808' },
    { code: 'BRA', name: 'Brazil',       accent: '#009c3b', secondary: '#ffdf00' },
    { code: 'ARG', name: 'Argentina',    accent: '#74acdf', secondary: '#f6b40e' },
    { code: 'USA', name: 'USA',          accent: '#3c3b6e', secondary: '#b22234' },
    { code: 'GBR', name: 'UK',           accent: '#012169', secondary: '#c8102e' },
    { code: 'FRA', name: 'France',       accent: '#0055a4', secondary: '#ef4135' },
    { code: 'GER', name: 'Germany',      accent: '#dd0000', secondary: '#ffce00' },
    { code: 'ESP', name: 'Spain',        accent: '#aa151b', secondary: '#f1bf00' },
    { code: 'POR', name: 'Portugal',     accent: '#006600', secondary: '#ff0000' },
    { code: 'ITA', name: 'Italy',        accent: '#009246', secondary: '#ce2b37' },
    { code: 'JPN', name: 'Japan',        accent: '#bc002d', secondary: '#ffffff' },
    { code: 'KOR', name: 'South Korea',  accent: '#cd2e3a', secondary: '#0047a0' },
    { code: 'MEX', name: 'Mexico',       accent: '#006847', secondary: '#ce1126' },
    { code: 'CAN', name: 'Canada',       accent: '#ff0000', secondary: '#ffffff' },
    { code: 'AUS', name: 'Australia',    accent: '#00008b', secondary: '#ffffff' },
    { code: 'NGA', name: 'Nigeria',      accent: '#008751', secondary: '#ffffff' },
    { code: 'MAR', name: 'Morocco',      accent: '#c1272d', secondary: '#006233' },
    { code: 'EGY', name: 'Egypt',        accent: '#ce1126', secondary: '#c09300' },
    { code: 'TUR', name: 'Turkey',       accent: '#e30a17', secondary: '#ffffff' },
    { code: 'CHN', name: 'China',        accent: '#de2910', secondary: '#ffde00' },
    { code: 'IDN', name: 'Indonesia',    accent: '#ce1126', secondary: '#ffffff' },
    { code: 'PAK', name: 'Pakistan',     accent: '#01411c', secondary: '#ffffff' },
    { code: 'BAN', name: 'Bangladesh',   accent: '#006a4e', secondary: '#f42a41' },
    { code: 'KSA', name: 'Saudi Arabia', accent: '#006c35', secondary: '#ffffff' },
    { code: 'NED', name: 'Netherlands',  accent: '#ae1c28', secondary: '#21468b' },
    { code: 'BEL', name: 'Belgium',      accent: '#fdda24', secondary: '#ef3340' },
    { code: 'CRO', name: 'Croatia',      accent: '#ff0000', secondary: '#171796' },
    { code: 'URU', name: 'Uruguay',      accent: '#0038a8', secondary: '#fcd116' },
    { code: 'COL', name: 'Colombia',     accent: '#fcd116', secondary: '#003893' },
    { code: 'POL', name: 'Poland',       accent: '#dc143c', secondary: '#ffffff' },
    { code: 'SWE', name: 'Sweden',       accent: '#006aa7', secondary: '#fecc02' },
    { code: 'SUI', name: 'Switzerland',  accent: '#ff0000', secondary: '#ffffff' }
];

const COUNTRY_MAP = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

const THEMES = {
    stadium: {
        id: 'stadium',
        name: 'Stadium',
        icon: '🏟️',
        tagline: 'World Championship Floodlight Arena!',
        bgTop: '#071b2d',
        bgMid: '#0b2c3d',
        bgBottom: '#071c22',
        trackFill: 'rgba(6, 22, 34, 0.88)',
        trackStripe: 'rgba(34, 197, 94, 0.055)',
        wallColor: '#38bdf8',
        wallGlow: 'rgba(56, 189, 248, 0.55)',
        rampColor: '#1e3a5f',
        rampEdge: '#38bdf8',
        pegFill: '#facc15',
        pegRing: '#fef08a',
        gearFill: '#334155',
        gearEdge: '#38bdf8',
        gearHub: '#facc15',
        bumperFill: '#f43f5e',
        bumperRing: '#fde047',
        boostColor: '#22c55e',
        pendulumColor: '#f59e0b',
        particlePalette: ['#38bdf8', '#22c55e', '#facc15', '#ffffff']
    },
    lava: {
        id: 'lava',
        name: 'Lava',
        icon: '🌋',
        tagline: 'Volcanic Magma Gauntlet — Don\'t Fall Behind!',
        bgTop: '#1a0605',
        bgMid: '#360c07',
        bgBottom: '#1c0403',
        trackFill: 'rgba(26, 7, 6, 0.90)',
        trackStripe: 'rgba(249, 115, 22, 0.06)',
        wallColor: '#f97316',
        wallGlow: 'rgba(249, 115, 22, 0.65)',
        rampColor: '#451208',
        rampEdge: '#fb923c',
        pegFill: '#fbbf24',
        pegRing: '#fef08a',
        gearFill: '#3b1510',
        gearEdge: '#ef4444',
        gearHub: '#fbbf24',
        bumperFill: '#dc2626',
        bumperRing: '#fde047',
        boostColor: '#facc15',
        pendulumColor: '#ef4444',
        particlePalette: ['#f97316', '#ef4444', '#fde047', '#fb923c']
    },
    cyber: {
        id: 'cyber',
        name: 'Cyber',
        icon: '⚡',
        tagline: 'Neon Hypergrid Velocity Circuit!',
        bgTop: '#08051a',
        bgMid: '#180938',
        bgBottom: '#08041c',
        trackFill: 'rgba(9, 6, 26, 0.90)',
        trackStripe: 'rgba(0, 245, 212, 0.055)',
        wallColor: '#00f5d4',
        wallGlow: 'rgba(0, 245, 212, 0.62)',
        rampColor: '#1f1147',
        rampEdge: '#f72585',
        pegFill: '#00f5d4',
        pegRing: '#a5f3fc',
        gearFill: '#24144f',
        gearEdge: '#c084fc',
        gearHub: '#00f5d4',
        bumperFill: '#f72585',
        bumperRing: '#00f5d4',
        boostColor: '#00f5d4',
        pendulumColor: '#ec4899',
        particlePalette: ['#00f5d4', '#f72585', '#a855f7', '#38bdf8']
    },
    arctic: {
        id: 'arctic',
        name: 'Arctic',
        icon: '❄️',
        tagline: 'Aurora Borealis Glacier Speedway!',
        bgTop: '#061529',
        bgMid: '#0d2b45',
        bgBottom: '#081b33',
        trackFill: 'rgba(8, 25, 44, 0.88)',
        trackStripe: 'rgba(186, 230, 253, 0.06)',
        wallColor: '#7dd3fc',
        wallGlow: 'rgba(125, 211, 252, 0.6)',
        rampColor: '#173b5c',
        rampEdge: '#bae6fd',
        pegFill: '#38bdf8',
        pegRing: '#e0f2fe',
        gearFill: '#1e3a5f',
        gearEdge: '#67e8f9',
        gearHub: '#ffffff',
        bumperFill: '#818cf8',
        bumperRing: '#bae6fd',
        boostColor: '#34d399',
        pendulumColor: '#38bdf8',
        particlePalette: ['#bae6fd', '#38bdf8', '#34d399', '#ffffff']
    }
};

const THEME_ORDER = ['stadium', 'lava', 'cyber', 'arctic'];

// Helper: Draw a 5-pointed star centered at (cx, cy)
function _drawStar(ctx, cx, cy, outerR, innerR, points = 5, rotOffset = -Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const rad = i % 2 === 0 ? outerR : innerR;
        const angle = rotOffset + (i * Math.PI) / points;
        const x = cx + Math.cos(angle) * rad;
        const y = cy + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
}

// Helper: Horizontal stripes
function _hStripes(ctx, r, colors, weights = null) {
    const total = weights ? weights.reduce((a, b) => a + b, 0) : colors.length;
    let y = -r;
    const fullH = r * 2;
    for (let i = 0; i < colors.length; i++) {
        const h = fullH * ((weights ? weights[i] : 1) / total);
        ctx.fillStyle = colors[i];
        ctx.fillRect(-r - 1, y - 0.5, fullH + 2, h + 1);
        y += h;
    }
}

// Helper: Vertical stripes
function _vStripes(ctx, r, colors, weights = null) {
    const total = weights ? weights.reduce((a, b) => a + b, 0) : colors.length;
    let x = -r;
    const fullW = r * 2;
    for (let i = 0; i < colors.length; i++) {
        const w = fullW * ((weights ? weights[i] : 1) / total);
        ctx.fillStyle = colors[i];
        ctx.fillRect(x - 0.5, -r - 1, w + 1, fullW + 2);
        x += w;
    }
}

// Helper: Crescent moon + star (for TUR, PAK)
function _drawCrescentAndStar(ctx, cx, cy, cr, bgColor, fgColor, starX, starY, starR) {
    ctx.fillStyle = fgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx + cr * 0.28, cy, cr * 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fgColor;
    _drawStar(ctx, starX, starY, starR, starR * 0.42, 5, -Math.PI / 2);
}

/**
 * Crisp procedural Canvas flag renderer clipped to a circle of radius `r` centered at (0, 0).
 * Never relies on broken Windows emoji flags!
 */
function drawFlag(ctx, code, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    switch (code) {
        case 'IND': {
            _hStripes(ctx, r, ['#FF9933', '#FFFFFF', '#138808']);
            // Ashoka Chakra
            const cr = r * 0.27;
            ctx.strokeStyle = '#000080';
            ctx.lineWidth = Math.max(1, r * 0.065);
            ctx.beginPath();
            ctx.arc(0, 0, cr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#000080';
            ctx.beginPath();
            ctx.arc(0, 0, cr * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = Math.max(0.7, r * 0.032);
            for (let i = 0; i < 12; i++) {
                const a = (i * Math.PI) / 6;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * cr, Math.sin(a) * cr);
                ctx.lineTo(-Math.cos(a) * cr, -Math.sin(a) * cr);
                ctx.stroke();
            }
            break;
        }
        case 'BRA': {
            ctx.fillStyle = '#009C3B';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#FFDF00';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.72);
            ctx.lineTo(r * 0.84, 0);
            ctx.lineTo(0, r * 0.72);
            ctx.lineTo(-r * 0.84, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#002776';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
            ctx.fill();
            // White curved band
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
            ctx.clip();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = Math.max(1.5, r * 0.11);
            ctx.beginPath();
            ctx.arc(-r * 0.08, r * 0.56, r * 0.65, -Math.PI * 0.8, -Math.PI * 0.18);
            ctx.stroke();
            ctx.restore();
            break;
        }
        case 'ARG': {
            _hStripes(ctx, r, ['#74ACDF', '#FFFFFF', '#74ACDF']);
            // Sun of May
            ctx.fillStyle = '#F6B40E';
            ctx.strokeStyle = '#85340A';
            ctx.lineWidth = Math.max(0.6, r * 0.03);
            _drawStar(ctx, 0, 0, r * 0.28, r * 0.16, 12);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            break;
        }
        case 'USA': {
            const stripeCount = 13;
            const sh = (r * 2) / stripeCount;
            for (let i = 0; i < stripeCount; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#B22234' : '#FFFFFF';
                ctx.fillRect(-r, -r + i * sh, r * 2, sh + 0.5);
            }
            // Blue canton
            ctx.fillStyle = '#3C3B6E';
            ctx.fillRect(-r, -r, r * 1.05, r * 1.08);
            // Crisp white star dots
            ctx.fillStyle = '#FFFFFF';
            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 4; col++) {
                    const sx = -r * 0.78 + col * r * 0.24 + (row % 2) * r * 0.08;
                    const sy = -r * 0.78 + row * r * 0.24;
                    ctx.beginPath();
                    ctx.arc(sx, sy, Math.max(0.9, r * 0.055), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            break;
        }
        case 'GBR': {
            ctx.fillStyle = '#012169';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            // White diagonals
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = r * 0.34;
            ctx.beginPath();
            ctx.moveTo(-r, -r); ctx.lineTo(r, r);
            ctx.moveTo(r, -r); ctx.lineTo(-r, r);
            ctx.stroke();
            // Red diagonals
            ctx.strokeStyle = '#C8102E';
            ctx.lineWidth = r * 0.14;
            ctx.beginPath();
            ctx.moveTo(-r, -r); ctx.lineTo(r, r);
            ctx.moveTo(r, -r); ctx.lineTo(-r, r);
            ctx.stroke();
            // White cross
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-r * 0.27, -r, r * 0.54, r * 2);
            ctx.fillRect(-r, -r * 0.27, r * 2, r * 0.54);
            // Red cross
            ctx.fillStyle = '#C8102E';
            ctx.fillRect(-r * 0.16, -r, r * 0.32, r * 2);
            ctx.fillRect(-r, -r * 0.16, r * 2, r * 0.32);
            break;
        }
        case 'FRA': {
            _vStripes(ctx, r, ['#0055A4', '#FFFFFF', '#EF4135']);
            break;
        }
        case 'GER': {
            _hStripes(ctx, r, ['#111111', '#DD0000', '#FFCE00']);
            break;
        }
        case 'ESP': {
            _hStripes(ctx, r, ['#AA151B', '#F1BF00', '#AA151B'], [1, 2, 1]);
            // Coat of arms emblem
            ctx.fillStyle = '#AA151B';
            ctx.fillRect(-r * 0.42, -r * 0.2, r * 0.28, r * 0.38);
            ctx.fillStyle = '#F1BF00';
            ctx.fillRect(-r * 0.38, -r * 0.15, r * 0.09, r * 0.14);
            ctx.fillStyle = '#1D4ED8';
            ctx.beginPath();
            ctx.arc(-r * 0.28, 0, r * 0.06, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'POR': {
            _vStripes(ctx, r, ['#006600', '#FF0000'], [2, 3]);
            // Armillary sphere & shield
            const sx = -r * 0.2;
            ctx.fillStyle = '#FFCE00';
            ctx.beginPath();
            ctx.arc(sx, 0, r * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#D90000';
            ctx.fillRect(sx - r * 0.16, -r * 0.18, r * 0.32, r * 0.36);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(sx - r * 0.1, -r * 0.11, r * 0.2, r * 0.22);
            break;
        }
        case 'ITA': {
            _vStripes(ctx, r, ['#009246', '#FFFFFF', '#CE2B37']);
            break;
        }
        case 'JPN': {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#BC002D';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'KOR': {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            // Taegeuk
            const tr = r * 0.44;
            ctx.save();
            ctx.rotate(-0.45);
            ctx.fillStyle = '#CD2E3A';
            ctx.beginPath();
            ctx.arc(0, 0, tr, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#0047A0';
            ctx.beginPath();
            ctx.arc(0, 0, tr, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = '#CD2E3A';
            ctx.beginPath();
            ctx.arc(-tr / 2, 0, tr / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0047A0';
            ctx.beginPath();
            ctx.arc(tr / 2, 0, tr / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            // 4 corner trigrams (stylized bars)
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = Math.max(1.2, r * 0.065);
            const corners = [
                [-0.58, -0.52, -Math.PI / 4],
                [0.58, -0.52, Math.PI / 4],
                [-0.58, 0.52, Math.PI / 4],
                [0.58, 0.52, -Math.PI / 4]
            ];
            corners.forEach(([cx, cy, ang]) => {
                ctx.save();
                ctx.translate(cx * r, cy * r);
                ctx.rotate(ang);
                for (let b = -1; b <= 1; b++) {
                    ctx.beginPath();
                    ctx.moveTo(-r * 0.16, b * r * 0.09);
                    ctx.lineTo(r * 0.16, b * r * 0.09);
                    ctx.stroke();
                }
                ctx.restore();
            });
            break;
        }
        case 'MEX': {
            _vStripes(ctx, r, ['#006847', '#FFFFFF', '#CE1126']);
            // Emblem
            ctx.fillStyle = '#7C4D1E';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#16A34A';
            ctx.lineWidth = Math.max(1, r * 0.06);
            ctx.beginPath();
            ctx.arc(0, r * 0.04, r * 0.24, 0.2, Math.PI - 0.2);
            ctx.stroke();
            break;
        }
        case 'CAN': {
            _vStripes(ctx, r, ['#FF0000', '#FFFFFF', '#FF0000'], [1, 2, 1]);
            // Maple Leaf
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.46);
            ctx.lineTo(r * 0.12, -r * 0.22);
            ctx.lineTo(r * 0.34, -r * 0.26);
            ctx.lineTo(r * 0.24, -r * 0.02);
            ctx.lineTo(r * 0.38, r * 0.08);
            ctx.lineTo(r * 0.12, r * 0.18);
            ctx.lineTo(r * 0.05, r * 0.42);
            ctx.lineTo(-r * 0.05, r * 0.42);
            ctx.lineTo(-r * 0.12, r * 0.18);
            ctx.lineTo(-r * 0.38, r * 0.08);
            ctx.lineTo(-r * 0.24, -r * 0.02);
            ctx.lineTo(-r * 0.34, -r * 0.26);
            ctx.lineTo(-r * 0.12, -r * 0.22);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'AUS': {
            ctx.fillStyle = '#00008B';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            // Mini Union Jack in upper-left canton
            ctx.save();
            ctx.beginPath();
            ctx.rect(-r, -r, r * 1.05, r * 0.95);
            ctx.clip();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = r * 0.2;
            ctx.beginPath();
            ctx.moveTo(-r, -r); ctx.lineTo(r * 0.05, -r * 0.05);
            ctx.moveTo(r * 0.05, -r); ctx.lineTo(-r, -r * 0.05);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-r * 0.56, -r, r * 0.18, r);
            ctx.fillRect(-r, -r * 0.62, r * 1.05, r * 0.18);
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(-r * 0.52, -r, r * 0.1, r);
            ctx.fillRect(-r, -r * 0.58, r * 1.05, r * 0.1);
            ctx.restore();
            // Commonwealth & Southern Cross stars
            ctx.fillStyle = '#FFFFFF';
            _drawStar(ctx, -r * 0.45, r * 0.4, r * 0.2, r * 0.09, 7);
            _drawStar(ctx, r * 0.42, -r * 0.44, r * 0.13, r * 0.06, 7);
            _drawStar(ctx, r * 0.64, -r * 0.06, r * 0.12, r * 0.055, 7);
            _drawStar(ctx, r * 0.26, 0.02 * r, r * 0.12, r * 0.055, 7);
            _drawStar(ctx, r * 0.44, r * 0.46, r * 0.14, r * 0.06, 7);
            break;
        }
        case 'NGA': {
            _vStripes(ctx, r, ['#008751', '#FFFFFF', '#008751']);
            break;
        }
        case 'MAR': {
            ctx.fillStyle = '#C1272D';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            // Green pentagram
            ctx.strokeStyle = '#006233';
            ctx.lineWidth = Math.max(1.5, r * 0.11);
            const pts = [];
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                pts.push([Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46]);
            }
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[2][0], pts[2][1]);
            ctx.lineTo(pts[4][0], pts[4][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            ctx.lineTo(pts[3][0], pts[3][1]);
            ctx.closePath();
            ctx.stroke();
            break;
        }
        case 'EGY': {
            _hStripes(ctx, r, ['#CE1126', '#FFFFFF', '#111111']);
            // Golden Eagle of Saladin
            ctx.fillStyle = '#C09300';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.22);
            ctx.lineTo(r * 0.18, -r * 0.04);
            ctx.lineTo(r * 0.12, r * 0.22);
            ctx.lineTo(-r * 0.12, r * 0.22);
            ctx.lineTo(-r * 0.18, -r * 0.04);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'TUR': {
            ctx.fillStyle = '#E30A17';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            _drawCrescentAndStar(ctx, -r * 0.14, 0, r * 0.44, '#E30A17', '#FFFFFF', r * 0.36, 0, r * 0.22);
            break;
        }
        case 'CHN': {
            ctx.fillStyle = '#DE2910';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#FFDE00';
            _drawStar(ctx, -r * 0.4, -r * 0.22, r * 0.3, r * 0.12, 5);
            _drawStar(ctx, 0.04 * r, -r * 0.48, r * 0.1, r * 0.045, 5);
            _drawStar(ctx, 0.18 * r, -r * 0.24, r * 0.1, r * 0.045, 5);
            _drawStar(ctx, 0.16 * r, 0.04 * r, r * 0.1, r * 0.045, 5);
            _drawStar(ctx, 0.0 * r, 0.22 * r, r * 0.1, r * 0.045, 5);
            break;
        }
        case 'IDN': {
            _hStripes(ctx, r, ['#CE1126', '#FFFFFF']);
            break;
        }
        case 'PAK': {
            _vStripes(ctx, r, ['#FFFFFF', '#01411C'], [1, 3]);
            _drawCrescentAndStar(ctx, r * 0.18, 0.04 * r, r * 0.38, '#01411C', '#FFFFFF', r * 0.46, -r * 0.18, r * 0.16);
            break;
        }
        case 'BAN': {
            ctx.fillStyle = '#006A4E';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#F42A41';
            ctx.beginPath();
            ctx.arc(-r * 0.08, 0, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'KSA': {
            ctx.fillStyle = '#006C35';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            // Stylized calligraphy waves & white sword
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineCap = 'round';
            ctx.lineWidth = Math.max(1.6, r * 0.09);
            ctx.beginPath();
            ctx.moveTo(-r * 0.56, -r * 0.18);
            ctx.bezierCurveTo(-r * 0.25, -r * 0.36, r * 0.2, 0.02 * r, r * 0.56, -r * 0.16);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-r * 0.44, r * 0.02);
            ctx.lineTo(r * 0.44, r * 0.02);
            ctx.stroke();
            // Sword
            ctx.lineWidth = Math.max(1.5, r * 0.085);
            ctx.beginPath();
            ctx.moveTo(-r * 0.52, r * 0.32);
            ctx.lineTo(r * 0.48, r * 0.32);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(r * 0.32, r * 0.22, r * 0.08, r * 0.2);
            break;
        }
        case 'NED': {
            _hStripes(ctx, r, ['#AE1C28', '#FFFFFF', '#21468B']);
            break;
        }
        case 'BEL': {
            _vStripes(ctx, r, ['#111111', '#FDDA24', '#EF3340']);
            break;
        }
        case 'CRO': {
            _hStripes(ctx, r, ['#FF0000', '#FFFFFF', '#171796']);
            // Iconic red-white checkered shield
            const cs = r * 0.14;
            const sx = -cs * 2;
            const sy = -cs * 2;
            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 4; col++) {
                    ctx.fillStyle = (row + col) % 2 === 0 ? '#FF0000' : '#FFFFFF';
                    ctx.fillRect(sx + col * cs, sy + row * cs, cs + 0.3, cs + 0.3);
                }
            }
            ctx.strokeStyle = '#171796';
            ctx.lineWidth = Math.max(0.8, r * 0.045);
            ctx.strokeRect(sx, sy, cs * 4, cs * 4);
            break;
        }
        case 'URU': {
            const stripeCount = 9;
            const sh = (r * 2) / stripeCount;
            for (let i = 0; i < stripeCount; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#0038A8';
                ctx.fillRect(-r, -r + i * sh, r * 2, sh + 0.5);
            }
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-r, -r, r * 1.05, r * 1.05);
            ctx.fillStyle = '#FCD116';
            _drawStar(ctx, -r * 0.44, -r * 0.44, r * 0.32, r * 0.17, 10);
            ctx.beginPath();
            ctx.arc(-r * 0.44, -r * 0.44, r * 0.16, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'COL': {
            _hStripes(ctx, r, ['#FCD116', '#003893', '#CE1126'], [2, 1, 1]);
            break;
        }
        case 'POL': {
            _hStripes(ctx, r, ['#FFFFFF', '#DC143C']);
            break;
        }
        case 'SWE': {
            ctx.fillStyle = '#006AA7';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#FECC02';
            ctx.fillRect(-r * 0.38, -r, r * 0.34, r * 2);
            ctx.fillRect(-r, -r * 0.17, r * 2, r * 0.34);
            break;
        }
        case 'SUI': {
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-r * 0.18, -r * 0.55, r * 0.36, r * 1.1);
            ctx.fillRect(-r * 0.55, -r * 0.18, r * 1.1, r * 0.36);
            break;
        }
        default: {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(-r, -r, r * 2, r * 2);
        }
    }

    ctx.restore();
}

// Offscreen sprite & DataURL cache for high-FPS canvas rendering & crisp UI flags
const _flagCanvasCache = new Map();
const _flagUrlCache = new Map();

function getFlagSprite(code, size = 72) {
    const key = `${code}_${size}`;
    if (_flagCanvasCache.has(key)) return _flagCanvasCache.get(key);

    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const r = size / 2 - 1;
    ctx.translate(size / 2, size / 2);
    drawFlag(ctx, code, r);

    // Subtle 3D marble shading baked onto sprite
    const shade = ctx.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.08, 0, 0, r);
    shade.addColorStop(0, 'rgba(255,255,255,0.42)');
    shade.addColorStop(0.32, 'rgba(255,255,255,0.06)');
    shade.addColorStop(0.72, 'rgba(0,0,0,0.08)');
    shade.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlight dot
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.24, r * 0.13, -0.55, 0, Math.PI * 2);
    ctx.fill();

    _flagCanvasCache.set(key, c);
    return c;
}

function getFlagDataUrl(code) {
    if (_flagUrlCache.has(code)) return _flagUrlCache.get(code);
    const sprite = getFlagSprite(code, 48);
    const url = sprite.toDataURL('image/png');
    _flagUrlCache.set(code, url);
    return url;
}
