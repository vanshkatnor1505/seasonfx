
import React, { useEffect, useRef } from "react";

import { SpringGarden } from "../seasons/SpringGarden.js";
import { ButterflyEffect } from "../seasons/ButterflyEffect.js";
import { SpringRenderer } from "../seasons/SpringRenderer.js";

export function SpringSurface({
  children,
  growthSpeed = 1,
  maxHeight = 45,
  density = 0.7,
  flowerProbability = 0.35,
  butterflyCount = 3,
  className = "",
  style = {},
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const gardenRef = useRef(null);
  const butterflyRef = useRef(null);
  const rendererRef = useRef(null);

  const animationFrameRef = useRef(null);
  const lastTimeRef = useRef(null);
  const activeRef = useRef(false);

  const configRef = useRef({
    growthSpeed,
    maxHeight,
    density,
    flowerProbability,
    butterflyCount,
  });

  useEffect(() => {
    configRef.current = {
      growthSpeed,
      maxHeight,
      density,
      flowerProbability,
      butterflyCount,
    };

    const garden = gardenRef.current;
    const butterflies = butterflyRef.current;

    if (garden) {
      garden.setGrowthSpeed(growthSpeed);
      garden.setMaxHeight(maxHeight);
      garden.setDensity(density);
      garden.setFlowerProbability(flowerProbability);
    }

    if (butterflies) {
      butterflies.setCount(butterflyCount);
    }

    const canvas = canvasRef.current;
    const renderer = rendererRef.current;

    if (
      canvas &&
      renderer &&
      garden &&
      garden.isInitialized
    ) {
      const context = canvas.getContext("2d");

      if (context) {
        renderer.draw(context, garden, butterflies);
      }
    }
  }, [
    growthSpeed,
    maxHeight,
    density,
    flowerProbability,
    butterflyCount,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (!container || !canvas) return;

    const context = canvas.getContext("2d");

    if (!context) return;

    const config = configRef.current;

    const garden = new SpringGarden({
      growthSpeed: config.growthSpeed,
      maxHeight: config.maxHeight,
      density: config.density,
      flowerProbability: config.flowerProbability,
    });

    const butterflies = new ButterflyEffect({
      count: config.butterflyCount,
    });

    const renderer = new SpringRenderer(context);

    gardenRef.current = garden;
    butterflyRef.current = butterflies;
    rendererRef.current = renderer;

    let disposed = false;
    let pixelRatio = 1;

    const resizeCanvas = () => {
      if (disposed) return;

      const rect = container.getBoundingClientRect();

      const width = rect.width;
      const height = rect.height;

      if (width <= 0 || height <= 0) return;

      pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      const displayWidth = Math.round(width * pixelRatio);
      const displayHeight = Math.round(height * pixelRatio);

      if (
        canvas.width !== displayWidth ||
        canvas.height !== displayHeight
      ) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
      }

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      context.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
      );

      garden.resize(width, height);
      butterflies.resize(width, height);

      if (garden.isInitialized) {
        renderer.draw(
          context,
          garden,
          butterflies
        );
      } else {
        renderer.clear(width, height);
      }
    };

    const stopAnimation = () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(
          animationFrameRef.current
        );

        animationFrameRef.current = null;
      }

      lastTimeRef.current = null;
    };

    const animate = (timestamp) => {
      if (disposed || !activeRef.current) {
        animationFrameRef.current = null;
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }

      const deltaTime = Math.min(
        (timestamp - lastTimeRef.current) / 1000,
        0.1
      );

      lastTimeRef.current = timestamp;

      garden.update(deltaTime);
      butterflies.update(deltaTime);

      renderer.draw(
        context,
        garden,
        butterflies
      );

      animationFrameRef.current =
        requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (
        disposed ||
        !activeRef.current ||
        animationFrameRef.current !== null
      ) {
        return;
      }

      lastTimeRef.current = null;

      animationFrameRef.current =
        requestAnimationFrame(animate);
    };

    const handlePointerEnter = () => {
      if (disposed || activeRef.current) return;

      activeRef.current = true;

      garden.enter();
      butterflies.enter();

      renderer.draw(
        context,
        garden,
        butterflies
      );

      startAnimation();
    };

    const handlePointerLeave = () => {
      if (disposed || !activeRef.current) return;

      activeRef.current = false;

      garden.leave();
      butterflies.leave();

      stopAnimation();

      // Keep the last rendered garden visible.
    };

    let observer = null;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resizeCanvas);
      observer.observe(container);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }

    resizeCanvas();

    container.addEventListener(
      "pointerenter",
      handlePointerEnter
    );

    container.addEventListener(
      "pointerleave",
      handlePointerLeave
    );

    return () => {
      disposed = true;
      activeRef.current = false;

      stopAnimation();

      observer?.disconnect();

      if (!observer) {
        window.removeEventListener(
          "resize",
          resizeCanvas
        );
      }

      container.removeEventListener(
        "pointerenter",
        handlePointerEnter
      );

      container.removeEventListener(
        "pointerleave",
        handlePointerLeave
      );

      garden.destroy();
      butterflies.destroy();
      renderer.destroy();

      gardenRef.current = null;
      butterflyRef.current = null;
      rendererRef.current = null;

      context.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={className}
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
