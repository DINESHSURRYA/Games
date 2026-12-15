// World Cup Knockout Live — Rosters, Stadium Themes & Procedural Canvas Crest/Flag Renderer
// Zero Windows emoji flag dependencies — every national flag and club crest is vector-drawn on Canvas!

const WORLDCUP_TEAMS = [
    {
        id: 'arg', code: 'ARG', name: 'Argentina',
        primary: '#75aadb', secondary: '#ffffff', accent: '#f6b40e', kitText: '#0f172a',
        rating: 94, striker: { name: 'MESSI', num: 10 }, keeper: { name: 'MARTINEZ', num: 23 },
        badge: { kind: 'flag_arg' }
    },
    {
        id: 'fra', code: 'FRA', name: 'France',
        primary: '#002654', secondary: '#ffffff', accent: '#ed2939', kitText: '#ffffff',
        rating: 94, striker: { name: 'MBAPPE', num: 10 }, keeper: { name: 'MAIGNAN', num: 16 },
        badge: { kind: 'tricolor_v', colors: ['#002395', '#ffffff', '#ed2939'] }
    },
    {
        id: 'bra', code: 'BRA', name: 'Brazil',
        primary: '#ffdf00', secondary: '#009c3b', accent: '#002776', kitText: '#002776',
        rating: 92, striker: { name: 'VINI JR', num: 7 }, keeper: { name: 'ALISSON', num: 1 },
        badge: { kind: 'flag_bra' }
    },
    {
        id: 'eng', code: 'ENG', name: 'England',
        primary: '#ffffff', secondary: '#ce1124', accent: '#1e3a8a', kitText: '#0f172a',
        rating: 91, striker: { name: 'KANE', num: 9 }, keeper: { name: 'PICKFORD', num: 1 },
        badge: { kind: 'flag_eng' }
    },
    {
        id: 'esp', code: 'ESP', name: 'Spain',
        primary: '#aa151b', secondary: '#f1bf00', accent: '#facc15', kitText: '#ffffff',
        rating: 93, striker: { name: 'YAMAL', num: 19 }, keeper: { name: 'SIMON', num: 23 },
        badge: { kind: 'flag_esp' }
    },
    {
        id: 'por', code: 'POR', name: 'Portugal',
        primary: '#d80027', secondary: '#006600', accent: '#ffda44', kitText: '#ffffff',
        rating: 91, striker: { name: 'RONALDO', num: 7 }, keeper: { name: 'COSTA', num: 99 },
        badge: { kind: 'flag_por' }
    },
    {
        id: 'ger', code: 'GER', name: 'Germany',
        primary: '#ffffff', secondary: '#111111', accent: '#ffce00', kitText: '#111111',
        rating: 90, striker: { name: 'MUSIALA', num: 10 }, keeper: { name: 'NEUER', num: 1 },
        badge: { kind: 'tricolor_h', colors: ['#111111', '#dd0000', '#ffce00'] }
    },
    {
        id: 'ned', code: 'NED', name: 'Netherlands',
        primary: '#ff6b00', secondary: '#111827', accent: '#21468b', kitText: '#111827',
        rating: 89, striker: { name: 'GAKPO', num: 11 }, keeper: { name: 'VAN DIJK', num: 4 },
        badge: { kind: 'tricolor_h', colors: ['#ae1c28', '#ffffff', '#21468b'] }
    },
    {
        id: 'ita', code: 'ITA', name: 'Italy',
        primary: '#0066cc', secondary: '#ffffff', accent: '#009246', kitText: '#ffffff',
        rating: 88, striker: { name: 'CHIESA', num: 14 }, keeper: { name: 'DONNA', num: 1 },
        badge: { kind: 'tricolor_v', colors: ['#009246', '#ffffff', '#ce2b37'] }
    },
    {
        id: 'cro', code: 'CRO', name: 'Croatia',
        primary: '#ef4444', secondary: '#ffffff', accent: '#1d4ed8', kitText: '#111827',
        rating: 87, striker: { name: 'MODRIC', num: 10 }, keeper: { name: 'LIVAKOVIC', num: 1 },
        badge: { kind: 'flag_cro' }
    },
    {
        id: 'mar', code: 'MAR', name: 'Morocco',
        primary: '#c1272d', secondary: '#006233', accent: '#facc15', kitText: '#ffffff',
        rating: 87, striker: { name: 'HAKIMI', num: 2 }, keeper: { name: 'BONO', num: 1 },
        badge: { kind: 'flag_mar' }
    },
    {
        id: 'jpn', code: 'JPN', name: 'Japan',
        primary: '#1d4ed8', secondary: '#ffffff', accent: '#bc002d', kitText: '#ffffff',
        rating: 86, striker: { name: 'MITOMA', num: 7 }, keeper: { name: 'SUZUKI', num: 1 },
        badge: { kind: 'flag_jpn' }
    },
    {
        id: 'usa', code: 'USA', name: 'USA',
        primary: '#1e3a8a', secondary: '#ffffff', accent: '#dc2626', kitText: '#ffffff',
        rating: 85, striker: { name: 'PULISIC', num: 10 }, keeper: { name: 'TURNER', num: 1 },
        badge: { kind: 'flag_usa' }
    },
    {
        id: 'mex', code: 'MEX', name: 'Mexico',
        primary: '#006847', secondary: '#ffffff', accent: '#ce1126', kitText: '#ffffff',
        rating: 85, striker: { name: 'GIMENEZ', num: 9 }, keeper: { name: 'OCHOA', num: 13 },
        badge: { kind: 'flag_mex' }
    },
    {
        id: 'ind', code: 'IND', name: 'India',
        primary: '#0ea5e9', secondary: '#ff9933', accent: '#138808', kitText: '#ffffff',
        rating: 84, striker: { name: 'CHHETRI', num: 11 }, keeper: { name: 'GURPREET', num: 1 },
        badge: { kind: 'flag_ind' }
    },
    {
        id: 'uru', code: 'URU', name: 'Uruguay',
        primary: '#38bdf8', secondary: '#ffffff', accent: '#facc15', kitText: '#0f172a',
        rating: 88, striker: { name: 'VALVERDE', num: 15 }, keeper: { name: 'ROCHET', num: 1 },
        badge: { kind: 'flag_uru' }
    }
];

