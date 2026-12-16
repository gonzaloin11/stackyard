import { describe, expect, it } from "vitest";
import { CHAOS_MOTION, clampToBounds, stepBody, wobble, type MotionBody } from "./chaos-motion";

const BOUNDS = { width: 400, height: 300 };

function body(overrides: Partial<MotionBody> = {}): MotionBody {
  return { x: 100, y: 100, vx: 30, vy: 0, w: 40, h: 40, cruise: 30, ...overrides };
}

describe("stepBody", () => {
  it("moves a body along its velocity at cruising speed", () => {
    const next = stepBody(body(), 0.02, BOUNDS, null);

    expect(next.x).toBeCloseTo(100.6);
    expect(next.y).toBe(100);
    expect(next.vx).toBeCloseTo(30);
  });

  it("does not mutate the body it was given", () => {
    const start = body();
    stepBody(start, 0.02, BOUNDS, null);

    expect(start).toEqual(body());
  });

  it("bounces off the right wall and stays inside", () => {
    const next = stepBody(body({ x: 359, vx: 100, cruise: 100 }), 0.05, BOUNDS, null);

    expect(next.x).toBe(BOUNDS.width - 40);
    expect(next.vx).toBeLessThan(0);
  });

  it("bounces off the top wall and stays inside", () => {
    const next = stepBody(body({ y: 1, vx: 0, vy: -100, cruise: 100 }), 0.05, BOUNDS, null);

    expect(next.y).toBe(0);
    expect(next.vy).toBeGreaterThan(0);
  });

  it("pushes a body away from a nearby pointer", () => {
    const start = body({ vx: 0, vy: 30 });
    const next = stepBody(start, 0.02, BOUNDS, { x: 90, y: 120 });

    expect(next.vx).toBeGreaterThan(0);
  });

  it("ignores a pointer outside the repel radius", () => {
    const next = stepBody(body(), 0.02, BOUNDS, { x: 100 + CHAOS_MOTION.repelRadius * 2, y: 120 });

    expect(next.vx).toBeCloseTo(30);
    expect(next.vy).toBe(0);
  });

  it("caps speed at maxSpeed", () => {
    const next = stepBody(body({ vx: 5000, cruise: 5000 }), 0.01, { width: 100_000, height: 300 }, null);

    expect(Math.hypot(next.vx, next.vy)).toBeCloseTo(CHAOS_MOTION.maxSpeed);
  });

  it("clamps a long frame to maxDt", () => {
    const next = stepBody(body({ vx: 30 }), 10, { width: 100_000, height: 300 }, null);

    expect(next.x).toBeCloseTo(100 + 30 * CHAOS_MOTION.maxDt);
  });
});

describe("clampToBounds", () => {
  it("pulls a body inside smaller bounds", () => {
    const next = clampToBounds(body({ x: 390, y: 280 }), BOUNDS);

    expect(next).toMatchObject({ x: 360, y: 260, vx: 30 });
  });

  it("puts a body at 0 when the bounds are smaller than the body", () => {
    expect(clampToBounds(body(), { width: 20, height: 20 })).toMatchObject({ x: 0, y: 0 });
  });
});

describe("wobble", () => {
  it("returns the base tilt and scale 1 at phase 0 and time 0", () => {
    expect(wobble(10, 0, 1, 0)).toEqual({ rotate: 10, scale: 1 });
  });

  it("stays within 6 degrees of the tilt and 4% of the size", () => {
    for (let t = 0; t < 10; t += 0.37) {
      const { rotate, scale } = wobble(-5, 1, 0.8, t);
      expect(Math.abs(rotate + 5)).toBeLessThanOrEqual(6);
      expect(Math.abs(scale - 1)).toBeLessThanOrEqual(0.04);
    }
  });
});
