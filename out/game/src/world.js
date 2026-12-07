import { MATCH_LENGTH, CELEBRATION_LENGTH, STAMINA_MAX, STAMINA_SPRINT_DRAIN, STAMINA_REGEN, PLAYER_WALK_SPEED, PLAYER_SPRINT_SPEED, PLAYER_RADIUS, TEAMS } from './config.js';
import { createPitch, clampPoint, getAttackingGoal } from './pitch.js';
import { createBall, stepBall, kickBall, resetBall } from './ball.js';
import { createRNG, hashString } from './random.js';
import { movePlayerToward, supportPosition, pressTarget, bestPassTarget } from './ai.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAYING = 'playing';
export const PHASE_CELEBRATION = 'celebration';
export const PHASE_FULLTIME = 'fulltime';

export function createWorld(seed = 12345) {
  const rng = createRNG(seed);
  const pitch = createPitch();
  const ball = createBall(pitch.centreSpot);

  const teams = {};
  for (const teamId in TEAMS) {
    const tDef = TEAMS[teamId];
    const formation = pitch.formations[teamId];
    const roles = ['GK', 'DEF', 'DEF', 'ATT', 'ATT'];
    const roleKeys = ['GK', 'DEF1', 'DEF2', 'ATT1', 'ATT2'];
    const players = [];
    for (let i = 0; i < 5; i++) {
      const rKey = roleKeys[i];
      const pos = formation[rKey];
      players.push({
        id: `${teamId}_${i + 1}`,
        teamId: teamId,
        number: i + 1,
        role: roles[i],
        homeX: pos.x,
        homeY: pos.y,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        stamina: STAMINA_MAX,
        controlled: false
      });
    }
    teams[teamId] = {
      id: tDef.id,
      name: tDef.name,
      short: tDef.short,
      kitColor: tDef.kitColor,
      gkColor: tDef.gkColor,
      players: players
    };
  }

  let nearestSenja = null;
  let minD = Infinity;
  for (const p of teams.senja.players) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - pitch.centreSpot.x, p.y - pitch.centreSpot.y);
    if (d < minD) {
      minD = d;
      nearestSenja = p;
    }
  }
  if (nearestSenja) {
    nearestSenja.controlled = true;
  }

  return {
    seed: seed,
    rng: rng,
    pitch: pitch,
    ball: ball,
    phase: PHASE_TITLE,
    score: { senja: 0, biru: 0 },
    clock: MATCH_LENGTH,
    celebrationTimer: 0,
    secondsPlayed: 0,
    controlled: nearestSenja,
    possession: null,
    stats: {
      senja: { shots: 0, passes: 0, goals: 0 },
      biru: { shots: 0, passes: 0, goals: 0 }
    },
    eventLog: ["Dusk descends upon Lapangan Senja. The twilight derby is underway."],
    teams: teams,
    concedingTeam: null,
    kickCooldown: 0,
    actionCooldown: 0,
    ballCarrier: null
  };
}

export function startMatch(world) {
  world.phase = PHASE_PLAYING;
  resetBall(world.ball, world.pitch);
  world.possession = 'senja';
  world.eventLog.unshift("Kickoff! The match begins under the fading evening light.");
}

export function restartMatch(world) {
  world.score = { senja: 0, biru: 0 };
  world.clock = MATCH_LENGTH;
  world.secondsPlayed = 0;
  world.celebrationTimer = 0;
  world.kickCooldown = 0;
  world.actionCooldown = 0;
  world.ballCarrier = null;
  world.concedingTeam = null;
  world.possession = 'senja';
  world.stats = {
    senja: { shots: 0, passes: 0, goals: 0 },
    biru: { shots: 0, passes: 0, goals: 0 }
  };
  world.eventLog = ["Match restarted. Fresh legs on the pitch at Lapangan Senja."];

  for (const teamId in world.teams) {
    const formation = world.pitch.formations[teamId];
    const roleKeys = ['GK', 'DEF1', 'DEF2', 'ATT1', 'ATT2'];
    world.teams[teamId].players.forEach((p, idx) => {
      const pos = formation[roleKeys[idx]];
      p.homeX = pos.x;
      p.homeY = pos.y;
      p.x = pos.x;
      p.y = pos.y;
      p.vx = 0;
      p.vy = 0;
      p.stamina = STAMINA_MAX;
      p.controlled = false;
    });
  }

  let nearestSenja = null;
  let minD = Infinity;
  for (const p of world.teams.senja.players) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - world.pitch.centreSpot.x, p.y - world.pitch.centreSpot.y);
    if (d < minD) {
      minD = d;
      nearestSenja = p;
    }
  }
  if (nearestSenja) {
    nearestSenja.controlled = true;
    world.controlled = nearestSenja;
  }

  resetBall(world.ball, world.pitch);
  world.phase = PHASE_PLAYING;
}

