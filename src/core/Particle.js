
export class Particle {
  constructor({
    x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    size = 5,
    opacity = 1,
    rotation = 0,
    rotationSpeed = 0,
    life = Infinity,
    maxLife = Infinity
  } = {}) {
    this.x = x;
    this.y = y;

    this.vx = vx;
    this.vy = vy;

    // Preserve original velocities for motion scaling.
    this.baseVx = vx;
    this.baseVy = vy;

    this.size = size;
    this.opacity = opacity;

    this.rotation = rotation;
    this.rotationSpeed = rotationSpeed;

    this.life = life;
    this.maxLife = maxLife;
  }

  update(deltaTime) {
    this.x += this.vx * deltaTime;
    this.y += this.vy * deltaTime;

    this.rotation += this.rotationSpeed * deltaTime;

    if (this.life !== Infinity) {
      this.life = Math.max(0, this.life - deltaTime);
    }
  }

  reset(properties = {}) {
    Object.assign(this, properties);
  }

  get isAlive() {
    return this.life > 0;
  }
}
