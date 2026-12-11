// Pre-designed campaign levels for Color Matching Puzzle

const CAMPAIGN_LEVELS = [
    // Level 1: Quick tutorial / introductory level
    {
        level: 1,
        title: "First Steps",
        subtitle: "Sort beads so each rod has only one uniform color",
        capacity: 4,
        parMoves: 6,
        rods: [
            ['blue', 'red', 'blue'],
            ['red', 'blue', 'red'],
            []
        ]
    },
    // Level 2: Gentle expansion
    {
        level: 2,
        title: "Twin Spindles",
        subtitle: "Plan your moves before dropping beads",
        capacity: 4,
        parMoves: 7,
        rods: [
            ['yellow', 'green', 'yellow', 'green'],
            ['green', 'yellow', 'green', 'yellow'],
            []
        ]
    },
    // Level 3: Three Colors Trio
    {
        level: 3,
        title: "Trio Harmony",
        subtitle: "Three vibrant lacquered beads",
        capacity: 4,
        parMoves: 10,
        rods: [
            ['red', 'blue', 'yellow', 'red'],
            ['blue', 'yellow', 'red', 'blue'],
            ['yellow', 'red', 'blue', 'yellow'],
            []
        ]
    },
    // Level 4: 4 Pegs with 2 empty spaces
    {
        level: 4,
        title: "Breathing Room",
        subtitle: "Use the two spare rods wisely",
        capacity: 4,
        parMoves: 9,
        rods: [
            ['gold', 'green', 'gold', 'green'],
            ['green', 'gold', 'black', 'black'],
            ['black', 'black', 'green', 'gold'],
            [],
            []
        ]
    },
    // Level 5: 4 Colors
    {
        level: 5,
        title: "Four Seasons",
        subtitle: "Red, Blue, Green, and Amber",
        capacity: 4,
        parMoves: 14,
        rods: [
            ['red', 'blue', 'green', 'yellow'],
            ['blue', 'yellow', 'red', 'green'],
            ['yellow', 'green', 'blue', 'red'],
            ['green', 'red', 'yellow', 'blue'],
            [],
            []
        ]
    },
    // Level 6: 5 Beads Height
    {
        level: 6,
        title: "Rising Towers",
        subtitle: "Stacks are growing taller",
        capacity: 5,
        parMoves: 16,
        rods: [
            ['blue', 'gold', 'blue', 'red', 'gold'],
            ['red', 'blue', 'gold', 'blue', 'red'],
            ['gold', 'red', 'blue', 'gold', 'red'],
            [],
            []
        ]
    },
    // Level 7: 5 Colors, 5 Height
    {
        level: 7,
        title: "Artisan Workshop",
        subtitle: "Five colors of hand-turned beads",
        capacity: 5,
        parMoves: 22,
        rods: [
            ['red', 'yellow', 'blue', 'green', 'black'],
            ['yellow', 'black', 'red', 'blue', 'green'],
            ['blue', 'green', 'yellow', 'black', 'red'],
            ['black', 'red', 'green', 'yellow', 'blue'],
            ['green', 'blue', 'black', 'red', 'yellow'],
            [],
            []
        ]
    },
    // Level 8: 6 Beads Height
    {
        level: 8,
        title: "Grand Column",
        subtitle: "Six beads deep on each spindle",
        capacity: 6,
        parMoves: 26,
        rods: [
            ['gold', 'blue', 'green', 'gold', 'blue', 'green'],
            ['blue', 'green', 'gold', 'blue', 'green', 'gold'],
            ['green', 'gold', 'blue', 'green', 'gold', 'red'],
            ['red', 'red', 'red', 'red', 'red', 'blue'],
            [],
            []
        ]
    },
    // Level 9: Deep Sorting
    {
        level: 9,
        title: "Ebony & Amber",
        subtitle: "Patience and foresight will prevail",
        capacity: 6,
        parMoves: 28,
        rods: [
            ['black', 'yellow', 'red', 'black', 'yellow', 'red'],
            ['yellow', 'red', 'black', 'yellow', 'red', 'black'],
            ['red', 'black', 'yellow', 'red', 'black', 'yellow'],
            ['blue', 'blue', 'gold', 'blue', 'gold', 'gold'],
            ['gold', 'gold', 'blue', 'gold', 'blue', 'blue'],
            [],
            []
        ]
    },
    // Level 10: 7-Bead Stacks
    {
        level: 10,
        title: "The Master Spindle",
        subtitle: "Approaching grand puzzle craftsmanship",
        capacity: 7,
        parMoves: 34,
        rods: [
            ['yellow', 'green', 'red', 'blue', 'black', 'gold', 'yellow'],
            ['green', 'red', 'blue', 'black', 'gold', 'yellow', 'green'],
            ['red', 'blue', 'black', 'gold', 'yellow', 'green', 'red'],
            ['blue', 'black', 'gold', 'yellow', 'green', 'red', 'blue'],
            ['black', 'gold', 'yellow', 'green', 'red', 'blue', 'black'],
            [],
            []
        ]
    },
    // Level 11: PHOTO REPLICA - The exact authentic puzzle from the user's wooden stand image!
    {
        level: 11,
        title: "Master Wooden Stand (Photo Replica)",
        subtitle: "The exact 8-high wooden bead puzzle from your photo!",
        isPhotoSpecial: true,
        capacity: 8,
        parMoves: 46,
        rods: [
            [], // Leftmost empty rod as seen in the photo!
            ['blue', 'yellow', 'black', 'gold', 'red', 'green', 'gold', 'yellow'], // Rod 1
            ['black', 'blue', 'green', 'black', 'blue', 'red', 'blue', 'black'],   // Rod 2
            ['gold', 'black', 'red', 'blue', 'green', 'yellow', 'green', 'black'],  // Rod 3
            ['gold', 'green', 'red', 'yellow', 'gold', 'blue', 'black', 'gold'],   // Rod 4
            ['red', 'green', 'gold', 'blue', 'green', 'yellow', 'red', 'yellow'],  // Rod 5
            ['green', 'yellow', 'red', 'yellow', 'blue', 'black', 'gold', 'red']   // Rod 6
        ]
    },
    // Level 12: Grand Stand Variant
    {
        level: 12,
        title: "Grandmaster Stand",
        subtitle: "All 6 colors, 8 height, full wooden board",
        capacity: 8,
        parMoves: 42,
        rods: [
            [],
            [],
            ['yellow', 'red', 'blue', 'green', 'gold', 'black', 'yellow', 'red'],
            ['blue', 'green', 'gold', 'black', 'yellow', 'red', 'blue', 'green'],
            ['gold', 'black', 'yellow', 'red', 'blue', 'green', 'gold', 'black'],
            ['green', 'yellow', 'black', 'blue', 'red', 'gold', 'green', 'yellow'],
            ['black', 'blue', 'gold', 'green', 'yellow', 'red', 'black', 'blue'],
            ['red', 'gold', 'green', 'yellow', 'black', 'blue', 'red', 'gold']
        ]
    }
];

window.CAMPAIGN_LEVELS = CAMPAIGN_LEVELS;
