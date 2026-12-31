
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  register: vi.fn(),
  updateSurface: vi.fn(),
  setEnabled: vi.fn(),
  updateAll: vi.fn(),
  unregister: vi.fn(),

  rendererInstances: [],
}));

vi.mock("../src/seasons/MonsoonRegistry.js", () => ({
  monsoonRegistry: {
    register: mocks.register,
    updateSurface: mocks.updateSurface,
    setEnabled: mocks.setEnabled,
    updateAll: mocks.updateAll,
    unregister: mocks.unregister,
  },
}));

vi.mock("../src/seasons/MonsoonSurfaceRenderer.js", () => ({
  MonsoonSurfaceRenderer: class {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.options = options;
      this.resize = vi.fn();
      this.addImpact = vi.fn();
      this.destroy = vi.fn();

      mocks.rendererInstances.push(this);
    }
  },
}));

import { MonsoonSurface } from "../src/react/MonsoonSurface.jsx";

describe("MonsoonSurface", () => {
  let bounds;
  let resizeObserverCallback;
  let resizeObserverInstance;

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

    mocks.register.mockReturnValue("surface-1");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should render children", () => {
    const { getByText } = render(
      <MonsoonSurface>
        <span>Rain protected content</span>
      </MonsoonSurface>
    );

    expect(getByText("Rain protected content")).toBeTruthy();
  });

  it("should render an accessible-hidden canvas", () => {
    const { container } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    const canvas = container.querySelector("canvas");

    expect(canvas).toBeTruthy();
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
  });

  it("should apply the default wrapper positioning", () => {
    const { container } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    expect(container.firstChild.style.position).toBe("relative");
  });

  it("should preserve the supplied className", () => {
    const { container } = render(
      <MonsoonSurface className="rain-card">
        Content
      </MonsoonSurface>
    );

    expect(container.firstChild.className).toBe("rain-card");
  });

  it("should preserve custom styles", () => {
    const { container } = render(
      <MonsoonSurface
        style={{
          backgroundColor: "red",
          position: "absolute",
        }}
      >
        Content
      </MonsoonSurface>
    );

    expect(container.firstChild.style.backgroundColor).toBe("red");
    expect(container.firstChild.style.position).toBe("absolute");
  });

  it("should create the renderer with the default impact capacity", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    expect(mocks.rendererInstances).toHaveLength(1);
    expect(mocks.rendererInstances[0].options).toEqual({
      maxImpacts: 60,
    });
  });

  it("should pass a custom maxImpacts value to the renderer", () => {
    render(
      <MonsoonSurface maxImpacts={120}>
        Content
      </MonsoonSurface>
    );

    expect(mocks.rendererInstances[0].options).toEqual({
      maxImpacts: 120,
    });
  });

  it("should resize the renderer using the element dimensions", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    expect(mocks.rendererInstances[0].resize).toHaveBeenCalledWith(
      400,
      250
    );
  });

  it("should register the surface with the registry", () => {
    const { container } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    expect(mocks.register).toHaveBeenCalledWith(
      container.firstChild,
      expect.objectContaining({
        enabled: true,
        onImpact: expect.any(Function),
      })
    );
  });

  it("should register the surface as disabled when enabled is false", () => {
    const { container } = render(
      <MonsoonSurface enabled={false}>
        Content
      </MonsoonSurface>
    );

    expect(mocks.register).toHaveBeenCalledWith(
      container.firstChild,
      expect.objectContaining({
        enabled: false,
      })
    );
  });

  it("should forward impacts to the renderer", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    const registration = mocks.register.mock.calls[0][1];
    const impact = {
      x: 120,
      y: 80,
      intensity: 0.8,
    };

    registration.onImpact(impact);

    expect(mocks.rendererInstances[0].addImpact).toHaveBeenCalledWith(
      impact
    );
  });

  it("should observe the surface element for resizing", () => {
    const { container } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    expect(resizeObserverInstance.observe).toHaveBeenCalledWith(
      container.firstChild
    );
  });

  it("should update renderer dimensions when ResizeObserver fires", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    bounds.width = 600;
    bounds.height = 350;

    resizeObserverCallback();

    expect(mocks.rendererInstances[0].resize).toHaveBeenCalledWith(
      600,
      350
    );

    expect(mocks.updateSurface).toHaveBeenCalledWith("surface-1");
  });

  it("should update dimensions on window resize", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    bounds.width = 700;
    bounds.height = 400;

    window.dispatchEvent(new Event("resize"));

    expect(mocks.rendererInstances[0].resize).toHaveBeenCalledWith(
      700,
      400
    );

    expect(mocks.updateSurface).toHaveBeenCalledWith("surface-1");
  });

  it("should update all registered surfaces on captured scroll events", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    window.dispatchEvent(new Event("scroll"));

    expect(mocks.updateAll).toHaveBeenCalledTimes(1);
  });

  it("should not register a surface when its dimensions are zero", () => {
    bounds.width = 0;

    render(<MonsoonSurface>Content</MonsoonSurface>);

    expect(mocks.register).not.toHaveBeenCalled();
    expect(mocks.rendererInstances[0].resize).not.toHaveBeenCalled();
  });

  it("should register later when a previously zero-sized surface gets dimensions", () => {
    bounds.width = 0;
    bounds.height = 0;

    render(<MonsoonSurface>Content</MonsoonSurface>);

    expect(mocks.register).not.toHaveBeenCalled();

    bounds.width = 400;
    bounds.height = 250;

    resizeObserverCallback();

    expect(mocks.register).toHaveBeenCalledTimes(1);
    expect(mocks.rendererInstances[0].resize).toHaveBeenCalledWith(
      400,
      250
    );
  });

  it("should update registry position when dimensions change after registration", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    bounds.width = 500;
    bounds.height = 300;

    resizeObserverCallback();

    expect(mocks.updateSurface).toHaveBeenCalledWith("surface-1");
  });

  it("should not resize when dimensions become zero", () => {
    render(<MonsoonSurface>Content</MonsoonSurface>);

    const renderer = mocks.rendererInstances[0];
    renderer.resize.mockClear();

    bounds.width = 0;
    bounds.height = 0;

    resizeObserverCallback();

    expect(renderer.resize).not.toHaveBeenCalled();
  });

  it("should update registry enabled state when enabled changes", () => {
    const { rerender } = render(
      <MonsoonSurface enabled>Content</MonsoonSurface>
    );

    rerender(
      <MonsoonSurface enabled={false}>Content</MonsoonSurface>
    );

    expect(mocks.unregister).toHaveBeenCalledWith("surface-1");
    expect(mocks.rendererInstances[0].destroy).toHaveBeenCalled();
    expect(mocks.register).toHaveBeenCalledTimes(2);
    expect(mocks.register.mock.calls[1][1].enabled).toBe(false);
  });

  it("should recreate the renderer when maxImpacts changes", () => {
    const { rerender } = render(
      <MonsoonSurface maxImpacts={60}>Content</MonsoonSurface>
    );

    rerender(
      <MonsoonSurface maxImpacts={90}>Content</MonsoonSurface>
    );

    expect(mocks.rendererInstances).toHaveLength(2);

    expect(mocks.rendererInstances[0].destroy).toHaveBeenCalled();

    expect(mocks.rendererInstances[1].options).toEqual({
      maxImpacts: 90,
    });
  });

  it("should unregister the surface on unmount", () => {
    const { unmount } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    unmount();

    expect(mocks.unregister).toHaveBeenCalledWith("surface-1");
  });

  it("should destroy the renderer on unmount", () => {
    const { unmount } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    const renderer = mocks.rendererInstances[0];

    unmount();

    expect(renderer.destroy).toHaveBeenCalledTimes(1);
  });

  it("should disconnect ResizeObserver on unmount", () => {
    const { unmount } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    unmount();

    expect(resizeObserverInstance.disconnect).toHaveBeenCalledTimes(1);
  });

  it("should stop responding to resize callbacks after cleanup", () => {
    const { unmount } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    const renderer = mocks.rendererInstances[0];
    renderer.resize.mockClear();

    unmount();

    resizeObserverCallback();

    expect(renderer.resize).not.toHaveBeenCalled();
  });

  it("should not update registry on scroll after cleanup", () => {
    const { unmount } = render(
      <MonsoonSurface>Content</MonsoonSurface>
    );

    unmount();
    mocks.updateAll.mockClear();

    window.dispatchEvent(new Event("scroll"));

    expect(mocks.updateAll).not.toHaveBeenCalled();
  });
});
