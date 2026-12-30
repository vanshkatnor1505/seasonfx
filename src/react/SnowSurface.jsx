
import { useEffect, useRef } from "react";

import { snowRegistry } from "../seasons/SnowRegistry.js";
import { SnowRenderer } from "../seasons/SnowRenderer.js";

export function SnowSurface({
  children,
  accumulation = 0.8,
  maxHeight = 18,
  resolution = 4,
  meltOnHover = true,
  color = "#FFFFFF",
  shadowColor = "rgba(147, 197, 253, 0.28)",
  highlightColor = "rgba(255, 255, 255, 0.85)",
  opacity = 1,
  className,
  style,
}) {
  const surfaceRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const element = surfaceRef.current;
    const canvas = canvasRef.current;

    if (!element || !canvas) return;

    let renderer;

    try {
      renderer = new SnowRenderer(canvas);

      const bounds = element.getBoundingClientRect();

      if (bounds.width <= 0 || bounds.height <= 0) {
        renderer.destroy();
        return;
      }

      renderer.resize(bounds.width, maxHeight);

      const renderSnow = (accumulator) => {
        renderer.draw(accumulator, {
          color,
          shadowColor,
          highlightColor,
          opacity,
        });
      };

      const surfaceId = snowRegistry.register(element, {
        accumulation,
        maxHeight,
        resolution,
        meltOnHover,
        onChange: renderSnow,
      });

      const updateDimensions = () => {
        const currentBounds = element.getBoundingClientRect();

        if (
          currentBounds.width <= 0 ||
          currentBounds.height <= 0
        ) {
          return;
        }

        renderer.resize(currentBounds.width, maxHeight);
        snowRegistry.updateSurface(surfaceId);
      };

      const handlePointerEnter = () => {
        snowRegistry.setHovered(surfaceId, true);
      };

      const handlePointerLeave = () => {
        snowRegistry.setHovered(surfaceId, false);
      };

      const handleScroll = () => {
        snowRegistry.updateAll();
      };

      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(updateDimensions)
          : null;

      resizeObserver?.observe(element);

      window.addEventListener("resize", updateDimensions);
      window.addEventListener("scroll", handleScroll, true);

      element.addEventListener("pointerenter", handlePointerEnter);
      element.addEventListener("pointerleave", handlePointerLeave);

      return () => {
        resizeObserver?.disconnect();

        window.removeEventListener("resize", updateDimensions);
        window.removeEventListener("scroll", handleScroll, true);

        element.removeEventListener("pointerenter", handlePointerEnter);
        element.removeEventListener("pointerleave", handlePointerLeave);

        snowRegistry.unregister(surfaceId);
        renderer.destroy();
      };
    } catch (error) {
      renderer?.destroy();
      throw error;
    }
  }, [
    accumulation,
    maxHeight,
    resolution,
    meltOnHover,
    color,
    shadowColor,
    highlightColor,
    opacity,
  ]);

  return (
    <div
      ref={surfaceRef}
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
          top: 0,
          left: 0,
          width: "100%",
          height: `${maxHeight}px`,
          pointerEvents: "none",
          zIndex: 10,
        }}
      />
    </div>
  );
}

export default SnowSurface;
