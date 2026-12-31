
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AnimationLoop } from "../src/core/AnimationLoop.js";

describe("AnimationLoop", () => {
  let loop;
  let onFrame;

  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    onFrame = vi.fn();
    loop = new AnimationLoop({ onFrame });
  });

  afterEach(() => {
    loop?.stop();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Constructor
  describe("constructor", () => {
    it("should create an instance", () => {
      expect(loop).toBeInstanceOf(AnimationLoop);
    });

    it("should store the onFrame callback", () => {
      expect(loop.onFrame).toBe(onFrame);
    });

    it("should use the default maxDeltaTime", () => {
      expect(loop.maxDeltaTime).toBe(0.05);
    });

    it("should accept a custom maxDeltaTime", () => {
      const customLoop = new AnimationLoop({
        onFrame,
        maxDeltaTime: 0.1,
      });

      expect(customLoop.maxDeltaTime).toBe(0.1);
    });

    it("should reject a missing callback", () => {
      expect(() => new AnimationLoop()).toThrow(TypeError);
    });

    it("should reject a non-function callback", () => {
      expect(() => new AnimationLoop({ onFrame: "invalid" })).toThrow(TypeError);
    });

    it.each([0, -1, NaN, Infinity, -Infinity, "0.1", null])(
      "should reject invalid maxDeltaTime: %s",
      (maxDeltaTime) => {
        expect(
          () => new AnimationLoop({ onFrame, maxDeltaTime })
        ).toThrow(RangeError);
      }
    );

    it("should initialize in a stopped state", () => {
      expect(loop.isRunning).toBe(false);
      expect(loop.isPaused).toBe(false);
      expect(loop.animationId).toBeNull();
      expect(loop.lastTimestamp).toBeNull();
    });

    it("should bind tick to the instance", () => {
      const tick = loop.tick;

      expect(tick).toBe(loop.tick);
      expect(() => tick(100)).not.toThrow();
      expect(onFrame).not.toHaveBeenCalled();
    });
  });

  // Start
  describe("start", () => {
    it("should start the animation loop", () => {
      loop.start();

      expect(loop.isRunning).toBe(true);
      expect(loop.isPaused).toBe(false);
    });

    it("should schedule an animation frame", () => {
      loop.start();

      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
      expect(requestAnimationFrame).toHaveBeenCalledWith(loop.tick);
    });

    it("should not schedule another frame when started repeatedly", () => {
      loop.start();
      loop.start();

      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should reset the previous timestamp when started", () => {
      loop.lastTimestamp = 500;
      loop.start();

      expect(loop.lastTimestamp).toBeNull();
    });
  });

  // Schedule
  describe("schedule", () => {
    it("should schedule while running", () => {
      loop.isRunning = true;

      loop.schedule();

      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should not schedule while stopped", () => {
      loop.schedule();

      expect(requestAnimationFrame).not.toHaveBeenCalled();
    });

    it("should not schedule while paused", () => {
      loop.isRunning = true;
      loop.isPaused = true;

      loop.schedule();

      expect(requestAnimationFrame).not.toHaveBeenCalled();
    });
  });

  // Tick
  describe("tick", () => {
    it("should call onFrame with zero deltaTime on the first frame", () => {
      loop.start();
      loop.tick(1000);

      expect(onFrame).toHaveBeenCalledWith(0, 1000);
    });

    it("should calculate deltaTime in seconds", () => {
      loop.start();
      loop.tick(1000);
      loop.tick(1020);

      expect(onFrame).toHaveBeenLastCalledWith(0.02, 1020);
    });

    it("should cap deltaTime at maxDeltaTime", () => {
      loop.start();
      loop.tick(1000);
      loop.tick(2000);

      expect(onFrame).toHaveBeenLastCalledWith(0.05, 2000);
    });

    it("should use a custom maxDeltaTime", () => {
      const customLoop = new AnimationLoop({
        onFrame,
        maxDeltaTime: 0.2,
      });

      customLoop.start();
      customLoop.tick(1000);
      customLoop.tick(1500);

      expect(onFrame).toHaveBeenLastCalledWith(0.2, 1500);
      customLoop.stop();
    });

    it("should clamp negative deltaTime to zero", () => {
      loop.start();
      loop.tick(1000);
      loop.tick(900);

      expect(onFrame).toHaveBeenLastCalledWith(0, 900);
    });

    it("should pass the original timestamp to onFrame", () => {
      loop.start();
      loop.tick(1234);

      expect(onFrame).toHaveBeenCalledWith(0, 1234);
    });

    it("should update lastTimestamp after each frame", () => {
      loop.start();
      loop.tick(1000);
      loop.tick(1050);

      expect(loop.lastTimestamp).toBe(1050);
    });

    it("should schedule the next frame after each tick", () => {
      loop.start();

      const initialCalls = requestAnimationFrame.mock.calls.length;

      loop.tick(1000);

      expect(requestAnimationFrame).toHaveBeenCalledTimes(initialCalls + 1);
    });

    it("should not execute while stopped", () => {
      loop.tick(1000);

      expect(onFrame).not.toHaveBeenCalled();
    });

    it("should not execute while paused", () => {
      loop.isRunning = true;
      loop.isPaused = true;

      loop.tick(1000);

      expect(onFrame).not.toHaveBeenCalled();
    });

    it("should not schedule another frame if stopped inside onFrame", () => {
      onFrame.mockImplementation(() => loop.stop());

      loop.start();
      loop.tick(1000);

      expect(loop.isRunning).toBe(false);
      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });
  });

  // Pause
  describe("pause", () => {
    it("should pause a running animation", () => {
      loop.start();
      loop.pause();

      expect(loop.isPaused).toBe(true);
      expect(loop.isRunning).toBe(true);
    });

    it("should cancel the scheduled animation frame", () => {
      loop.start();
      loop.pause();

      expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
      expect(loop.animationId).toBeNull();
    });

    it("should reset lastTimestamp", () => {
      loop.start();
      loop.tick(1000);
      loop.pause();

      expect(loop.lastTimestamp).toBeNull();
    });

    it("should do nothing when paused before starting", () => {
      loop.pause();

      expect(loop.isRunning).toBe(false);
      expect(loop.isPaused).toBe(false);
      expect(cancelAnimationFrame).not.toHaveBeenCalled();
    });

    it("should do nothing when paused repeatedly", () => {
      loop.start();
      loop.pause();
      loop.pause();

      expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should not cancel a frame twice", () => {
      loop.start();
      loop.pause();
      loop.pause();

      expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    });
  });

  // Resume
  describe("resume", () => {
    it("should resume a paused animation", () => {
      loop.start();
      loop.pause();
      loop.resume();

      expect(loop.isRunning).toBe(true);
      expect(loop.isPaused).toBe(false);
    });

    it("should schedule a new animation frame", () => {
      loop.start();
      loop.pause();
      loop.resume();

      expect(requestAnimationFrame).toHaveBeenCalledTimes(2);
    });

    it("should reset lastTimestamp on resume", () => {
      loop.start();
      loop.tick(1000);
      loop.pause();
      loop.resume();

      expect(loop.lastTimestamp).toBeNull();
    });

    it("should produce zero deltaTime on the first frame after resume", () => {
      loop.start();
      loop.tick(1000);
      loop.pause();
      loop.resume();
      loop.tick(5000);

      expect(onFrame).toHaveBeenLastCalledWith(0, 5000);
    });

    it("should do nothing when resumed without being paused", () => {
      loop.start();
      loop.resume();

      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should do nothing when resumed after stopping", () => {
      loop.start();
      loop.stop();
      loop.resume();

      expect(loop.isRunning).toBe(false);
      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });
  });

  // Stop
  describe("stop", () => {
    it("should stop a running animation", () => {
      loop.start();
      loop.stop();

      expect(loop.isRunning).toBe(false);
      expect(loop.isPaused).toBe(false);
    });

    it("should cancel the scheduled animation frame", () => {
      loop.start();
      loop.stop();

      expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
      expect(loop.animationId).toBeNull();
    });

    it("should reset lastTimestamp", () => {
      loop.start();
      loop.tick(1000);
      loop.stop();

      expect(loop.lastTimestamp).toBeNull();
    });

    it("should do nothing when stopped repeatedly", () => {
      loop.start();
      loop.stop();
      loop.stop();

      expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should stop a paused animation", () => {
      loop.start();
      loop.pause();
      loop.stop();

      expect(loop.isRunning).toBe(false);
      expect(loop.isPaused).toBe(false);
    });

    it("should allow restarting after stopping", () => {
      loop.start();
      loop.stop();
      loop.start();

      expect(loop.isRunning).toBe(true);
      expect(requestAnimationFrame).toHaveBeenCalledTimes(2);
    });

    it("should reset timing after restarting", () => {
      loop.start();
      loop.tick(1000);
      loop.stop();
      loop.start();
      loop.tick(5000);

      expect(onFrame).toHaveBeenLastCalledWith(0, 5000);
    });
  });
});
