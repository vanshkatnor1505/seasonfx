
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
  render,
} from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  gardenInstances: [],
  butterflyInstances: [],
  rendererInstances: [],
}));

vi.mock("../src/seasons/SpringGarden.js", () => ({
  SpringGarden: class SpringGardenMock {
    constructor(options) {
      this.options = options;
      this.isInitialized = false;

      this.setGrowthSpeed = vi.fn();
      this.setMaxHeight = vi.fn();
      this.setDensity = vi.fn();
      this.setFlowerProbability = vi.fn();

      this.resize = vi.fn((...args) =>
        SpringGardenMock.prototype.resize.apply(this, args)
      );
      this.update = vi.fn();
      this.enter = vi.fn();
      this.leave = vi.fn();
      this.destroy = vi.fn();

      mocks.gardenInstances.push(this);
    }

    resize() {}
  },
}));

vi.mock("../src/seasons/ButterflyEffect.js", () => ({
  ButterflyEffect: class {
    constructor(options) {
      this.options = options;

      this.setCount = vi.fn();
      this.resize = vi.fn();
      this.update = vi.fn();
      this.enter = vi.fn();
      this.leave = vi.fn();
      this.destroy = vi.fn();

      mocks.butterflyInstances.push(this);
    }
  },
}));

vi.mock("../src/seasons/SpringRenderer.js", () => ({
  SpringRenderer: class {
    constructor(context) {
      this.context = context;

      this.draw = vi.fn();
      this.clear = vi.fn();
      this.destroy = vi.fn();

      mocks.rendererInstances.push(this);
    }
  },
}));

import { SpringSurface } from "../src/react/SpringSurface.jsx";

