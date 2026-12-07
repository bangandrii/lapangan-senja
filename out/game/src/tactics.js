import { getAttackingGoal } from './pitch.js';
import { bestPassTarget } from './ai.js';

export function decideWithBall(player, world) {
  const goal = getAttackingGoal(player.teamId, world.pitch);
  const mc = goal.mouthCenter;
  const distToGoal = Math.hypot(mc.x - player.x, mc.y - player.y);

  const half = goal.mouthHalfHeight - 15;
  const yPlus = mc.y + half;
  const yMinus = mc.y - half;
  const farY = Math.abs(yPlus - player.y) > Math.abs(yMinus - player.y) ? yPlus : yMinus;

  if (distToGoal <= 380) {
    return { action: 'shoot', targetX: mc.x, targetY: farY };
  }

  let nearestOpp = null;
  let minDist = Infinity;
  for (const team of Object.values(world.teams)) {
    if (team.id === player.teamId) continue;
    for (const p of team.players) {
      const d = Math.hypot(p.x - player.x, p.y - player.y);
      if (d < minDist) {
        minDist = d;
        nearestOpp = p;
      }
    }
  }

  if (minDist <= 70) {
    const teammate = bestPassTarget(player, world);
    if (teammate) {
      return { action: 'pass', targetX: teammate.x, targetY: teammate.y };
    }
  }

  const angle = Math.atan2(mc.y - player.y, mc.x - player.x);
  let tx = player.x + Math.cos(angle) * 120;
  let ty = player.y + Math.sin(angle) * 120;
  if (nearestOpp) {
    if (ty >= nearestOpp.y) {
      ty += 60;
    } else {
      ty -= 60;
    }
  }

  return { action: 'dribble', targetX: tx, targetY: ty };
}

export function autopilot(world, dt) {
  const player = world.controlled || (world.teams && world.teams.senja && world.teams.senja.players && world.teams.senja.players[3]);
  if (!player) {
    return { moveX: 0, moveY: 0, pass: false, shoot: false, shootX: 0, shootY: 0 };
  }

  const distBall = Math.hypot(world.ball.x - player.x, world.ball.y - player.y);
  if (distBall <= 26) {
    const decision = decideWithBall(player, world);
    if (decision.action === 'shoot') {
      return {
        moveX: 0,
        moveY: 0,
        pass: false,
        shoot: true,
        shootX: decision.targetX,
        shootY: decision.targetY
      };
    } else if (decision.action === 'pass') {
      return {
        moveX: 0,
        moveY: 0,
        pass: true,
        shoot: false,
        shootX: 0,
        shootY: 0
      };
    } else {
      const angle = Math.atan2(decision.targetY - player.y, decision.targetX - player.x);
      return {
        moveX: Math.cos(angle),
        moveY: Math.sin(angle),
        pass: false,
        shoot: false,
        shootX: 0,
        shootY: 0
      };
    }
  } else {
    const angle = Math.atan2(world.ball.y - player.y, world.ball.x - player.x);
    return {
      moveX: Math.cos(angle),
      moveY: Math.sin(angle),
      pass: false,
      shoot: false,
      shootX: 0,
      shootY: 0
    };
  }
}
