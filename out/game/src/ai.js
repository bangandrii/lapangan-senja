import { PLAYER_WALK_SPEED, PLAYER_SPRINT_SPEED, PLAYER_RADIUS } from './config.js';
import { clampPoint, getAttackingGoal } from './pitch.js';

export function movePlayerToward(player, targetX, targetY, speed, dt, pitch) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 1) {
    player.vx = 0;
    player.vy = 0;
  } else {
    const moveDist = Math.min(dist, speed * dt);
    const nx = player.x + (dx / dist) * moveDist;
    const ny = player.y + (dy / dist) * moveDist;
    player.vx = (nx - player.x) / (dt || 0.016);
    player.vy = (ny - player.y) / (dt || 0.016);

    const clamped = clampPoint(nx, ny, PLAYER_RADIUS);
    player.x = clamped.x;
    player.y = clamped.y;
  }
}

export function supportPosition(player, world) {
  const ball = world.ball;
  const pitch = world.pitch;

  if (player.role === 'GK') {
    const ownGoal = player.teamId === 'senja' ? pitch.goals.right : pitch.goals.left;
    const cx = ownGoal.mouthCenter.x;
    const cy = Math.max(
      ownGoal.mouthCenter.y - ownGoal.mouthHalfHeight,
      Math.min(ownGoal.mouthCenter.y + ownGoal.mouthHalfHeight, ball.y)
    );
    return { x: cx, y: cy };
  }

  if (player.role === 'DEF') {
    return {
      x: (ball.x + player.homeX) / 2,
      y: (ball.y + player.homeY) / 2
    };
  }

  // ATT
  const attGoal = getAttackingGoal(player.teamId, pitch);
  const dir = attGoal.mouthCenter.x < pitch.field.x + pitch.field.width / 2 ? -1 : 1;
  const x = ball.x + dir * 50;
  const y = ball.y + (player.homeY > pitch.field.height / 2 ? 30 : -30);
  return {
    x: Math.max(pitch.field.x + 20, Math.min(pitch.field.x + pitch.field.width - 20, x)),
    y: Math.max(pitch.field.y + 20, Math.min(pitch.field.y + pitch.field.height - 20, y))
  };
}

export function pressTarget(player, world) {
  const ball = world.ball;
  const team = world.teams[player.teamId];
  if (!team) return { x: ball.x, y: ball.y };

  const outfield = team.players.filter(p => p.role !== 'GK');
  if (outfield.length === 0) return { x: ball.x, y: ball.y };

  let nearest = outfield[0];
  let minDist = Math.hypot(nearest.x - ball.x, nearest.y - ball.y);
  for (let i = 1; i < outfield.length; i++) {
    const d = Math.hypot(outfield[i].x - ball.x, outfield[i].y - ball.y);
    if (d < minDist) {
      minDist = d;
      nearest = outfield[i];
    }
  }

  if (nearest.id === player.id) {
    return { x: ball.x, y: ball.y };
  }

  let carrier = null;
  let minCarrierDist = Infinity;
  for (const tid of Object.keys(world.teams)) {
    for (const p of world.teams[tid].players) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < minCarrierDist) {
        minCarrierDist = d;
        carrier = p;
      }
    }
  }

  if (carrier) {
    const carrierTeam = world.teams[carrier.teamId];
    if (carrierTeam) {
      const teammates = carrierTeam.players.filter(p => p.id !== carrier.id);
      if (teammates.length > 0) {
        let nearestTeammate = teammates[0];
        let tDist = Math.hypot(nearestTeammate.x - ball.x, nearestTeammate.y - ball.y);
        for (let i = 1; i < teammates.length; i++) {
          const d = Math.hypot(teammates[i].x - ball.x, teammates[i].y - ball.y);
          if (d < tDist) {
            tDist = d;
            nearestTeammate = teammates[i];
          }
        }
        return {
          x: (ball.x + nearestTeammate.x) / 2,
          y: (ball.y + nearestTeammate.y) / 2
        };
      }
    }
  }

  return { x: ball.x, y: ball.y };
}

export function bestPassTarget(player, world) {
  const team = world.teams[player.teamId];
  const oppTeamId = player.teamId === 'senja' ? 'biru' : 'senja';
  const oppTeam = world.teams[oppTeamId];

  if (!team || !oppTeam) return null;

  const teammates = team.players.filter(p => p.id !== player.id);
  const opponents = oppTeam.players;

  const qualifying = teammates.filter(t => {
    for (const opp of opponents) {
      if (Math.hypot(t.x - opp.x, t.y - opp.y) < 60) {
        return false;
      }
    }
    return true;
  });

  if (qualifying.length === 0) return null;

  const isSenja = player.teamId === 'senja';
  let best = qualifying[0];
  for (let i = 1; i < qualifying.length; i++) {
    if (isSenja) {
      if (qualifying[i].x < best.x) {
        best = qualifying[i];
      }
    } else {
      if (qualifying[i].x > best.x) {
        best = qualifying[i];
      }
    }
  }

  return best;
}
