export class SpringRenderer {
  constructor(context) {
    if (
      !context ||
      typeof context.save !== "function" ||
      typeof context.restore !== "function"
    ) {
      throw new TypeError("A valid CanvasRenderingContext2D is required");
    }

    this.context = context;
  }

  clear(width, height) {
    this.context.clearRect(0, 0, width, height);
  }

  draw(context, garden, butterflyEffect) {
    if (!context || !garden || !garden.initialized) {
      return;
    }

    const width = garden.width;
    const height = garden.height;

    context.clearRect(0, 0, width, height);

    context.save();

    try {
      this.drawAtmosphere(context, width, height);
      this.drawGround(context, width, height);

      // Back vegetation creates depth behind the main plants.
      this.drawBackgroundGrass(context, width, height);

      for (const plant of garden.plants) {
        this.drawPlant(context, plant, height);
      }

      this.drawForegroundGrass(context, width, height);

      if (butterflyEffect && butterflyEffect.initialized) {
        for (const butterfly of butterflyEffect.butterflies) {
          this.drawButterfly(context, butterfly);
        }
      }
    } finally {
      context.restore();
    }
  }

  // --------------------------------------------------
  // ATMOSPHERE
  // --------------------------------------------------

  drawAtmosphere(context, width, height) {
    const glow = context.createRadialGradient(
      width * 0.5,
      height * 0.75,
      0,
      width * 0.5,
      height * 0.75,
      Math.max(width, height) * 0.65,
    );

    glow.addColorStop(0, "rgba(167, 243, 208, 0.055)");
    glow.addColorStop(0.5, "rgba(134, 239, 172, 0.025)");
    glow.addColorStop(1, "rgba(134, 239, 172, 0)");

    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }

  // --------------------------------------------------
  // GROUND
  // --------------------------------------------------

