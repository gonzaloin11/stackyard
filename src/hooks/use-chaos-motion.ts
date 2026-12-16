"use client";

import { useEffect, type RefObject } from "react";
import {
  CHAOS_MOTION,
  clampToBounds,
  stepBody,
  wobble,
  type Bounds,
  type MotionBody,
  type Point,
} from "@/lib/chaos-motion";

interface Tile extends MotionBody {
  el: HTMLElement;
  // Where the tile's CSS classes place it; the animation moves it relative to this
  originX: number;
  originY: number;
  tilt: number;
  phase: number;
  rate: number;
}

function random(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createTile(el: HTMLElement): Tile {
  const angle = random(0, Math.PI * 2);
  const cruise = random(CHAOS_MOTION.speedMin, CHAOS_MOTION.speedMax);
  return {
    el,
    originX: el.offsetLeft,
    originY: el.offsetTop,
    x: el.offsetLeft,
    y: el.offsetTop,
    w: el.offsetWidth,
    h: el.offsetHeight,
    vx: Math.cos(angle) * cruise,
    vy: Math.sin(angle) * cruise,
    cruise,
    tilt: random(-14, 14),
    phase: random(0, Math.PI * 2),
    rate: random(0.6, 1.1),
  };
}

// Per-frame transforms are the one place the homepage writes inline styles
function render(tile: Tile, seconds: number) {
  const { rotate, scale } = wobble(tile.tilt, tile.phase, tile.rate, seconds);
  tile.el.style.translate = `${(tile.x - tile.originX).toFixed(1)}px ${(tile.y - tile.originY).toFixed(1)}px`;
  tile.el.style.rotate = `${rotate.toFixed(2)}deg`;
  tile.el.style.scale = scale.toFixed(3);
}

// Drives the [data-tool] tiles inside `fieldRef`: drift, bounce, cursor repel. Runs only while the
// field is on screen and the tab is visible; under reduced motion the tiles stay still, tilted.
export function useChaosMotion(fieldRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let bounds: Bounds = { width: field.clientWidth, height: field.clientHeight };
    // Percentage positions can overshoot a narrow box, so pull each tile inside before the first frame
    let tiles = Array.from(field.querySelectorAll<HTMLElement>("[data-tool]"), (el) => clampToBounds(createTile(el), bounds));
    let pointer: Point | null = null;
    let frameId: number | null = null;
    let lastTime = 0;
    let inView = false;

    function placeStatic() {
      for (const tile of tiles) render(tile, 0);
    }

    function frame(time: number) {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      tiles = tiles.map((tile) => stepBody(tile, dt, bounds, pointer));
      for (const tile of tiles) render(tile, time / 1000);
      frameId = requestAnimationFrame(frame);
    }

    function start() {
      if (frameId !== null || !inView || document.hidden || reducedMotion.matches) return;
      lastTime = performance.now();
      frameId = requestAnimationFrame(frame);
    }

    function stop() {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
    }

    function onPointerMove(event: PointerEvent) {
      const rect = field!.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function onPointerLeave() {
      pointer = null;
    }

    function onResize() {
      bounds = { width: field!.clientWidth, height: field!.clientHeight };
      // offsetLeft/Top ignore the translate, so they give the new percentage-based origin; the size
      // changes at the sm breakpoint
      tiles = tiles.map((tile) =>
        clampToBounds(
          {
            ...tile,
            originX: tile.el.offsetLeft,
            originY: tile.el.offsetTop,
            w: tile.el.offsetWidth,
            h: tile.el.offsetHeight,
          },
          bounds
        )
      );
      if (frameId === null) placeStatic();
    }

    function onVisibilityChange() {
      if (document.hidden) stop();
      else start();
    }

    function onMotionChange() {
      if (reducedMotion.matches) {
        stop();
        placeStatic();
      } else {
        start();
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) start();
      else stop();
    });

    placeStatic();
    observer.observe(field);
    field.addEventListener("pointermove", onPointerMove);
    field.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", onMotionChange);

    return () => {
      stop();
      observer.disconnect();
      field.removeEventListener("pointermove", onPointerMove);
      field.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionChange);
    };
  }, [fieldRef]);
}
