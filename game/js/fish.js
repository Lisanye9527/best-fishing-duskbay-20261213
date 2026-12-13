// fish.js — the procedural fish painter and the ambient school.
// Every species is drawn from its data.js colours and pattern, so a darter,
// an eel and the Moonwhisker elder read as different animals at a glance,
// even shrunk to thumbnail size. No images are loaded anywhere.

function bodyPath(ctx, len, depth, bend) {
  // A tapered fish silhouette, nose at +x, tail at -x, spine flexed by bend.
  const nose = len * 0.52;
  const tail = -len * 0.48;
  ctx.beginPath();
  ctx.moveTo(nose, bend * 0.2);
  ctx.bezierCurveTo(len * 0.28, -depth + bend, -len * 0.18, -depth * 0.82 - bend, tail, -depth * 0.16 - bend * 1.4);
  ctx.lineTo(tail, depth * 0.16 - bend * 1.4);
  ctx.bezierCurveTo(-len * 0.18, depth * 0.82 - bend, len * 0.28, depth + bend, nose, bend * 0.2);
  ctx.closePath();
}

function tailFin(ctx, sp, len, depth, bend, wag) {
  const tx = -len * 0.46;
  const ty = -bend * 1.4;
  const spread = depth * (sp.pattern === 'glow' ? 0.55 : 1.15);
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.quadraticCurveTo(tx - len * 0.2, ty - spread + wag, tx - len * 0.3, ty - spread * 1.25 + wag);
  ctx.quadraticCurveTo(tx - len * 0.16, ty + wag * 0.4, tx - len * 0.3, ty + spread * 1.25 + wag);
  ctx.quadraticCurveTo(tx - len * 0.2, ty + spread + wag, tx, ty);
  ctx.fill();
}

function markings(ctx, sp, len, depth, bend) {
  ctx.save();
  bodyPath(ctx, len, depth, bend);
  ctx.clip();
  if (sp.pattern === 'bands' || sp.pattern === 'bars') {
    ctx.fillStyle = sp.stripe;
    const n = sp.pattern === 'bands' ? 4 : 5;
    for (let i = 0; i < n; i++) {
      const x = len * 0.34 - i * len * 0.17;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(x, bend * (1 - i * 0.3), len * 0.045, depth * 1.05, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.stripe;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    for (let r = -2; r <= 2; r++) {
      for (let c = 0; c < 7; c++) {
        ctx.beginPath();
        ctx.arc(len * 0.36 - c * len * 0.12, r * depth * 0.42 + bend, len * 0.07, Math.PI * 0.15, Math.PI * 0.95);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.stripe;
    for (let i = 0; i < 16; i++) {
      const x = len * 0.4 - (i % 8) * len * 0.11;
      const y = ((i * 37) % 5 - 2) * depth * 0.34 + bend;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.035, depth * 0.16, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    // A row of pale lamps down the flank — the lantern eel's signature.
    for (let i = 0; i < 6; i++) {
      const x = len * 0.34 - i * len * 0.14;
      const y = depth * 0.18 + bend * (1 - i * 0.25);
      const g = ctx.createRadialGradient(x, y, 1, x, y, len * 0.09);
      g.addColorStop(0, 'rgba(210,250,255,0.95)');
      g.addColorStop(1, 'rgba(120,220,240,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'whiskers') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(len * 0.2 - i * len * 0.2, bend, len * 0.05, depth * 0.95, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Draw one fish centred at (x, y), facing dir (+1 right, -1 left).
// opts: scale, wag (tail phase), bend, alpha, silhouette (dark shape only).
export function drawFish(ctx, sp, x, y, dir, opts = {}) {
  const scale = opts.scale || 1;
  const len = sp.len * scale;
  const depth = len * (sp.pattern === 'scales' ? 0.34 : sp.pattern === 'glow' ? 0.13 : 0.24);
  const wag = Math.sin(opts.wag || 0) * len * 0.06;
  const bend = Math.sin((opts.wag || 0) * 0.9) * len * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha == null ? 1 : opts.alpha;
  if (opts.angle) ctx.rotate(opts.angle * dir);

  tailFin(ctx, sp, len, depth, bend, wag);

  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -depth * 0.92 + bend);
  ctx.quadraticCurveTo(-len * 0.05, -depth * 1.75 + bend, -len * 0.26, -depth * 0.8 - bend);
  ctx.quadraticCurveTo(-len * 0.05, -depth * 1.05, len * 0.16, -depth * 0.92 + bend);
  ctx.fill();

  // Body: back colour over a pale belly.
  const grad = ctx.createLinearGradient(0, -depth, 0, depth);
  if (opts.silhouette) {
    grad.addColorStop(0, 'rgba(8,30,44,0.85)');
    grad.addColorStop(1, 'rgba(8,30,44,0.85)');
  } else {
    grad.addColorStop(0, sp.body);
    grad.addColorStop(0.55, sp.body);
    grad.addColorStop(1, sp.belly);
  }
  bodyPath(ctx, len, depth, bend);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!opts.silhouette) markings(ctx, sp, len, depth, bend);

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, depth * 0.42 + bend, len * 0.11, depth * 0.3, 0.7 + wag * 0.01, 0, Math.PI * 2);
  ctx.fill();
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(20,30,40,0.45)';
    ctx.lineWidth = Math.max(1.5, len * 0.016);
    ctx.beginPath();
    ctx.arc(len * 0.3, bend, depth * 0.78, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10161f';
    ctx.beginPath();
    ctx.arc(len * 0.38, -depth * 0.28 + bend, Math.max(2.4, len * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(len * 0.395, -depth * 0.36 + bend, Math.max(1, len * 0.013), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.6)';
    ctx.beginPath();
    ctx.arc(len * 0.5, bend + depth * 0.08, len * 0.045, 0.4, 2.2);
    ctx.stroke();
  }
  if (sp.pattern === 'whiskers' && !opts.silhouette) {
    ctx.strokeStyle = '#e6eaff';
    ctx.lineWidth = Math.max(1.6, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, bend + s * depth * 0.12);
      ctx.quadraticCurveTo(len * 0.68, bend + s * depth * 0.5, len * 0.6, bend + s * depth * 1.15);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The ambient school: background fish that drift through the bay so the
// water always looks alive and the player can read where fish are holding.
export function makeSchool(rng, species) {
  const school = [];
  for (let i = 0; i < 11; i++) {
    school.push({
      sp: species[Math.floor(rng() * species.length)],
      x: 120 + rng() * 1080,
      y: 360 + rng() * 300,
      dir: rng() < 0.5 ? -1 : 1,
      speed: 14 + rng() * 30,
      scale: 0.45 + rng() * 0.55,
      phase: rng() * Math.PI * 2,
      depthBand: rng(),
    });
  }
  return school;
}

export function updateSchool(school, dt, t) {
  for (const f of school) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 0.7 + f.phase) * 6 * dt;
    if (f.x < -140) { f.x = 1420; f.dir = -1; }
    if (f.x > 1420) { f.x = -140; f.dir = 1; }
  }
}

export function drawSchool(ctx, school, t, focusX) {
  // Far fish first, as silhouettes; near fish in colour but softened.
  const sorted = [...school].sort((a, b) => a.depthBand - b.depthBand);
  for (const f of sorted) {
    const near = f.depthBand > 0.55;
    drawFish(ctx, f.sp, f.x, f.y, f.dir, {
      scale: f.scale * (near ? 1 : 0.8),
      wag: t * 3.2 + f.phase,
      alpha: near ? 0.82 : 0.5,
      silhouette: !near,
    });
    void focusX;
  }
}