  drawGround(context, width, height) {
    const groundY = height - Math.min(13, height * 0.08);

    const groundGradient = context.createLinearGradient(0, groundY, 0, height);

    groundGradient.addColorStop(0, "#527E43");
    groundGradient.addColorStop(0.25, "#405F35");
    groundGradient.addColorStop(1, "#293E2C");

    context.fillStyle = groundGradient;
    context.fillRect(0, groundY, width, height - groundY);

    // Natural uneven grass/soil boundary.
    context.beginPath();
    context.moveTo(0, groundY);

    const segments = Math.max(12, Math.ceil(width / 35));

    for (let i = 0; i <= segments; i += 1) {
      const x = (i / segments) * width;

      const variation = Math.sin(i * 2.17) * 1.8 + Math.cos(i * 0.83) * 1.1;

      context.lineTo(x, groundY + variation);
    }

    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();

    context.fillStyle = "#385735";
    context.fill();

    // Small soil details.
    context.save();

    for (let i = 0; i < Math.ceil(width / 22); i += 1) {
      const x = (i * 47.3) % Math.max(width, 1);
      const y = groundY + 5 + ((i * 13.7) % Math.max(height - groundY - 5, 1));

      context.globalAlpha = 0.15 + (i % 3) * 0.04;
      context.fillStyle = i % 2 === 0 ? "#A3A36B" : "#172F26";

      context.beginPath();
      context.ellipse(x, y, 1 + (i % 3), 0.7, i * 0.4, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();

    // Fine grass along the soil boundary.
    context.strokeStyle = "rgba(159, 205, 115, 0.45)";
    context.lineWidth = 1;

    for (let i = 0; i < Math.ceil(width / 8); i += 1) {
      const x = (i * 8.3) % Math.max(width, 1);
      const bladeHeight = 3 + (Math.sin(i * 2.4) + 1) * 3;

      context.beginPath();
      context.moveTo(x, groundY + 1);
      context.quadraticCurveTo(
        x + Math.sin(i) * 2,
        groundY - bladeHeight * 0.5,
        x + Math.cos(i * 1.7) * 3,
        groundY - bladeHeight,
      );
      context.stroke();
    }
  }

  // --------------------------------------------------
  // BACKGROUND GRASS
  // --------------------------------------------------

  drawBackgroundGrass(context, width, height) {
    const groundY = height - Math.min(13, height * 0.08);

    context.save();

    for (let i = 0; i < Math.ceil(width / 15); i += 1) {
      const x = (i * 15.1) % Math.max(width, 1);

      const bladeHeight = 7 + (Math.sin(i * 1.83) + 1) * 8;

      const lean = Math.sin(i * 2.31) * 6;

      context.beginPath();
      context.moveTo(x, groundY + 1);

      context.quadraticCurveTo(
        x + lean * 0.3,
        groundY - bladeHeight * 0.65,
        x + lean,
        groundY - bladeHeight,
      );

      context.strokeStyle =
        i % 3 === 0 ? "rgba(107, 165, 88, 0.55)" : "rgba(79, 139, 74, 0.42)";

      context.lineWidth = 1 + (i % 3) * 0.3;
      context.lineCap = "round";
      context.stroke();
    }

    context.restore();
  }

  // --------------------------------------------------
  // FOREGROUND GRASS
  // --------------------------------------------------

  drawForegroundGrass(context, width, height) {
    const groundY = height - Math.min(13, height * 0.08);

    context.save();

    for (let i = 0; i < Math.ceil(width / 11); i += 1) {
      const x = (i * 11.7 + 4) % Math.max(width, 1);

      const bladeHeight = 5 + (Math.sin(i * 1.37) + 1) * 5;

      const lean = Math.cos(i * 2.1) * 4;

      context.beginPath();
      context.moveTo(x, groundY + 1);

      context.quadraticCurveTo(
        x + lean * 0.4,
        groundY - bladeHeight * 0.65,
        x + lean,
        groundY - bladeHeight,
      );

      context.strokeStyle =
        i % 2 === 0 ? "rgba(139, 190, 100, 0.75)" : "rgba(80, 145, 75, 0.65)";

      context.lineWidth = 1.3;
      context.lineCap = "round";
      context.stroke();
    }

    context.restore();
  }

  // --------------------------------------------------
  // PLANTS
  // --------------------------------------------------

  drawPlant(context, plant, surfaceHeight) {
    if (!plant || plant.height <= 0 || plant.growth <= 0) {
      return;
    }

    const groundY = surfaceHeight - Math.min(13, surfaceHeight * 0.08);

    const stemHeight = plant.height;

    const topX = plant.x + plant.lean * plant.growth;

    const topY = groundY - stemHeight;

    context.save();

    // Soft shadow below the plant.
    context.globalAlpha = 0.14;
    context.fillStyle = "#162D20";

    context.beginPath();
    context.ellipse(
      plant.x,
      groundY + 1,
      Math.max(3, plant.width * 2.5),
      2,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();

    context.globalAlpha = 1;

    this.drawStem(context, plant, groundY, topX, topY);

    this.drawLeaves(context, plant, groundY, topX, topY);

    if (plant.flower && plant.budProgress > 0) {
      this.drawFlower(context, topX, topY, plant);

      if (plant.flowerBloom <= 0.05) {
        context.save();
        context.translate(topX, topY);

        context.fillStyle = "#6B9148";
        context.beginPath();
        context.ellipse(
          0,
          0,
          plant.flowerSize * 0.45,
          plant.flowerSize * 0.7,
          0,
          0,
          Math.PI * 2,
        );
        context.fill();

        context.restore();
      }
    }

    context.restore();
  }

  drawStem(context, plant, groundY, topX, topY) {
    const stemGradient = context.createLinearGradient(
      plant.x,
      groundY,
      topX,
      topY,
    );

    stemGradient.addColorStop(0, "#477C3C");
    stemGradient.addColorStop(0.5, "#75A94F");
    stemGradient.addColorStop(1, "#9BC66B");

    context.save();

    context.beginPath();
    context.moveTo(plant.x, groundY);

    context.bezierCurveTo(
      plant.x + plant.lean * 0.12,
      groundY - plant.height * 0.28,
      plant.x + plant.lean * 0.72,
      groundY - plant.height * 0.72,
      topX,
      topY,
    );

    context.strokeStyle = stemGradient;
    context.lineWidth = Math.max(0.8, plant.width);
    context.lineCap = "round";
    context.stroke();

    // Fine central highlight.
    context.beginPath();
    context.moveTo(plant.x - 0.3, groundY - 2);

    context.quadraticCurveTo(
      plant.x + plant.lean * 0.35,
      groundY - plant.height * 0.48,
      topX - 0.5,
      topY + 2,
    );

    context.strokeStyle = "rgba(206, 238, 157, 0.32)";
    context.lineWidth = 0.6;
    context.stroke();

    context.restore();
  }

  // --------------------------------------------------
  // LEAVES
  // --------------------------------------------------

  drawLeaves(context, plant, groundY, topX, topY) {
    const visibleLeaves = Math.floor(
      plant.leafCount * (plant.leavesProgress ?? plant.growth),
    );

    for (let i = 0; i < visibleLeaves; i += 1) {
      const progress = (i + 1) / (plant.leafCount + 1);

      const leafY = groundY - plant.height * progress;

      const curveX = plant.x + (topX - plant.x) * progress;

      const side = i % 2 === 0 ? -1 : 1;

      const leafProgress = Math.min(
        1,
        Math.max(0, (plant.growth - progress * 0.6) * 2),
      );

      if (leafProgress <= 0) continue;

      context.save();

      context.translate(curveX, leafY);

      context.rotate(side * -0.45);

      context.scale(leafProgress, leafProgress);

      const leafLength = plant.leafSize * 2.2;
      const leafWidth = plant.leafSize * 1.1;

      const gradient = context.createLinearGradient(
        0,
        0,
        side * leafLength,
        -leafWidth,
      );

      gradient.addColorStop(0, "#477F43");
      gradient.addColorStop(0.55, i % 2 === 0 ? "#80B967" : "#A2C977");
      gradient.addColorStop(1, "#5E994C");

      // Organic leaf shape.
      context.beginPath();
      context.moveTo(0, 0);

      context.quadraticCurveTo(
        side * leafLength * 0.3,
        -leafWidth * 1.8,
        side * leafLength,
        -leafWidth * 0.3,
      );

      context.quadraticCurveTo(
        side * leafLength * 0.65,
        leafWidth * 0.95,
        0,
        0,
      );

      context.closePath();

      context.fillStyle = gradient;
      context.fill();

      // Leaf outline.
      context.strokeStyle = "rgba(49, 104, 48, 0.6)";
      context.lineWidth = 0.55;
      context.stroke();

      // Central vein.
      context.beginPath();
      context.moveTo(0, 0);

      context.quadraticCurveTo(
        side * leafLength * 0.5,
        -leafWidth * 0.15,
        side * leafLength,
        -leafWidth * 0.3,
      );

      context.strokeStyle = "rgba(220, 239, 174, 0.8)";
      context.lineWidth = 0.65;
      context.stroke();

      // Smaller side veins.
      for (let vein = 1; vein <= 3; vein += 1) {
        const t = vein / 4;
        const veinX = side * leafLength * t;
        const veinY = -leafWidth * 0.1 * t;

        context.beginPath();
        context.moveTo(veinX, veinY);

        context.lineTo(
          veinX + side * leafLength * 0.14,
          veinY - leafWidth * 0.35,
        );

        context.strokeStyle = "rgba(220, 239, 174, 0.38)";
        context.lineWidth = 0.4;
        context.stroke();
      }

      context.restore();
    }
  }

  // --------------------------------------------------
  // FLOWERS
  // --------------------------------------------------

  drawFlower(context, x, y, plant) {
    const bloom = Math.max(0, Math.min(1, plant.flowerBloom ?? 0));

    const bud = Math.max(0, Math.min(1, plant.budProgress ?? 0));

    if (bud <= 0) return;

    context.save();
    context.translate(x, y);
    context.rotate(plant.flowerRotation || 0);

    const size = plant.flowerSize || 4;
    const type = plant.flowerType || "daisy";
    const color = plant.flowerColor || "#FF1493";

    // Bud grows before the petals begin opening.
    if (bloom <= 0.01) {
      this.drawFlowerBud(context, size, bud, color);
      context.restore();
      return;
    }

    // Smooth opening animation.
    const opening = bloom * bloom * (3 - 2 * bloom);

    // Individual flower varieties.
    switch (type) {
      case "tulip":
        this.drawTulip(context, size, opening, color);
        break;

      case "cosmos":
        this.drawCosmos(context, size, opening, color);
        break;

      case "daisy":
        this.drawDaisy(context, size, opening, color);
        break;

      case "marigold":
        this.drawMarigold(context, size, opening, color);
        break;

      case "poppy":
        this.drawPoppy(context, size, opening, color);
        break;

      case "bellflower":
        this.drawBellflower(context, size, opening, color);
        break;

      default:
        this.drawDaisy(context, size, opening, color);
    }

    context.restore();
  }

  drawFlowerBud(context, size, progress, color) {
    const scale = 0.35 + progress * 0.65;

    context.save();
    context.scale(scale, scale);

    context.fillStyle = "#477F43";

    context.beginPath();
    context.ellipse(
      0,
      -size * 0.35,
      size * 0.38,
      size * 0.7,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();

    context.fillStyle = color;

    context.beginPath();
    context.ellipse(0, -size * 0.9, size * 0.48, size * 0.8, 0, 0, Math.PI * 2);
    context.fill();

    // Green sepals.
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(0, -size * 0.65);
      context.quadraticCurveTo(
        side * size * 0.9,
        -size * 0.85,
        side * size * 0.35,
        -size * 0.1,
      );
      context.quadraticCurveTo(
        side * size * 0.2,
        -size * 0.55,
        0,
        -size * 0.65,
      );

      context.fillStyle = "#6B9148";
      context.fill();
    }

    context.restore();
  }

  // Shared petal drawing helper.
  drawOrganicPetal(
    context,
    { angle, length, width, color, roundness = 0.5, gradient = true },
  ) {
    context.save();
    context.rotate(angle);

    const petalGradient = gradient
      ? context.createLinearGradient(-width, -length, width, 0)
      : null;

    if (petalGradient) {
      petalGradient.addColorStop(0, "#FFFFFF");
      petalGradient.addColorStop(0.3, color);
      petalGradient.addColorStop(1, color);
    }

    context.beginPath();
    context.moveTo(0, 0);

    context.bezierCurveTo(
      -width * (0.6 + roundness * 0.2),
      -length * 0.35,
      -width,
      -length * 0.85,
      0,
      -length,
    );

    context.bezierCurveTo(
      width,
      -length * 0.85,
      width * (0.6 + roundness * 0.2),
      -length * 0.35,
      0,
      0,
    );

    context.closePath();

    context.fillStyle = petalGradient || color;
    context.fill();

    context.strokeStyle = "rgba(255,255,255,0.3)";
    context.lineWidth = 0.45;
    context.stroke();

    context.restore();
  }

  drawFlowerCenter(context, radius, color = "#FFD60A") {
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);

    gradient.addColorStop(0, "#FFF9C4");
    gradient.addColorStop(0.35, color);
    gradient.addColorStop(1, "#B45309");

    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fillStyle = gradient;
    context.fill();

    // Small pollen dots.
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;

      context.beginPath();
      context.arc(
        Math.cos(angle) * radius * 0.55,
        Math.sin(angle) * radius * 0.55,
        Math.max(0.3, radius * 0.09),
        0,
        Math.PI * 2,
      );

      context.fillStyle = "#FFFBE6";
      context.fill();
    }
  }

  // 1. TULIP
  drawTulip(context, size, bloom, color) {
    const length = size * (0.45 + bloom * 0.8);
    const opening = bloom;

    context.save();

    // Three overlapping petals form a cup.
    const colors = [
      color,
      this.adjustButterflyColor(color, 0.2),
      this.adjustButterflyColor(color, -0.15),
    ];

    for (let i = 0; i < 3; i += 1) {
      const offset = (i - 1) * size * 0.28;

      context.save();
      context.translate(offset, 0);

      context.beginPath();
      context.moveTo(-size * 0.38, 0);

      context.bezierCurveTo(
        -size * 0.7,
        -length * 0.45,
        -size * 0.4 - opening * size * 0.3,
        -length * 1.1,
        0,
        -length * (1.25 + opening * 0.2),
      );

      context.bezierCurveTo(
        size * 0.4 + opening * size * 0.3,
        -length * 1.1,
        size * 0.7,
        -length * 0.45,
        size * 0.38,
        0,
      );

      context.quadraticCurveTo(0, size * 0.15, -size * 0.38, 0);

      context.closePath();

      const gradient = context.createLinearGradient(0, -length, 0, 0);

      gradient.addColorStop(0, colors[i]);
      gradient.addColorStop(1, this.adjustButterflyColor(colors[i], -0.2));

      context.fillStyle = gradient;
      context.fill();

      context.strokeStyle = "rgba(255,255,255,0.35)";
      context.lineWidth = 0.5;
      context.stroke();

      context.restore();
    }

    context.restore();
  }

  // 2. COSMOS
  drawCosmos(context, size, bloom, color) {
    const count = 8;
    const length = size * (0.5 + bloom * 0.95);

    for (let i = 0; i < count; i += 1) {
      this.drawOrganicPetal(context, {
        angle: (Math.PI * 2 * i) / count,
        length,
        width: size * (0.23 + bloom * 0.06),
        color,
        roundness: 0.15,
      });
    }

    this.drawFlowerCenter(context, size * 0.3, "#FFD60A");
  }

  // 3. DAISY
  drawDaisy(context, size, bloom, color) {
    const count = 10;
    const length = size * (0.45 + bloom * 0.8);

    for (let i = 0; i < count; i += 1) {
      this.drawOrganicPetal(context, {
        angle: (Math.PI * 2 * i) / count,
        length,
        width: size * 0.32,
        color,
        roundness: 0.85,
      });
    }

    this.drawFlowerCenter(context, size * 0.42, "#FFC300");
  }

  // 4. MARIGOLD
  drawMarigold(context, size, bloom, color) {
    const layers = 3;

    for (let layer = 0; layer < layers; layer += 1) {
      const count = 10 + layer * 3;
      const length = size * (0.35 + bloom * 0.55) * (1 - layer * 0.16);

      context.save();
      context.rotate(layer * 0.2);

      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count;

        this.drawOrganicPetal(context, {
          angle,
          length,
          width: size * 0.28,
          color: layer === 1 ? this.adjustButterflyColor(color, 0.12) : color,
          roundness: 0.95,
        });
      }

      context.restore();
    }

    this.drawFlowerCenter(context, size * 0.28, "#7C2D12");
  }

