import Phaser from 'phaser';

type Ctx = CanvasRenderingContext2D;

function canvasTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.refresh();
}

function glow(ctx: Ctx, color: string, blur: number): void {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx: Ctx): void {
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
}

function hull(
  ctx: Ctx,
  points: Array<[number, number]>,
  fill: string | CanvasGradient,
  stroke: string,
  lineWidth = 2
): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function starLayer(
  scene: Phaser.Scene,
  key: string,
  count: number,
  minR: number,
  maxR: number,
  alpha: number,
  streak: boolean
): void {
  canvasTexture(scene, key, 256, 256, (ctx) => {
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    for (let i = 0; i < count; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      const r = minR + rnd() * (maxR - minR);
      const a = alpha * (0.45 + rnd() * 0.55);
      const tint = rnd() < 0.2 ? '190,225,255' : rnd() < 0.25 ? '255,205,240' : '240,250,255';
      if (streak) {
        ctx.strokeStyle = `rgba(${tint},${a * 0.65})`;
        ctx.lineWidth = r * 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + r * 2.4);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      g.addColorStop(0, `rgba(${tint},${a})`);
      g.addColorStop(0.4, `rgba(${tint},${a * 0.35})`);
      g.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Texture generation                                                 */
/* ------------------------------------------------------------------ */

export function createTextures(scene: Phaser.Scene): void {
  /* --- player fighter --- */
  canvasTexture(scene, 'player', 68, 78, (ctx, w) => {
    const cx = w / 2;
    const aura = ctx.createRadialGradient(cx, 40, 2, cx, 40, 36);
    aura.addColorStop(0, 'rgba(60,235,255,0.35)');
    aura.addColorStop(1, 'rgba(60,235,255,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, 78);

    glow(ctx, '#39f5ff', 14);
    const grad = ctx.createLinearGradient(0, 4, 0, 66);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, '#9df7ff');
    grad.addColorStop(0.75, '#117ba6');
    grad.addColorStop(1, '#062c44');
    hull(
      ctx,
      [
        [cx, 3],
        [cx + 7, 22],
        [cx + 13, 33],
        [cx + 29, 47],
        [cx + 21, 55],
        [cx + 9, 51],
        [cx + 7, 66],
        [cx - 7, 66],
        [cx - 9, 51],
        [cx - 21, 55],
        [cx - 29, 47],
        [cx - 13, 33],
        [cx - 7, 22]
      ],
      grad,
      '#7dfbff',
      2
    );

    noGlow(ctx);
    ctx.strokeStyle = '#ff3fd0';
    ctx.lineWidth = 2;
    glow(ctx, '#ff3fd0', 8);
    ctx.beginPath();
    ctx.moveTo(cx, 25);
    ctx.lineTo(cx + 19, 44);
    ctx.moveTo(cx, 25);
    ctx.lineTo(cx - 19, 44);
    ctx.stroke();

    glow(ctx, '#ff5cdd', 12);
    const cockpit = ctx.createLinearGradient(cx - 6, 28, cx + 6, 42);
    cockpit.addColorStop(0, '#ffefff');
    cockpit.addColorStop(0.5, '#ff52dd');
    cockpit.addColorStop(1, '#7a0070');
    ctx.fillStyle = cockpit;
    ctx.beginPath();
    ctx.ellipse(cx, 34, 6, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    noGlow(ctx);
    ctx.fillStyle = '#c8feff';
    ctx.fillRect(cx - 9, 58, 4, 8);
    ctx.fillRect(cx + 5, 58, 4, 8);
  });

  /* --- enemy: straight diver --- */
  canvasTexture(scene, 'enemy-diver', 50, 54, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#ff4d5e', 12);
    const grad = ctx.createLinearGradient(0, 2, 0, 50);
    grad.addColorStop(0, '#ff9c8a');
    grad.addColorStop(0.45, '#e3273f');
    grad.addColorStop(1, '#5c0014');
    hull(
      ctx,
      [
        [cx, 50],
        [cx + 8, 32],
        [cx + 23, 20],
        [cx + 14, 10],
        [cx + 5, 17],
        [cx, 3],
        [cx - 5, 17],
        [cx - 14, 10],
        [cx - 23, 20],
        [cx - 8, 32]
      ],
      grad,
      '#ffa08f',
      1.8
    );
    noGlow(ctx);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, 31, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- enemy: sine swayer --- */
  canvasTexture(scene, 'enemy-swayer', 58, 48, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#b95cff', 12);
    const grad = ctx.createLinearGradient(0, 2, 0, 46);
    grad.addColorStop(0, '#e6b3ff');
    grad.addColorStop(0.4, '#8d2bd6');
    grad.addColorStop(1, '#2a004d');
    hull(
      ctx,
      [
        [cx, 46],
        [cx + 11, 27],
        [cx + 28, 21],
        [cx + 21, 8],
        [cx + 8, 13],
        [cx, 2],
        [cx - 8, 13],
        [cx - 21, 8],
        [cx - 28, 21],
        [cx - 11, 27]
      ],
      grad,
      '#dc9bff',
      1.8
    );
    noGlow(ctx);
    const core = ctx.createRadialGradient(cx, 25, 0, cx, 25, 8);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.4, '#e29dff');
    core.addColorStop(1, 'rgba(160,60,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, 25, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- enemy: tanky gunner --- */
  canvasTexture(scene, 'enemy-gunner', 66, 58, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#ffb347', 14);
    const grad = ctx.createLinearGradient(0, 2, 0, 56);
    grad.addColorStop(0, '#ffe0a3');
    grad.addColorStop(0.35, '#ff9a1f');
    grad.addColorStop(1, '#5c2900');
    hull(
      ctx,
      [
        [cx - 33, 8],
        [cx - 20, 0],
        [cx + 20, 0],
        [cx + 33, 8],
        [cx + 24, 26],
        [cx + 27, 38],
        [cx + 13, 35],
        [cx + 8, 52],
        [cx + 5, 44],
        [cx, 55],
        [cx - 5, 44],
        [cx - 8, 52],
        [cx - 13, 35],
        [cx - 27, 38],
        [cx - 24, 26]
      ],
      grad,
      '#ffd98a',
      2
    );
    noGlow(ctx);
    ctx.fillStyle = '#391600';
    ctx.fillRect(cx - 24, 17, 6, 16);
    ctx.fillRect(cx + 18, 17, 6, 16);
    ctx.strokeStyle = '#ffcf7a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 24, 17, 6, 16);
    ctx.strokeRect(cx + 18, 17, 6, 16);

    glow(ctx, '#ff6b00', 10);
    ctx.fillStyle = '#ffdb70';
    ctx.beginPath();
    ctx.ellipse(cx, 18, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 24, 28);
    ctx.lineTo(cx + 24, 28);
    ctx.stroke();
  });

  /* --- enemy: kamikaze dart --- */
  canvasTexture(scene, 'enemy-kamikaze', 36, 52, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#4dff9a', 12);
    const grad = ctx.createLinearGradient(0, 2, 0, 48);
    grad.addColorStop(0, '#d8ffe8');
    grad.addColorStop(0.4, '#2bf27d');
    grad.addColorStop(1, '#004d2a');
    hull(
      ctx,
      [
        [cx, 49],
        [cx + 8, 29],
        [cx + 16, 12],
        [cx + 7, 5],
        [cx + 4, 16],
        [cx, 1],
        [cx - 4, 16],
        [cx - 7, 5],
        [cx - 16, 12],
        [cx - 8, 29]
      ],
      grad,
      '#a6ffca',
      1.6
    );
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, 27, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- enemy: double-sine weaver --- */
  canvasTexture(scene, 'enemy-weaver', 62, 58, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#39d7ff', 12);
    const grad = ctx.createLinearGradient(0, 2, 0, 54);
    grad.addColorStop(0, '#d9fbff');
    grad.addColorStop(0.4, '#1fb9e6');
    grad.addColorStop(1, '#003a4d');
    hull(
      ctx,
      [
        [cx, 56],
        [cx + 9, 36],
        [cx + 29, 18],
        [cx + 17, 8],
        [cx + 7, 24],
        [cx, 18],
        [cx - 8, 28],
        [cx - 19, 10],
        [cx - 29, 22],
        [cx - 9, 38]
      ],
      grad,
      '#a6f4ff',
      1.8
    );
    noGlow(ctx);
    ctx.fillStyle = '#c8feff';
    ctx.beginPath();
    ctx.ellipse(cx, 38, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#39d7ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 24, 16);
    ctx.lineTo(cx - 8, 30);
    ctx.moveTo(cx + 24, 16);
    ctx.lineTo(cx + 8, 30);
    ctx.stroke();
  });

  /* --- enemy: sniper rail platform --- */
  canvasTexture(scene, 'enemy-sniper', 40, 66, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#dff7ff', 12);
    const grad = ctx.createLinearGradient(0, 2, 0, 62);
    grad.addColorStop(0, '#f4feff');
    grad.addColorStop(0.45, '#7fd8ee');
    grad.addColorStop(1, '#08222e');
    hull(
      ctx,
      [
        [cx, 64],
        [cx + 4, 44],
        [cx + 12, 34],
        [cx + 9, 10],
        [cx + 4, 2],
        [cx - 4, 2],
        [cx - 9, 10],
        [cx - 12, 34],
        [cx - 4, 44]
      ],
      grad,
      '#c9f7ff',
      1.6
    );
    noGlow(ctx);
    ctx.fillStyle = '#041017';
    ctx.fillRect(cx - 8, 16, 16, 9);
    ctx.strokeStyle = '#9ff6ff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 8, 16, 16, 9);
    ctx.fillStyle = '#ff3d5c';
    ctx.beginPath();
    ctx.arc(cx, 20.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bff8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, 44);
    ctx.lineTo(cx, 63);
    ctx.stroke();
    ctx.strokeStyle = '#39d7ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 10, 38);
    ctx.lineTo(cx - 4, 46);
    ctx.moveTo(cx + 10, 38);
    ctx.lineTo(cx + 4, 46);
    ctx.stroke();
  });

  /* --- enemy: ring circler --- */
  canvasTexture(scene, 'enemy-circler', 58, 58, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#ffd93d', 14);
    ctx.strokeStyle = '#ffe98a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, 22, 0, Math.PI * 2);
    ctx.stroke();
    noGlow(ctx);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      const x = c + Math.cos(a) * 22;
      const y = c + Math.sin(a) * 22;
      const grad = ctx.createLinearGradient(x - 9, y - 9, x + 9, y + 9);
      grad.addColorStop(0, '#fff3b8');
      grad.addColorStop(0.5, '#e0a800');
      grad.addColorStop(1, '#4d3300');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#ffe98a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y - 11);
      ctx.lineTo(x + 8, y + 6);
      ctx.lineTo(x - 8, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    glow(ctx, '#fff3b8', 10);
    const core = ctx.createRadialGradient(c, c, 0, c, c, 12);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.35, '#ffe98a');
    core.addColorStop(1, 'rgba(255,180,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(c, c, 12, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c, c, 8, 0, Math.PI * 2);
    ctx.stroke();
  });

  /* --- enemy: bomber --- */
  canvasTexture(scene, 'enemy-bomber', 76, 52, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#ff6a3d', 14);
    const grad = ctx.createLinearGradient(0, 2, 0, 48);
    grad.addColorStop(0, '#ffd0a3');
    grad.addColorStop(0.35, '#ff7a3d');
    grad.addColorStop(1, '#4d1200');
    hull(
      ctx,
      [
        [cx - 34, 18],
        [cx - 22, 8],
        [cx - 8, 12],
        [cx, 2],
        [cx + 8, 12],
        [cx + 22, 8],
        [cx + 34, 18],
        [cx + 24, 30],
        [cx + 9, 34],
        [cx + 6, 48],
        [cx - 6, 48],
        [cx - 9, 34],
        [cx - 24, 30]
      ],
      grad,
      '#ffb38a',
      2
    );
    noGlow(ctx);
    ctx.fillStyle = '#ffd9a1';
    ctx.beginPath();
    ctx.ellipse(cx, 20, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b0a00';
    ctx.fillRect(cx - 20, 25, 10, 9);
    ctx.fillRect(cx + 10, 25, 10, 9);
    ctx.strokeStyle = '#ff9a5c';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 20, 25, 10, 9);
    ctx.strokeRect(cx + 10, 25, 10, 9);
    ctx.fillStyle = '#ff2b5e';
    ctx.beginPath();
    ctx.arc(cx - 15, 29.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 15, 29.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffcf7a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 26, 20);
    ctx.lineTo(cx - 14, 20);
    ctx.moveTo(cx + 14, 20);
    ctx.lineTo(cx + 26, 20);
    ctx.stroke();
  });

  /* --- enemy: spiral turret --- */
  canvasTexture(scene, 'enemy-turret', 58, 54, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#ff7ad9', 13);
    const grad = ctx.createLinearGradient(0, 2, 0, 52);
    grad.addColorStop(0, '#ffd6f4');
    grad.addColorStop(0.4, '#d93fa8');
    grad.addColorStop(1, '#3d0028');
    hull(
      ctx,
      [
        [cx, 52],
        [cx + 12, 40],
        [cx + 25, 30],
        [cx + 21, 12],
        [cx + 10, 2],
        [cx - 10, 2],
        [cx - 21, 12],
        [cx - 25, 30],
        [cx - 12, 40]
      ],
      grad,
      '#ffc0ec',
      2
    );
    noGlow(ctx);
    ctx.fillStyle = '#2b001d';
    ctx.fillRect(cx - 16, 20, 7, 26);
    ctx.fillRect(cx + 9, 20, 7, 26);
    ctx.strokeStyle = '#ff9be6';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 16, 20, 7, 26);
    ctx.strokeRect(cx + 9, 20, 7, 26);
    glow(ctx, '#ff4fd8', 9);
    ctx.fillStyle = '#ffe3fb';
    ctx.beginPath();
    ctx.arc(cx, 16, 5, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#ff9be6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, 16, 9, 0, Math.PI * 2);
    ctx.stroke();
  });

  /* --- enemy: splitter --- */
  canvasTexture(scene, 'enemy-splitter', 60, 56, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#9dff5c', 13);
    const grad = ctx.createLinearGradient(0, 2, 0, 52);
    grad.addColorStop(0, '#eaffc9');
    grad.addColorStop(0.4, '#7ee332');
    grad.addColorStop(1, '#12330a');
    noGlow(ctx);
    for (const dx of [-11, 11]) {
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#c9ff9a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx + dx, 26, 13, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    glow(ctx, '#c9ff9a', 8);
    ctx.strokeStyle = '#c9ff9a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, 8);
    ctx.lineTo(cx, 44);
    ctx.stroke();
    noGlow(ctx);
    for (const [x, y] of [
      [cx - 11, 20],
      [cx + 11, 20],
      [cx - 11, 34],
      [cx + 11, 34]
    ] as Array<[number, number]>) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  /* --- enemy: mirror --- */
  canvasTexture(scene, 'enemy-mirror', 64, 50, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#9fb8ff', 12);
    const left = ctx.createLinearGradient(0, 0, cx, 0);
    left.addColorStop(0, '#e8f0ff');
    left.addColorStop(1, '#5c78c9');
    const right = ctx.createLinearGradient(cx, 0, w, 0);
    right.addColorStop(0, '#5c78c9');
    right.addColorStop(1, '#e8f0ff');
    hull(
      ctx,
      [
        [cx, 46],
        [cx + 12, 30],
        [cx + 29, 20],
        [cx + 18, 6],
        [cx + 5, 14],
        [cx, 2],
        [cx - 5, 14],
        [cx - 18, 6],
        [cx - 29, 20],
        [cx - 12, 30]
      ],
      left,
      '#dbe6ff',
      1.8
    );
    noGlow(ctx);
    ctx.fillStyle = right;
    ctx.beginPath();
    ctx.moveTo(cx, 46);
    ctx.lineTo(cx + 12, 30);
    ctx.lineTo(cx + 29, 20);
    ctx.lineTo(cx + 18, 6);
    ctx.lineTo(cx + 5, 14);
    ctx.lineTo(cx, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dbe6ff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#1b2a4d';
    ctx.beginPath();
    ctx.ellipse(cx, 26, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bff8ff';
    ctx.beginPath();
    ctx.arc(cx, 20, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- enemy: brood carrier --- */
  canvasTexture(scene, 'enemy-brood', 78, 66, (ctx, w) => {
    const cx = w / 2;
    glow(ctx, '#7dffb0', 16);
    const grad = ctx.createLinearGradient(0, 2, 0, 62);
    grad.addColorStop(0, '#d9ffe9');
    grad.addColorStop(0.35, '#2bb06a');
    grad.addColorStop(1, '#03291a');
    hull(
      ctx,
      [
        [cx, 64],
        [cx + 16, 50],
        [cx + 36, 38],
        [cx + 30, 14],
        [cx + 13, 2],
        [cx - 13, 2],
        [cx - 30, 14],
        [cx - 36, 38],
        [cx - 16, 50]
      ],
      grad,
      '#a6ffca',
      2
    );
    noGlow(ctx);
    const sacs: Array<[number, number, number]> = [
      [cx, 26, 9],
      [cx - 16, 36, 6],
      [cx + 16, 36, 6],
      [cx, 46, 5]
    ];
    for (const [x, y, r] of sacs) {
      const egg = ctx.createRadialGradient(x, y, 0, x, y, r);
      egg.addColorStop(0, '#ffffff');
      egg.addColorStop(0.35, '#ff9bf0');
      egg.addColorStop(1, 'rgba(180,20,140,0.2)');
      ctx.fillStyle = egg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 34, 22);
    ctx.lineTo(cx - 22, 34);
    ctx.moveTo(cx + 34, 22);
    ctx.lineTo(cx + 22, 34);
    ctx.stroke();
  });

  /* --- enemy: horizontal lancer --- */
  canvasTexture(scene, 'enemy-lancer', 70, 40, (ctx, _w, h) => {
    const cy = h / 2;
    glow(ctx, '#ff3d5c', 13);
    const grad = ctx.createLinearGradient(2, 0, 64, 0);
    grad.addColorStop(0, '#ffd0d8');
    grad.addColorStop(0.4, '#ff3d5c');
    grad.addColorStop(1, '#4d0010');
    hull(
      ctx,
      [
        [4, cy],
        [22, cy - 8],
        [44, cy - 14],
        [62, cy - 6],
        [68, cy],
        [62, cy + 6],
        [44, cy + 14],
        [22, cy + 8]
      ],
      grad,
      '#ffa0b0',
      1.8
    );
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(46, cy - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd0d8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, cy - 8);
    ctx.lineTo(30, cy);
    ctx.lineTo(22, cy + 8);
    ctx.stroke();
    ctx.fillStyle = '#ff8a3d';
    ctx.fillRect(10, cy - 3, 8, 6);
  });

  /* --- boss: hydra --- */
  canvasTexture(scene, 'boss-hydra', 320, 190, (ctx, w, h) => {
    const cx = w / 2;
    const cy = 72;
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150);
    aura.addColorStop(0, 'rgba(255,120,40,0.28)');
    aura.addColorStop(0.6, 'rgba(160,50,0,0.12)');
    aura.addColorStop(1, 'rgba(80,20,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    glow(ctx, '#ff7a2b', 20);
    const grad = ctx.createLinearGradient(0, 0, 0, 150);
    grad.addColorStop(0, '#6b2d0a');
    grad.addColorStop(0.45, '#2b0f03');
    grad.addColorStop(1, '#0a0300');
    hull(
      ctx,
      [
        [cx - 146, 44],
        [cx - 112, 14],
        [cx - 52, 6],
        [cx - 26, 34],
        [cx + 26, 34],
        [cx + 52, 6],
        [cx + 112, 14],
        [cx + 146, 44],
        [cx + 96, 64],
        [cx + 84, 104],
        [cx + 30, 112],
        [cx, 96],
        [cx - 30, 112],
        [cx - 84, 104],
        [cx - 96, 64]
      ],
      grad,
      '#ff9a5c',
      2.5
    );
    noGlow(ctx);
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ffd93d';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 108, 34);
    ctx.lineTo(cx - 70, 54);
    ctx.moveTo(cx + 108, 34);
    ctx.lineTo(cx + 70, 54);
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (const [dx, scale] of [
      [-96, 1],
      [0, 1.18],
      [96, 1]
    ] as Array<[number, number]>) {
      const hx = cx + dx;
      const headY = 108;
      const head = ctx.createLinearGradient(hx, 60, hx, 150);
      head.addColorStop(0, '#ffd9a1');
      head.addColorStop(0.4, '#ff8a1f');
      head.addColorStop(1, '#5c1d00');
      ctx.fillStyle = head;
      ctx.strokeStyle = '#ffc46b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx - 20 * scale, 88);
      ctx.quadraticCurveTo(hx - 26 * scale, 130, hx, 148);
      ctx.quadraticCurveTo(hx + 26 * scale, 130, hx + 20 * scale, 88);
      ctx.quadraticCurveTo(hx + 12 * scale, 74, hx, 76);
      ctx.quadraticCurveTo(hx - 12 * scale, 74, hx - 20 * scale, 88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      glow(ctx, '#ff2b5e', 10);
      ctx.fillStyle = '#ffe3a1';
      ctx.beginPath();
      ctx.ellipse(hx, headY, 6 * scale, 4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2b5e';
      ctx.beginPath();
      ctx.arc(hx, headY, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();
      noGlow(ctx);
      ctx.strokeStyle = '#ffb38a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx - 10 * scale, 124);
      ctx.lineTo(hx + 10 * scale, 124);
      ctx.stroke();
    }

    for (const dir of [-1, 1]) {
      const bx = cx + dir * 126;
      ctx.fillStyle = '#140600';
      ctx.fillRect(bx - 8, 96, 16, 42);
      ctx.strokeStyle = '#ff9a5c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 8, 96, 16, 42);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(bx - 4, 130, 8, 8);
    }

    glow(ctx, '#ffd93d', 22);
    const core = ctx.createRadialGradient(cx, 52, 2, cx, 52, 26);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.3, '#ffe3a1');
    core.addColorStop(0.6, '#ff8a1f');
    core.addColorStop(1, 'rgba(120,40,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, 52, 26, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- boss: warden --- */
  canvasTexture(scene, 'boss-warden', 280, 270, (ctx, w, h) => {
    const c = w / 2;
    const cy = h / 2 - 6;
    const aura = ctx.createRadialGradient(c, cy, 10, c, cy, 140);
    aura.addColorStop(0, 'rgba(43,214,176,0.26)');
    aura.addColorStop(0.6, 'rgba(0,120,100,0.12)');
    aura.addColorStop(1, 'rgba(0,60,50,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    glow(ctx, '#2bd6b0', 18);
    ctx.strokeStyle = '#2bd6b0';
    ctx.lineWidth = 3;
    for (const r of [94, 118]) {
      ctx.beginPath();
      ctx.arc(c, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    noGlow(ctx);
    ctx.strokeStyle = 'rgba(43,214,176,0.4)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 94, cy + Math.sin(a) * 94);
      ctx.lineTo(c + Math.cos(a) * 118, cy + Math.sin(a) * 118);
      ctx.stroke();
    }

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = c + Math.cos(a) * 104;
      const py = cy + Math.sin(a) * 104;
      const guard = ctx.createLinearGradient(px - 18, py - 18, px + 18, py + 18);
      guard.addColorStop(0, '#d9fff6');
      guard.addColorStop(0.45, '#2bd6b0');
      guard.addColorStop(1, '#003d30');
      ctx.fillStyle = guard;
      ctx.strokeStyle = '#a6ffea';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px, py - 22);
      ctx.lineTo(px + 18, py);
      ctx.lineTo(px, py + 22);
      ctx.lineTo(px - 18, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      glow(ctx, '#a6ffea', 8);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fill();
      noGlow(ctx);
    }

    const body = ctx.createRadialGradient(c, cy, 8, c, cy, 74);
    body.addColorStop(0, '#0a3b30');
    body.addColorStop(0.7, '#04201a');
    body.addColorStop(1, '#010c09');
    ctx.fillStyle = body;
    ctx.strokeStyle = '#2bd6b0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(c, cy, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    glow(ctx, '#7dffe0', 20);
    const eye = ctx.createRadialGradient(c, cy, 0, c, cy, 30);
    eye.addColorStop(0, '#ffffff');
    eye.addColorStop(0.25, '#bffff0');
    eye.addColorStop(0.6, '#2bd6b0');
    eye.addColorStop(1, 'rgba(0,120,100,0)');
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(c, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#d9fff6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c, cy, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#031a15';
    ctx.beginPath();
    ctx.ellipse(c, cy, 8, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7dffe0';
    ctx.beginPath();
    ctx.arc(c, cy - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- boss: nexus --- */
  canvasTexture(scene, 'boss-nexus', 280, 260, (ctx, w, h) => {
    const c = w / 2;
    const cy = h / 2;
    const aura = ctx.createRadialGradient(c, cy, 8, c, cy, 140);
    aura.addColorStop(0, 'rgba(255,69,224,0.3)');
    aura.addColorStop(0.55, 'rgba(140,0,160,0.13)');
    aura.addColorStop(1, 'rgba(60,0,80,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    glow(ctx, '#ff45e0', 20);
    ctx.strokeStyle = '#ff45e0';
    ctx.lineWidth = 2;
    for (const r of [64, 92, 118]) {
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(c, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    noGlow(ctx);

    const shards: Array<[number, number, number]> = [
      [0, -96, 30],
      [92, 22, 24],
      [-92, 22, 24],
      [46, 84, 18],
      [-46, 84, 18]
    ];
    for (const [dx, dy, r] of shards) {
      const x = c + dx;
      const y = cy + dy;
      const shard = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      shard.addColorStop(0, '#ffffff');
      shard.addColorStop(0.35, '#ff9bf0');
      shard.addColorStop(0.7, '#a300c4');
      shard.addColorStop(1, '#2b003d');
      ctx.fillStyle = shard;
      ctx.strokeStyle = '#ffd6fa';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.66, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.66, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const web = ctx.createLinearGradient(c - 110, cy - 110, c + 110, cy + 110);
    web.addColorStop(0, 'rgba(255,69,224,0.05)');
    web.addColorStop(0.5, 'rgba(255,155,240,0.22)');
    web.addColorStop(1, 'rgba(255,69,224,0.05)');
    ctx.fillStyle = web;
    ctx.beginPath();
    ctx.moveTo(c, cy - 118);
    ctx.lineTo(c + 118, cy);
    ctx.lineTo(c, cy + 118);
    ctx.lineTo(c - 118, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,250,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    glow(ctx, '#ffffff', 26);
    const core = ctx.createRadialGradient(c, cy, 0, c, cy, 46);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.2, '#ffd6fa');
    core.addColorStop(0.5, '#ff45e0');
    core.addColorStop(1, 'rgba(120,0,110,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(c, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(c, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd6fa';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      ctx.lineTo(c + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.stroke();
    }
  });

  /* --- boss: overlord --- */
  canvasTexture(scene, 'boss-overlord', 320, 190, (ctx, w, h) => {
    const cx = w / 2;
    const cy = 78;
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150);
    aura.addColorStop(0, 'rgba(255,217,61,0.3)');
    aura.addColorStop(0.6, 'rgba(180,80,0,0.12)');
    aura.addColorStop(1, 'rgba(80,40,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    glow(ctx, '#ffd93d', 20);
    const grad = ctx.createLinearGradient(0, 0, 0, 150);
    grad.addColorStop(0, '#5c3d05');
    grad.addColorStop(0.4, '#2b1a00');
    grad.addColorStop(1, '#0a0600');
    hull(
      ctx,
      [
        [cx - 150, 46],
        [cx - 118, 12],
        [cx - 58, 4],
        [cx - 30, 30],
        [cx + 30, 30],
        [cx + 58, 4],
        [cx + 118, 12],
        [cx + 150, 46],
        [cx + 100, 68],
        [cx + 86, 110],
        [cx + 34, 118],
        [cx, 102],
        [cx - 34, 118],
        [cx - 86, 110],
        [cx - 100, 68]
      ],
      grad,
      '#ffe98a',
      2.5
    );
    noGlow(ctx);
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = '#ffd93d';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ffd93d';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 114, 32);
      ctx.lineTo(cx + dir * 76, 54);
      ctx.lineTo(cx + dir * 56, 54);
      ctx.stroke();
      ctx.shadowBlur = 0;
      const bx = cx + dir * 112;
      ctx.fillStyle = '#140c00';
      ctx.fillRect(bx - 10, 94, 20, 46);
      ctx.strokeStyle = '#ffc46b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 10, 94, 20, 46);
      ctx.fillStyle = '#ff2b5e';
      ctx.fillRect(bx - 5, 128, 10, 10);
    }
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#1a1000';
      ctx.fillRect(cx + i * 34 - 7, 108, 14, 34);
      ctx.strokeStyle = '#ffd93d';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(cx + i * 34 - 7, 108, 14, 34);
    }
    glow(ctx, '#ff8a3d', 24);
    const core = ctx.createRadialGradient(cx, 54, 2, cx, 54, 34);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.2, '#fff3b8');
    core.addColorStop(0.55, '#ffb300');
    core.addColorStop(1, 'rgba(150,40,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, 54, 34, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#fff3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, 54, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff2b5e';
    ctx.beginPath();
    ctx.arc(cx, 54, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- boss: dreadnought --- */
  canvasTexture(scene, 'boss-dreadnought', 320, 190, (ctx, w, h) => {
    const cx = w / 2;
    const cy = 88;
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150);
    aura.addColorStop(0, 'rgba(210,60,255,0.28)');
    aura.addColorStop(0.6, 'rgba(120,0,200,0.12)');
    aura.addColorStop(1, 'rgba(60,0,120,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    glow(ctx, '#b83cff', 20);
    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#4a1a78');
    grad.addColorStop(0.4, '#1e0a38');
    grad.addColorStop(1, '#07030f');
    hull(
      ctx,
      [
        [cx - 148, 38],
        [cx - 116, 8],
        [cx - 62, 0],
        [cx - 34, 30],
        [cx + 34, 30],
        [cx + 62, 0],
        [cx + 116, 8],
        [cx + 148, 38],
        [cx + 104, 62],
        [cx + 92, 108],
        [cx + 38, 120],
        [cx + 22, 98],
        [cx - 22, 98],
        [cx - 38, 120],
        [cx - 92, 108],
        [cx - 104, 62]
      ],
      grad,
      '#c65cff',
      2.5
    );

    noGlow(ctx);
    // wing accents
    ctx.strokeStyle = '#34e8ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#34e8ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 118, 30);
    ctx.lineTo(cx - 92, 54);
    ctx.lineTo(cx - 74, 54);
    ctx.moveTo(cx + 118, 30);
    ctx.lineTo(cx + 92, 54);
    ctx.lineTo(cx + 74, 54);
    ctx.stroke();

    ctx.strokeStyle = '#ff4fd8';
    ctx.shadowColor = '#ff4fd8';
    ctx.beginPath();
    ctx.moveTo(cx - 120, 44);
    ctx.lineTo(cx - 98, 98);
    ctx.lineTo(cx - 48, 110);
    ctx.moveTo(cx + 120, 44);
    ctx.lineTo(cx + 98, 98);
    ctx.lineTo(cx + 48, 110);
    ctx.stroke();

    // armor plates
    noGlow(ctx);
    ctx.fillStyle = '#2b0f4b';
    ctx.strokeStyle = '#8a3bd0';
    ctx.lineWidth = 1.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 78, 52, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4f1d85';
      ctx.beginPath();
      ctx.arc(cx + dir * 78, 52, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b0f4b';
    }

    // twin cannons
    for (const dir of [-1, 1]) {
      const bx = cx + dir * 100;
      ctx.fillStyle = '#14091f';
      ctx.fillRect(bx - 9, 98, 18, 38);
      ctx.strokeStyle = '#a44cff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 9, 98, 18, 38);
      ctx.fillStyle = '#ff4fd8';
      ctx.fillRect(bx - 5, 126, 10, 10);
    }

    // core
    glow(ctx, '#ff45e0', 26);
    const core = ctx.createRadialGradient(cx, 58, 2, cx, 58, 30);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.2, '#ffb3f3');
    core.addColorStop(0.5, '#ff2bd6');
    core.addColorStop(1, 'rgba(120,0,110,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, 58, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffe3fb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, 58, 15, 0, Math.PI * 2);
    ctx.stroke();
  });

  /* --- bullets --- */
  canvasTexture(scene, 'bullet-player', 14, 34, (ctx, w, h) => {
    const cx = w / 2;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(180,255,255,0)');
    grad.addColorStop(0.25, '#bfffff');
    grad.addColorStop(0.65, '#22d9ff');
    grad.addColorStop(1, 'rgba(20,120,255,0)');
    glow(ctx, '#39eaff', 10);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, h / 2, 4.5, h / 2 - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, h / 2 - 2, 1.7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy', 18, 18, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, 9);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, '#ffb8f0');
    g.addColorStop(0.55, '#ff2bd6');
    g.addColorStop(1, 'rgba(255,43,214,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-orange', 15, 15, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, 7.5);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#ffe3a1');
    g.addColorStop(0.6, '#ff9b1f');
    g.addColorStop(1, 'rgba(255,110,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-red', 16, 16, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#ffb3c0');
    g.addColorStop(0.6, '#ff2b5e');
    g.addColorStop(1, 'rgba(255,20,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-teal', 16, 16, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#4dffe0', 7);
    ctx.fillStyle = '#bffff0';
    ctx.beginPath();
    ctx.moveTo(c, 1);
    ctx.lineTo(c + 7, c);
    ctx.lineTo(c, w - 1);
    ctx.lineTo(c - 7, c);
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c, c, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-green', 16, 16, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#7dffb0', 7);
    ctx.strokeStyle = '#c9ffd9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(c, c, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#7dffb0';
    ctx.beginPath();
    ctx.arc(c, c, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-yellow', 14, 14, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, 7);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#fff3b8');
    g.addColorStop(0.65, '#ffd93d');
    g.addColorStop(1, 'rgba(255,180,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-needle', 8, 28, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,220,220,0)');
    g.addColorStop(0.3, '#ffd0d8');
    g.addColorStop(0.6, '#ff3d5c');
    g.addColorStop(1, 'rgba(255,20,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(c, 1);
    ctx.lineTo(w - 1.5, h * 0.5);
    ctx.lineTo(c, h - 1);
    ctx.lineTo(1.5, h * 0.5);
    ctx.closePath();
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-enemy-bomb', 18, 18, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#ff6a3d', 8);
    ctx.fillStyle = '#2b0a00';
    ctx.strokeStyle = '#ff9a5c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c, c, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(c, c - 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c, c - 3);
    ctx.lineTo(c + 4, c - 8);
    ctx.stroke();
  });

  /* --- player weapon bullets --- */
  canvasTexture(scene, 'bullet-player-lance', 12, 52, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(190,255,255,0)');
    g.addColorStop(0.2, '#ffffff');
    g.addColorStop(0.55, '#8ff6ff');
    g.addColorStop(1, 'rgba(40,180,255,0)');
    glow(ctx, '#9ff6ff', 12);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c, h / 2, 4, h / 2 - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(c - 1.2, 8, 2.4, h - 16);
  });

  canvasTexture(scene, 'bullet-pellet', 14, 14, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, 7);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#d9ffb8');
    g.addColorStop(0.7, '#7dffb0');
    g.addColorStop(1, 'rgba(40,200,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-needle', 8, 30, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(230,255,255,0)');
    g.addColorStop(0.3, '#ffffff');
    g.addColorStop(0.7, '#9ff6ff');
    g.addColorStop(1, 'rgba(40,180,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(c, 1);
    ctx.lineTo(w - 1, h * 0.5);
    ctx.lineTo(c, h - 1);
    ctx.lineTo(1, h * 0.5);
    ctx.closePath();
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-missile', 14, 30, (ctx, w, h) => {
    const c = w / 2;
    glow(ctx, '#ffa53d', 10);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#ffe3a1');
    g.addColorStop(0.75, '#ff9a1f');
    g.addColorStop(1, 'rgba(255,90,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(c, 2);
    ctx.quadraticCurveTo(w - 2, 12, c, h);
    ctx.quadraticCurveTo(2, 12, c, 2);
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#ff5c3d';
    ctx.beginPath();
    ctx.moveTo(2, 20);
    ctx.lineTo(6, 15);
    ctx.lineTo(6, 24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w - 2, 20);
    ctx.lineTo(w - 6, 15);
    ctx.lineTo(w - 6, 24);
    ctx.closePath();
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-torpedo', 22, 46, (ctx, w, h) => {
    const c = w / 2;
    glow(ctx, '#ff6a3d', 14);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, '#ffd0a3');
    g.addColorStop(0.65, '#ff6a3d');
    g.addColorStop(1, 'rgba(180,20,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c, h / 2 - 2, 8, h / 2 - 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2b5e';
    ctx.beginPath();
    ctx.moveTo(2, 30);
    ctx.lineTo(8, 22);
    ctx.lineTo(8, 37);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w - 2, 30);
    ctx.lineTo(w - 8, 22);
    ctx.lineTo(w - 8, 37);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(c, 12, 3, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'bullet-beam', 12, 44, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,214,250,0)');
    g.addColorStop(0.2, '#ffffff');
    g.addColorStop(0.5, '#ff6ade');
    g.addColorStop(0.8, '#ff2bd6');
    g.addColorStop(1, 'rgba(160,0,140,0)');
    glow(ctx, '#ff4fd8', 12);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c, h / 2, 4.5, h / 2 - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(c - 1, 6, 2, h - 12);
  });

  canvasTexture(scene, 'bullet-rail', 18, 70, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.2, '#ffffff');
    g.addColorStop(0.55, '#bff8ff');
    g.addColorStop(0.85, '#ff4fd8');
    g.addColorStop(1, 'rgba(160,0,140,0)');
    glow(ctx, '#ffffff', 16);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c, h / 2, 6.5, h / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(c - 2, 8, 4, h - 16);
    noGlow(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c - 7, h / 2);
    ctx.lineTo(c + 7, h / 2);
    ctx.stroke();
  });

  canvasTexture(scene, 'bullet-drone', 8, 18, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(220,255,190,0)');
    g.addColorStop(0.3, '#ffffff');
    g.addColorStop(0.7, '#9dff5c');
    g.addColorStop(1, 'rgba(60,180,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c, h / 2, 2.6, h / 2 - 1, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- drone companion --- */
  canvasTexture(scene, 'drone', 30, 30, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#9dff5c', 10);
    const g = ctx.createRadialGradient(c, c, 2, c, c, 12);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#d6ff8a');
    g.addColorStop(1, '#2b6b00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 8, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#d6ff8a';
    ctx.lineWidth = 2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(c + dir * 7, c - 6);
      ctx.lineTo(c + dir * 13, c - 10);
      ctx.moveTo(c + dir * 7, c + 6);
      ctx.lineTo(c + dir * 13, c + 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#1a3300';
    ctx.beginPath();
    ctx.arc(c, c, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d6ff8a';
    ctx.beginPath();
    ctx.arc(c, c, 1.4, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- weapon icons --- */
  canvasTexture(scene, 'icon-pulse', 48, 48, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#39f5ff', 10);
    ctx.strokeStyle = '#9ff6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c, 8);
    ctx.lineTo(c, 26);
    ctx.moveTo(c - 9, 20);
    ctx.lineTo(c, 8);
    ctx.lineTo(c + 9, 20);
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#39f5ff';
    ctx.fillRect(c - 1.5, 30, 3, 10);
  });

  canvasTexture(scene, 'icon-spread', 48, 48, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#7dffb0', 10);
    ctx.strokeStyle = '#c9ffd9';
    ctx.lineWidth = 2.6;
    for (const a of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(c, 40);
      ctx.lineTo(c + Math.sin(a) * 20, 40 - Math.cos(a) * 26);
      ctx.stroke();
    }
    noGlow(ctx);
    ctx.fillStyle = '#7dffb0';
    ctx.beginPath();
    ctx.arc(c, 40, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'icon-homing', 48, 48, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#ffa53d', 10);
    ctx.strokeStyle = '#ffc46b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(c, c + 4, 13, Math.PI * 1.15, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#ffe3a1';
    ctx.beginPath();
    ctx.moveTo(c - 2, 10);
    ctx.lineTo(c + 10, 14);
    ctx.lineTo(c + 1, 20);
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#ff6a3d';
    ctx.beginPath();
    ctx.arc(c + 12, c + 16, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });

  canvasTexture(scene, 'icon-beam', 48, 48, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#ff4fd8', 12);
    const g = ctx.createLinearGradient(0, 8, 0, 40);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#ff9bf0');
    g.addColorStop(1, '#a300c4');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c, 24, 4, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#ffd6fa';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(c - 12, 24);
    ctx.lineTo(c - 5, 24);
    ctx.moveTo(c + 5, 24);
    ctx.lineTo(c + 12, 24);
    ctx.stroke();
  });

  canvasTexture(scene, 'icon-orbit', 48, 48, (ctx, w) => {
    const c = w / 2;
    glow(ctx, '#9dff5c', 10);
    ctx.strokeStyle = '#d6ff8a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(c, c, 17, 9, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(c, c, 9, 17, 0.5, 0, Math.PI * 2);
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c, c, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9dff5c';
    ctx.beginPath();
    ctx.arc(c + 15, c - 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c - 15, c + 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  /* --- fx --- */
  canvasTexture(scene, 'spark', 10, 10, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, 'rgba(255,250,220,0.9)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

  canvasTexture(scene, 'flare', 128, 128, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.15, 'rgba(255,255,255,0.6)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

  canvasTexture(scene, 'ring', 256, 256, (ctx, w) => {
    const c = w / 2;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(c, c, 106, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(c, c, 90, 0, Math.PI * 2);
    ctx.stroke();
  });

  canvasTexture(scene, 'flame', 28, 50, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.3, 'rgba(120,245,255,0.9)');
    g.addColorStop(0.65, 'rgba(50,130,255,0.5)');
    g.addColorStop(1, 'rgba(50,130,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(c, 0);
    ctx.quadraticCurveTo(w, h * 0.35, c, h);
    ctx.quadraticCurveTo(0, h * 0.35, c, 0);
    ctx.fill();
  });

  canvasTexture(scene, 'shield-ring', 150, 150, (ctx, w) => {
    const c = w / 2;
    ctx.strokeStyle = 'rgba(120,250,255,0.95)';
    ctx.shadowColor = '#48f4ff';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(c, c, 61, a, a + 0.5);
      ctx.stroke();
    }
  });

  /* --- pickups --- */
  const pickup = (key: string, letter: string, color: string, dark: string) => {
    canvasTexture(scene, key, 46, 46, (ctx, w) => {
      const c = w / 2;
      glow(ctx, color, 14);
      ctx.fillStyle = dark;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(5, 5, w - 10, w - 10, 9);
      ctx.fill();
      ctx.stroke();
      noGlow(ctx);
      ctx.fillStyle = color;
      ctx.font = '800 23px "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, c, c + 1);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(9, 9, w - 18, 5, 3);
      ctx.fill();
    });
  };
  pickup('pickup-w', 'W', '#34e8ff', '#032733');
  pickup('pickup-s', 'S', '#5affa8', '#032719');
  pickup('pickup-b', 'B', '#ffd93d', '#2e2403');

  /* --- background --- */
  starLayer(scene, 'stars-far', 34, 0.5, 0.9, 0.45, false);
  starLayer(scene, 'stars-mid', 20, 0.8, 1.4, 0.62, false);
  starLayer(scene, 'stars-near', 9, 1.1, 2.0, 0.8, true);

  canvasTexture(scene, 'nebula', 512, 512, (ctx) => {
    const blobs: Array<[number, number, number, string, number]> = [
      [110, 120, 180, '120,30,220', 0.2],
      [380, 300, 210, '20,90,220', 0.16],
      [250, 420, 150, '180,20,160', 0.12],
      [430, 70, 120, '0,150,190', 0.14],
      [60, 380, 140, '90,15,160', 0.12]
    ];
    for (const [x, y, r, col, a] of blobs) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.55, `rgba(${col},${a * 0.45})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }
  });

  canvasTexture(scene, 'cloud', 300, 170, (ctx) => {
    const puffs: Array<[number, number, number, number]> = [
      [90, 90, 70, 0.12],
      [160, 75, 90, 0.1],
      [230, 95, 65, 0.1],
      [130, 110, 110, 0.07],
      [210, 115, 80, 0.06]
    ];
    for (const [x, y, r, a] of puffs) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(120,180,255,${a})`);
      g.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 300, 170);
    }
  });
}
