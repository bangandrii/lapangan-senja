import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE, PITCH_RECT, PLAYER_RADIUS, BALL_RADIUS, STAMINA_MAX, TEAMS } from './config.js';
import { getAttackingGoal } from './pitch.js';
import { getBallRenderPos } from './ball.js';
import { PHASE_TITLE, PHASE_PLAYING, PHASE_CELEBRATION, PHASE_FULLTIME } from './world.js';

export function drawWorld(ctx, world, time) {
  const pitch = world.pitch;
  const pRect = pitch.field || PITCH_RECT;

  // 1. Dark green surround
  ctx.fillStyle = PALETTE.surround || '#1b4332';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 2. Pitch as alternating vertical mowing stripes
  const stripeWidth = 40;
  const startX = pRect.x;
  const endX = pRect.x + pRect.width;
  let stripeIndex = 0;
  for (let x = startX; x < endX; x += stripeWidth) {
    ctx.fillStyle = stripeIndex % 2 === 0 ? (PALETTE.green1 || '#2d6a4f') : (PALETTE.green2 || '#40916c');
    ctx.fillRect(x, pRect.y, Math.min(stripeWidth, endX - x), pRect.height);
    stripeIndex++;
  }

  // 3. White markings
  ctx.strokeStyle = PALETTE.white || '#ffffff';
  ctx.lineWidth = 3;

  // Touchlines & halfway line
  ctx.strokeRect(pRect.x, pRect.y, pRect.width, pRect.height);
  ctx.beginPath();
  ctx.moveTo(pRect.x + pRect.width / 2, pRect.y);
  ctx.lineTo(pRect.x + pRect.width / 2, pRect.y + pRect.height);
  ctx.stroke();

  // Centre circle and spot
  ctx.beginPath();
  ctx.arc(pRect.x + pRect.width / 2, pRect.y + pRect.height / 2, pitch.centreCircleRadius || 60, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.white || '#ffffff';
  ctx.beginPath();
  ctx.arc(pitch.centreSpot.x, pitch.centreSpot.y, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  if (pitch.penaltyBoxes) {
    if (pitch.penaltyBoxes.left) {
      const pb = pitch.penaltyBoxes.left;
      ctx.strokeRect(pb.x, pb.y, pb.width, pb.height);
    }
    if (pitch.penaltyBoxes.right) {
      const pb = pitch.penaltyBoxes.right;
      ctx.strokeRect(pb.x, pb.y, pb.width, pb.height);
    }
  }

  // Penalty spots
  if (pitch.penaltySpots) {
    if (pitch.penaltySpots.left) {
      ctx.beginPath();
      ctx.arc(pitch.penaltySpots.left.x, pitch.penaltySpots.left.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pitch.penaltySpots.right) {
      ctx.beginPath();
      ctx.arc(pitch.penaltySpots.right.x, pitch.penaltySpots.right.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Corner arcs (using p.corners[0], [1], [2], [3])
  if (pitch.corners && pitch.corners.length >= 4) {
    const cRadius = 12;
    // top-left (0)
    ctx.beginPath();
    ctx.arc(pitch.corners[0].x, pitch.corners[0].y, cRadius, 0, Math.PI / 2);
    ctx.stroke();
    // top-right (1)
    ctx.beginPath();
    ctx.arc(pitch.corners[1].x, pitch.corners[1].y, cRadius, Math.PI / 2, Math.PI);
    ctx.stroke();
    // bottom-left (2)
    ctx.beginPath();
    ctx.arc(pitch.corners[2].x, pitch.corners[2].y, cRadius, -Math.PI / 2, 0);
    ctx.stroke();
    // bottom-right (3)
    ctx.beginPath();
    ctx.arc(pitch.corners[3].x, pitch.corners[3].y, cRadius, Math.PI, (3 * Math.PI) / 2);
    ctx.stroke();
  }

  // 4. Two goals as white frames with net grid and depth
  if (pitch.goals) {
    ['left', 'right'].forEach(side => {
      const goal = pitch.goals[side];
      if (!goal) return;
      const isLeft = side === 'left';
      const depth = 30;
      const backX = isLeft ? goal.x - depth : goal.x + goal.width + depth;

      // Net background / depth box
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(isLeft ? backX : goal.x, goal.y, depth, goal.height);

      // Net grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      for (let gx = backX; isLeft ? gx <= goal.x : gx >= goal.x + goal.width; gx += (isLeft ? 6 : -6)) {
        ctx.beginPath();
        ctx.moveTo(gx, goal.y);
        ctx.lineTo(gx, goal.y + goal.height);
        ctx.stroke();
      }
      for (let gy = goal.y; gy <= goal.y + goal.height; gy += 10) {
        ctx.beginPath();
        ctx.moveTo(isLeft ? backX : goal.x, gy);
        ctx.lineTo(isLeft ? goal.x : goal.x + goal.width, gy);
        ctx.stroke();
      }

      // Goal frame posts & crossbar
      ctx.strokeStyle = PALETTE.white || '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(goal.x, goal.y + goal.height);
        ctx.lineTo(backX, goal.y + goal.height);
        ctx.lineTo(backX, goal.y);
        ctx.lineTo(goal.x, goal.y);
      } else {
        ctx.moveTo(goal.x + goal.width, goal.y + goal.height);
        ctx.lineTo(backX, goal.y + goal.height);
        ctx.lineTo(backX, goal.y);
        ctx.lineTo(goal.x + goal.width, goal.y);
      }
      ctx.stroke();
    });
  }

  // 5. Crowd of small colored dots in stands around the pitch
  const crowdColors = [PALETTE.senja || '#e76f51', PALETTE.biru || '#264653', '#f4a261', '#e9c46a', '#2a9d8f', '#ffffff'];
  const isCelebration = world.phase === PHASE_CELEBRATION;
  const numDots = 180;
  for (let i = 0; i < numDots; i++) {
    // Distribute around the perimeter
    let cx, cy;
    const perimeterPos = (i / numDots) * (2 * (CANVAS_WIDTH + CANVAS_HEIGHT - 200));
    const standMargin = 25;
    if (perimeterPos < CANVAS_WIDTH) {
      cx = perimeterPos;
      cy = standMargin / 2 + (i % 2) * 8;
    } else if (perimeterPos < CANVAS_WIDTH + CANVAS_HEIGHT - 100) {
      cx = CANVAS_WIDTH - standMargin / 2 - (i % 2) * 8;
      cy = perimeterPos - CANVAS_WIDTH;
    } else if (perimeterPos < 2 * CANVAS_WIDTH + CANVAS_HEIGHT - 100) {
      cx = 2 * CANVAS_WIDTH + CANVAS_HEIGHT - 100 - perimeterPos;
      cy = CANVAS_HEIGHT - standMargin / 2 - (i % 2) * 8;
    } else {
      cx = standMargin / 2 + (i % 2) * 8;
      cy = 2 * (CANVAS_WIDTH + CANVAS_HEIGHT - 100) - perimeterPos;
    }

    let yOffset = 0;
    if (isCelebration) {
      yOffset = Math.sin(time * 6 + i) * 8;
    }

    ctx.fillStyle = crowdColors[i % crowdColors.length];
    ctx.fillRect(cx, cy + yOffset, 4, 4);
  }

  // 6. Players by iterating Object.values(teams)
  if (world.teams) {
    Object.values(world.teams).forEach(team => {
      if (!team || !team.players) return;
      team.players.forEach(p => {
        const isGk = p.role === 'GK';
        const kitCol = isGk ? (team.gkColor || '#e9c46a') : (team.kitColor || '#ffffff');

        // Player body circle
        ctx.fillStyle = kitCol;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_RADIUS || 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2;
        ctx.stroke();

        // White shirt number
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.number || ''), p.x, p.y);

        // Direction tick from velocity
        if (p.vx !== 0 || p.vy !== 0) {
          const vLen = Math.hypot(p.vx, p.vy);
          if (vLen > 0.1) {
            const nx = p.vx / vLen;
            const ny = p.vy / vLen;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + nx * 14, p.y + ny * 14);
            ctx.stroke();
          }
        }

        // 7. Controlled player marked with bright gold ring and stamina bar above them
        if (p === world.controlled) {
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (PLAYER_RADIUS || 12) + 5, 0, Math.PI * 2);
          ctx.stroke();

          // Stamina bar
          const barW = 24;
          const barH = 4;
          const barX = p.x - barW / 2;
          const barY = p.y - (PLAYER_RADIUS || 12) - 10;
          const stamRatio = Math.max(0, Math.min(1, (p.stamina ?? STAMINA_MAX) / STAMINA_MAX));

          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(barX, barY, barW, barH);
          ctx.fillStyle = stamRatio > 0.3 ? '#2a9d8f' : '#e76f51';
          ctx.fillRect(barX, barY, barW * stamRatio, barH);
        }
      });
    });
  }

  // 8. Ball as a white circle with dark patches and soft shadow on ground
  const bRender = getBallRenderPos(world.ball);
  const ballRadius = world.ball.radius || BALL_RADIUS || 8;
  const ballHeight = world.ball.height || 0;

  // Shadow on ground (stays at ball.x, ball.y)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(world.ball.x, world.ball.y + 4, ballRadius * (1 - Math.min(0.5, ballHeight / 100)), ballRadius * 0.5 * (1 - Math.min(0.5, ballHeight / 100)), 0, 0, Math.PI * 2);
  ctx.fill();

  // Ball itself at rendered position (bRender.x, bRender.y)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bRender.x, bRender.y, ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Dark patches on ball
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(bRender.x - 3, bRender.y - 3, 2.5, 0, Math.PI * 2);
  ctx.arc(bRender.x + 3, bRender.y + 2, 2, 0, Math.PI * 2);
  ctx.fill();

  // 9. Scoreboard bar across the top
  ctx.fillStyle = 'rgba(20, 30, 25, 0.85)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 44);

  const score = world.score || { senja: 0, biru: 0 };
  const totalSec = Math.max(0, Math.floor(world.clock || 0));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const clockStr = `${mm}:${ss}`;

  ctx.font = 'bold 18px sans-serif';
  ctx.textBaseline = 'middle';

  // SENJA score left
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.senja || '#e76f51';
  ctx.fillText(`SEN ${score.senja}`, 20, 22);

  // Clock center
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(clockStr, CANVAS_WIDTH / 2, 22);

  // BIRU score right
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.biru || '#457b9d';
  ctx.fillText(`${score.biru} BIR`, CANVAS_WIDTH - 20, 22);

  // 10. Bottom hint bar with controls in short form
  ctx.fillStyle = 'rgba(20, 30, 25, 0.85)';
  ctx.fillRect(0, CANVAS_HEIGHT - 32, CANVAS_WIDTH, 32);

  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9c46a';
  ctx.fillText('WASD/Arrows move | Space/X pass | Z shoot | Shift sprint | Click shoot', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 16);

  // 11. Title phase overlay
  if (world.phase === PHASE_TITLE) {
    ctx.fillStyle = 'rgba(10, 20, 15, 0.88)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('LAPANGAN SENJA', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 70);

    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#e9c46a';
    ctx.fillText('A dusk derby between Senja United and Biru Laut', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);

    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('WASD or arrows to move, Space or X to pass, Z or click to shoot, Shift to sprint', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 30);

    const pulseAlpha = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.globalAlpha = pulseAlpha;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#2a9d8f';
    ctx.fillText('press Enter or click to kick off', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 80);
    ctx.globalAlpha = 1.0;
  }

  // 12. Celebration phase overlay
  if (world.phase === PHASE_CELEBRATION) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const scoringTeamName = world.concedingTeam === 'biru' ? 'Senja United' : (world.concedingTeam === 'senja' ? 'Biru Laut' : 'Goal!');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 56px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('GOOOL!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);

    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${scoringTeamName} scores!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);

    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#e9c46a';
    ctx.fillText(`SEN ${score.senja} - ${score.biru} BIR`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
  }

  // 13. Fulltime phase overlay
  if (world.phase === PHASE_FULLTIME) {
    ctx.fillStyle = 'rgba(10, 20, 15, 0.9)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 36px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 110);

    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SEN ${score.senja} - ${score.biru} BIR`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 60);

    let resultMsg = 'Draw game!';
    if (score.senja > score.biru) {
      resultMsg = 'Senja United Win!';
    } else if (score.biru > score.senja) {
      resultMsg = 'Biru Laut Win!';
    }

    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#2a9d8f';
    ctx.fillText(resultMsg, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 15);

    // Stats
    const stats = world.stats || { senja: { shots: 0, passes: 0 }, biru: { shots: 0, passes: 0 } };
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#cccccc';
    ctx.fillText(`Shots: Senja ${stats.senja?.shots || 0} - ${stats.biru?.shots || 0} Biru`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 25);
    ctx.fillText(`Passes: Senja ${stats.senja?.passes || 0} - ${stats.biru?.passes || 0} Biru`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);

    const pulseAlpha = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.globalAlpha = pulseAlpha;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#e9c46a';
    ctx.fillText('press R to play again', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 95);
    ctx.globalAlpha = 1.0;
  }
}