  // 5. POPPY
  drawPoppy(context, size, bloom, color) {
    const count = 5;
    const length = size * (0.55 + bloom * 0.9);

    for (let i = 0; i < count; i += 1) {
      this.drawOrganicPetal(context, {
        angle: (Math.PI * 2 * i) / count,
        length,
        width: size * 0.6,
        color,
        roundness: 1,
      });
    }

    // Dark poppy centre.
    context.beginPath();
    context.arc(0, 0, size * 0.34, 0, Math.PI * 2);
    context.fillStyle = "#202020";
    context.fill();

    context.beginPath();
    context.arc(0, 0, size * 0.17, 0, Math.PI * 2);
    context.fillStyle = "#FFD60A";
    context.fill();
  }

  // 6. BELLFLOWER
  drawBellflower(context, size, bloom, color) {
    const opening = bloom;
    const length = size * (0.5 + opening * 0.9);
    const width = size * (0.35 + opening * 0.5);

    context.save();

    // Hanging bell-shaped flower.
    context.beginPath();
    context.moveTo(-size * 0.25, 0);

    context.bezierCurveTo(
      -width * 0.7,
      length * 0.25,
      -width,
      length * 0.75,
      -width * 0.8,
      length,
    );

    context.quadraticCurveTo(0, length * 1.2, width * 0.8, length);

    context.bezierCurveTo(
      width,
      length * 0.75,
      width * 0.7,
      length * 0.25,
      size * 0.25,
      0,
    );

    context.closePath();

    const gradient = context.createLinearGradient(0, 0, 0, length);

    gradient.addColorStop(0, this.adjustButterflyColor(color, 0.2));
    gradient.addColorStop(0.65, color);
    gradient.addColorStop(1, this.adjustButterflyColor(color, -0.2));

    context.fillStyle = gradient;
    context.fill();

    context.strokeStyle = "rgba(255,255,255,0.4)";
    context.lineWidth = 0.6;
    context.stroke();

    // Inner bell highlight.
    context.beginPath();
    context.ellipse(
      0,
      length * 0.82,
      width * 0.48,
      length * 0.12,
      0,
      0,
      Math.PI * 2,
    );

    context.fillStyle = "rgba(255,255,255,0.3)";
    context.fill();

    context.restore();
  }

