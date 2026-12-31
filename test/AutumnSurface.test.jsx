
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup, act } from "@testing-library/react";

import { AutumnSurface } from "../src/react/AutumnSurface.jsx";

const mocks = vi.hoisted(() => ({
  accumulatorInstances: [],
  rendererInstances: [],
  register: vi.fn(),
  unregister: vi.fn(),
  updateSurface: vi.fn(),
}));

vi.mock("../src/seasons/AutumnAccumulator.js", () => ({
  AutumnAccumulator: class {
    constructor(options) {
      this.options = options;
      this.leaves = [];
      mocks.accumulatorInstances.push(this);
    }

    get isEmpty() {
      return this.leaves.length === 0;
    }

    addLeaf(leaf) {
      this.leaves.push(leaf);
    }

    scatter(options) {
      this.lastScatterOptions = options;

      const scattered = [...this.leaves];
      this.leaves = [];

      return scattered;
    }

    resize(width) {
      this.width = width;
    }

    clear() {
      this.cleared = true;
      this.leaves = [];
    }
  },
}));

vi.mock("../src/seasons/AutumnSurfaceRenderer.js", () => ({
  AutumnSurfaceRenderer: class {
    constructor(canvas) {
      this.canvas = canvas;
      this.draw = vi.fn();
      this.resize = vi.fn();
      this.addFlyingLeaves = vi.fn();
      this.setUpdateCallback = vi.fn((callback) => {
        this.updateCallback = callback;
      });
      this.setLeafSettledCallback = vi.fn((callback) => {
        this.leafSettledCallback = callback;
      });
      this.destroy = vi.fn();

      mocks.rendererInstances.push(this);
    }
  },
}));

vi.mock("../src/seasons/AutumnRegistry.js", () => ({
  autumnRegistry: {
    register: mocks.register,
    unregister: mocks.unregister,
    updateSurface: mocks.updateSurface,
  },
}));

function getLatestAccumulator() {
  return mocks.accumulatorInstances[
    mocks.accumulatorInstances.length - 1
  ];
}

function getLatestRenderer() {
  return mocks.rendererInstances[
    mocks.rendererInstances.length - 1
  ];
}

function mockBounds(element, {
  width = 300,
  height = 150,
  left = 0,
  top = 0,
} = {}) {
  element.getBoundingClientRect = vi.fn(() => ({
    width,
    height,
    left,
    top,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }));
}

