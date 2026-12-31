
import React from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  cleanup,
  fireEvent,
  render,
} from "@testing-library/react";

const mocks = vi.hoisted(() => {
  const instances = [];

  const createEffect = vi.fn(function (options) {
    const effect = {
      options,
      resize: vi.fn(),
      start: vi.fn(function () {
        this.isRunning = true;
        this.isPaused = false;
      }),
      pause: vi.fn(function () {
        this.isPaused = true;
      }),
      resume: vi.fn(function () {
        this.isPaused = false;
        this.isRunning = true;
      }),
      destroy: vi.fn(),
      setColor: vi.fn(),
      setColors: vi.fn(),
      clearColors: vi.fn(),
      setIntensity: vi.fn(),
      setSpeed: vi.fn(),
      setWind: vi.fn(),
      setLeafTypes: vi.fn(),
      setParticleTypes: vi.fn(),
      setPointer: vi.fn(),
      clearPointer: vi.fn(),
      triggerBurst: vi.fn(),
      setVortexRadius: vi.fn(),
      setVortexStrength: vi.fn(),
      isRunning: false,
      isPaused: false,
    };

    instances.push(effect);
    return effect;
  });

  return {
    instances,
    createEffect,

    THEMES: {
      AUTO: "auto",
      LIGHT: "light",
      DARK: "dark",
    },

    resolveTheme: vi.fn((theme) => theme),
    getThemeColors: vi.fn(() => ({
      snowflake: "#ffffff",
    })),
    getSystemTheme: vi.fn(() => "light"),
  };
});

vi.mock("../src/seasons/WinterEffect.js", () => ({
  WinterEffect: mocks.createEffect,
}));

vi.mock("../src/seasons/AutumnEffect.js", () => ({
  AutumnEffect: mocks.createEffect,
}));

vi.mock("../src/seasons/SpringEffect.js", () => ({
  SpringEffect: mocks.createEffect,
}));

vi.mock("../src/seasons/SummerEffect.js", () => ({
  SummerEffect: mocks.createEffect,
}));

vi.mock("../src/seasons/SakuraEffect.js", () => ({
  SakuraEffect: mocks.createEffect,
}));

vi.mock("../src/seasons/MonsoonEffect.js", () => ({
  MonsoonEffect: mocks.createEffect,
}));

vi.mock("../src/themes/theme.js", () => ({
  THEMES: mocks.THEMES,
  resolveTheme: mocks.resolveTheme,
  getThemeColors: mocks.getThemeColors,
  getSystemTheme: mocks.getSystemTheme,
}));

import { SeasonalBackground } from "../src/react/SeasonalBackground.jsx";