  // --------------------------------------------------
  // BUTTERFLIES
  // --------------------------------------------------

  drawButterfly(context, butterfly) {
    const flap = Math.sin(butterfly.wingPhase);

    const wingScale = 0.22 + Math.abs(flap) * 0.78;

    const size = butterfly.size * 2.4;

    const bob = Math.sin(butterfly.bobPhase) * butterfly.bobAmount;

    context.save();

    context.translate(butterfly.x, butterfly.y + bob);

    context.scale(butterfly.direction || 1, 1);

    const bank = Math.max(-0.22, Math.min(0.22, butterfly.vx / 120));

    context.rotate(bank);

    // Hindwings.
    for (const side of [-1, 1]) {
      context.save();
      context.scale(side * wingScale, 1);

      this.drawButterflyWing(context, butterfly, size, "lower");

      context.restore();
    }

    // Forewings.
    for (const side of [-1, 1]) {
      context.save();
      context.scale(side * wingScale, 1);

      this.drawButterflyWing(context, butterfly, size, "upper");

      context.restore();
    }

    // Thorax and abdomen.
    context.save();

    const bodyGradient = context.createLinearGradient(
      -size * 0.15,
      0,
      size * 0.15,
      0,
    );

    bodyGradient.addColorStop(0, "#302333");
    bodyGradient.addColorStop(0.5, "#72516A");
    bodyGradient.addColorStop(1, "#302333");

    context.fillStyle = bodyGradient;

    context.beginPath();
    context.ellipse(0, 0, size * 0.2, size * 0.48, 0, 0, Math.PI * 2);
    context.fill();

    context.beginPath();
    context.ellipse(
      0,
      size * 0.48,
      size * 0.115,
      size * 0.48,
      0,
      0,
      Math.PI * 2,
    );
    context.fill();

    // Abdomen segments.
    context.strokeStyle = "rgba(30, 20, 35, 0.55)";
    context.lineWidth = size * 0.025;

    for (let i = 0; i < 4; i += 1) {
      const y = size * (0.22 + i * 0.16);

      context.beginPath();
      context.moveTo(-size * 0.09, y);
      context.quadraticCurveTo(0, y + size * 0.035, size * 0.09, y);
      context.stroke();
    }

    // Head.
    context.fillStyle = "#302333";
    context.beginPath();
    context.arc(0, -size * 0.4, size * 0.17, 0, Math.PI * 2);
    context.fill();

    // Head highlight.
    context.fillStyle = "rgba(255,255,255,0.35)";
    context.beginPath();
    context.arc(-size * 0.055, -size * 0.46, size * 0.045, 0, Math.PI * 2);
    context.fill();

    // Antennae.
    context.strokeStyle = "#302333";
    context.lineWidth = Math.max(0.55, size * 0.035);
    context.lineCap = "round";

    for (const side of [-1, 1]) {
      context.beginPath();

      context.moveTo(side * size * 0.055, -size * 0.5);

      context.bezierCurveTo(
        side * size * 0.16,
        -size * 0.77,
        side * size * 0.3,
        -size * 0.88,
        side * size * 0.36,
        -size * 0.98,
      );

      context.stroke();

      context.fillStyle = "#49364A";

      context.beginPath();
      context.arc(
        side * size * 0.36,
        -size * 0.98,
        size * 0.045,
        0,
        Math.PI * 2,
      );
      context.fill();
    }

    context.restore();
    context.restore();
  }

