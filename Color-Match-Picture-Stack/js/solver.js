// Breadth-First Search Solver & Hint Generator for Bead Sort Puzzle
// Computes shortest solutions and provides next-step hints

class BeadSortSolver {
    static isWon(rods, capacity) {
        for (let r of rods) {
            if (r.length === 0) continue;
            if (r.length !== capacity) return false;
            const first = r[0];
            for (let c of r) {
                if (c !== first) return false;
            }
        }
        return true;
    }

    static isRodComplete(rod, capacity) {
        if (rod.length !== capacity) return false;
        const color = rod[0];
        return rod.every(c => c === color);
    }

    static isRodMonochromatic(rod) {
        if (rod.length === 0) return true;
        const color = rod[0];
        return rod.every(c => c === color);
    }

    static serializeState(rods) {
        // Canonical state string: sort rods to detect identical permutations of empty/solved rods
        return rods.map(r => r.join(',')).join('|');
    }

    // Returns next best move: { from: number, to: number } or null
    static findHint(rods, capacity, maxStates = 4000) {
        const solution = this.solve(rods, capacity, maxStates);
        if (solution && solution.length > 0) {
            return solution[0]; // first move
        }
        return null;
    }

    static solve(initialRods, capacity, maxStates = 4000) {
        if (this.isWon(initialRods, capacity)) return [];

        // Queue holds: { rods, moves }
        const queue = [{
            rods: initialRods.map(r => [...r]),
            moves: []
        }];

        const visited = new Set();
        visited.add(this.serializeState(initialRods));

        let statesChecked = 0;

        while (queue.length > 0 && statesChecked < maxStates) {
            const current = queue.shift();
            statesChecked++;

            const { rods, moves } = current;

            // Generate all valid moves
            const numRods = rods.length;
            let seenEmptyTarget = false;

            for (let i = 0; i < numRods; i++) {
                if (rods[i].length === 0) continue;
                if (this.isRodComplete(rods[i], capacity)) continue; // Don't disrupt finished rod

                const sourceTop = rods[i][rods[i].length - 1];

                // Optimization: Don't move out of a monochromatic rod into an empty rod
                const sourceIsMono = this.isRodMonochromatic(rods[i]);

                for (let j = 0; j < numRods; j++) {
                    if (i === j) continue;
                    if (rods[j].length >= capacity) continue;

                    const destEmpty = rods[j].length === 0;

                    // Prune duplicate empty targets
                    if (destEmpty) {
                        if (seenEmptyTarget) continue;
                        if (sourceIsMono) continue; // Moving monochromatic stack to empty rod is useless
                    }

                    if (destEmpty || rods[j][rods[j].length - 1] === sourceTop) {
                        if (destEmpty) seenEmptyTarget = true;

                        // Create new state
                        const nextRods = rods.map(r => [...r]);
                        // Move matching consecutive beads if possible
                        const bead = nextRods[i].pop();
                        nextRods[j].push(bead);

                        if (this.isWon(nextRods, capacity)) {
                            return [...moves, { from: i, to: j }];
                        }

                        const stateKey = this.serializeState(nextRods);
                        if (!visited.has(stateKey)) {
                            visited.add(stateKey);
                            queue.push({
                                rods: nextRods,
                                moves: [...moves, { from: i, to: j }]
                            });
                        }
                    }
                }
            }
        }

        return null; // No solution found within limit or already complex
    }
}

window.BeadSortSolver = BeadSortSolver;
