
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
  register: vi.fn(),
  updateSurface: vi.fn(),
  setHovered: vi.fn(),
  updateAll: vi.fn(),
  unregister: vi.fn(),
  rendererInstances: [],
}));

vi.mock("../src/seasons/SnowRegistry.js", () => ({
  snowRegistry: {
    register: mocks.register,
    updateSurface: mocks.updateSurface,
    setHovered: mocks.setHovered,
    updateAll: mocks.updateAll,
    unregister: mocks.unregister,
  },
}));

vi.mock("../src/seasons/SnowRenderer.js", () => ({
  SnowRenderer: class {
    constructor(canvas) {
      this.canvas = canvas;
      this.resize = vi.fn();
      this.draw = vi.fn();
      this.destroy = vi.fn();

      mocks.rendererInstances.push(this);
    }
  },
}));

import { SnowSurface } from "../src/react/SnowSurface.jsx";

describe("SnowSurface", () => {
  let bounds;
  let resizeObserverInstance;
  let resizeObserverCallback;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rendererInstances.length = 0;

    bounds = {
      width: 400,
      height: 250,
      left: 100,
      top: 50,
      right: 500,
      bottom: 300,
    };

    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect"
    ).mockImplementation(() => ({ ...bounds }));

    class MockResizeObserver {
      constructor(callback) {
        resizeObserverCallback = callback;
        resizeObserverInstance = this;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
      }
    }

    vi.stubGlobal("ResizeObserver", MockResizeObserver);

    mocks.register.mockReturnValue("snow-surface-1");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // --------------------------------------------------
  // Rendering
  // --------------------------------------------------

  it("should render children", () => {
    const { getByText } = render(
      <SnowSurface>
        <span>Snow-covered content</span>
      </SnowSurface>
    );

    expect(getByText("Snow-covered content")).toBeTruthy();
  });

  it("should render a canvas", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(container.querySelector("canvas")).toBeTruthy();
  });

  it("should mark the canvas as aria-hidden", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(
      container.querySelector("canvas").getAttribute("aria-hidden")
    ).toBe("true");
  });

  it("should apply the supplied className", () => {
    const { container } = render(
      <SnowSurface className="snow-card">
        Content
      </SnowSurface>
    );

    expect(container.firstChild.className).toBe("snow-card");
  });

  it("should use relative positioning by default", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(container.firstChild.style.position).toBe("relative");
  });

  it("should allow custom styles to override defaults", () => {
    const { container } = render(
      <SnowSurface
        style={{
          position: "absolute",
          backgroundColor: "red",
        }}
      >
        Content
      </SnowSurface>
    );

    expect(container.firstChild.style.position).toBe("absolute");
    expect(container.firstChild.style.backgroundColor).toBe("red");
  });

  it("should set canvas height from maxHeight", () => {
    const { container } = render(
      <SnowSurface maxHeight={30}>Content</SnowSurface>
    );

    expect(container.querySelector("canvas").style.height).toBe(
      "30px"
    );
  });

  it("should use the default canvas height", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(container.querySelector("canvas").style.height).toBe(
      "18px"
    );
  });

  // --------------------------------------------------
  // Initialization
  // --------------------------------------------------

  it("should create a SnowRenderer with the canvas", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(mocks.rendererInstances).toHaveLength(1);

    expect(mocks.rendererInstances[0].canvas).toBe(
      container.querySelector("canvas")
    );
  });

  it("should resize renderer using surface width and maxHeight", () => {
    render(
      <SnowSurface maxHeight={24}>
        Content
      </SnowSurface>
    );

    expect(mocks.rendererInstances[0].resize).toHaveBeenCalledWith(
      400,
      24
    );
  });

  it("should register the surface with default options", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(mocks.register).toHaveBeenCalledWith(
      container.firstChild,
      expect.objectContaining({
        accumulation: 0.8,
        maxHeight: 18,
        resolution: 4,
        meltOnHover: true,
        onChange: expect.any(Function),
      })
    );
  });

  it("should register custom accumulation settings", () => {
    render(
      <SnowSurface
        accumulation={0.5}
        maxHeight={32}
        resolution={8}
        meltOnHover={false}
      >
        Content
      </SnowSurface>
    );

    expect(mocks.register).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({
        accumulation: 0.5,
        maxHeight: 32,
        resolution: 8,
        meltOnHover: false,
      })
    );
  });

  it("should not register when surface width is zero", () => {
    bounds.width = 0;

    render(<SnowSurface>Content</SnowSurface>);

    expect(mocks.register).not.toHaveBeenCalled();
    expect(mocks.rendererInstances[0].destroy).toHaveBeenCalled();
  });

  it("should not register when surface height is zero", () => {
    bounds.height = 0;

    render(<SnowSurface>Content</SnowSurface>);

    expect(mocks.register).not.toHaveBeenCalled();
    expect(mocks.rendererInstances[0].destroy).toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Snow rendering
  // --------------------------------------------------

  it("should forward registry changes to the renderer", () => {
    render(<SnowSurface>Content</SnowSurface>);

    const registration = mocks.register.mock.calls[0][1];
    const accumulator = {
      depth: 10,
    };

    registration.onChange(accumulator);

    expect(mocks.rendererInstances[0].draw).toHaveBeenCalledWith(
      accumulator,
      {
        color: "#FFFFFF",
        shadowColor: "rgba(147, 197, 253, 0.28)",
        highlightColor: "rgba(255, 255, 255, 0.85)",
        opacity: 1,
      }
    );
  });

  it("should forward custom snow appearance options", () => {
    render(
      <SnowSurface
        color="#AABBCC"
        shadowColor="rgba(0, 0, 0, 0.4)"
        highlightColor="#ffffff"
        opacity={0.65}
      >
        Content
      </SnowSurface>
    );

    const registration = mocks.register.mock.calls[0][1];

    registration.onChange({ depth: 12 });

    expect(mocks.rendererInstances[0].draw).toHaveBeenCalledWith(
      { depth: 12 },
      {
        color: "#AABBCC",
        shadowColor: "rgba(0, 0, 0, 0.4)",
        highlightColor: "#ffffff",
        opacity: 0.65,
      }
    );
  });

  // --------------------------------------------------
  // Hover interaction
  // --------------------------------------------------

  it("should mark the surface hovered on pointer enter", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerenter")
    );

    expect(mocks.setHovered).toHaveBeenCalledWith(
      "snow-surface-1",
      true
    );
  });

  it("should mark the surface not hovered on pointer leave", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    container.firstChild.dispatchEvent(
      new Event("pointerleave")
    );

    expect(mocks.setHovered).toHaveBeenCalledWith(
      "snow-surface-1",
      false
    );
  });

  it("should register the supplied meltOnHover setting", () => {
    render(
      <SnowSurface meltOnHover={false}>
        Content
      </SnowSurface>
    );

    expect(mocks.register.mock.calls[0][1].meltOnHover).toBe(
      false
    );
  });

  // --------------------------------------------------
  // Resize and scroll
  // --------------------------------------------------

  it("should observe the surface for resizing", () => {
    const { container } = render(
      <SnowSurface>Content</SnowSurface>
    );

    expect(resizeObserverInstance.observe).toHaveBeenCalledWith(
      container.firstChild
    );
  });

  it("should resize renderer when dimensions change", () => {
    render(<SnowSurface>Content</SnowSurface>);

    bounds.width = 600;
    bounds.height = 350;

    resizeObserverCallback();

    expect(mocks.rendererInstances[0].resize).toHaveBeenLastCalledWith(
      600,
      18
    );

    expect(mocks.updateSurface).toHaveBeenCalledWith(
      "snow-surface-1"
    );
  });

  it("should not update dimensions when the new width is zero", () => {
    render(<SnowSurface>Content</SnowSurface>);

    const renderer = mocks.rendererInstances[0];
    renderer.resize.mockClear();

    bounds.width = 0;

    resizeObserverCallback();

    expect(renderer.resize).not.toHaveBeenCalled();
    expect(mocks.updateSurface).not.toHaveBeenCalled();
  });

  it("should not update dimensions when the new height is zero", () => {
    render(<SnowSurface>Content</SnowSurface>);

    const renderer = mocks.rendererInstances[0];
    renderer.resize.mockClear();

    bounds.height = 0;

    resizeObserverCallback();

    expect(renderer.resize).not.toHaveBeenCalled();
    expect(mocks.updateSurface).not.toHaveBeenCalled();
  });

  it("should update surface dimensions on window resize", () => {
    render(<SnowSurface>Content</SnowSurface>);

    bounds.width = 700;
    bounds.height = 400;

    window.dispatchEvent(new Event("resize"));

    expect(mocks.rendererInstances[0].resize).toHaveBeenLastCalledWith(
      700,
      18
    );

    expect(mocks.updateSurface).toHaveBeenCalledWith(
      "snow-surface-1"
    );
  });

  it("should update all snow surfaces on scroll", () => {
    render(<SnowSurface>Content</SnowSurface>);

    window.dispatchEvent(new Event("scroll"));

    expect(mocks.updateAll).toHaveBeenCalledTimes(1);
  });

  // --------------------------------------------------
  // Prop changes and lifecycle
  // --------------------------------------------------

  it("should recreate renderer and registration when accumulation changes", () => {
    const { rerender } = render(
      <SnowSurface accumulation={0.5}>
        Content
      </SnowSurface>
    );

    const previousRenderer = mocks.rendererInstances[0];

    rerender(
      <SnowSurface accumulation={0.9}>
        Content
      </SnowSurface>
    );

    expect(previousRenderer.destroy).toHaveBeenCalled();
    expect(mocks.rendererInstances).toHaveLength(2);
    expect(mocks.register).toHaveBeenCalledTimes(2);

    expect(mocks.register.mock.calls[1][1].accumulation).toBe(
      0.9
    );
  });

  it("should recreate renderer when maxHeight changes", () => {
    const { rerender } = render(
      <SnowSurface maxHeight={18}>Content</SnowSurface>
    );

    const previousRenderer = mocks.rendererInstances[0];

    rerender(
      <SnowSurface maxHeight={30}>Content</SnowSurface>
    );

    expect(previousRenderer.destroy).toHaveBeenCalled();
    expect(mocks.rendererInstances).toHaveLength(2);
    expect(mocks.rendererInstances[1].resize).toHaveBeenCalledWith(
      400,
      30
    );
  });

  it("should recreate registration when resolution changes", () => {
    const { rerender } = render(
      <SnowSurface resolution={4}>Content</SnowSurface>
    );

    rerender(
      <SnowSurface resolution={8}>Content</SnowSurface>
    );

    expect(mocks.register).toHaveBeenCalledTimes(2);
    expect(mocks.unregister).toHaveBeenCalledWith(
      "snow-surface-1"
    );
  });

  it("should recreate registration when meltOnHover changes", () => {
    const { rerender } = render(
      <SnowSurface meltOnHover>Content</SnowSurface>
    );

    rerender(
      <SnowSurface meltOnHover={false}>Content</SnowSurface>
    );

    expect(mocks.register).toHaveBeenCalledTimes(2);
    expect(mocks.register.mock.calls[1][1].meltOnHover).toBe(
      false
    );
  });

  it("should recreate renderer when color settings change", () => {
    const { rerender } = render(
      <SnowSurface color="#FFFFFF">Content</SnowSurface>
    );

    const previousRenderer = mocks.rendererInstances[0];

    rerender(
      <SnowSurface color="#AABBCC">Content</SnowSurface>
    );

    expect(previousRenderer.destroy).toHaveBeenCalled();
    expect(mocks.rendererInstances).toHaveLength(2);
  });

  it("should unregister the surface on unmount", () => {
    const { unmount } = render(
      <SnowSurface>Content</SnowSurface>
    );

    unmount();

    expect(mocks.unregister).toHaveBeenCalledWith(
      "snow-surface-1"
    );
  });

  it("should destroy the renderer on unmount", () => {
    const { unmount } = render(
      <SnowSurface>Content</SnowSurface>
    );

    const renderer = mocks.rendererInstances[0];

    unmount();

    expect(renderer.destroy).toHaveBeenCalledTimes(1);
  });

  it("should disconnect ResizeObserver on unmount", () => {
    const { unmount } = render(
      <SnowSurface>Content</SnowSurface>
    );

    unmount();

    expect(resizeObserverInstance.disconnect).toHaveBeenCalledTimes(
      1
    );
  });

  it("should remove window event listeners on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { unmount } = render(
      <SnowSurface>Content</SnowSurface>
    );

    unmount();

    expect(removeSpy).toHaveBeenCalledWith(
      "resize",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "scroll",
      expect.any(Function),
      true
    );
  });

  it("should remove pointer event listeners on unmount", () => {
    const removeSpy = vi.spyOn(
      HTMLElement.prototype,
      "removeEventListener"
    );

    const { container, unmount } = render(
      <SnowSurface>Content</SnowSurface>
    );

    const element = container.firstChild;

    unmount();

    expect(removeSpy).toHaveBeenCalledWith(
      "pointerenter",
      expect.any(Function)
    );

    expect(removeSpy).toHaveBeenCalledWith(
      "pointerleave",
      expect.any(Function)
    );

    expect(element).toBeTruthy();
  });
});