  drawButterflyWing(context, butterfly, size, type) {
    const upper = type === "upper";

    const wing = upper
      ? {
          startX: size * 0.09,
          startY: -size * 0.12,
          tipX: size * 1.15,
          tipY: -size * 0.95,
          outerX: size * 1.18,
          outerY: -size * 0.12,
        }
      : {
          startX: size * 0.1,
          startY: size * 0.12,
          tipX: size * 0.91,
          tipY: size * 0.76,
          outerX: size * 0.77,
          outerY: size * 0.3,
        };

    context.save();

    const gradient = context.createLinearGradient(
      0,
      wing.tipY,
      size,
      wing.outerY,
    );

    gradient.addColorStop(0, this.adjustButterflyColor(butterfly.color, 0.32));

    gradient.addColorStop(0.45, butterfly.color);

    gradient.addColorStop(1, this.adjustButterflyColor(butterfly.color, -0.3));

    context.beginPath();
    context.moveTo(wing.startX, wing.startY);

    if (upper) {
      context.bezierCurveTo(
        size * 0.25,
        -size * 0.75,
        size * 0.76,
        -size * 1.25,
        wing.tipX,
        wing.tipY,
      );

      context.bezierCurveTo(
        size * 1.3,
        -size * 0.64,
        size * 1.37,
        -size * 0.18,
        wing.outerX,
        wing.outerY,
      );

      context.bezierCurveTo(
        size * 0.94,
        size * 0.02,
        size * 0.55,
        size * 0.17,
        wing.startX,
        wing.startY,
      );
    } else {
      context.bezierCurveTo(
        size * 0.3,
        size * 0.23,
        size * 0.75,
        size * 0.39,
        wing.tipX,
        wing.tipY,
      );

      context.bezierCurveTo(
        size * 0.92,
        size * 1.05,
        size * 0.64,
        size * 1.13,
        wing.outerX,
        wing.outerY,
      );

      context.bezierCurveTo(
        size * 0.47,
        size * 0.5,
        size * 0.27,
        size * 0.39,
        wing.startX,
        wing.startY,
      );
    }

    context.closePath();

    context.fillStyle = gradient;
    context.fill();

    // Dark outer edge.
    context.strokeStyle = this.adjustButterflyColor(butterfly.color, -0.48);

    context.lineWidth = size * 0.055;
    context.lineJoin = "round";
    context.stroke();

    this.drawButterflyVeins(context, size, upper, butterfly.color);

    this.drawButterflySpots(context, size, upper, butterfly.color);

    context.restore();
  }

