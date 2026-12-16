// Physics for the homepage's floating "chaos" tiles: drift at a cruising speed, bounce off the
// walls and get pushed away by the cursor. Pure functions, driven per frame by useChaosMotion.

export const CHAOS_MOTION = {
  speedMin: 18, // px per second
  speedMax: 42,
  maxSpeed: 420,
  repelRadius: 110,
  repelForce: 2600, // px per second squared at the cursor
  drag: 2.2, // how fast a pushed tile settles back to cruising speed
  maxDt: 0.05, // longest step in seconds, so a slow frame can't tunnel through a wall
} as const;

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  width: number;
  height: number;
}

export interface MotionBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  cruise: number;
}

function repel(body: MotionBody, pointer: Point | null, dt: number): Point {
  if (!pointer) return { x: body.vx, y: body.vy };
  const dx = body.x + body.w / 2 - pointer.x;
  const dy = body.y + body.h / 2 - pointer.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist >= CHAOS_MOTION.repelRadius) return { x: body.vx, y: body.vy };
  const push = (1 - dist / CHAOS_MOTION.repelRadius) * CHAOS_MOTION.repelForce * dt;
  return { x: body.vx + (dx / dist) * push, y: body.vy + (dy / dist) * push };
}

// Eases speed back toward the cruising speed, keeping the direction, capped at maxSpeed
function settle(velocity: Point, cruise: number, dt: number): Point {
  const speed = Math.hypot(velocity.x, velocity.y) || 1;
  const target = speed + (cruise - speed) * Math.min(CHAOS_MOTION.drag * dt, 1);
  const capped = Math.min(target, CHAOS_MOTION.maxSpeed);
  return { x: (velocity.x / speed) * capped, y: (velocity.y / speed) * capped };
}

// Keeps the position inside the bounds and points the velocity back inside at a wall
function bounce(position: number, velocity: number, max: number): [number, number] {
  if (position < 0) return [0, Math.abs(velocity)];
  if (position > max) return [Math.max(max, 0), -Math.abs(velocity)];
  return [position, velocity];
}

export function stepBody<T extends MotionBody>(body: T, dt: number, bounds: Bounds, pointer: Point | null): T {
  const step = Math.min(Math.max(dt, 0), CHAOS_MOTION.maxDt);
  const velocity = settle(repel(body, pointer, step), body.cruise, step);
  const [x, vx] = bounce(body.x + velocity.x * step, velocity.x, bounds.width - body.w);
  const [y, vy] = bounce(body.y + velocity.y * step, velocity.y, bounds.height - body.h);
  return { ...body, x, y, vx, vy };
}

// After a resize: pulls a body back inside the new bounds without changing its velocity
export function clampToBounds<T extends MotionBody>(body: T, bounds: Bounds): T {
  return {
    ...body,
    x: Math.min(body.x, Math.max(bounds.width - body.w, 0)),
    y: Math.min(body.y, Math.max(bounds.height - body.h, 0)),
  };
}

// A tile's slow tilt and size pulse at a moment in time
export function wobble(tilt: number, phase: number, rate: number, seconds: number): { rotate: number; scale: number } {
  return {
    rotate: tilt + Math.sin(seconds * rate + phase) * 6,
    scale: 1 + Math.sin(seconds * rate * 1.3 + phase) * 0.04,
  };
}
