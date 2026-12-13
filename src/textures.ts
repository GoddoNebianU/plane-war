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

  /* --- boss --- */
  canvasTexture(scene, 'boss', 320, 190, (ctx, w, h) => {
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
