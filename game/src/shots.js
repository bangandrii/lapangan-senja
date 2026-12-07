import { PHYSICS_STEP, CELEBRATION_LENGTH } from './config.js';
import {
  createWorld,
  startMatch,
  PHASE_TITLE,
  PHASE_PLAYING,
  PHASE_CELEBRATION,
  PHASE_FULLTIME,
  stepWorld
} from './world.js';
import { autopilot } from './tactics.js';

export function stageScene(sceneName) {
  const world = createWorld(1);

  if (sceneName === 'start') {
    return world;
  }

  if (sceneName === 'play') {
    startMatch(world);
    const targetTime = 18;
    let elapsed = 0;
    while (elapsed < targetTime && world.phase === PHASE_PLAYING) {
      const intent = autopilot(world, PHYSICS_STEP);
      stepWorld(world, intent, PHYSICS_STEP);
      elapsed += PHYSICS_STEP;
    }
    return world;
  }

  if (sceneName === 'goal') {
    startMatch(world);
    const maxSimTime = 90;
    let elapsed = 0;
    while (elapsed < maxSimTime && world.phase !== PHASE_CELEBRATION) {
      const intent = autopilot(world, PHYSICS_STEP);
      stepWorld(world, intent, PHYSICS_STEP);
      elapsed += PHYSICS_STEP;
    }
    if (world.phase !== PHASE_CELEBRATION) {
      world.score.senja = 1;
      world.stats.senja.goals = 1;
      world.ball.x = world.pitch.goals.left.mouthCenter.x;
      world.ball.y = world.pitch.goals.left.mouthCenter.y;
      world.ball.vx = 0;
      world.ball.vy = 0;
      if (typeof world.ball.vz !== 'undefined') {
        world.ball.vz = 0;
      }
      world.phase = PHASE_CELEBRATION;
      world.celebrationTimer = CELEBRATION_LENGTH;
      world.eventLog.unshift("GOAL! Senja United scores!");
    }
    return world;
  }

  if (sceneName === 'finish') {
    startMatch(world);
    world.score.senja = 2;
    world.score.biru = 1;
    world.stats.senja.shots = 6;
    world.stats.senja.passes = 15;
    world.stats.senja.goals = 2;
    world.stats.biru.shots = 4;
    world.stats.biru.passes = 10;
    world.stats.biru.goals = 1;
    world.clock = 0;
    world.secondsPlayed = 120;
    world.phase = PHASE_FULLTIME;
    return world;
  }

  return world;
}