describe("SpringSurface", () => {
  let bounds;
  let context;
  let animationCallbacks;
  let animationId;
  let resizeObserverInstance;
  let resizeObserverCallback;

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.gardenInstances.length = 0;
    mocks.butterflyInstances.length = 0;
    mocks.rendererInstances.length = 0;

    bounds = {
      width: 600,
      height: 400,
      left: 100,
      top: 50,
      right: 700,
      bottom: 450,
    };

    context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
    };

    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect"
    ).mockImplementation(() => ({ ...bounds }));

    vi.spyOn(
      HTMLCanvasElement.prototype,
      "getContext"
    ).mockReturnValue(context);

    animationCallbacks = new Map();
    animationId = 0;

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback) => {
        const id = ++animationId;
        animationCallbacks.set(id, callback);
        return id;
      })
    );

    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id) => {
        animationCallbacks.delete(id);
      })
    );

    vi.stubGlobal("ResizeObserver", undefined);

    vi.stubGlobal("devicePixelRatio", 1);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function getAnimationCallback(id) {
    const callback = animationCallbacks.get(id);

    if (!callback) {
      throw new Error(`Animation callback ${id} was not scheduled`);
    }

    return callback;
  }

  function getLatestAnimationCallback() {
    const ids = [...animationCallbacks.keys()];
    const latestId = ids[ids.length - 1];

    if (latestId === undefined) {
      throw new Error("No animation callback is scheduled");
    }

    return {
      id: latestId,
      callback: animationCallbacks.get(latestId),
    };
  }

  // --------------------------------------------------
  // Rendering
  // --------------------------------------------------

  it("should render children", () => {
    const { getByText } = render(
      <SpringSurface>
        <span>Spring garden content</span>
      </SpringSurface>
    );

    expect(getByText("Spring garden content")).toBeTruthy();
  });

  it("should render a canvas", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    expect(container.querySelector("canvas")).toBeTruthy();
  });

  it("should mark the canvas as aria-hidden", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    expect(
      container.querySelector("canvas").getAttribute("aria-hidden")
    ).toBe("true");
  });

  it("should apply the supplied className", () => {
    const { container } = render(
      <SpringSurface className="spring-card">
        Content
      </SpringSurface>
    );

    expect(container.firstChild.className).toBe("spring-card");
  });

  it("should apply relative positioning by default", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    expect(container.firstChild.style.position).toBe("relative");
  });

  it("should allow custom styles to override defaults", () => {
    const { container } = render(
      <SpringSurface
        style={{
          position: "absolute",
          backgroundColor: "pink",
        }}
      >
        Content
      </SpringSurface>
    );

    expect(container.firstChild.style.position).toBe("absolute");
    expect(container.firstChild.style.backgroundColor).toBe("pink");
  });

  // --------------------------------------------------
  // Initialization
  // --------------------------------------------------

  it("should create SpringGarden with default configuration", () => {
    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.gardenInstances).toHaveLength(1);

    expect(mocks.gardenInstances[0].options).toEqual({
      growthSpeed: 1,
      maxHeight: 45,
      density: 0.7,
      flowerProbability: 0.35,
    });
  });

  it("should create ButterflyEffect with default count", () => {
    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.butterflyInstances[0].options).toEqual({
      count: 3,
    });
  });

  it("should pass custom garden configuration", () => {
    render(
      <SpringSurface
        growthSpeed={2}
        maxHeight={60}
        density={0.9}
        flowerProbability={0.5}
      >
        Content
      </SpringSurface>
    );

    expect(mocks.gardenInstances[0].options).toEqual({
      growthSpeed: 2,
      maxHeight: 60,
      density: 0.9,
      flowerProbability: 0.5,
    });
  });

  it("should pass custom butterfly count", () => {
    render(
      <SpringSurface butterflyCount={8}>
        Content
      </SpringSurface>
    );

    expect(mocks.butterflyInstances[0].options.count).toBe(8);
  });

  it("should create SpringRenderer with the canvas context", () => {
    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.rendererInstances).toHaveLength(1);

    expect(mocks.rendererInstances[0].context).toBe(context);
  });

  it("should not initialize effects when canvas context is unavailable", () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);

    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.gardenInstances).toHaveLength(0);
    expect(mocks.butterflyInstances).toHaveLength(0);
    expect(mocks.rendererInstances).toHaveLength(0);
  });

  // --------------------------------------------------
  // Canvas resizing
  // --------------------------------------------------

  it("should size canvas according to container dimensions", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const canvas = container.querySelector("canvas");

    expect(canvas.width).toBe(600);
    expect(canvas.height).toBe(400);
    expect(canvas.style.width).toBe("600px");
    expect(canvas.style.height).toBe("400px");
  });

  it("should apply device pixel ratio to canvas dimensions", () => {
    vi.stubGlobal("devicePixelRatio", 2);

    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const canvas = container.querySelector("canvas");

    expect(canvas.width).toBe(1200);
    expect(canvas.height).toBe(800);

    expect(context.setTransform).toHaveBeenCalledWith(
      2,
      0,
      0,
      2,
      0,
      0
    );
  });

  it("should cap device pixel ratio at two", () => {
    vi.stubGlobal("devicePixelRatio", 4);

    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const canvas = container.querySelector("canvas");

    expect(canvas.width).toBe(1200);
    expect(canvas.height).toBe(800);
  });

  it("should fall back to pixel ratio one when devicePixelRatio is zero", () => {
    vi.stubGlobal("devicePixelRatio", 0);

    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const canvas = container.querySelector("canvas");

    expect(canvas.width).toBe(600);
    expect(canvas.height).toBe(400);
  });

  it("should resize the garden and butterflies", () => {
    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.gardenInstances[0].resize).toHaveBeenCalledWith(
      600,
      400
    );

    expect(mocks.butterflyInstances[0].resize).toHaveBeenCalledWith(
      600,
      400
    );
  });

  it("should clear the renderer before the garden is initialized", () => {
    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.rendererInstances[0].clear).toHaveBeenCalledWith(
      600,
      400
    );
  });

  it("should draw instead of clearing when garden is initialized", async () => {
    mocks.gardenInstances.length = 0;

    const originalGarden = mocks.gardenInstances;

    // The garden is marked initialized by the mocked constructor
    // before the component's resize effect runs.
    const GardenModule = await import("../src/seasons/SpringGarden.js");
    const GardenClass = GardenModule.SpringGarden;

    vi.spyOn(GardenClass.prototype, "resize").mockImplementation(
      function () {
        this.isInitialized = true;
      }
    );

    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.rendererInstances[0].draw).toHaveBeenCalledWith(
      context,
      mocks.gardenInstances[0],
      mocks.butterflyInstances[0]
    );
  });

  it("should not resize when container dimensions are zero", () => {
    bounds.width = 0;
    bounds.height = 0;

    render(<SpringSurface>Content</SpringSurface>);

    expect(mocks.gardenInstances[0].resize).not.toHaveBeenCalled();
    expect(mocks.butterflyInstances[0].resize).not.toHaveBeenCalled();
  });

  it("should use ResizeObserver when available", () => {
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
      <SpringSurface>Content</SpringSurface>
    );

    expect(observer.observe).toHaveBeenCalledWith(
      container.firstChild
    );
  });

  it("should resize garden and butterflies when ResizeObserver fires", () => {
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

    render(<SpringSurface>Content</SpringSurface>);

    bounds.width = 800;
    bounds.height = 500;

    observer.callback();

    expect(mocks.gardenInstances[0].resize).toHaveBeenLastCalledWith(
      800,
      500
    );

    expect(mocks.butterflyInstances[0].resize).toHaveBeenLastCalledWith(
      800,
      500
    );
  });

  it("should use window resize fallback when ResizeObserver is unavailable", () => {
    render(<SpringSurface>Content</SpringSurface>);

    bounds.width = 900;
    bounds.height = 600;

    window.dispatchEvent(new Event("resize"));

    expect(mocks.gardenInstances[0].resize).toHaveBeenLastCalledWith(
      900,
      600
    );

    expect(mocks.butterflyInstances[0].resize).toHaveBeenLastCalledWith(
      900,
      600
    );
  });

  // --------------------------------------------------
  // Pointer interaction
  // --------------------------------------------------

  it("should activate garden when pointer enters", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    expect(mocks.gardenInstances[0].enter).toHaveBeenCalledTimes(1);
  });

  it("should activate butterflies when pointer enters", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    expect(mocks.butterflyInstances[0].enter).toHaveBeenCalledTimes(
      1
    );
  });

  it("should start animation when pointer enters", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it("should not activate the garden repeatedly on repeated pointer enter", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    expect(mocks.gardenInstances[0].enter).toHaveBeenCalledTimes(
      1
    );

    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it("should draw the garden when pointer enters", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const renderer = mocks.rendererInstances[0];

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    expect(renderer.draw).toHaveBeenCalledWith(
      context,
      mocks.gardenInstances[0],
      mocks.butterflyInstances[0]
    );
  });

  it("should deactivate garden when pointer leaves", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    container.firstChild.dispatchEvent(
      new Event("pointerleave")
    );

    expect(mocks.gardenInstances[0].leave).toHaveBeenCalledTimes(
      1
    );
  });

  it("should deactivate butterflies when pointer leaves", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    container.firstChild.dispatchEvent(
      new Event("pointerleave")
    );

    expect(mocks.butterflyInstances[0].leave).toHaveBeenCalledTimes(
      1
    );
  });

  it("should cancel animation when pointer leaves", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const scheduledId = animationCallbacks.keys().next().value;

    container.firstChild.dispatchEvent(
      new Event("pointerleave")
    );

    expect(cancelAnimationFrame).toHaveBeenCalledWith(scheduledId);
    expect(animationCallbacks.size).toBe(0);
  });

  it("should not deactivate garden when pointer leaves while inactive", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerleave")
    );

    expect(mocks.gardenInstances[0].leave).not.toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Animation loop
  // --------------------------------------------------

  it("should update garden on animation frame", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const { callback } = getLatestAnimationCallback();

    callback(1000);

    expect(mocks.gardenInstances[0].update).toHaveBeenCalledWith(0);
  });

  it("should update butterflies on animation frame", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const { callback } = getLatestAnimationCallback();

    callback(1000);

    expect(mocks.butterflyInstances[0].update).toHaveBeenCalledWith(
      0
    );
  });

  it("should calculate delta time in seconds", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const first = getLatestAnimationCallback();
    first.callback(1000);

    const second = getLatestAnimationCallback();
    second.callback(1050);

    expect(mocks.gardenInstances[0].update).toHaveBeenLastCalledWith(
      0.05
    );
  });

  it("should clamp animation delta time to 0.1 seconds", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const first = getLatestAnimationCallback();
    first.callback(1000);

    const second = getLatestAnimationCallback();
    second.callback(1500);

    expect(mocks.gardenInstances[0].update).toHaveBeenLastCalledWith(
      0.1
    );
  });

  it("should draw after updating garden and butterflies", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const { callback } = getLatestAnimationCallback();
    callback(1000);

    expect(mocks.rendererInstances[0].draw).toHaveBeenCalledWith(
      context,
      mocks.gardenInstances[0],
      mocks.butterflyInstances[0]
    );
  });

  it("should schedule the next frame after animation update", () => {
    const { container } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const previousCount = requestAnimationFrame.mock.calls.length;

    getLatestAnimationCallback().callback(1000);

    expect(requestAnimationFrame).toHaveBeenCalledTimes(
      previousCount + 1
    );
  });

  // --------------------------------------------------
  // Dynamic configuration
  // --------------------------------------------------

  it("should update garden growth speed when prop changes", () => {
    const { rerender } = render(
      <SpringSurface growthSpeed={1} />
    );

    rerender(
      <SpringSurface growthSpeed={2} />
    );

    expect(
      mocks.gardenInstances[0].setGrowthSpeed
    ).toHaveBeenLastCalledWith(2);
  });

  it("should update garden maximum height when prop changes", () => {
    const { rerender } = render(
      <SpringSurface maxHeight={45} />
    );

    rerender(
      <SpringSurface maxHeight={70} />
    );

    expect(
      mocks.gardenInstances[0].setMaxHeight
    ).toHaveBeenLastCalledWith(70);
  });

  it("should update garden density when prop changes", () => {
    const { rerender } = render(
      <SpringSurface density={0.5} />
    );

    rerender(
      <SpringSurface density={0.9} />
    );

    expect(
      mocks.gardenInstances[0].setDensity
    ).toHaveBeenLastCalledWith(0.9);
  });

  it("should update flower probability when prop changes", () => {
    const { rerender } = render(
      <SpringSurface flowerProbability={0.2} />
    );

    rerender(
      <SpringSurface flowerProbability={0.6} />
    );

    expect(
      mocks.gardenInstances[0].setFlowerProbability
    ).toHaveBeenLastCalledWith(0.6);
  });

  it("should update butterfly count when prop changes", () => {
    const { rerender } = render(
      <SpringSurface butterflyCount={3} />
    );

    rerender(
      <SpringSurface butterflyCount={6} />
    );

    expect(
      mocks.butterflyInstances[0].setCount
    ).toHaveBeenLastCalledWith(6);
  });

  it("should redraw the initialized garden after configuration changes", async () => {
    mocks.gardenInstances.length = 0;

    const originalGardenConstructor =
      (await import("../src/seasons/SpringGarden.js")).SpringGarden;

    vi.spyOn(
      originalGardenConstructor.prototype,
      "resize"
    ).mockImplementation(function () {
      this.isInitialized = true;
    });

    const { rerender } = render(
      <SpringSurface growthSpeed={1} />
    );

    const renderer = mocks.rendererInstances[0];
    renderer.draw.mockClear();

    rerender(
      <SpringSurface growthSpeed={2} />
    );

    expect(renderer.draw).toHaveBeenCalledWith(
      context,
      mocks.gardenInstances[0],
      mocks.butterflyInstances[0]
    );
  });

  // --------------------------------------------------
  // Cleanup
  // --------------------------------------------------

  it("should destroy garden on unmount", () => {
    const { unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const garden = mocks.gardenInstances[0];

    unmount();

    expect(garden.destroy).toHaveBeenCalledTimes(1);
  });

  it("should destroy butterflies on unmount", () => {
    const { unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const butterflies = mocks.butterflyInstances[0];

    unmount();

    expect(butterflies.destroy).toHaveBeenCalledTimes(1);
  });

  it("should destroy renderer on unmount", () => {
    const { unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    const renderer = mocks.rendererInstances[0];

    unmount();

    expect(renderer.destroy).toHaveBeenCalledTimes(1);
  });

  it("should cancel pending animation on unmount", () => {
    const { container, unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    const scheduledId = animationCallbacks.keys().next().value;

    unmount();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(scheduledId);
  });

  it("should disconnect ResizeObserver on unmount", () => {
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

    const { unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    unmount();

    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });

  it("should clear the canvas on unmount", () => {
    const { unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    unmount();

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      600,
      400
    );
  });

  it("should remove fallback window resize listener on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = render(
      <SpringSurface>Content</SpringSurface>
    );

    unmount();

    expect(removeSpy).toHaveBeenCalledWith(
      "resize",
      expect.any(Function)
    );
  });
});
