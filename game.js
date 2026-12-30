'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

const STAR_SIZE      = 2;
const STAR_SPEED     = 210;       // px/s, mucho más rápido que un asteroide normal
const STAR_TTL       = 5;         // segundos antes de desaparecer
const STAR_BONUS     = 100;       // puntos extra al destruirla
const STAR_COLOR     = '#ffe066';
const STAR_TRAIL     = 0.35;      // segundos de estela
const STAR_SPAWN_MIN = 8;         // segundos entre apariciones
const STAR_SPAWN_MAX = 15;

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.points = POINTS[size];
    this.color  = '#fff';
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = this.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── ShootingStar (estrella fugaz) ─────────────────────────────────────────────
class ShootingStar extends Asteroid {
  constructor(x, y) {
    super(x, y, STAR_SIZE);
    const angle = rand(0, Math.PI * 2);
    this.vx = Math.cos(angle) * STAR_SPEED;
    this.vy = Math.sin(angle) * STAR_SPEED;
    this.ttl = STAR_TTL;
    this.points = POINTS[STAR_SIZE] + STAR_BONUS;
    this.color = STAR_COLOR;
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Estela desvanecida en sentido opuesto al movimiento
    const tailX = this.x - this.vx * STAR_TRAIL;
    const tailY = this.y - this.vy * STAR_TRAIL;
    ctx.save();
    const grad = ctx.createLinearGradient(this.x, this.y, tailX, tailY);
    grad.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
    grad.addColorStop(1, 'rgba(255, 224, 102, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth   = 2;
    ctx.lineCap     = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
    ctx.restore();

    // Parpadeo antes de desaparecer
    if (this.ttl < 1.5 && Math.floor(this.ttl * 8) % 2 === 0) return;
    super.draw();
  }
}

// ── PowerUps (Velocidad, Escudo y Triple shot) ────────────────────────────────
const SPEED_DURATION   = 5;    // segundos de velocidad x2
const SPEED_MULT       = 2;
const SHIELD_DURATION  = 5;    // segundos de escudo
const SHIELD_RADIUS    = 22;   // radio del anillo protector alrededor de la nave
const SHIELD_FLASH     = 0.2;  // segundos de destello al absorber un impacto
const TRIPLE_DURATION  = 5;    // segundos de triple shot
const TRIPLE_SPREAD    = 0.18; // rad (~10°) de desviación de las balas laterales
const POWERUP_CHANCE   = 0.12; // probabilidad de soltar al destruir un asteroide
const POWERUP_LIFETIME = 10;   // segundos en pantalla antes de desaparecer
const POWERUP_RADIUS   = 12;
const POWERUP_COLOR    = '#4de2ff';
const SHIELD_COLOR     = '#6bff9e';
const TRIPLE_COLOR     = '#ff7be5';
const POWERUP_TYPES    = ['speed', 'shield', 'triple'];

class PowerUp {
  constructor(x, y, type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)]) {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.radius = POWERUP_RADIUS;
    this.ttl    = POWERUP_LIFETIME;
    this.dead   = false;
  }

  update(dt) {
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadeo antes de desaparecer
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = this.type === 'shield' ? SHIELD_COLOR
                    : this.type === 'triple' ? TRIPLE_COLOR : POWERUP_COLOR;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.lineCap     = 'round';

    // Cuadrado (marco fijo)
    const half = 10;
    ctx.strokeRect(-half, -half, half * 2, half * 2);

    // Símbolo central
    if (this.type === 'shield') {
      // Silueta de escudo
      ctx.beginPath();
      ctx.arc(0, 0, 7, Math.PI, 0);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.stroke();
    } else if (Math.floor(this.ttl * 8) % 2 === 0) {
      if (this.type === 'triple') {
        ctx.font         = 'bold 14px monospace';
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle    = TRIPLE_COLOR;
        ctx.fillText('T', 0, 1);
      } else {
        // Asterisco parpadeante
        const r = 6;
        for (const angle of [Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
          const dx = Math.cos(angle) * r;
          const dy = Math.sin(angle) * r;
          ctx.beginPath();
          ctx.moveTo(-dx, -dy);
          ctx.lineTo( dx,  dy);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
}

// ── Skins ─────────────────────────────────────────────────────────────────────
// Cada skin dibuja la nave centrada en el origen y apuntando a +X.
// Solo cambia la apariencia: radio, física, colisiones y disparo son idénticos.
const SKINS = [
  {
    id: 'classic',
    name: 'Clásica',
    color: '#fff',
    flame: 'rgba(255, 130, 0, 0.85)',
    draw(ctx, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth   = 1.5;
      ctx.lineJoin    = 'round';
      ctx.beginPath();
      ctx.moveTo( 20,  0);   // nariz
      ctx.lineTo(-12, -9);   // ala izquierda
      ctx.lineTo( -7,  0);   // muesca trasera
      ctx.lineTo(-12,  9);   // ala derecha
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'interceptor',
    name: 'Interceptor',
    color: '#8ab4ff',
    flame: 'rgba(90, 160, 255, 0.85)',
    draw(ctx, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth   = 1.5;
      ctx.lineJoin    = 'round';
      ctx.beginPath();
      ctx.moveTo( 21,   0);
      ctx.lineTo( -6, -10);
      ctx.lineTo(-12,  -7);
      ctx.lineTo( -8,   0);
      ctx.lineTo(-12,   7);
      ctx.lineTo( -6,  10);
      ctx.closePath();
      ctx.stroke();
      // Cabina
      ctx.beginPath();
      ctx.moveTo( 9,  0);
      ctx.lineTo( 0, -3);
      ctx.lineTo(-3,  0);
      ctx.lineTo( 0,  3);
      ctx.closePath();
      ctx.stroke();
    },
  },
  {
    id: 'phoenix',
    name: 'Fénix',
    color: '#ff9457',
    flame: 'rgba(255, 60, 30, 0.9)',
    draw(ctx, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth   = 1.5;
      ctx.lineJoin    = 'round';
      ctx.fillStyle   = 'rgba(255, 100, 40, 0.12)';
      ctx.beginPath();
      ctx.moveTo( 20,   0);
      ctx.lineTo( -4, -11);
      ctx.lineTo(-13, -10);
      ctx.lineTo( -8,  -3);
      ctx.lineTo(-10,   0);
      ctx.lineTo( -8,   3);
      ctx.lineTo(-13,  10);
      ctx.lineTo( -4,  11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Aleta central
      ctx.beginPath();
      ctx.moveTo( 8, 0);
      ctx.lineTo(-6, 0);
      ctx.stroke();
    },
  },
  {
    id: 'specter',
    name: 'Espectro',
    color: '#c792ff',
    flame: 'rgba(190, 120, 255, 0.85)',
    draw(ctx, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth   = 1.5;
      ctx.lineJoin    = 'round';
      ctx.fillStyle   = 'rgba(160, 100, 255, 0.15)';
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(  2, -8);
      ctx.lineTo(-12, -8);
      ctx.lineTo( -6,  0);
      ctx.lineTo(-12,  8);
      ctx.lineTo(  2,  8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo( 11, 0);
      ctx.lineTo( -4, 0);
      ctx.stroke();
    },
  },
];

const SKIN_STORAGE_KEY = 'asteroids_skin';

function loadSkinIndex() {
  try {
    const saved = localStorage.getItem(SKIN_STORAGE_KEY);
    const idx = SKINS.findIndex(s => s.id === saved);
    if (idx !== -1) return idx;
  } catch (_) { /* localStorage puede fallar (p. ej. file://) */ }
  return 0;
}

let skinIndex = loadSkinIndex();

function selectSkin(index) {
  skinIndex = wrap(index, SKINS.length);
  try { localStorage.setItem(SKIN_STORAGE_KEY, SKINS[skinIndex].id); }
  catch (_) { /* sin persistencia, el cambio sigue aplicando en memoria */ }
  updateSkinBar();
}

function updateSkinBar() {
  const bar = document.getElementById('skin-bar');
  if (!bar) return;
  for (let i = 0; i < bar.children.length; i++) {
    const btn = bar.children[i];
    const active = i === skinIndex;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
}

function buildSkinBar() {
  const bar = document.getElementById('skin-bar');
  if (!bar) return;
  SKINS.forEach((skin, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skin-btn';
    btn.title = `${skin.name} (tecla ${i + 1})`;

    const preview = document.createElement('canvas');
    preview.width = 32;
    preview.height = 32;
    const pctx = preview.getContext('2d');
    pctx.translate(16, 16);
    pctx.rotate(-Math.PI / 2);
    pctx.scale(0.75, 0.75);
    skin.draw(pctx, skin.color);

    const label = document.createElement('span');
    label.textContent = `${i + 1} ${skin.name}`;

    btn.append(preview, label);
    // blur() evita que Espacio active el botón enfocado en lugar de disparar
    btn.addEventListener('click', () => { selectSkin(i); btn.blur(); });
    bar.appendChild(btn);
  });
  updateSkinBar();
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedTimer    = 0;
    this.shieldTimer   = 0;
    this.shieldFlash   = 0;
    this.tripleTimer   = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedTimer    > 0) this.speedTimer    = Math.max(0, this.speedTimer - dt);
    if (this.shieldTimer   > 0) this.shieldTimer   = Math.max(0, this.shieldTimer - dt);
    if (this.shieldFlash   > 0) this.shieldFlash   = Math.max(0, this.shieldFlash - dt);
    if (this.tripleTimer   > 0) this.tripleTimer   = Math.max(0, this.tripleTimer - dt);

    const ROT   = 3.5;   // rad/s
    const THRUST = 260 * (this.speedTimer > 0 ? SPEED_MULT : 1);  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleTimer > 0) {
      return [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD].map(offset =>
        new Bullet(ox, oy, this.angle + offset));
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;

    // Anillo protector mientras el escudo esté activo
    if (this.shieldTimer > 0) {
      const pulse = 0.55 + 0.2 * Math.sin(this.shieldTimer * 8);
      const flash = this.shieldFlash > 0 ? 0.45 : 0;
      ctx.save();
      ctx.strokeStyle = SHIELD_COLOR;
      ctx.globalAlpha = Math.min(1, pulse + flash);
      ctx.lineWidth   = this.shieldFlash > 0 ? 3 : 1.8;
      ctx.beginPath();
      ctx.arc(this.x, this.y, SHIELD_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha *= 0.14;
      ctx.fillStyle = SHIELD_COLOR;
      ctx.fill();
      ctx.restore();
    }

    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const boosted = this.speedTimer > 0;
    const tripled = this.tripleTimer > 0;
    const skin    = SKINS[skinIndex];
    // Los power-ups activos siguen marcando el contorno (velocidad > triple > skin)
    const color   = boosted ? POWERUP_COLOR : tripled ? TRIPLE_COLOR : skin.color;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    skin.draw(ctx, color);

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = boosted ? 'rgba(77, 226, 255, 0.9)'
                      : tripled ? 'rgba(255, 123, 229, 0.9)'
                      : skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;

const SAFE_DIST = 130;

function resetStarTimer() {
  starTimer = rand(STAR_SPAWN_MIN, STAR_SPAWN_MAX);
}

function spawnAsteroids(count) {
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnShootingStar() {
  let x, y;
  do {
    x = rand(0, W);
    y = rand(0, H);
  } while (dist({ x, y }, ship) < SAFE_DIST);
  asteroids.push(new ShootingStar(x, y));
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  resetStarTimer();
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  ship.reset();
  resetStarTimer();
  spawnAsteroids(3 + level);
}

function maybeSpawnPowerUp(x, y) {
  if (powerUps.length === 0 && Math.random() < POWERUP_CHANCE) {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    powerUps.push(new PowerUp(x, y, type));
  }
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  ship.speedTimer = 0;
  ship.shieldTimer = 0;
  ship.shieldFlash = 0;
  ship.tripleTimer = 0;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Selección de skin: se consulta una sola vez por fotograma, en cualquier estado
  for (let i = 0; i < SKINS.length; i++) {
    if (pressed(`Digit${i + 1}`)) selectSkin(i);
  }
  if (pressed('KeyS')) selectSkin(skinIndex + 1);

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    powerUps.forEach(p => p.update(dt));
    powerUps = powerUps.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);

  // Aparición periódica de la estrella fugaz
  starTimer -= dt;
  if (starTimer <= 0) {
    spawnShootingStar();
    resetStarTimer();
  }

  powerUps.forEach(p => p.update(dt));
  powerUps = powerUps.filter(p => !p.dead);

  // Nave vs power-up
  if (!ship.dead) {
    for (const p of powerUps) {
      if (dist(ship, p) < ship.radius + p.radius) {
        if (p.type === 'shield') ship.shieldTimer = SHIELD_DURATION;
        else if (p.type === 'triple') ship.tripleTimer = TRIPLE_DURATION;
        else ship.speedTimer = SPEED_DURATION;
        p.dead = true;
        explode(p.x, p.y, 6);
      }
    }
    powerUps = powerUps.filter(p => !p.dead);
  }

  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  asteroids = asteroids.filter(a => !a.dead);
  particles = particles.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += a.points;
        explode(a.x, a.y, a.size * 5);
        maybeSpawnPowerUp(a.x, a.y);
        newAsteroids.push(...a.split());
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs asteroide (el escudo absorbe el impacto y destruye el asteroide)
  if (ship.invincible <= 0) {
    const hitRadius = ship.shieldTimer > 0 ? SHIELD_RADIUS : ship.radius;
    for (const a of asteroids) {
      if (a.dead) continue;
      if (dist(ship, a) < hitRadius + a.radius * 0.82) {
        if (ship.shieldTimer > 0) {
          a.dead = true;
          ship.shieldFlash = SHIELD_FLASH;
          explode(a.x, a.y, a.size * 5);
        } else {
          killShip();
          break;
        }
      }
    }
    asteroids = asteroids.filter(a => !a.dead);
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = SKINS[skinIndex];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(0.55, 0.55);
  skin.draw(ctx, skin.color);
  ctx.restore();
}

function drawTimerBar(y, label, remaining, duration, color) {
  ctx.fillStyle   = color;
  ctx.strokeStyle = color;
  ctx.textAlign   = 'left';
  ctx.fillText(`${label}  ${remaining.toFixed(1)}s`, 14, y);

  // Barra regresiva
  const barX = 14, barY = y + 8, barW = 140, barH = 5;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.fillRect(barX, barY, barW * Math.max(0, remaining / duration), barH);
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  let hudY = 48;
  if (ship.speedTimer > 0) {
    drawTimerBar(hudY, 'VELOCIDAD x2', ship.speedTimer, SPEED_DURATION, POWERUP_COLOR);
    hudY += 28;
  }
  if (ship.shieldTimer > 0) {
    drawTimerBar(hudY, 'ESCUDO', ship.shieldTimer, SHIELD_DURATION, SHIELD_COLOR);
    hudY += 28;
  }
  if (ship.tripleTimer > 0)
    drawTimerBar(hudY, 'TRIPLE SHOT', ship.tripleTimer, TRIPLE_DURATION, TRIPLE_COLOR);

  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SKIN: ${SKINS[skinIndex].name.toUpperCase()}  [1-${SKINS.length} / S]`, 14, H - 14);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

buildSkinBar();
initGame();
requestAnimationFrame(loop);