const UCL_TEAMS = [
    {
        id: 'rma', code: 'RMA', name: 'Real Madrid',
        primary: '#f8fafc', secondary: '#facc15', accent: '#6366f1', kitText: '#0f172a',
        rating: 95, striker: { name: 'BELLINGHAM', num: 5 }, keeper: { name: 'COURTOIS', num: 1 },
        badge: { kind: 'club_sash', bg: '#ffffff', sash: '#4f46e5', rim: '#facc15', crown: true }
    },
    {
        id: 'mci', code: 'MCI', name: 'Man City',
        primary: '#6cabdd', secondary: '#ffffff', accent: '#1c2c5b', kitText: '#0f172a',
        rating: 94, striker: { name: 'HAALAND', num: 9 }, keeper: { name: 'EDERSON', num: 31 },
        badge: { kind: 'club_ship', bg: '#6cabdd', accent: '#1c2c5b', gold: '#facc15' }
    },
    {
        id: 'bar', code: 'BAR', name: 'Barcelona',
        primary: '#a50044', secondary: '#004d98', accent: '#edbb00', kitText: '#ffffff',
        rating: 93, striker: { name: 'PEDRI', num: 8 }, keeper: { name: 'TER STEGEN', num: 1 },
        badge: { kind: 'club_stripes', c1: '#a50044', c2: '#004d98', band: '#edbb00', stripes: 5 }
    },
    {
        id: 'bay', code: 'BAY', name: 'Bayern',
        primary: '#dc052d', secondary: '#ffffff', accent: '#0066b2', kitText: '#ffffff',
        rating: 92, striker: { name: 'KANE', num: 9 }, keeper: { name: 'NEUER', num: 1 },
        badge: { kind: 'club_diamond', outer: '#dc052d', c1: '#0066b2', c2: '#ffffff' }
    },
    {
        id: 'liv', code: 'LIV', name: 'Liverpool',
        primary: '#c8102e', secondary: '#f6eb61', accent: '#00b2a9', kitText: '#ffffff',
        rating: 92, striker: { name: 'SALAH', num: 11 }, keeper: { name: 'ALISSON', num: 1 },
        badge: { kind: 'club_crest_star', bg: '#c8102e', fg: '#f6eb61', ring: '#00b2a9' }
    },
    {
        id: 'ars', code: 'ARS', name: 'Arsenal',
        primary: '#ef0107', secondary: '#ffffff', accent: '#9c824a', kitText: '#ffffff',
        rating: 91, striker: { name: 'SAKA', num: 7 }, keeper: { name: 'RAYA', num: 22 },
        badge: { kind: 'club_shield', bg: '#ef0107', half: '#9c0d16', accent: '#facc15' }
    },
    {
        id: 'psg', code: 'PSG', name: 'PSG',
        primary: '#004170', secondary: '#da291c', accent: '#ffffff', kitText: '#ffffff',
        rating: 91, striker: { name: 'DEMBELE', num: 10 }, keeper: { name: 'DONNA', num: 99 },
        badge: { kind: 'club_tower', bg: '#004170', accent: '#da291c', white: '#ffffff' }
    },
    {
        id: 'int', code: 'INT', name: 'Inter',
        primary: '#010e80', secondary: '#111827', accent: '#facc15', kitText: '#ffffff',
        rating: 90, striker: { name: 'LAUTARO', num: 10 }, keeper: { name: 'SOMMER', num: 1 },
        badge: { kind: 'club_stripes', c1: '#00529f', c2: '#0f172a', band: '#facc15', stripes: 5 }
    },
    {
        id: 'acm', code: 'ACM', name: 'AC Milan',
        primary: '#fb090b', secondary: '#111111', accent: '#facc15', kitText: '#ffffff',
        rating: 88, striker: { name: 'LEAO', num: 10 }, keeper: { name: 'MAIGNAN', num: 16 },
        badge: { kind: 'club_stripes', c1: '#fb090b', c2: '#111111', band: '#ffffff', stripes: 5 }
    },
    {
        id: 'bvb', code: 'BVB', name: 'Dortmund',
        primary: '#fde100', secondary: '#111111', accent: '#ffffff', kitText: '#111111',
        rating: 88, striker: { name: 'ADEYEMI', num: 27 }, keeper: { name: 'KOBEL', num: 1 },
        badge: { kind: 'club_circle_ring', bg: '#fde100', ring: '#111111', text: 'BVB' }
    },
    {
        id: 'che', code: 'CHE', name: 'Chelsea',
        primary: '#034694', secondary: '#ffffff', accent: '#dba111', kitText: '#ffffff',
        rating: 88, striker: { name: 'PALMER', num: 20 }, keeper: { name: 'SANCHEZ', num: 1 },
        badge: { kind: 'club_crest_star', bg: '#034694', fg: '#ffffff', ring: '#dba111' }
    },
    {
        id: 'mun', code: 'MUN', name: 'Man Utd',
        primary: '#da291c', secondary: '#fbe122', accent: '#111111', kitText: '#ffffff',
        rating: 87, striker: { name: 'BRUNO', num: 8 }, keeper: { name: 'ONANA', num: 24 },
        badge: { kind: 'club_shield', bg: '#da291c', half: '#991b1b', accent: '#fbe122' }
    },
    {
        id: 'juv', code: 'JUV', name: 'Juventus',
        primary: '#f8fafc', secondary: '#111111', accent: '#facc15', kitText: '#111111',
        badge: { kind: 'club_stripes', c1: '#ffffff', c2: '#111111', band: '#facc15', stripes: 6 },
        rating: 87, striker: { name: 'VLAHOVIC', num: 9 }, keeper: { name: 'DI GREG', num: 29 }
    },
    {
        id: 'atm', code: 'ATM', name: 'Atletico',
        primary: '#cb3524', secondary: '#ffffff', accent: '#272e61', kitText: '#ffffff',
        rating: 88, striker: { name: 'ALVAREZ', num: 19 }, keeper: { name: 'OBLAK', num: 13 },
        badge: { kind: 'club_stripes', c1: '#cb3524', c2: '#ffffff', band: '#272e61', stripes: 5 }
    },
    {
        id: 'nap', code: 'NAP', name: 'Napoli',
        primary: '#00a3e0', secondary: '#ffffff', accent: '#003c82', kitText: '#ffffff',
        rating: 86, striker: { name: 'KVARA', num: 77 }, keeper: { name: 'MERET', num: 1 },
        badge: { kind: 'club_circle_ring', bg: '#00a3e0', ring: '#003c82', text: 'N' }
    },
    {
        id: 'ben', code: 'BEN', name: 'Benfica',
        primary: '#e83030', secondary: '#ffffff', accent: '#facc15', kitText: '#ffffff',
        rating: 86, striker: { name: 'DI MARIA', num: 11 }, keeper: { name: 'TRUBIN', num: 1 },
        badge: { kind: 'club_sash', bg: '#e83030', sash: '#ffffff', rim: '#facc15', crown: false }
    }
];