describe("SeasonalBackground", () => {
  let bounds;
  let motionQuery;
  let colorQuery;
  let mediaListeners;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.instances.length = 0;

    bounds = {
      width: 1200,
      height: 800,
      left: 100,
      top: 50,
      right: 1300,
      bottom: 850,
    };

    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect"
    ).mockImplementation(() => ({ ...bounds }));

    mediaListeners = {
      motion: new Set(),
      color: new Set(),
    };

    motionQuery = {
      matches: false,
      addEventListener: vi.fn((event, callback) => {
        mediaListeners.motion.add(callback);
      }),
      removeEventListener: vi.fn((event, callback) => {
        mediaListeners.motion.delete(callback);
      }),
    };

    colorQuery = {
      matches: false,
      addEventListener: vi.fn((event, callback) => {
        mediaListeners.color.add(callback);
      }),
      removeEventListener: vi.fn((event, callback) => {
        mediaListeners.color.delete(callback);
      }),
    };

    vi.stubGlobal(
      "matchMedia",
      vi.fn((query) => {
        if (query.includes("prefers-reduced-motion")) {
          return motionQuery;
        }

        if (query.includes("prefers-color-scheme")) {
          return colorQuery;
        }

        return {
          matches: false,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        };
      })
    );

    vi.stubGlobal("ResizeObserver", undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // --------------------------------------------------
  // Rendering
  // --------------------------------------------------

  it("should render the background container", () => {
    const { container } = render(<SeasonalBackground />);

    expect(container.firstChild).toBeTruthy();
  });

  it("should render a canvas", () => {
    const { container } = render(<SeasonalBackground />);

    expect(container.querySelector("canvas")).toBeTruthy();
  });

  it("should mark the background container as aria-hidden", () => {
    const { container } = render(<SeasonalBackground />);

    expect(
      container.firstChild.getAttribute("aria-hidden")
    ).toBe("true");
  });

  it("should apply the supplied className", () => {
    const { container } = render(
      <SeasonalBackground className="custom-background" />
    );

    expect(container.firstChild.className).toBe(
      "custom-background"
    );
  });

  it("should apply the default fixed background styles", () => {
    const { container } = render(<SeasonalBackground />);

    const element = container.firstChild;

    expect(element.style.position).toBe("fixed");
    expect(element.style.width).toBe("100%");
    expect(element.style.height).toBe("100%");
    expect(element.style.overflow).toBe("hidden");
    expect(element.style.pointerEvents).toBe("none");
  });

  it("should allow custom styles to override default styles", () => {
    const { container } = render(
      <SeasonalBackground
        style={{
          position: "absolute",
          zIndex: 5,
        }}
      />
    );

    expect(container.firstChild.style.position).toBe("absolute");
    expect(container.firstChild.style.zIndex).toBe("5");
  });

  // --------------------------------------------------
  // Season initialization
  // --------------------------------------------------

  it.each([
    ["winter", 0],
    ["autumn", 1],
    ["spring", 2],
    ["summer", 3],
    ["sakura", 4],
    ["monsoon", 5],
  ])("should initialize the %s effect", (season, expectedIndex) => {
    render(<SeasonalBackground season={season} />);

    expect(mocks.instances).toHaveLength(1);
    expect(mocks.createEffect).toHaveBeenCalledTimes(1);
    expect(mocks.instances[0]).toBeTruthy();

    expect(
      mocks.createEffect.mock.calls[0][0].canvas
    ).toBeInstanceOf(HTMLCanvasElement);
  });

  it("should use winter as the default season", () => {
    render(<SeasonalBackground />);

    expect(mocks.createEffect).toHaveBeenCalledTimes(1);
    expect(mocks.instances[0].options.color).toBe("#ffffff");
  });

  it("should forward common effect options", () => {
    render(
      <SeasonalBackground
        season="spring"
        intensity={75}
        speed={1.5}
        wind={0.4}
        maxParticles={400}
      />
    );

    expect(mocks.instances[0].options).toMatchObject({
      intensity: 75,
      speed: 1.5,
      wind: 0.4,
      maxParticles: 400,
    });
  });

  it("should pass custom colors to the initial effect", () => {
    const colors = ["#ff0000", "#00ff00"];

    render(
      <SeasonalBackground
        season="autumn"
        colors={colors}
      />
    );

    expect(mocks.instances[0].options.colors).toEqual(colors);
  });

  it("should pass custom leaf types to AutumnEffect", () => {
    const leafTypes = ["maple", "oak"];

    render(
      <SeasonalBackground
        season="autumn"
        leafTypes={leafTypes}
      />
    );

    expect(mocks.instances[0].options.leafTypes).toEqual(
      leafTypes
    );
  });

  it("should pass custom particle types to supported effects", () => {
    const particleTypes = ["custom-a", "custom-b"];

    render(
      <SeasonalBackground
        season="spring"
        particleTypes={particleTypes}
      />
    );

    expect(mocks.instances[0].options.particleTypes).toEqual(
      particleTypes
    );
  });

  it("should pass Sakura vortex settings to SakuraEffect", () => {
    render(
      <SeasonalBackground
        season="sakura"
        vortexRadius={220}
        vortexStrength={1.8}
      />
    );

    expect(mocks.instances[0].options).toMatchObject({
      vortexRadius: 220,
      vortexStrength: 1.8,
    });
  });

  // --------------------------------------------------
  // Resize handling
  // --------------------------------------------------

  it("should resize the effect using container dimensions", () => {
    render(<SeasonalBackground season="spring" />);

    expect(mocks.instances[0].resize).toHaveBeenCalledWith(
      1200,
      800
    );
  });

  it("should not resize when container dimensions are zero", () => {
    bounds.width = 0;
    bounds.height = 0;

    render(<SeasonalBackground season="spring" />);

    expect(mocks.instances[0].resize).not.toHaveBeenCalled();
  });

  it("should observe the container when ResizeObserver is available", () => {
    let observer;

    class MockResizeObserver {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observer = this;
      }
    }

    vi.stubGlobal("ResizeObserver", MockResizeObserver);

    const { container } = render(
      <SeasonalBackground season="spring" />
    );

    expect(observer.observe).toHaveBeenCalledWith(
      container.firstChild
    );
  });

  it("should resize when ResizeObserver detects dimension changes", () => {
    let observer;

    class MockResizeObserver {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observer = this;
      }
    }

    vi.stubGlobal("ResizeObserver", MockResizeObserver);

    render(<SeasonalBackground season="spring" />);

    bounds.width = 1600;
    bounds.height = 900;

    observer.callback();

    expect(mocks.instances[0].resize).toHaveBeenCalledWith(
      1600,
      900
    );
  });

  it("should use the window resize fallback when ResizeObserver is unavailable", () => {
    render(<SeasonalBackground season="spring" />);

    bounds.width = 900;
    bounds.height = 600;

    window.dispatchEvent(new Event("resize"));

    expect(mocks.instances[0].resize).toHaveBeenCalledWith(
      900,
      600
    );
  });

  // --------------------------------------------------
  // Playback and reduced motion
  // --------------------------------------------------

  it("should start the effect by default", () => {
    render(<SeasonalBackground season="spring" />);

    expect(mocks.instances[0].start).toHaveBeenCalled();
  });

  it("should pause the effect when paused is true", () => {
    render(
      <SeasonalBackground
        season="spring"
        paused
      />
    );

    expect(mocks.instances[0].pause).toHaveBeenCalled();
  });

  it("should respond to reduced motion preference", () => {
    motionQuery.matches = true;

    render(<SeasonalBackground season="spring" />);

    expect(mocks.instances[0].pause).toHaveBeenCalled();
    expect(mocks.instances[0].start).not.toHaveBeenCalled();
  });

  it("should pause when reduced motion becomes enabled", () => {
    render(<SeasonalBackground season="spring" />);

    const effect = mocks.instances[0];

    for (const listener of mediaListeners.motion) {
      listener({ matches: true });
    }

    expect(effect.pause).toHaveBeenCalled();
  });

  it("should resume when reduced motion becomes disabled", () => {
    motionQuery.matches = true;

    render(<SeasonalBackground season="spring" />);

    const effect = mocks.instances[0];

    effect.isPaused = true;

    for (const listener of mediaListeners.motion) {
      listener({ matches: false });
    }

    expect(effect.resume).toHaveBeenCalled();
  });

  it("should remove reduced motion listeners on unmount", () => {
    const { unmount } = render(
      <SeasonalBackground season="spring" />
    );

    unmount();

    expect(motionQuery.removeEventListener).toHaveBeenCalled();
    expect(mediaListeners.motion.size).toBe(0);
  });

  // --------------------------------------------------
  // General settings
  // --------------------------------------------------

  it("should update intensity, speed, and wind", () => {
    render(
      <SeasonalBackground
        season="spring"
        intensity={80}
        speed={2}
        wind={0.5}
      />
    );

    const effect = mocks.instances[0];

    expect(effect.setIntensity).toHaveBeenCalledWith(80);
    expect(effect.setSpeed).toHaveBeenCalledWith(2);
    expect(effect.setWind).toHaveBeenCalledWith(0.5);
  });

  it("should update general settings when props change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="spring"
        intensity={30}
        speed={1}
        wind={0}
      />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="spring"
        intensity={90}
        speed={2}
        wind={0.8}
      />
    );

    expect(effect.setIntensity).toHaveBeenLastCalledWith(90);
    expect(effect.setSpeed).toHaveBeenLastCalledWith(2);
    expect(effect.setWind).toHaveBeenLastCalledWith(0.8);
  });

  it("should pause when paused changes to true", () => {
    const { rerender } = render(
      <SeasonalBackground season="spring" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground season="spring" paused />
    );

    expect(effect.pause).toHaveBeenCalled();
  });

  it("should resume when paused changes to false", () => {
    const { rerender } = render(
      <SeasonalBackground season="spring" paused />
    );

    const effect = mocks.instances[0];
    effect.isPaused = true;

    rerender(
      <SeasonalBackground season="spring" paused={false} />
    );

    expect(effect.resume).toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Winter theme
  // --------------------------------------------------

  it("should resolve the supplied theme", () => {
    render(
      <SeasonalBackground
        season="winter"
        theme="dark"
      />
    );

    expect(mocks.resolveTheme).toHaveBeenCalledWith("dark");
  });

  it("should obtain snowflake colors from the resolved theme", () => {
    render(
      <SeasonalBackground
        season="winter"
        theme="dark"
      />
    );

    expect(mocks.getThemeColors).toHaveBeenCalled();
  });

  it("should update winter color when theme changes", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="winter"
        theme="light"
      />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="winter"
        theme="dark"
      />
    );

    expect(effect.setColor).toHaveBeenCalled();
  });

  it("should use custom winter colors instead of theme color updates", () => {
    const colors = ["#123456", "#abcdef"];

    const { rerender } = render(
      <SeasonalBackground
        season="winter"
        colors={colors}
      />
    );

    const effect = mocks.instances[0];

    effect.setColor.mockClear();

    rerender(
      <SeasonalBackground
        season="winter"
        colors={colors}
        theme="dark"
      />
    );

    expect(effect.setColor).not.toHaveBeenCalled();
  });

  it("should update winter colors when custom colors change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="winter"
        colors={["#111111"]}
      />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="winter"
        colors={["#222222"]}
      />
    );

    expect(effect.setColors).toHaveBeenCalledWith(["#222222"]);
  });

  it("should clear custom winter colors when colors are removed", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="winter"
        colors={["#111111"]}
      />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground season="winter" />
    );

    expect(effect.clearColors).toHaveBeenCalled();
    expect(effect.setColor).toHaveBeenCalled();
  });

  it("should respond to system theme changes in auto mode", () => {
    render(
      <SeasonalBackground
        season="winter"
        theme="auto"
      />
    );

    const effect = mocks.instances[0];

    for (const listener of mediaListeners.color) {
      listener();
    }

    expect(effect.setColor).toHaveBeenCalled();
  });

  it("should remove system theme listeners on unmount", () => {
    const { unmount } = render(
      <SeasonalBackground
        season="winter"
        theme="auto"
      />
    );

    unmount();

    expect(colorQuery.removeEventListener).toHaveBeenCalled();
    expect(mediaListeners.color.size).toBe(0);
  });

  // --------------------------------------------------
  // Dynamic colors and particle types
  // --------------------------------------------------

  it("should update colors for autumn", () => {
    const { rerender } = render(
      <SeasonalBackground season="autumn" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="autumn"
        colors={["#ff0000"]}
      />
    );

    expect(effect.setColors).toHaveBeenCalledWith(["#ff0000"]);
  });

  it("should update colors for spring", () => {
    const { rerender } = render(
      <SeasonalBackground season="spring" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="spring"
        colors={["#ff0000"]}
      />
    );

    expect(effect.setColors).toHaveBeenCalledWith(["#ff0000"]);
  });

  it("should update colors for summer", () => {
    const { rerender } = render(
      <SeasonalBackground season="summer" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="summer"
        colors={["#ff0000"]}
      />
    );

    expect(effect.setColors).toHaveBeenCalledWith(["#ff0000"]);
  });

  it("should update colors for sakura", () => {
    const { rerender } = render(
      <SeasonalBackground season="sakura" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="sakura"
        colors={["#ff0000"]}
      />
    );

    expect(effect.setColors).toHaveBeenCalledWith(["#ff0000"]);
  });

  it("should update colors for monsoon", () => {
    const { rerender } = render(
      <SeasonalBackground season="monsoon" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="monsoon"
        colors={["#ff0000"]}
      />
    );

    expect(effect.setColors).toHaveBeenCalledWith(["#ff0000"]);
  });

  it("should update autumn leaf types", () => {
    const { rerender } = render(
      <SeasonalBackground season="autumn" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="autumn"
        leafTypes={["maple", "oak"]}
      />
    );

    expect(effect.setLeafTypes).toHaveBeenCalledWith([
      "maple",
      "oak",
    ]);
  });

  it("should update particle types for spring", () => {
    const { rerender } = render(
      <SeasonalBackground season="spring" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="spring"
        particleTypes={["petal"]}
      />
    );

    expect(effect.setParticleTypes).toHaveBeenCalledWith([
      "petal",
    ]);
  });

  // --------------------------------------------------
  // Sakura vortex settings
  // --------------------------------------------------

  it("should update Sakura vortex settings", () => {
    const { rerender } = render(
      <SeasonalBackground season="sakura" />
    );

    const effect = mocks.instances[0];

    rerender(
      <SeasonalBackground
        season="sakura"
        vortexRadius={220}
        vortexStrength={1.5}
      />
    );

    expect(effect.setVortexRadius).toHaveBeenLastCalledWith(220);
    expect(effect.setVortexStrength).toHaveBeenLastCalledWith(1.5);
  });

  // --------------------------------------------------
  // Sakura pointer and burst interaction
  // --------------------------------------------------

  it("should update Sakura pointer position", () => {
    render(<SeasonalBackground season="sakura" />);

    window.dispatchEvent(
      new PointerEvent("pointermove", {
        clientX: 250,
        clientY: 150,
      })
    );

    expect(mocks.instances[0].setPointer).toHaveBeenCalledWith(
      150,
      100
    );
  });

  it("should trigger Sakura burst on primary pointer down", () => {
    render(<SeasonalBackground season="sakura" />);

    window.dispatchEvent(
      new PointerEvent("pointerdown", {
        button: 0,
        clientX: 300,
        clientY: 200,
      })
    );

    expect(mocks.instances[0].triggerBurst).toHaveBeenCalledWith(
      200,
      150
    );
  });

  it("should ignore non-primary Sakura pointer down", () => {
    render(<SeasonalBackground season="sakura" />);

    window.dispatchEvent(
      new PointerEvent("pointerdown", {
        button: 2,
        clientX: 300,
        clientY: 200,
      })
    );

    expect(mocks.instances[0].triggerBurst).not.toHaveBeenCalled();
  });

  it("should clear Sakura pointer when pointer leaves the window", () => {
    render(<SeasonalBackground season="sakura" />);

    window.dispatchEvent(
      new PointerEvent("pointerout", {
        relatedTarget: null,
      })
    );

    expect(mocks.instances[0].clearPointer).toHaveBeenCalled();
  });

  it("should clear Sakura pointer when window loses focus", () => {
    render(<SeasonalBackground season="sakura" />);

    window.dispatchEvent(new Event("blur"));

    expect(mocks.instances[0].clearPointer).toHaveBeenCalled();
  });

  it("should ignore Sakura pointer positions when container has zero dimensions", () => {
    bounds.width = 0;

    render(<SeasonalBackground season="sakura" />);

    window.dispatchEvent(
      new PointerEvent("pointermove", {
        clientX: 250,
        clientY: 150,
      })
    );

    expect(mocks.instances[0].setPointer).not.toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Summer pointer interaction
  // --------------------------------------------------

  it("should update Summer pointer position", () => {
    render(<SeasonalBackground season="summer" />);

    window.dispatchEvent(
      new PointerEvent("pointermove", {
        pointerType: "mouse",
        clientX: 250,
        clientY: 150,
      })
    );

    expect(mocks.instances[0].setPointer).toHaveBeenCalledWith(
      150,
      100
    );
  });

  it("should ignore touch pointer movement for Summer", () => {
    render(<SeasonalBackground season="summer" />);

    window.dispatchEvent(
      new PointerEvent("pointermove", {
        pointerType: "touch",
        clientX: 250,
        clientY: 150,
      })
    );

    expect(mocks.instances[0].setPointer).not.toHaveBeenCalled();
  });

  it("should clear Summer pointer when pointer leaves the window", () => {
    render(<SeasonalBackground season="summer" />);

    window.dispatchEvent(
      new PointerEvent("pointerout", {
        relatedTarget: null,
      })
    );

    expect(mocks.instances[0].clearPointer).toHaveBeenCalled();
  });

  it("should clear Summer pointer when window loses focus", () => {
    render(<SeasonalBackground season="summer" />);

    window.dispatchEvent(new Event("blur"));

    expect(mocks.instances[0].clearPointer).toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Season switching and cleanup
  // --------------------------------------------------

  it("should destroy the previous effect when season changes", () => {
    const { rerender } = render(
      <SeasonalBackground season="winter" />
    );

    const winterEffect = mocks.instances[0];

    rerender(
      <SeasonalBackground season="summer" />
    );

    expect(winterEffect.destroy).toHaveBeenCalledTimes(1);
    expect(mocks.instances).toHaveLength(2);
  });

  it("should create the new effect with the selected season", () => {
    const { rerender } = render(
      <SeasonalBackground season="winter" />
    );

    rerender(
      <SeasonalBackground season="monsoon" />
    );

    expect(mocks.createEffect).toHaveBeenCalledTimes(2);
    expect(mocks.instances).toHaveLength(2);
  });

  it("should recreate the effect when maxParticles changes", () => {
    const { rerender } = render(
      <SeasonalBackground maxParticles={100} />
    );

    const previousEffect = mocks.instances[0];

    rerender(
      <SeasonalBackground maxParticles={500} />
    );

    expect(previousEffect.destroy).toHaveBeenCalled();
    expect(mocks.instances).toHaveLength(2);
    expect(mocks.instances[1].options.maxParticles).toBe(500);
  });

  it("should not recreate the effect when intensity changes", () => {
    const { rerender } = render(
      <SeasonalBackground intensity={20} />
    );

    rerender(
      <SeasonalBackground intensity={80} />
    );

    expect(mocks.instances).toHaveLength(1);
  });

  it("should destroy the effect on unmount", () => {
    const { unmount } = render(
      <SeasonalBackground season="spring" />
    );

    const effect = mocks.instances[0];

    unmount();

    expect(effect.destroy).toHaveBeenCalledTimes(1);
  });

  it("should remove fallback resize listener on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = render(
      <SeasonalBackground season="spring" />
    );

    unmount();

    expect(removeSpy).toHaveBeenCalledWith(
      "resize",
      expect.any(Function)
    );
  });

  it("should remove Sakura pointer listeners on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = render(
      <SeasonalBackground season="sakura" />
    );

    unmount();

    expect(removeSpy).toHaveBeenCalledWith(
      "pointermove",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "pointerdown",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "pointerout",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "blur",
      expect.any(Function)
    );
  });

  it("should remove Summer pointer listeners on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = render(
      <SeasonalBackground season="summer" />
    );

    unmount();

    expect(removeSpy).toHaveBeenCalledWith(
      "pointermove",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "pointerout",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "blur",
      expect.any(Function)
    );
  });
});
