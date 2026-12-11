// Level generator guaranteeing 100% solvability via reverse-shuffle from solved state

class LevelGenerator {
    static ALL_COLORS = [
        { id: 'yellow', name: 'Sunny Amber', hex: '#f59e0b', dark: '#b45309', light: '#fde68a' },
        { id: 'gold',   name: 'Antique Gold', hex: '#d97706', dark: '#92400e', light: '#fef3c7' },
        { id: 'green',  name: 'Forest Jade', hex: '#10b981', dark: '#047857', light: '#a7f3d0' },
        { id: 'red',    name: 'Ruby Lacquer', hex: '#ef4444', dark: '#b91c1c', light: '#fecaca' },
        { id: 'blue',   name: 'Cobalt Sky',  hex: '#2563eb', dark: '#1d4ed8', light: '#bfdbfe' },
        { id: 'black',  name: 'Obsidian Wood', hex: '#334155', dark: '#0f172a', light: '#94a3b8' },
        { id: 'purple', name: 'Royal Plum',  hex: '#8b5cf6', dark: '#6d28d9', light: '#ddd6fe' },
        { id: 'orange', name: 'Burnt Ochre', hex: '#ea580c', dark: '#9a3412', light: '#ffedd5' }
    ];

    static getColorObj(colorId) {
        return this.ALL_COLORS.find(c => c.id === colorId) || this.ALL_COLORS[0];
    }

    // Generates a random guaranteed solvable puzzle
    static generate(colorCount = 3, capacity = 4, emptyRods = 1, shuffleMoves = 30) {
        const selectedColors = this.ALL_COLORS.slice(0, colorCount).map(c => c.id);
        const totalRods = colorCount + emptyRods;

        // 1. Start with solved state
        const rods = [];
        for (let i = 0; i < colorCount; i++) {
            const rod = [];
            for (let k = 0; k < capacity; k++) {
                rod.push(selectedColors[i]);
            }
            rods.push(rod);
        }
        for (let i = 0; i < emptyRods; i++) {
            rods.push([]);
        }

        // 2. Perform reverse random moves
        let movesMade = 0;
        let lastFrom = -1;
        let lastTo = -1;

        for (let step = 0; step < shuffleMoves * 3 && movesMade < shuffleMoves; step++) {
            // Pick a non-empty rod
            const nonEmpties = [];
            for (let i = 0; i < totalRods; i++) {
                if (rods[i].length > 0) nonEmpties.push(i);
            }
            if (nonEmpties.length === 0) break;

            const fromIdx = nonEmpties[Math.floor(Math.random() * nonEmpties.length)];

            // Pick a destination with space (and not immediately undoing previous move)
            const availableTargets = [];
            for (let j = 0; j < totalRods; j++) {
                if (j !== fromIdx && rods[j].length < capacity) {
                    if (fromIdx === lastTo && j === lastFrom) continue; // avoid immediate flip-flop
                    availableTargets.push(j);
                }
            }
            if (availableTargets.length === 0) continue;

            const toIdx = availableTargets[Math.floor(Math.random() * availableTargets.length)];

            // Move bead
            const bead = rods[fromIdx].pop();
            rods[toIdx].push(bead);

            lastFrom = fromIdx;
            lastTo = toIdx;
            movesMade++;
        }

        // Ensure state is not already solved or trivially uniform
        let isSolved = true;
        for (let r of rods) {
            if (r.length === 0) continue;
            if (r.length !== capacity || !r.every(c => c === r[0])) {
                isSolved = false;
                break;
            }
        }

        if (isSolved) {
            // If somehow solved, do a few more shuffles
            return this.generate(colorCount, capacity, emptyRods, shuffleMoves + 10);
        }

        return {
            rods,
            capacity,
            colorCount,
            emptyRods
        };
    }
}

window.LevelGenerator = LevelGenerator;