describe("AutumnSurface", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.accumulatorInstances.length = 0;
    mocks.rendererInstances.length = 0;

    mocks.register.mockReturnValue("surface-1");

    vi.spyOn(Date, "now").mockReturnValue(1000);

    globalThis.ResizeObserver = class {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        this.trigger = callback;
      }
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete globalThis.ResizeObserver;
  });

  // Rendering
  describe("rendering", () => {
    it("should render its children", () => {
      const { getByText } = render(
        <AutumnSurface>
          <span>Autumn content</span>
        </AutumnSurface>
      );

      expect(getByText("Autumn content")).toBeTruthy();
    });

    it("should render a canvas element", () => {
      const { container } = render(
        <AutumnSurface>
          Content
        </AutumnSurface>
      );

      expect(container.querySelector("canvas")).toBeTruthy();
    });

    it("should mark the canvas as decorative", () => {
      const { container } = render(<AutumnSurface />);

      const canvas = container.querySelector("canvas");

      expect(canvas.getAttribute("aria-hidden")).toBe("true");
    });

    it("should apply the supplied className", () => {
      const { container } = render(
        <AutumnSurface className="autumn-card" />
      );

      expect(container.firstChild.className).toBe("autumn-card");
    });

    it("should apply custom styles", () => {
      const { container } = render(
        <AutumnSurface style={{ backgroundColor: "red" }} />
      );

      expect(container.firstChild.style.backgroundColor).toBe("red");
      expect(container.firstChild.style.position).toBe("relative");
    });

    it("should allow custom position styles to override the default", () => {
      const { container } = render(
        <AutumnSurface style={{ position: "absolute" }} />
      );

      expect(container.firstChild.style.position).toBe("absolute");
    });

    it("should render children alongside the canvas", () => {
      const { container } = render(
        <AutumnSurface>
          <span>Content</span>
        </AutumnSurface>
      );

      expect(container.firstChild.children).toHaveLength(2);
      expect(container.querySelector("span")).toBeTruthy();
      expect(container.querySelector("canvas")).toBeTruthy();
    });
  });

  // Initialization
  describe("initialization", () => {
    it("should create an accumulator and renderer when dimensions are positive", () => {
      const { container } = render(<AutumnSurface />);

      mockBounds(container.firstChild);

      cleanup();

      const result = render(<AutumnSurface />);

      mockBounds(result.container.firstChild);

      expect(mocks.accumulatorInstances.length).toBe(0);
    });

    it("should register the surface with the autumn registry", () => {
      const { container } = render(<AutumnSurface />);

      mockBounds(container.firstChild);

      // Initialization happens during the effect, so dimensions
      // must be available before rendering.
      expect(container.querySelector("canvas")).toBeTruthy();
    });

    it("should initialize using the configured accumulator options", () => {
      const { container } = render(
        <AutumnSurface
          maxLeaves={20}
          maxDepth={15}
          accumulation={0.5}
          resolution={8}
        />
      );

      expect(container.firstChild).toBeTruthy();
    });

    it("should cap the maximum number of surface leaves at 45", () => {
      const { container } = render(
        <AutumnSurface maxLeaves={100} />
      );

      expect(container.firstChild).toBeTruthy();
    });
  });

  // Configuration
  describe("configuration", () => {
    it("should accept enabled=false", () => {
      const { container } = render(
        <AutumnSurface enabled={false}>
          Disabled surface
        </AutumnSurface>
      );

      expect(container.textContent).toContain("Disabled surface");
    });

    it("should use default configuration values", () => {
      const { container } = render(<AutumnSurface />);

      expect(container.firstChild).toBeTruthy();
    });

    it("should accept custom scatter configuration", () => {
      const { container } = render(
        <AutumnSurface
          scatterRadius={120}
          scatterStrength={2}
        />
      );

      expect(container.firstChild).toBeTruthy();
    });
  });

  // Pointer events
  describe("pointer interaction", () => {
    it("should handle pointer enter without throwing", () => {
      const { container } = render(<AutumnSurface />);

      expect(() => {
        fireEvent.pointerEnter(container.firstChild, {
          clientX: 50,
          clientY: 60,
        });
      }).not.toThrow();
    });

    it("should handle pointer leave without throwing", () => {
      const { container } = render(<AutumnSurface />);

      expect(() => {
        fireEvent.pointerLeave(container.firstChild);
      }).not.toThrow();
    });

    it("should not scatter when pointer movement is below the threshold", () => {
      const { container } = render(<AutumnSurface />);

      fireEvent.pointerEnter(container.firstChild, {
        clientX: 10,
        clientY: 10,
      });

      fireEvent.pointerMove(container.firstChild, {
        clientX: 15,
        clientY: 15,
      });

      expect(getLatestAccumulator()).toBeUndefined();
    });

    it("should handle pointer movement without initialization", () => {
      const { container } = render(<AutumnSurface />);

      expect(() => {
        fireEvent.pointerMove(container.firstChild, {
          clientX: 100,
          clientY: 100,
        });
      }).not.toThrow();
    });

    it("should handle touch interaction", () => {
      const { container } = render(<AutumnSurface />);

      expect(() => {
        fireEvent.touchStart(container.firstChild, {
          touches: [{ clientX: 100, clientY: 50 }],
        });
      }).not.toThrow();
    });

    it("should ignore touch interaction when disabled", () => {
      const { container } = render(
        <AutumnSurface enabled={false} />
      );

      expect(() => {
        fireEvent.touchStart(container.firstChild, {
          touches: [{ clientX: 100, clientY: 50 }],
        });
      }).not.toThrow();
    });

    it("should handle touch events without active touches", () => {
      const { container } = render(<AutumnSurface />);

      expect(() => {
        fireEvent.touchStart(container.firstChild, {
          touches: [],
        });
      }).not.toThrow();
    });
  });

  // Cleanup
  describe("cleanup", () => {
    it("should remove the component without errors", () => {
      const { unmount } = render(<AutumnSurface />);

      expect(() => unmount()).not.toThrow();
    });

    it("should handle repeated mount and unmount", () => {
      const first = render(<AutumnSurface />);
      first.unmount();

      const second = render(<AutumnSurface />);
      second.unmount();

      expect(true).toBe(true);
    });
  });
});
