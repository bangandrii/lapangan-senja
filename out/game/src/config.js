export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;
export const PHYSICS_STEP = 1 / 60;

export const PALETTE = {
    pitchGreen1: '#2e6f40',
    pitchGreen2: '#367e4b',
    lineWhite: '#ffffff',
    senjaOrange: '#ff6f3c',
    biruBlue: '#1b4965',
    ballWhite: '#ffffff',
    surroundGreen: '#122412',
    scoreGold: '#ffd700',
    skyDusk1: '#2d1b4e',
    skyDusk2: '#e65c00',
    crowdDark: '#1a1a2e',
    hudBg: 'rgba(0, 0, 0, 0.6)'
};

// Pitch inset from canvas edges leaving room for crowd and scoreboard
export const PITCH_RECT = {
    x: 80,
    y: 110,
    width: 1120,
    height: 600
};

export const GOAL_HALF_HEIGHT = 55;
export const GOAL_DEPTH = 40;

export const PENALTY_BOX_WIDTH = 180;
export const PENALTY_BOX_HEIGHT = 360;

export const CENTRE_CIRCLE_RADIUS = 90;

export const BALL_RADIUS = 10;
export const PLAYER_RADIUS = 16;

export const PLAYER_WALK_SPEED = 180;
export const PLAYER_SPRINT_SPEED = 280;

export const MATCH_LENGTH = 120; // seconds
export const CELEBRATION_LENGTH = 3; // seconds

export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 35; // per second
export const STAMINA_REGEN = 25; // per second

export const TEAMS = {
    senja: {
        id: 'senja',
        name: 'Senja United',
        short: 'SEN',
        kitColor: '#ff6f3c',
        gkColor: '#ffa500'
    },
    biru: {
        id: 'biru',
        name: 'Biru Laut',
        short: 'BIR',
        kitColor: '#1b4965',
        gkColor: '#48cae4'
    }
};