  drawButterflyVeins(context, size, upper, color) {
    const originY = upper ? -size * 0.12 : size * 0.12;

    context.save();

    context.strokeStyle = this.adjustButterflyColor(color, -0.4);

    context.lineWidth = Math.max(0.35, size * 0.025);
    context.globalAlpha = 0.65;

    const endpoints = upper
      ? [
          [0.43, -0.32],
          [0.7, -0.6],
          [0.96, -0.83],
          [1.1, -0.3],
          [0.85, 0.03],
        ]
      : [
          [0.38, 0.3],
          [0.61, 0.49],
          [0.78, 0.76],
          [0.71, 0.99],
          [0.46, 0.55],
        ];

    for (const [endX, endY] of endpoints) {
      context.beginPath();
      context.moveTo(size * 0.12, originY);

      context.quadraticCurveTo(
        size * endX * 0.55,
        size * endY * 0.55,
        size * endX,
        size * endY,
      );

      context.stroke();
    }

    context.restore();
  }

  drawButterflySpots(context, size, upper, color) {
    context.save();

    const spots = upper
      ? [
          [0.88, -0.72, 0.075],
          [1.04, -0.45, 0.055],
          [0.92, -0.17, 0.045],
        ]
      : [
          [0.67, 0.77, 0.105],
          [0.77, 0.55, 0.065],
        ];

    for (const [x, y, radius] of spots) {
      context.beginPath();
      context.arc(size * x, size * y, size * radius, 0, Math.PI * 2);

      context.fillStyle = this.adjustButterflyColor(color, -0.38);

      context.fill();

      context.beginPath();
      context.arc(size * x, size * y, size * radius * 0.38, 0, Math.PI * 2);

      context.fillStyle = "rgba(255,255,255,0.8)";
      context.fill();
    }

    context.restore();
  }

  adjustButterflyColor(color, amount) {
    const hex = color.replace("#", "");

    if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
      return color;
    }

    const number = parseInt(hex, 16);

    const channels = [(number >> 16) & 255, (number >> 8) & 255, number & 255];

    const adjusted = channels.map((channel) => {
      if (amount >= 0) {
        return Math.round(channel + (255 - channel) * amount);
      }

      return Math.round(channel * (1 + amount));
    });

    return `#${adjusted
      .map((channel) => channel.toString(16).padStart(2, "0"))
      .join("")}`;
  }

  // --------------------------------------------------
  // CLEANUP
  // --------------------------------------------------

  destroy() {
    this.context = null;
  }
}

export default SpringRenderer;
