
import { describe, it, expect, vi, afterEach } from "vitest";
import { AnimationLoop } from "../src/core/AnimationLoop.js";

describe("AnimationLoop", () => {
  let callbacks;
  let nextId;

  function setupAnimationMocks() {
    callbacks = new Map();
    nextId = 1;

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback) => {
        const id = nextId++;
        callbacks.set(id, callback);
        return id;
      })
    );

    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id) => {
        callbacks.delete(id);
      })
    );
  }

  function runNextFrame(timestamp) {
    const entry = callbacks.entries().next().value;

    if (!entry) {
      throw new Error("No scheduled animation frame");
    }

    const [id, callback] = entry;

    callbacks.delete(id);
    callback(timestamp);
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should require an onFrame callback", () => {
    expect(() => new AnimationLoop()).toThrow(TypeError);
  });

  it("should initialize correctly", () => {
    const loop = new AnimationLoop({
      onFrame: vi.fn()
    });

    expect(loop.isRunning).toBe(false);
    expect(loop.isPaused).toBe(false);
  });

  it("should start the animation loop", () => {
    setupAnimationMocks();

    const loop = new AnimationLoop({
      onFrame: vi.fn()
    });

    loop.start();

    expect(loop.isRunning).toBe(true);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it("should calculate deltaTime in seconds", () => {
    setupAnimationMocks();

    const onFrame = vi.fn();

    const loop = new AnimationLoop({
      onFrame
    });

    loop.start();

    runNextFrame(1000);
    runNextFrame(1020);

    expect(onFrame).toHaveBeenLastCalledWith(0.02, 1020);
  });

  it("should limit maximum deltaTime", () => {
    setupAnimationMocks();

    const onFrame = vi.fn();

    const loop = new AnimationLoop({
      onFrame,
      maxDeltaTime: 0.05
    });

    loop.start();

    runNextFrame(1000);
    runNextFrame(2000);

    expect(onFrame).toHaveBeenLastCalledWith(0.05, 2000);
  });

  it("should pause the animation", () => {
    setupAnimationMocks();

    const loop = new AnimationLoop({
      onFrame: vi.fn()
    });

    loop.start();
    loop.pause();

    expect(loop.isPaused).toBe(true);
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(callbacks.size).toBe(0);
  });

  it("should resume the animation", () => {
    setupAnimationMocks();

    const loop = new AnimationLoop({
      onFrame: vi.fn()
    });

    loop.start();
    loop.pause();
    loop.resume();

    expect(loop.isRunning).toBe(true);
    expect(loop.isPaused).toBe(false);
    expect(callbacks.size).toBe(1);
  });

  it("should stop the animation completely", () => {
    setupAnimationMocks();

    const loop = new AnimationLoop({
      onFrame: vi.fn()
    });

    loop.start();
    loop.stop();

    expect(loop.isRunning).toBe(false);
    expect(loop.isPaused).toBe(false);
    expect(callbacks.size).toBe(0);
  });
});
