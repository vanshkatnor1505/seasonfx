
import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import { cleanup, render } from "@testing-library/react";

import { SeasonalBackground } from "../src/react/SeasonalBackground.jsx";

import { WinterEffect } from "../src/seasons/WinterEffect.js";
import { AutumnEffect } from "../src/seasons/AutumnEffect.js";
import { SpringEffect } from "../src/seasons/SpringEffect.js";
import { SummerEffect } from "../src/seasons/SummerEffect.js";


function createMockEffect() {
  return function (options) {
    this.options = options;

    this.isRunning = false;
    this.isPaused = false;

    this.start = vi.fn(() => {
      this.isRunning = true;
      this.isPaused = false;
    });

    this.pause = vi.fn(() => {
      if (this.isRunning) {
        this.isPaused = true;
      }
    });

    this.resume = vi.fn(() => {
      if (this.isRunning) {
        this.isPaused = false;
      }
    });

    this.destroy = vi.fn(() => {
      this.isRunning = false;
    });

    this.resize = vi.fn();

    this.setIntensity = vi.fn();
    this.setSpeed = vi.fn();
    this.setWind = vi.fn();

    this.setColor = vi.fn((color) => {
      this.color = color;
    });

    this.setColors = vi.fn();
    this.clearColors = vi.fn();

    this.setLeafTypes = vi.fn();
    this.setParticleTypes = vi.fn();
  };
}


vi.mock("../src/seasons/WinterEffect.js", () => ({
  WinterEffect: vi.fn(createMockEffect())
}));

vi.mock("../src/seasons/AutumnEffect.js", () => ({
  AutumnEffect: vi.fn(createMockEffect())
}));

vi.mock("../src/seasons/SpringEffect.js", () => ({
  SpringEffect: vi.fn(createMockEffect())
}));

vi.mock("../src/seasons/SummerEffect.js", () => ({
  SummerEffect: vi.fn(createMockEffect())
}));

