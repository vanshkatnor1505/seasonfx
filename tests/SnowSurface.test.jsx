
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { cleanup, fireEvent, render } from "@testing-library/react";

import { SnowSurface } from "../src/react/SnowSurface.jsx";
import { snowRegistry } from "../src/seasons/SnowRegistry.js";
import { SnowRenderer } from "../src/seasons/SnowRenderer.js";

vi.mock("../src/seasons/SnowRenderer.js", () => ({
  SnowRenderer: vi.fn().mockImplementation(function (canvas) {
    this.canvas = canvas;
    this.resize = vi.fn();
    this.draw = vi.fn();
    this.clear = vi.fn();
    this.destroy = vi.fn();
  }),
}));

describe("SnowSurface", () => {
  let originalResizeObserver;
  let resizeCallback;

  beforeEach(() => {
    cleanup();
    snowRegistry.clear();
    vi.clearAllMocks();

    originalResizeObserver = globalThis.ResizeObserver;
    resizeCallback = null;

    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect",
    ).mockReturnValue({
      width: 300,
      height: 150,
      top: 100,
      left: 100,
      right: 400,
      bottom: 250,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });
  });

  afterEach(() => {
    cleanup();
    snowRegistry.clear();
    vi.restoreAllMocks();

    if (originalResizeObserver === undefined) {
      delete globalThis.ResizeObserver;
    } else {
      globalThis.ResizeObserver = originalResizeObserver;
    }
  });

  it("renders its children", () => {
    const { getByText } = render(
      <SnowSurface>
        <div>Snow-covered card</div>
      </SnowSurface>,
    );

    expect(getByText("Snow-covered card")).not.toBeNull();
  });

  it("renders a canvas overlay", () => {
    const { container } = render(
      <SnowSurface>
        <div>Card</div>
      </SnowSurface>,
    );

    const canvas = container.querySelector("canvas");

    expect(canvas).not.toBeNull();
    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    expect(canvas.style.pointerEvents).toBe("none");
  });

  it("applies the supplied className and style", () => {
    const { container } = render(
      <SnowSurface
        className="snow-card"
        style={{ width: "300px" }}
      >
        Card
      </SnowSurface>,
    );

    const wrapper = container.firstElementChild;

    expect(wrapper.className).toBe("snow-card");
    expect(wrapper.style.position).toBe("relative");
    expect(wrapper.style.width).toBe("300px");
  });

  it("registers the surface with the snow registry", () => {
    const { container } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    expect(snowRegistry.size).toBe(1);

    const surface = snowRegistry.getSurface(1);

    expect(surface).not.toBeNull();
    expect(surface.element).toBe(container.firstElementChild);
  });

  it("passes surface configuration to the registry", () => {
    render(
      <SnowSurface
        accumulation={0.5}
        maxHeight={24}
        resolution={2}
        meltOnHover={false}
      >
        Card
      </SnowSurface>,
    );

    const surface = snowRegistry.getSurface(1);

    expect(surface.accumulator.accumulation).toBe(0.5);
    expect(surface.accumulator.maxHeight).toBe(24);
    expect(surface.accumulator.resolution).toBe(2);
    expect(surface.meltOnHover).toBe(false);
  });

  it("creates and sizes the snow renderer", () => {
    render(<SnowSurface>Card</SnowSurface>);

    const renderer = vi.mocked(SnowRenderer).mock.instances[0];

    expect(SnowRenderer).toHaveBeenCalledTimes(1);
    expect(renderer.resize).toHaveBeenCalledWith(300, 18);
  });

  it("draws the initial snow profile", () => {
    render(<SnowSurface>Card</SnowSurface>);

    const renderer = vi.mocked(SnowRenderer).mock.instances[0];
    const surface = snowRegistry.getSurface(1);

    expect(renderer.draw).toHaveBeenCalledWith(
      surface.accumulator,
      expect.objectContaining({
        color: "#FFFFFF",
        opacity: 1,
      }),
    );
  });

  it("uses custom snow appearance properties", () => {
    render(
      <SnowSurface
        color="#E0F2FE"
        shadowColor="rgba(0, 0, 0, 0.2)"
        highlightColor="#FFFFFF"
        opacity={0.7}
      >
        Card
      </SnowSurface>,
    );

    const renderer = vi.mocked(SnowRenderer).mock.instances[0];

    expect(renderer.draw).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        color: "#E0F2FE",
        shadowColor: "rgba(0, 0, 0, 0.2)",
        highlightColor: "#FFFFFF",
        opacity: 0.7,
      }),
    );
  });

  it("redraws when snow accumulates", () => {
    render(<SnowSurface>Card</SnowSurface>);

    const renderer = vi.mocked(SnowRenderer).mock.instances[0];
    const surface = snowRegistry.getSurface(1);

    renderer.draw.mockClear();

    surface.accumulator.addSnow(100, 10);
    surface.onChange(surface.accumulator);

    expect(renderer.draw).toHaveBeenCalledTimes(1);
  });

  it("tracks pointer hover state", () => {
    const { container } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    const wrapper = container.firstElementChild;

    fireEvent.pointerEnter(wrapper);

    expect(snowRegistry.getSurface(1).isHovered).toBe(true);

    fireEvent.pointerLeave(wrapper);

    expect(snowRegistry.getSurface(1).isHovered).toBe(false);
  });

  it("redraws when snow melts on hover", () => {
    const { container } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    const surface = snowRegistry.getSurface(1);
    const renderer = vi.mocked(SnowRenderer).mock.instances[0];

    surface.accumulator.addSnow(100, 10);

    const previousDepth = surface.accumulator.maxDepth;

    fireEvent.pointerEnter(container.firstElementChild);

    renderer.draw.mockClear();

    snowRegistry.updateMelting(1, 1);

    expect(surface.accumulator.maxDepth).toBeLessThan(previousDepth);
    expect(renderer.draw).toHaveBeenCalled();
  });

  it("does not melt snow when meltOnHover is disabled", () => {
    const { container } = render(
      <SnowSurface meltOnHover={false}>
        Card
      </SnowSurface>,
    );

    const surface = snowRegistry.getSurface(1);

    surface.accumulator.addSnow(100, 10);

    const previousDepth = surface.accumulator.maxDepth;

    fireEvent.pointerEnter(container.firstElementChild);

    snowRegistry.updateMelting(1, 1);

    expect(surface.accumulator.maxDepth).toBe(previousDepth);
  });

  it("observes the surface dimensions", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();

    globalThis.ResizeObserver = vi.fn(function (callback) {
      resizeCallback = callback;
      this.observe = observe;
      this.disconnect = disconnect;
    });

    const { container } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    expect(observe).toHaveBeenCalledWith(
      container.firstElementChild,
    );
  });

  it("resizes the renderer when the surface changes size", () => {
    globalThis.ResizeObserver = vi.fn(function (callback) {
      resizeCallback = callback;
      this.observe = vi.fn();
      this.disconnect = vi.fn();
    });

    render(<SnowSurface>Card</SnowSurface>);

    const renderer = vi.mocked(SnowRenderer).mock.instances[0];

    renderer.resize.mockClear();

    resizeCallback();

    expect(renderer.resize).toHaveBeenCalledWith(300, 18);
  });

  it("updates surface positions when the window scrolls", () => {
    const updateAll = vi.spyOn(snowRegistry, "updateAll");

    render(<SnowSurface>Card</SnowSurface>);

    window.dispatchEvent(new Event("scroll"));

    expect(updateAll).toHaveBeenCalled();
  });

  it("updates surface dimensions when the window resizes", () => {
    globalThis.ResizeObserver = undefined;

    const rendererInstances = [];

    vi.mocked(SnowRenderer).mockImplementation(function (canvas) {
      this.canvas = canvas;
      this.resize = vi.fn();
      this.draw = vi.fn();
      this.clear = vi.fn();
      this.destroy = vi.fn();

      rendererInstances.push(this);
    });

    render(<SnowSurface>Card</SnowSurface>);

    const renderer = rendererInstances[0];

    renderer.resize.mockClear();

    window.dispatchEvent(new Event("resize"));

    expect(renderer.resize).toHaveBeenCalledWith(300, 18);
  });

  it("unregisters the surface when unmounted", () => {
    const { unmount } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    expect(snowRegistry.size).toBe(1);

    unmount();

    expect(snowRegistry.size).toBe(0);
  });

  it("destroys the renderer when unmounted", () => {
    const { unmount } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    const renderer = vi.mocked(SnowRenderer).mock.instances[0];

    unmount();

    expect(renderer.destroy).toHaveBeenCalledTimes(1);
  });

  it("disconnects ResizeObserver when unmounted", () => {
    const disconnect = vi.fn();

    globalThis.ResizeObserver = vi.fn(function () {
      this.observe = vi.fn();
      this.disconnect = disconnect;
    });

    const { unmount } = render(
      <SnowSurface>Card</SnowSurface>,
    );

    unmount();

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("supports multiple independent snow surfaces", () => {
    render(
      <>
        <SnowSurface>Card One</SnowSurface>
        <SnowSurface>Card Two</SnowSurface>
      </>,
    );

    expect(snowRegistry.size).toBe(2);
    expect(snowRegistry.getSurface(1)).not.toBeNull();
    expect(snowRegistry.getSurface(2)).not.toBeNull();
  });
});
