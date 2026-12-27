
export class AnimationLoop {
  constructor({
    onFrame,
    maxDeltaTime = 0.05
  } = {}) {
    if (typeof onFrame !== "function") {
      throw new TypeError("onFrame must be a function");
    }

    if (!Number.isFinite(maxDeltaTime) || maxDeltaTime <= 0) {
      throw new RangeError("maxDeltaTime must be positive");
    }

    this.onFrame = onFrame;
    this.maxDeltaTime = maxDeltaTime;

    this.isRunning = false;
    this.isPaused = false;

    this.animationId = null;
    this.lastTimestamp = null;

    this.tick = this.tick.bind(this);
  }

  // Start the animation loop
  start() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.isPaused = false;
    this.lastTimestamp = null;

    this.schedule();
  }

  // Schedule the next animation frame
  schedule() {
    if (!this.isRunning || this.isPaused) return;

    this.animationId = requestAnimationFrame(this.tick);
  }

  // Handle each animation frame
  tick(timestamp) {
    if (!this.isRunning || this.isPaused) return;

    let deltaTime = 0;

    if (this.lastTimestamp !== null) {
      deltaTime = (timestamp - this.lastTimestamp) / 1000;

      // Prevent large time jumps
      deltaTime = Math.min(
        Math.max(deltaTime, 0),
        this.maxDeltaTime
      );
    }

    this.lastTimestamp = timestamp;

    this.onFrame(deltaTime, timestamp);

    this.schedule();
  }

  // Pause the animation
  pause() {
    if (!this.isRunning || this.isPaused) return;

    this.isPaused = true;

    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.lastTimestamp = null;
  }

  // Resume a paused animation
  resume() {
    if (!this.isRunning || !this.isPaused) return;

    this.isPaused = false;
    this.lastTimestamp = null;

    this.schedule();
  }

  // Stop the animation completely
  stop() {
    if (!this.isRunning) return;

    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.isRunning = false;
    this.isPaused = false;
    this.lastTimestamp = null;
  }
}