describe("SeasonalBackground", () => {
  let originalResizeObserver;
  let systemThemeMatches;
  let systemThemeChangeHandler;

  beforeEach(() => {
    vi.clearAllMocks();

    originalResizeObserver = globalThis.ResizeObserver;
    delete globalThis.ResizeObserver;

    systemThemeMatches = false;
    systemThemeChangeHandler = null;

    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect"
    ).mockReturnValue({
      width: 800,
      height: 600,
      top: 0,
      left: 0,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    window.matchMedia = vi.fn((query) => ({
      matches:
        query === "(prefers-color-scheme: dark)"
          ? systemThemeMatches
          : false,

      addEventListener: vi.fn((event, callback) => {
        if (
          query === "(prefers-color-scheme: dark)" &&
          event === "change"
        ) {
          systemThemeChangeHandler = callback;
        }
      }),

      removeEventListener: vi.fn()
    }));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();

    if (originalResizeObserver === undefined) {
      delete globalThis.ResizeObserver;
    } else {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });

  // General rendering tests

  it("should render the background container and canvas", () => {
    const { container } = render(<SeasonalBackground />);

    expect(container.querySelector("canvas")).not.toBeNull();

    expect(
      container.querySelector('[aria-hidden="true"]')
    ).not.toBeNull();
  });

  it("should throw an error for unsupported seasons", () => {
    expect(() => {
      render(<SeasonalBackground season="monsoon" />);
    }).toThrow(
      'Unsupported season: "monsoon". Currently supported: winter, autumn, spring, summer.'
    );
  });

  // Winter integration tests

  it("should initialize WinterEffect with the supplied props", () => {
    render(
      <SeasonalBackground
        intensity={70}
        speed={2}
        wind={5}
        maxParticles={300}
      />
    );

    expect(WinterEffect).toHaveBeenCalledWith(
      expect.objectContaining({
        intensity: 70,
        speed: 2,
        wind: 5,
        maxParticles: 300
      })
    );
  });

  it("should start the effect by default", () => {
    render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.start).toHaveBeenCalledTimes(1);
  });

  it("should update intensity, speed and wind when props change", () => {
    const { rerender } = render(
      <SeasonalBackground
        intensity={50}
        speed={1}
        wind={0}
      />
    );

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        intensity={80}
        speed={2}
        wind={10}
      />
    );

    expect(effect.setIntensity).toHaveBeenLastCalledWith(80);
    expect(effect.setSpeed).toHaveBeenLastCalledWith(2);
    expect(effect.setWind).toHaveBeenLastCalledWith(10);
  });

  it("should pause the effect when paused becomes true", () => {
    const { rerender } = render(
      <SeasonalBackground paused={false} />
    );

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    rerender(<SeasonalBackground paused={true} />);

    expect(effect.pause).toHaveBeenCalled();
    expect(effect.isPaused).toBe(true);
  });

  it("should resume the effect when paused becomes false", () => {
    const { rerender } = render(
      <SeasonalBackground paused={false} />
    );

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    rerender(<SeasonalBackground paused={true} />);
    rerender(<SeasonalBackground paused={false} />);

    expect(effect.resume).toHaveBeenCalled();
    expect(effect.isPaused).toBe(false);
  });

  it("should not start animation when initially paused", () => {
    render(<SeasonalBackground paused={true} />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.start).not.toHaveBeenCalled();
  });

  it("should respect the reduced-motion preference", () => {
    window.matchMedia = vi.fn((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }));

    render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.start).not.toHaveBeenCalled();
  });

  it("should resize the effect to match its container", () => {
    render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.resize).toHaveBeenCalledWith(800, 600);
  });

  it("should destroy the effect when the component unmounts", () => {
    const { unmount } = render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    unmount();

    expect(effect.destroy).toHaveBeenCalledTimes(1);
  });

  it("should respond to dynamic reduced-motion preference changes", () => {
    let changeHandler;

    window.matchMedia = vi.fn((query) => ({
      matches: false,

      addEventListener: vi.fn((event, callback) => {
        if (
          query === "(prefers-reduced-motion: reduce)" &&
          event === "change"
        ) {
          changeHandler = callback;
        }
      }),

      removeEventListener: vi.fn()
    }));

    render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.start).toHaveBeenCalled();

    changeHandler({ matches: true });

    expect(effect.pause).toHaveBeenCalled();

    changeHandler({ matches: false });

    expect(effect.resume).toHaveBeenCalled();
  });

  it("should observe and disconnect the container using ResizeObserver", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();

    globalThis.ResizeObserver = vi.fn(function () {
      this.observe = observe;
      this.disconnect = disconnect;
    });

    const { unmount, container } = render(
      <SeasonalBackground />
    );

    const wrapper = container.querySelector(
      '[aria-hidden="true"]'
    );

    expect(observe).toHaveBeenCalledWith(wrapper);

    unmount();

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("should not recreate WinterEffect when settings change", () => {
    const { rerender } = render(
      <SeasonalBackground
        intensity={50}
        speed={1}
        wind={0}
      />
    );

    expect(WinterEffect).toHaveBeenCalledTimes(1);

    rerender(
      <SeasonalBackground
        intensity={80}
        speed={2}
        wind={10}
      />
    );

    expect(WinterEffect).toHaveBeenCalledTimes(1);
  });

  // Theme tests

  it("should initialize with the system light theme by default", () => {
    render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.options.color).toBe("#64748B");
  });

  it("should initialize with the system dark theme when preferred", () => {
    systemThemeMatches = true;

    render(<SeasonalBackground />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.options.color).toBe("#FFFFFF");
  });

  it("should support an explicitly selected light theme", () => {
    systemThemeMatches = true;

    render(<SeasonalBackground theme="light" />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.options.color).toBe("#64748B");
  });

  it("should support an explicitly selected dark theme", () => {
    render(<SeasonalBackground theme="dark" />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.options.color).toBe("#FFFFFF");
  });

  it("should update color when the theme prop changes", () => {
    const { rerender } = render(
      <SeasonalBackground theme="light" />
    );

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    rerender(<SeasonalBackground theme="dark" />);

    expect(effect.setColor).toHaveBeenLastCalledWith("#FFFFFF");
  });

  it("should respond to dynamic system theme changes in auto mode", () => {
    render(<SeasonalBackground theme="auto" />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    expect(effect.options.color).toBe("#64748B");

    systemThemeMatches = true;
    systemThemeChangeHandler({ matches: true });

    expect(effect.setColor).toHaveBeenLastCalledWith("#FFFFFF");
  });

  it("should not follow system theme changes when an explicit theme is selected", () => {
    render(<SeasonalBackground theme="light" />);

    const effect = vi.mocked(WinterEffect).mock.instances[0];

    effect.setColor.mockClear();

    systemThemeMatches = true;
    systemThemeChangeHandler({ matches: true });

    expect(effect.setColor).not.toHaveBeenCalled();
  });

  it("should not recreate WinterEffect when the theme changes", () => {
    const { rerender } = render(
      <SeasonalBackground theme="light" />
    );

    expect(WinterEffect).toHaveBeenCalledTimes(1);

    rerender(<SeasonalBackground theme="dark" />);

    expect(WinterEffect).toHaveBeenCalledTimes(1);
  });

  // Autumn integration tests

  it("should initialize AutumnEffect when autumn season is selected", () => {
    render(<SeasonalBackground season="autumn" />);

    expect(AutumnEffect).toHaveBeenCalledTimes(1);
    expect(WinterEffect).not.toHaveBeenCalled();
  });

  it("should pass custom colors to AutumnEffect", () => {
    const colors = ["#FF0000", "#00FF00"];

    render(
      <SeasonalBackground
        season="autumn"
        colors={colors}
      />
    );

    expect(AutumnEffect).toHaveBeenCalledWith(
      expect.objectContaining({ colors })
    );
  });

  it("should pass custom leaf types to AutumnEffect", () => {
    const leafTypes = ["maple", "oak", "ginkgo"];

    render(
      <SeasonalBackground
        season="autumn"
        leafTypes={leafTypes}
      />
    );

    expect(AutumnEffect).toHaveBeenCalledWith(
      expect.objectContaining({ leafTypes })
    );
  });

  it("should support a single leaf type", () => {
    render(
      <SeasonalBackground
        season="autumn"
        leafTypes={["maple"]}
      />
    );

    expect(AutumnEffect).toHaveBeenCalledWith(
      expect.objectContaining({
        leafTypes: ["maple"]
      })
    );
  });

  it("should update leaf types when the prop changes", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="autumn"
        leafTypes={["maple"]}
      />
    );

    const effect = vi.mocked(AutumnEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        season="autumn"
        leafTypes={["oak", "ginkgo"]}
      />
    );

    expect(effect.setLeafTypes).toHaveBeenLastCalledWith([
      "oak",
      "ginkgo"
    ]);
  });

  it("should update colors when the colors prop changes", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="autumn"
        colors={["#FF0000"]}
      />
    );

    const effect = vi.mocked(AutumnEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        season="autumn"
        colors={["#000000", "#FFFFFF"]}
      />
    );

    expect(effect.setColors).toHaveBeenLastCalledWith([
      "#000000",
      "#FFFFFF"
    ]);
  });

  it("should not recreate AutumnEffect when leaf types change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="autumn"
        leafTypes={["maple"]}
      />
    );

    expect(AutumnEffect).toHaveBeenCalledTimes(1);

    rerender(
      <SeasonalBackground
        season="autumn"
        leafTypes={["oak"]}
      />
    );

    expect(AutumnEffect).toHaveBeenCalledTimes(1);
  });

  it("should destroy AutumnEffect when the component unmounts", () => {
    const { unmount } = render(
      <SeasonalBackground season="autumn" />
    );

    const effect = vi.mocked(AutumnEffect).mock.instances[0];

    unmount();

    expect(effect.destroy).toHaveBeenCalledTimes(1);
  });

  // Spring integration tests

  it("should initialize SpringEffect when spring season is selected", () => {
    render(<SeasonalBackground season="spring" />);

    expect(SpringEffect).toHaveBeenCalledTimes(1);
    expect(WinterEffect).not.toHaveBeenCalled();
    expect(AutumnEffect).not.toHaveBeenCalled();
    expect(SummerEffect).not.toHaveBeenCalled();
  });

  it("should pass custom colors to SpringEffect", () => {
    const colors = ["#F9A8D4", "#FDA4AF"];

    render(
      <SeasonalBackground
        season="spring"
        colors={colors}
      />
    );

    expect(SpringEffect).toHaveBeenCalledWith(
      expect.objectContaining({ colors })
    );
  });

  it("should pass custom particle types to SpringEffect", () => {
    const particleTypes = ["petal", "blossom"];

    render(
      <SeasonalBackground
        season="spring"
        particleTypes={particleTypes}
      />
    );

    expect(SpringEffect).toHaveBeenCalledWith(
      expect.objectContaining({ particleTypes })
    );
  });

  it("should update SpringEffect colors when colors change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="spring"
        colors={["#FF0000"]}
      />
    );

    const effect = vi.mocked(SpringEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        season="spring"
        colors={["#000000", "#FFFFFF"]}
      />
    );

    expect(effect.setColors).toHaveBeenLastCalledWith([
      "#000000",
      "#FFFFFF"
    ]);
  });

  it("should update SpringEffect particle types when they change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="spring"
        particleTypes={["petal"]}
      />
    );

    const effect = vi.mocked(SpringEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        season="spring"
        particleTypes={["blossom"]}
      />
    );

    expect(effect.setParticleTypes).toHaveBeenLastCalledWith([
      "blossom"
    ]);
  });

  it("should not recreate SpringEffect when settings change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="spring"
        intensity={50}
        speed={1}
      />
    );

    expect(SpringEffect).toHaveBeenCalledTimes(1);

    rerender(
      <SeasonalBackground
        season="spring"
        intensity={80}
        speed={2}
      />
    );

    expect(SpringEffect).toHaveBeenCalledTimes(1);
  });

  it("should destroy SpringEffect when the component unmounts", () => {
    const { unmount } = render(
      <SeasonalBackground season="spring" />
    );

    const effect = vi.mocked(SpringEffect).mock.instances[0];

    unmount();

    expect(effect.destroy).toHaveBeenCalledTimes(1);
  });

  // Summer integration tests

  it("should initialize SummerEffect when summer season is selected", () => {
    render(<SeasonalBackground season="summer" />);

    expect(SummerEffect).toHaveBeenCalledTimes(1);
    expect(WinterEffect).not.toHaveBeenCalled();
    expect(AutumnEffect).not.toHaveBeenCalled();
    expect(SpringEffect).not.toHaveBeenCalled();
  });

  it("should pass custom colors to SummerEffect", () => {
    const colors = ["#FDE047", "#F59E0B"];

    render(
      <SeasonalBackground
        season="summer"
        colors={colors}
      />
    );

    expect(SummerEffect).toHaveBeenCalledWith(
      expect.objectContaining({ colors })
    );
  });

  it("should pass custom particle types to SummerEffect", () => {
    const particleTypes = ["pollen", "glow"];

    render(
      <SeasonalBackground
        season="summer"
        particleTypes={particleTypes}
      />
    );

    expect(SummerEffect).toHaveBeenCalledWith(
      expect.objectContaining({ particleTypes })
    );
  });

  it("should update SummerEffect colors when colors change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="summer"
        colors={["#FF0000"]}
      />
    );

    const effect = vi.mocked(SummerEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        season="summer"
        colors={["#FDE047", "#F59E0B"]}
      />
    );

    expect(effect.setColors).toHaveBeenLastCalledWith([
      "#FDE047",
      "#F59E0B"
    ]);
  });

  it("should update SummerEffect particle types when they change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="summer"
        particleTypes={["pollen"]}
      />
    );

    const effect = vi.mocked(SummerEffect).mock.instances[0];

    rerender(
      <SeasonalBackground
        season="summer"
        particleTypes={["glow"]}
      />
    );

    expect(effect.setParticleTypes).toHaveBeenLastCalledWith([
      "glow"
    ]);
  });

  it("should not recreate SummerEffect when settings change", () => {
    const { rerender } = render(
      <SeasonalBackground
        season="summer"
        intensity={50}
        speed={1}
      />
    );

    expect(SummerEffect).toHaveBeenCalledTimes(1);

    rerender(
      <SeasonalBackground
        season="summer"
        intensity={80}
        speed={2}
      />
    );

    expect(SummerEffect).toHaveBeenCalledTimes(1);
  });

  it("should destroy SummerEffect when the component unmounts", () => {
    const { unmount } = render(
      <SeasonalBackground season="summer" />
    );

    const effect = vi.mocked(SummerEffect).mock.instances[0];

    unmount();

    expect(effect.destroy).toHaveBeenCalledTimes(1);
  });
});
