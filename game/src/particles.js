// Particle system for smoke, dust, skid marks, confetti, and speed lines
import { random, randomChoice } from './random.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.skidMarks = [];
  }

  addSmoke(x, y, vx, vy) {
    this.particles.push({
      type: 'smoke',
      x, y,
      vx: vx * 0.2 + (random() - 0.5) * 30,
      vy: vy * 0.2 + (random() - 0.5) * 30,
      size: 10 + random() * 12,
      alpha: 0.6,
      decay: 1.5 + random() * 1.0,
      color: 'rgba(200, 200, 200,'
    });
  }

  addDust(x, y) {
    this.particles.push({
      type: 'dust',
      x, y,
      vx: (random() - 0.5) * 40,
      vy: (random() - 0.5) * 40,
      size: 6 + random() * 8,
      alpha: 0.7,
      decay: 2.0,
      color: 'rgba(165, 140, 100,'
    });
  }

  addConfetti(x, y) {
    const colors = ['#e63946', '#2a9d8f', '#e9c46a', '#9b5de5', '#38b000', '#ffffff'];
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        type: 'confetti',
        x, y,
        vx: (random() - 0.5) * 250,
        vy: -random() * 200 - 50,
        size: 8 + random() * 6,
        alpha: 1.0,
        decay: 0.8,
        color: randomChoice(colors),
        rotation: random() * Math.PI,
        vRot: (random() - 0.5) * 5
      });
    }
  }

  addSkidMark(x, y, angle) {
    this.skidMarks.push({
      x, y, angle,
      alpha: 0.4,
      life: 15.0 // seconds before fading
    });
    if (this.skidMarks.length > 300) {
      this.skidMarks.shift();
    }
  }

  update(dt) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= p.decay * dt;
      if (p.rotation !== undefined) {
        p.rotation += p.vRot * dt;
      }
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update skid marks life
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      const s = this.skidMarks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.skidMarks.splice(i, 1);
      }
    }
  }

  clear() {
    this.particles = [];
    this.skidMarks = [];
  }
}
