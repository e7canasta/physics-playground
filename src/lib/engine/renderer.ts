import Matter from 'matter-js';
import { CONFIG } from '@/constants/config';

export function drawGrid(
  context: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  context.beginPath();
  context.strokeStyle = 'rgba(0, 0, 0, 0.1)';
  context.lineWidth = 1;
  context.font = 'bold 10px "Fira Code"';
  context.fillStyle = 'rgba(0, 0, 0, 0.3)';
  context.textAlign = 'center';

  // Vertical lines
  for (let i = 0; i <= CONFIG.gridWidth; i++) {
    const x = (width * i) / CONFIG.gridWidth;
    context.moveTo(x, 0);
    context.lineTo(x, height);
    if (i > 0 && i < CONFIG.gridWidth) {
      context.fillText(String(i), x, 15);
    }
  }

  // Horizontal lines
  for (let i = 0; i <= CONFIG.gridHeight; i++) {
    const y = (height * i) / CONFIG.gridHeight;
    context.moveTo(0, y);
    context.lineTo(width, y);
    if (i > 0 && i < CONFIG.gridHeight) {
      context.fillText(String(i), 15, y + 4);
    }
  }

  context.stroke();
}

export function drawVelocityArrow(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  color: string
): void {
  if (vx === 0 && vy === 0) return;

  const speed = Math.hypot(vx, vy);
  const arrowScale = 20;
  const maxLength = 150;
  const rawLen = speed * arrowScale;
  const scaleFactor = Math.min(rawLen, maxLength) / speed;
  const endX = x + vx * scaleFactor;
  const endY = y + vy * scaleFactor;

  // Draw line
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(endX, endY);
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.stroke();

  // Draw arrowhead
  const angle = Math.atan2(endY - y, endX - x);
  const headLen = 12;
  context.beginPath();
  context.moveTo(endX, endY);
  context.lineTo(
    endX - headLen * Math.cos(angle - Math.PI / 6),
    endY - headLen * Math.sin(angle - Math.PI / 6)
  );
  context.lineTo(
    endX - headLen * Math.cos(angle + Math.PI / 6),
    endY - headLen * Math.sin(angle + Math.PI / 6)
  );
  context.lineTo(endX, endY);
  context.fillStyle = color;
  context.fill();

  // Draw speed label
  context.fillStyle = color;
  context.font = 'bold 12px "Fira Code", monospace';
  context.textAlign = 'center';
  context.fillText(
    speed.toFixed(1),
    endX + (vx / speed) * 15,
    endY + (vy / speed) * 15
  );
}

export function drawVelocityArrows(
  context: CanvasRenderingContext2D,
  world: Matter.World,
  plannedActions?: any[]
): void {
  const bodies = Matter.Composite.allBodies(world);

  bodies.forEach((body) => {
    // Skip planned action previews
    if (plannedActions?.some((a) => a.previewBody === body)) return;

    const vx = body.velocity.x || 0;
    const vy = body.velocity.y || 0;

    if (Math.hypot(vx, vy) > 0.1) {
      let color = body.render.fillStyle as string;
      // Use red for dark objects (enemies), otherwise use body color
      if (color === '#333' || color === CONFIG.colors.wall) {
        color = '#ef4444';
      }
      drawVelocityArrow(context, body.position.x, body.position.y, vx, vy, color);
    }
  });
}

export function drawGoalZone(
  context: CanvasRenderingContext2D,
  world: Matter.World
): void {
  const bodies = Matter.Composite.allBodies(world);

  bodies.forEach((body) => {
    if (body.label === 'GoalZone') {
      const bounds = body.bounds;
      const w = bounds.max.x - bounds.min.x;
      const h = bounds.max.y - bounds.min.y;
      const cx = (bounds.min.x + bounds.max.x) / 2;
      const cy = (bounds.min.y + bounds.max.y) / 2;

      context.save();
      context.translate(cx, cy);

      // Draw dashed border
      context.beginPath();
      context.rect(-w / 2, -h / 2, w, h);
      context.strokeStyle = '#4ade80';
      context.lineWidth = 3;
      context.setLineDash([15, 10]);
      context.stroke();

      // Draw flag pole
      context.fillStyle = '#1a1a1a';
      context.fillRect(-2, -20, 4, 40);

      // Draw flag
      context.beginPath();
      context.moveTo(2, -20);
      context.lineTo(25, -10);
      context.lineTo(2, 0);
      context.fill();

      // Draw "GOAL" text
      context.font = 'bold 14px "Space Grotesk"';
      context.textAlign = 'center';
      context.fillText('GOAL', 0, 35);

      context.restore();
    }
  });
}
