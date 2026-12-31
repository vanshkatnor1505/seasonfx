
import { useEffect, useRef } from "react";

import { monsoonRegistry } from "../seasons/MonsoonRegistry.js";
import { MonsoonSurfaceRenderer } from "../seasons/MonsoonSurfaceRenderer.js";

export function MonsoonSurface({
  children,
  enabled = true,
  maxImpacts = 60,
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
    let surfaceId = null;
    let destroyed = false;

    try {
      renderer = new MonsoonSurfaceRenderer(canvas, {
        maxImpacts,
      });

      const registerSurface = () => {
        if (destroyed) return;

        const bounds = element.getBoundingClientRect();

        if (bounds.width <= 0 || bounds.height <= 0) {
          return;
        }

        renderer.resize(bounds.width, bounds.height);

        if (surfaceId === null) {
          surfaceId = monsoonRegistry.register(element, {
            enabled,
            onImpact: (impact) => {
              renderer.addImpact(impact);
            },
          });
        } else {
          monsoonRegistry.updateSurface(surfaceId);
          monsoonRegistry.setEnabled(surfaceId, enabled);
        }
      };

      const updateDimensions = () => {
        if (destroyed) return;

        const bounds = element.getBoundingClientRect();

        if (bounds.width <= 0 || bounds.height <= 0) {
          return;
        }

        renderer.resize(bounds.width, bounds.height);

        if (surfaceId !== null) {
          monsoonRegistry.updateSurface(surfaceId);
        } else {
          registerSurface();
        }
      };

      const handleScroll = () => {
        if (surfaceId !== null) {
          monsoonRegistry.updateAll();
        }
      };

      registerSurface();

      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(updateDimensions)
          : null;

      resizeObserver?.observe(element);

      window.addEventListener("resize", updateDimensions);
      window.addEventListener("scroll", handleScroll, true);

      return () => {
        destroyed = true;

        resizeObserver?.disconnect();

        window.removeEventListener("resize", updateDimensions);
        window.removeEventListener("scroll", handleScroll, true);

        if (surfaceId !== null) {
          monsoonRegistry.unregister(surfaceId);
        }

        renderer?.destroy();
      };
    } catch (error) {
      destroyed = true;
      renderer?.destroy();

      if (surfaceId !== null) {
        monsoonRegistry.unregister(surfaceId);
      }

      throw error;
    }
  }, [enabled, maxImpacts]);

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
          height: "100%",
          pointerEvents: "none",
          zIndex: 10,
          borderRadius: "inherit",
        }}
      />
    </div>
  );
}

export default MonsoonSurface;