const STADIUM_ORDER = ['lusail', 'bernabeu', 'wembley', 'cyber'];

const STADIUMS = {
    lusail: {
        id: 'lusail',
        name: 'Lusail Gold',
        icon: '🏟️',
        tagline: 'World Cup Final Desert Floodlights!',
        surroundTop: '#161005',
        surroundBot: '#291c08',
        turfA: '#136b38',
        turfB: '#167a40',
        lineColor: 'rgba(255, 250, 230, 0.88)',
        lineGlow: 'rgba(250, 204, 21, 0.35)',
        floodlight: 'rgba(253, 224, 71, 0.16)',
        accent: '#facc15',
        ambient: 'gold_dust',
        netColor: 'rgba(255, 252, 240, 0.72)'
    },
    bernabeu: {
        id: 'bernabeu',
        name: 'Bernabéu Night',
        icon: '🌟',
        tagline: 'Electric Champions League European Night!',
        surroundTop: '#060c1f',
        surroundBot: '#0f1d45',
        turfA: '#0f5c36',
        turfB: '#126b3f',
        lineColor: 'rgba(235, 245, 255, 0.9)',
        lineGlow: 'rgba(56, 189, 248, 0.42)',
        floodlight: 'rgba(125, 211, 252, 0.17)',
        accent: '#38bdf8',
        ambient: 'ucl_stars',
        netColor: 'rgba(224, 242, 254, 0.72)'
    },
    wembley: {
        id: 'wembley',
        name: 'Wembley Rain',
        icon: '🌧️',
        tagline: 'Stormy Classic Wembley Cup Drama!',
        surroundTop: '#09141d',
        surroundBot: '#142736',
        turfA: '#0d4e34',
        turfB: '#115d3e',
        lineColor: 'rgba(230, 244, 255, 0.85)',
        lineGlow: 'rgba(148, 163, 184, 0.35)',
        floodlight: 'rgba(203, 213, 225, 0.16)',
        accent: '#34d399',
        ambient: 'rain',
        netColor: 'rgba(226, 232, 240, 0.68)'
    },
    cyber: {
        id: 'cyber',
        name: 'Cyber Pitch',
        icon: '⚡',
        tagline: 'Neon Synthwave Hyper-Arena 2099!',
        surroundTop: '#080517',
        surroundBot: '#1c0933',
        turfA: '#0a162b',
        turfB: '#0f1f3d',
        lineColor: '#00f5d4',
        lineGlow: 'rgba(0, 245, 212, 0.72)',
        floodlight: 'rgba(244, 63, 94, 0.16)',
        accent: '#00f5d4',
        ambient: 'cyber_grid',
        netColor: 'rgba(0, 245, 212, 0.65)'
    }
};

function drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
    ctx.save();
    ctx.beginPath();
    let rot = -Math.PI / 2;
    const step = Math.PI / spikes;
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
}

/**
 * Draws a crisp, glossy procedural circular flag or club crest centered at (0, 0) with radius r.
 * Call after ctx.translate(x, y).
 */
function drawTeamBadge(ctx, team, r) {
    if (!team) return;
    const b = team.badge || { kind: 'tricolor_h', colors: [team.primary, team.secondary, team.accent] };

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    // Base fill
    ctx.fillStyle = team.primary || '#1e293b';
    ctx.fillRect(-r, -r, r * 2, r * 2);

    switch (b.kind) {
        case 'tricolor_v': {
            const w = (r * 2) / 3;
            b.colors.forEach((c, i) => {
                ctx.fillStyle = c;
                ctx.fillRect(-r + i * w, -r, w + 0.6, r * 2);
            });
            break;
        }
        case 'tricolor_h': {
            const h = (r * 2) / 3;
            b.colors.forEach((c, i) => {
                ctx.fillStyle = c;
                ctx.fillRect(-r, -r + i * h, r * 2, h + 0.6);
            });
            break;
        }
        case 'flag_arg': {
            const h = (r * 2) / 3;
            ctx.fillStyle = '#75aadb';
            ctx.fillRect(-r, -r, r * 2, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r, -r + h, r * 2, h);
            ctx.fillStyle = '#75aadb';
            ctx.fillRect(-r, -r + h * 2, r * 2, h + 1);
            // Sun of May
            ctx.fillStyle = '#f6b40e';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = Math.max(1, r * 0.05);
            ctx.stroke();
            break;
        }
        case 'flag_bra': {
            ctx.fillStyle = '#009c3b';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#ffdf00';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.72);
            ctx.lineTo(r * 0.82, 0);
            ctx.lineTo(0, r * 0.72);
            ctx.lineTo(-r * 0.82, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#002776';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.2, r * 0.09);
            ctx.beginPath();
            ctx.arc(0, r * 0.32, r * 0.5, -Math.PI * 0.78, -Math.PI * 0.22);
            ctx.stroke();
            break;
        }
        case 'flag_eng': {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#ce1124';
            ctx.fillRect(-r * 0.22, -r, r * 0.44, r * 2);
            ctx.fillRect(-r, -r * 0.22, r * 2, r * 0.44);
            break;
        }
        case 'flag_esp': {
            ctx.fillStyle = '#aa151b';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#f1bf00';
            ctx.fillRect(-r, -r * 0.46, r * 2, r * 0.92);
            // Emblem
            ctx.fillStyle = '#aa151b';
            ctx.fillRect(-r * 0.34, -r * 0.2, r * 0.26, r * 0.4);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-r * 0.34, -r * 0.28, r * 0.26, r * 0.1);
            break;
        }
        case 'flag_por': {
            ctx.fillStyle = '#006600';
            ctx.fillRect(-r, -r, r * 0.85, r * 2);
            ctx.fillStyle = '#d80027';
            ctx.fillRect(-r * 0.15, -r, r * 1.15, r * 2);
            ctx.fillStyle = '#ffda44';
            ctx.beginPath();
            ctx.arc(-r * 0.15, 0, r * 0.32, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#d80027';
            ctx.fillRect(-r * 0.27, -r * 0.16, r * 0.24, r * 0.32);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r * 0.22, -r * 0.1, r * 0.14, r * 0.2);
            break;
        }
        case 'flag_cro': {
            const h = (r * 2) / 3;
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-r, -r, r * 2, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r, -r + h, r * 2, h);
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(-r, -r + h * 2, r * 2, h + 1);
            // Checkerboard shield
            const cs = r * 0.18;
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    ctx.fillStyle = (row + col) % 2 === 0 ? '#ef4444' : '#ffffff';
                    ctx.fillRect(-cs * 1.5 + col * cs, -cs * 1.5 + row * cs, cs, cs);
                }
            }
            break;
        }
        case 'flag_mar': {
            ctx.fillStyle = '#c1272d';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            // Green pentagram star
            ctx.strokeStyle = '#006233';
            ctx.lineWidth = Math.max(1.6, r * 0.13);
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const idx = (i * 2) % 5;
                const ang = -Math.PI / 2 + (idx * Math.PI * 2) / 5;
                const px = Math.cos(ang) * r * 0.48;
                const py = Math.sin(ang) * r * 0.48;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            break;
        }
        case 'flag_jpn': {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#bc002d';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'flag_usa': {
            const stripes = 7;
            const sh = (r * 2) / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#b22234' : '#ffffff';
                ctx.fillRect(-r, -r + i * sh, r * 2, sh + 0.5);
            }
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(-r, -r, r * 1.05, r * 1.05);
            ctx.fillStyle = '#ffffff';
            for (let ry = 0; ry < 3; ry++) {
                for (let cx = 0; cx < 3; cx++) {
                    ctx.beginPath();
                    ctx.arc(-r * 0.72 + cx * r * 0.28, -r * 0.72 + ry * r * 0.28, r * 0.065, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            break;
        }
        case 'flag_mex': {
            const w = (r * 2) / 3;
            ctx.fillStyle = '#006847';
            ctx.fillRect(-r, -r, w, r * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r + w, -r, w, r * 2);
            ctx.fillStyle = '#ce1126';
            ctx.fillRect(-r + w * 2, -r, w + 1, r * 2);
            ctx.fillStyle = '#854d0e';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'flag_ind': {
            const h = (r * 2) / 3;
            ctx.fillStyle = '#ff9933';
            ctx.fillRect(-r, -r, r * 2, h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r, -r + h, r * 2, h);
            ctx.fillStyle = '#138808';
            ctx.fillRect(-r, -r + h * 2, r * 2, h + 1);
            // Ashoka Chakra
            ctx.strokeStyle = '#000080';
            ctx.lineWidth = Math.max(1.2, r * 0.075);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.23, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * r * 0.23, Math.sin(a) * r * 0.23);
                ctx.stroke();
            }
            break;
        }
        case 'flag_uru': {
            const stripes = 7;
            const sh = (r * 2) / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#0038a8';
                ctx.fillRect(-r, -r + i * sh, r * 2, sh + 0.5);
            }
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-r, -r, r * 0.96, r * 0.96);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(-r * 0.48, -r * 0.48, r * 0.24, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 'club_sash': {
            ctx.fillStyle = b.bg;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.strokeStyle = b.sash;
            ctx.lineWidth = r * 0.42;
            ctx.beginPath();
            ctx.moveTo(-r, -r);
            ctx.lineTo(r, r);
            ctx.stroke();
            if (b.crown) {
                ctx.fillStyle = b.rim;
                ctx.beginPath();
                ctx.moveTo(-r * 0.35, -r * 0.25);
                ctx.lineTo(-r * 0.22, -r * 0.55);
                ctx.lineTo(0, -r * 0.34);
                ctx.lineTo(r * 0.22, -r * 0.55);
                ctx.lineTo(r * 0.35, -r * 0.25);
                ctx.closePath();
                ctx.fill();
            }
            ctx.strokeStyle = b.rim;
            ctx.lineWidth = Math.max(1.5, r * 0.14);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
            ctx.stroke();
            break;
        }
        case 'club_ship': {
            ctx.fillStyle = b.bg;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = b.accent;
            ctx.fillRect(-r, r * 0.15, r * 2, r);
            ctx.fillStyle = b.gold;
            ctx.beginPath();
            ctx.moveTo(-r * 0.46, r * 0.12);
            ctx.lineTo(r * 0.46, r * 0.12);
            ctx.lineTo(r * 0.32, r * 0.42);
            ctx.lineTo(-r * 0.32, r * 0.42);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.52);
            ctx.lineTo(r * 0.35, r * 0.04);
            ctx.lineTo(-r * 0.28, r * 0.04);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'club_stripes': {
            const n = b.stripes || 5;
            const sw = (r * 2) / n;
            for (let i = 0; i < n; i++) {
                ctx.fillStyle = i % 2 === 0 ? b.c1 : b.c2;
                ctx.fillRect(-r + i * sw, -r, sw + 0.6, r * 2);
            }
            if (b.band) {
                ctx.fillStyle = b.band;
                ctx.fillRect(-r, -r * 0.15, r * 2, r * 0.3);
            }
            break;
        }
        case 'club_diamond': {
            ctx.fillStyle = b.outer;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = b.c2;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.rotate(Math.PI / 6);
            ctx.fillStyle = b.c1;
            const step = r * 0.36;
            for (let y = -r * 1.4; y < r * 1.4; y += step) {
                for (let x = -r * 1.4; x < r * 1.4; x += step) {
                    if ((Math.round(x / step) + Math.round(y / step)) % 2 === 0) {
                        ctx.fillRect(x, y, step, step);
                    }
                }
            }
            ctx.restore();
            break;
        }
        case 'club_crest_star': {
            ctx.fillStyle = b.bg;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.strokeStyle = b.ring;
            ctx.lineWidth = Math.max(1.5, r * 0.16);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
            ctx.stroke();
            drawStar(ctx, 0, 0, 5, r * 0.48, r * 0.22, b.fg);
            break;
        }
        case 'club_shield': {
            ctx.fillStyle = b.bg;
            ctx.fillRect(-r, -r, r, r * 2);
            ctx.fillStyle = b.half;
            ctx.fillRect(0, -r, r, r * 2);
            ctx.strokeStyle = b.accent;
            ctx.lineWidth = Math.max(1.6, r * 0.15);
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.65);
            ctx.lineTo(r * 0.52, -r * 0.32);
            ctx.lineTo(r * 0.36, r * 0.42);
            ctx.lineTo(0, r * 0.66);
            ctx.lineTo(-r * 0.36, r * 0.42);
            ctx.lineTo(-r * 0.52, -r * 0.32);
            ctx.closePath();
            ctx.stroke();
            break;
        }
        case 'club_tower': {
            ctx.fillStyle = b.bg;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.strokeStyle = b.white;
            ctx.lineWidth = Math.max(1.2, r * 0.11);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = b.accent;
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.58);
            ctx.lineTo(r * 0.38, r * 0.52);
            ctx.lineTo(r * 0.18, r * 0.52);
            ctx.lineTo(0, r * 0.12);
            ctx.lineTo(-r * 0.18, r * 0.52);
            ctx.lineTo(-r * 0.38, r * 0.52);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'club_circle_ring': {
            ctx.fillStyle = b.bg;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.strokeStyle = b.ring;
            ctx.lineWidth = Math.max(1.5, r * 0.18);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = b.ring;
            ctx.font = `900 ${Math.round(r * 0.64)}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.text || team.code, 0, r * 0.04);
            break;
        }
        default: {
            ctx.fillStyle = team.primary;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            break;
        }
    }

    // Glossy 3D dome highlight
    const gloss = ctx.createRadialGradient(-r * 0.32, -r * 0.36, r * 0.08, 0, 0, r * 1.05);
    gloss.addColorStop(0, 'rgba(255,255,255,0.48)');
    gloss.addColorStop(0.45, 'rgba(255,255,255,0.08)');
    gloss.addColorStop(0.82, 'rgba(0,0,0,0.12)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = gloss;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    ctx.restore();

    // Metallic rim
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = Math.max(1.2, r * 0.1);
    ctx.stroke();
    ctx.restore();
}

const _badgeCache = new Map();

function getTeamBadgeDataURL(team, size = 36) {
    if (!team) return '';
    const key = `${team.id}_${size}`;
    if (_badgeCache.has(key)) return _badgeCache.get(key);
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2);
    drawTeamBadge(ctx, team, size * 0.45);
    const url = c.toDataURL();
    _badgeCache.set(key, url);
    return url;
}

function getAllTeamsMap() {
    const map = {};
    for (const t of WORLDCUP_TEAMS) map[t.id] = t;
    for (const t of UCL_TEAMS) map[t.id] = t;
    return map;
}
