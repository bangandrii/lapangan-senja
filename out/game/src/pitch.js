import { 
  PITCH_RECT, 
  GOAL_HALF_HEIGHT, 
  GOAL_DEPTH, 
  PENALTY_BOX_WIDTH, 
  PENALTY_BOX_HEIGHT, 
  CENTRE_CIRCLE_RADIUS 
} from './config.js';

export function createPitch() {
  const field = { ...PITCH_RECT };
  const cx = field.x + field.width / 2;
  const cy = field.y + field.height / 2;

  const leftGoal = {
    x: field.x - GOAL_DEPTH,
    y: cy - GOAL_HALF_HEIGHT,
    width: GOAL_DEPTH,
    height: GOAL_HALF_HEIGHT * 2,
    mouthCenter: { x: field.x, y: cy },
    mouthHalfHeight: GOAL_HALF_HEIGHT,
    postTop: { x: field.x, y: cy - GOAL_HALF_HEIGHT },
    postBottom: { x: field.x, y: cy + GOAL_HALF_HEIGHT }
  };

  const rightGoal = {
    x: field.x + field.width,
    y: cy - GOAL_HALF_HEIGHT,
    width: GOAL_DEPTH,
    height: GOAL_HALF_HEIGHT * 2,
    mouthCenter: { x: field.x + field.width, y: cy },
    mouthHalfHeight: GOAL_HALF_HEIGHT,
    postTop: { x: field.x + field.width, y: cy - GOAL_HALF_HEIGHT },
    postBottom: { x: field.x + field.width, y: cy + GOAL_HALF_HEIGHT }
  };

  const leftPenaltyBox = {
    x: field.x,
    y: cy - PENALTY_BOX_HEIGHT / 2,
    width: PENALTY_BOX_WIDTH,
    height: PENALTY_BOX_HEIGHT
  };

  const rightPenaltyBox = {
    x: field.x + field.width - PENALTY_BOX_WIDTH,
    y: cy - PENALTY_BOX_HEIGHT / 2,
    width: PENALTY_BOX_WIDTH,
    height: PENALTY_BOX_HEIGHT
  };

  const leftPenaltySpot = { x: field.x + 110, y: cy };
  const rightPenaltySpot = { x: field.x + field.width - 110, y: cy };

  const centreSpot = { x: cx, y: cy };

  const corners = [
    { x: field.x, y: field.y },
    { x: field.x + field.width, y: field.y },
    { x: field.x, y: field.y + field.height },
    { x: field.x + field.width, y: field.y + field.height }
  ];

  const biruFormation = {
    GK: { x: field.x + 25, y: cy },
    DEF1: { x: field.x + 160, y: cy - 120 },
    DEF2: { x: field.x + 160, y: cy + 120 },
    ATT1: { x: field.x + 380, y: cy - 90 },
    ATT2: { x: field.x + 380, y: cy + 90 }
  };

  const senjaFormation = {
    GK: { x: field.x + field.width - 25, y: cy },
    DEF1: { x: field.x + field.width - 160, y: cy - 120 },
    DEF2: { x: field.x + field.width - 160, y: cy + 120 },
    ATT1: { x: field.x + field.width - 380, y: cy - 90 },
    ATT2: { x: field.x + field.width - 380, y: cy + 90 }
  };

  return {
    field,
    goals: {
      left: leftGoal,
      right: rightGoal
    },
    penaltyBoxes: {
      left: leftPenaltyBox,
      right: rightPenaltyBox
    },
    penaltySpots: [leftPenaltySpot, rightPenaltySpot],
    centreSpot,
    centreCircleRadius: CENTRE_CIRCLE_RADIUS,
    corners,
    formations: {
      biru: biruFormation,
      senja: senjaFormation
    }
  };
}

export function clampPoint(x, y, margin = 0, pitchRect = PITCH_RECT) {
  return {
    x: Math.max(pitchRect.x + margin, Math.min(pitchRect.x + pitchRect.width - margin, x)),
    y: Math.max(pitchRect.y + margin, Math.min(pitchRect.y + pitchRect.height - margin, y))
  };
}

export function isInsideGoalMouth(x, y, goal) {
  return (
    x >= goal.x &&
    x <= goal.x + goal.width &&
    y >= goal.y &&
    y <= goal.y + goal.height
  );
}

export function isInsidePenaltyBox(x, y, box) {
  return (
    x >= box.x &&
    x <= box.x + box.width &&
    y >= box.y &&
    y <= box.y + box.height
  );
}

export function getAttackingGoal(team, pitch) {
  if (team === 'senja') {
    return pitch.goals.left;
  }
  return pitch.goals.right;
}
