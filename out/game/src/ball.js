import { BALL_RADIUS, GOAL_DEPTH } from './config.js';
import { isInsideGoalMouth } from './pitch.js';

export function createBall(centreSpot) {
  return {
    x: centreSpot.x,
    y: centreSpot.y,
    vx: 0,
    vy: 0,
    height: 0,
    vz: 0,
    lastTouchTeam: null,
    spin: 0,
    radius: BALL_RADIUS
  };
}

export function stepBall(ball, pitch, dt) {
  const frictionFactor = Math.pow(0.985, dt * 60);
  ball.vx *= frictionFactor;
  ball.vy *= frictionFactor;

  if (Math.abs(ball.vx) < 1) ball.vx = 0;
  if (Math.abs(ball.vy) < 1) ball.vy = 0;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.height > 0 || ball.vz !== 0) {
    ball.height += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.height <= 0) {
      ball.height = 0;
      if (Math.abs(ball.vz) > 50) {
        ball.vz = -ball.vz * 0.35;
      } else {
        ball.vz = 0;
      }
    }
  }

  let leftGoal = pitch.goals.left;
  let rightGoal = pitch.goals.right;
  let field = pitch.field;
  let goalEvent = null;

  if (ball.x <= leftGoal.x + GOAL_DEPTH / 2) {
    if (isInsideGoalMouth(ball.x, ball.y, leftGoal)) {
      goalEvent = { scored: true, teamId: 'senja' };
    } else if (ball.x < field.x) {
      ball.x = field.x;
      ball.vx = -ball.vx * 0.5;
    }
  }

  if (ball.x >= rightGoal.x + GOAL_DEPTH / 2) {
    if (isInsideGoalMouth(ball.x, ball.y, rightGoal)) {
      goalEvent = { scored: true, teamId: 'biru' };
    } else if (ball.x > field.x + field.width) {
      ball.x = field.x + field.width;
      ball.vx = -ball.vx * 0.5;
    }
  }

  if (ball.y < field.y) {
    ball.y = field.y;
    ball.vy = -ball.vy * 0.5;
  }
  if (ball.y > field.y + field.height) {
    ball.y = field.y + field.height;
    ball.vy = -ball.vy * 0.5;
  }

  const posts = [leftGoal.postTop, leftGoal.postBottom, rightGoal.postTop, rightGoal.postBottom];
  for (const post of posts) {
    if (!post) continue;
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.radius + 8;
    if (dist > 0 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = post.x + nx * minDist;
      ball.y = post.y + ny * minDist;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 1.7 * dot * nx;
        ball.vy -= 1.7 * dot * ny;
      }
    }
  }

  return goalEvent;
}

export function kickBall(ball, targetX, targetY, power, isShot) {
  const angle = Math.atan2(targetY - ball.y, targetX - ball.x);
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  if (isShot) {
    ball.vz = Math.min(400, power * 0.4);
  } else {
    ball.vz = Math.min(150, power * 0.15);
  }
}

export function getBallRenderPos(ball) {
  return {
    x: ball.x,
    y: ball.y - ball.height,
    groundX: ball.x,
    groundY: ball.y,
    height: ball.height
  };
}

export function resetBall(ball, pitch) {
  ball.x = pitch.centreSpot.x;
  ball.y = pitch.centreSpot.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.height = 0;
  ball.vz = 0;
  ball.spin = 0;
  ball.lastTouchTeam = null;
}
