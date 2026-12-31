
import React, { useEffect, useRef } from "react";

import { AutumnAccumulator } from "../seasons/AutumnAccumulator.js";
import { AutumnSurfaceRenderer } from "../seasons/AutumnSurfaceRenderer.js";
import { autumnRegistry } from "../seasons/AutumnRegistry.js";

const MAX_SURFACE_LEAVES = 45;
const SCATTER_COOLDOWN = 220;
const MIN_POINTER_MOVEMENT = 12;

export function AutumnSurface({
  children,
  className = "",
  style = {},
  enabled = true,
  maxLeaves = 45,
  maxDepth = 28,
  accumulation = 0.65,
  resolution = 10,
  scatterRadius = 90,
  scatterStrength = 1,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const accumulatorRef = useRef(null);
  const rendererRef = useRef(null);

  const enabledRef = useRef(enabled);
  const scatterRadiusRef = useRef(scatterRadius);
  const scatterStrengthRef = useRef(scatterStrength);

  const lastScatterTimeRef = useRef(0);
  const lastPointerRef = useRef(null);

  enabledRef.current = enabled;
  scatterRadiusRef.current = scatterRadius;
  scatterStrengthRef.current = scatterStrength;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (!container || !canvas) return;

    const bounds = container.getBoundingClientRect();

    if (bounds.width <= 0 || bounds.height <= 0) return;

    // Prevent excessive accumulation even if a consumer
    // supplies an unusually large maxLeaves value.
    const safeMaxLeaves = Math.min(
      Math.max(1, Math.floor(maxLeaves)),
      MAX_SURFACE_LEAVES
    );

    const accumulator = new AutumnAccumulator({
      width: bounds.width,
      maxLeaves: safeMaxLeaves,
      maxDepth,
      accumulation,
      resolution,
    });

    const renderer = new AutumnSurfaceRenderer(canvas);

    accumulatorRef.current = accumulator;
    rendererRef.current = renderer;

    renderer.resize(bounds.width, bounds.height);

    const render = () => {
      renderer.draw(accumulator);
    };

    renderer.setUpdateCallback(render);

    renderer.setLeafSettledCallback((leaf) => {
      if (!enabledRef.current) return;

      accumulator.addLeaf(leaf);
      render();
    });

    const registryId = autumnRegistry.register(container, {
      onLeafLanding: (leaf) => {
        if (!enabledRef.current) return;

        accumulator.addLeaf(leaf);
        render();
      },
    });

    const resize = () => {
      if (!container.isConnected) return;

      const rect = container.getBoundingClientRect();

      if (rect.width <= 0 || rect.height <= 0) return;

      accumulator.resize(rect.width);
      renderer.resize(rect.width, rect.height);

      render();
      autumnRegistry.updateSurface(registryId);
    };

    const updatePosition = () => {
      autumnRegistry.updateSurface(registryId);
    };

    let resizeObserver = null;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updatePosition, true);

    render();

    return () => {
      resizeObserver?.disconnect();

      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updatePosition, true);

      autumnRegistry.unregister(registryId);

      renderer.destroy();
      accumulator.clear();

      accumulatorRef.current = null;
      rendererRef.current = null;

      lastPointerRef.current = null;
      lastScatterTimeRef.current = 0;
    };
  }, [maxLeaves, maxDepth, accumulation, resolution]);

  const scatterLeaves = (localX) => {
    if (!enabledRef.current) return;

    const accumulator = accumulatorRef.current;
    const renderer = rendererRef.current;

    if (!accumulator || !renderer || accumulator.isEmpty) {
      return;
    }

    const now = Date.now();

    if (now - lastScatterTimeRef.current < SCATTER_COOLDOWN) {
      return;
    }

    lastScatterTimeRef.current = now;

    const container = containerRef.current;

    if (!container) return;

    const bounds = container.getBoundingClientRect();

    if (bounds.width <= 0 || bounds.height <= 0) return;

    const scatteredLeaves = accumulator.scatter({
      x: localX,
      radius: scatterRadiusRef.current,
      strength: scatterStrengthRef.current,
    });

    if (!scatteredLeaves.length) return;

    const flyingLeaves = scatteredLeaves.map((leaf) => ({
      ...leaf,
      y: bounds.height - leaf.y,
    }));

    renderer.addFlyingLeaves(flyingLeaves);
    renderer.draw(accumulator);
  };

  const handlePointerEnter = (event) => {
    lastPointerRef.current = {
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerMove = (event) => {
    if (!enabledRef.current) return;

    const previous = lastPointerRef.current;

    const current = {
      x: event.clientX,
      y: event.clientY,
    };

    lastPointerRef.current = current;

    if (!previous) return;

    const dx = current.x - previous.x;
    const dy = current.y - previous.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < MIN_POINTER_MOVEMENT) return;

    const bounds = containerRef.current?.getBoundingClientRect();

    if (!bounds) return;

    scatterLeaves(current.x - bounds.left);
  };

  const handlePointerLeave = () => {
    lastPointerRef.current = null;
  };

  const handleTouchStart = (event) => {
    if (!enabledRef.current) return;

    const touch = event.touches?.[0];

    if (!touch) return;

    const bounds = containerRef.current?.getBoundingClientRect();

    if (!bounds) return;

    scatterLeaves(touch.clientX - bounds.left);
  };

  return (
    <div
      ref={containerRef}
      className={className}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      style={{
        position: "relative",
        ...style,
      }}
    >
      {children}

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 2,
        }}
      />
    </div>
  );
}

export default AutumnSurface;
