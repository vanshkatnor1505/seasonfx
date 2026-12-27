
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

    this.size = size;
    this.opacity = opacity;

    this.rotation = rotation;
    this.rotationSpeed = rotationSpeed;

    this.life = life;
    this.maxLife = maxLife;
  }

  update(deltaTime) {
    // Update particle position
    this.x += this.vx * deltaTime;
    this.y += this.vy * deltaTime;

    // Update particle rotation
    this.rotation += this.rotationSpeed * deltaTime;

    // Decrease remaining lifetime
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