export function stepWorld(world, input, dt) {
  const confirmPressed = input.confirm || (input.isConfirmPressed && input.isConfirmPressed()) || (input.consumeClick && input.consumeClick());
  const restartPressed = input.restart || (input.isRestartPressed && input.isRestartPressed());

  if (world.phase === PHASE_TITLE) {
    if (confirmPressed) {
      startMatch(world);
    }
    return;
  }

  if (world.phase === PHASE_FULLTIME) {
    if (restartPressed || (input.consumeClick && input.consumeClick())) {
      restartMatch(world);
    }
    return;
  }

  if (world.phase === PHASE_CELEBRATION) {
    world.celebrationTimer -= dt;
    if (world.celebrationTimer <= 0) {
      world.celebrationTimer = 0;
      resetBall(world.ball, world.pitch);
      for (const teamId in world.teams) {
        const formation = world.pitch.formations[teamId];
        const roleKeys = ['GK', 'DEF1', 'DEF2', 'ATT1', 'ATT2'];
        world.teams[teamId].players.forEach((p, idx) => {
          const pos = formation[roleKeys[idx]];
          p.x = pos.x;
          p.y = pos.y;
          p.vx = 0;
          p.vy = 0;
        });
      }
      world.possession = world.concedingTeam || 'senja';
      world.phase = PHASE_PLAYING;
      world.eventLog.unshift(`Kickoff by ${world.teams[world.possession].name}.`);
    }
    return;
  }

  if (world.phase === PHASE_PLAYING) {
    world.actionCooldown = Math.max(0, world.actionCooldown - dt);
    world.kickCooldown = Math.max(0, world.kickCooldown - dt);

    world.clock -= dt;
    world.secondsPlayed += dt;
    if (world.clock <= 0) {
      world.clock = 0;
      world.phase = PHASE_FULLTIME;
      world.eventLog.unshift("The final whistle blows. Full time at Lapangan Senja!");
      return;
    }

    let moveX = 0, moveY = 0, sprint = false, pass = false, shoot = false, click = null;
    if (input.getMovement) {
      const m = input.getMovement();
      moveX = m.x;
      moveY = m.y;
      sprint = input.isSprintHeld ? input.isSprintHeld() : false;
      pass = input.isPassPressed ? input.isPassPressed() : false;
      shoot = input.isShootPressed ? input.isShootPressed() : false;
      click = input.consumeClick ? input.consumeClick() : null;
    } else {
      moveX = input.moveX || 0;
      moveY = input.moveY || 0;
      sprint = input.sprint || false;
      pass = input.pass || false;
      shoot = input.shoot || false;
      if (input.shootX !== undefined && input.shootY !== undefined) {
        click = { x: input.shootX, y: input.shootY };
      }
    }

    if (world.controlled) {
      let speed = sprint && world.controlled.stamina > 0 ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
      if (world.controlled.stamina < 25) {
        speed *= 0.6;
      }

      if (sprint && world.controlled.stamina > 0) {
        world.controlled.stamina = Math.max(0, world.controlled.stamina - STAMINA_SPRINT_DRAIN * dt);
      } else {
        world.controlled.stamina = Math.min(STAMINA_MAX, world.controlled.stamina + STAMINA_REGEN * dt);
      }

      let len = Math.hypot(moveX, moveY);
      if (len > 0) {
        moveX /= len;
        moveY /= len;
      }
      world.controlled.vx = moveX * speed;
      world.controlled.vy = moveY * speed;
      world.controlled.x += world.controlled.vx * dt;
      world.controlled.y += world.controlled.vy * dt;

      const clamped = clampPoint(world.controlled.x, world.controlled.y, PLAYER_RADIUS);
      world.controlled.x = clamped.x;
      world.controlled.y = clamped.y;
    }

    const distToBall = world.controlled ? Math.hypot(world.ball.x - world.controlled.x, world.ball.y - world.controlled.y) : Infinity;

    if (pass && world.actionCooldown <= 0 && distToBall <= 30 && world.controlled) {
      const target = bestPassTarget(world.controlled, world);
      if (target) {
        const d = Math.hypot(target.x - world.ball.x, target.y - world.ball.y);
        const power = Math.min(500, Math.max(200, d * 1.8));
        kickBall(world.ball, target.x, target.y, power, false);
        world.stats.senja.passes++;
        world.actionCooldown = 0.6;
        world.kickCooldown = 0.5;
        world.ballCarrier = null;
      }
    }

    if ((shoot || click) && world.actionCooldown <= 0 && distToBall <= 30 && world.controlled) {
      let targetX, targetY;
      if (click) {
        targetX = click.x;
        targetY = click.y;
      } else {
        const goal = getAttackingGoal(world.controlled.teamId, world.pitch);
        const topY = goal.mouthCenter.y - (goal.mouthHalfHeight - 15);
        const botY = goal.mouthCenter.y + (goal.mouthHalfHeight - 15);
        targetX = goal.x;
        targetY = Math.abs(topY - world.controlled.y) > Math.abs(botY - world.controlled.y) ? topY : botY;
      }
      const d = Math.hypot(targetX - world.ball.x, targetY - world.ball.y);
      const power = Math.min(650, Math.max(300, d * 1.5));
      kickBall(world.ball, targetX, targetY, power, true);
      world.stats[world.controlled.teamId].shots++;
      world.actionCooldown = 0.6;
      world.kickCooldown = 0.5;
      world.ballCarrier = null;
    }

    if (world.kickCooldown <= 0) {
      let nearestP = null;
      let minDist = 26;
      const ballSpeed = Math.hypot(world.ball.vx, world.ball.vy);
      for (const tid in world.teams) {
        for (const p of world.teams[tid].players) {
          const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
          if (d < minDist) {
            minDist = d;
            nearestP = p;
          }
        }
      }
      if (nearestP && (ballSpeed < 150 || nearestP === world.ballCarrier)) {
        world.ballCarrier = nearestP;
        let angle = Math.atan2(nearestP.vy, nearestP.vx);
        if (Math.hypot(nearestP.vx, nearestP.vy) < 0.5) angle = nearestP.teamId === 'senja' ? 0 : Math.PI;
        world.ball.x = nearestP.x + Math.cos(angle) * 20;
        world.ball.y = nearestP.y + Math.sin(angle) * 20;
        world.ball.vx = nearestP.vx;
        world.ball.vy = nearestP.vy;
        world.ball.lastTouchTeam = nearestP.teamId;
      } else {
        world.ballCarrier = null;
      }
    } else {
      world.ballCarrier = null;
    }

    const opposingTeamId = world.possession === 'senja' ? 'biru' : 'senja';
    let nearestOpponent = null;
    let minOppDist = Infinity;
    for (const p of world.teams[opposingTeamId].players) {
      const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
      if (d < minOppDist) {
        minOppDist = d;
        nearestOpponent = p;
      }
    }

    for (const tid in world.teams) {
      for (const p of world.teams[tid].players) {
        if (p !== world.controlled) {
          p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
        }

        if (p === world.controlled) continue;

        if (p.role === 'GK') {
          const supp = supportPosition(p, world);
          movePlayerToward(p, supp.x, supp.y, PLAYER_WALK_SPEED, dt, world.pitch);
        } else if (p === nearestOpponent) {
          const press = pressTarget(p, world);
          const dBall = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
          const spd = dBall <= 300 ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
          movePlayerToward(p, press.x, press.y, spd, dt, world.pitch);
        } else {
          const supp = supportPosition(p, world);
          movePlayerToward(p, supp.x, supp.y, PLAYER_WALK_SPEED, dt, world.pitch);
        }
      }
    }

    const goalEvent = stepBall(world.ball, world.pitch, dt);
    if (goalEvent && goalEvent.scored) {
      world.score[goalEvent.teamId]++;
      world.stats[goalEvent.teamId].goals++;
      world.concedingTeam = goalEvent.teamId === 'senja' ? 'biru' : 'senja';
      world.phase = PHASE_CELEBRATION;
      world.celebrationTimer = CELEBRATION_LENGTH;
      world.ballCarrier = null;
      world.eventLog.unshift(`GOAL! ${world.teams[goalEvent.teamId].name} scores a magnificent twilight strike!`);
    }

    let nearestToBall = null;
    let minBallDist = 35;
    for (const tid in world.teams) {
      for (const p of world.teams[tid].players) {
        const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
        if (d < minBallDist) {
          minBallDist = d;
          nearestToBall = p;
        }
      }
    }

    const oldPossession = world.possession;
    if (nearestToBall) {
      world.possession = nearestToBall.teamId;
    }

    if (world.possession === 'senja' && oldPossession !== 'senja') {
      let nearestSenjaOutfield = null;
      let minSDist = Infinity;
      for (const p of world.teams.senja.players) {
        if (p.role === 'GK') continue;
        const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
        if (d < minSDist) {
          minSDist = d;
          nearestSenjaOutfield = p;
        }
      }
      if (nearestSenjaOutfield && nearestSenjaOutfield !== world.controlled) {
        if (world.controlled) world.controlled.controlled = false;
        world.controlled = nearestSenjaOutfield;
        world.controlled.controlled = true;
      }
    }
  }
}

export function matchPoints(world) {
  const s = world.stats.senja;
  return s.goals * 100 + s.shots * 5 + s.passes * 2;
}

export function hintLine(world) {
  if (world.phase === PHASE_TITLE) {
    return "Press Enter, Space, or Click to Start Match";
  }
  if (world.phase === PHASE_CELEBRATION) {
    return "Goal Celebration! Resetting for Kickoff...";
  }
  if (world.phase === PHASE_FULLTIME) {
    return "Full Time! Press R or Click to Restart";
  }
  return "WASD/Arrows: Move | Shift: Sprint | Space/J: Pass | K/Click: Shoot";
}
