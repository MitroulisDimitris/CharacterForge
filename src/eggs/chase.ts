// The chase (docs/easter-eggs.md): endless yellow corridors, one flat picture running after you, a green door somewhere.
// Drawn pixel by pixel on a small canvas, with the picture quality of a bad video for the first half second.
export interface Chase {
  /** go / side / turn: -1…1, look: radians since the last step, jump: 1 = now. */
  input: { go: number; side: number; turn: number; look: number; jump: number };
  stop: () => void;
  /** For scripts/qa-eggs.mjs. */
  debug: { me: { x: number; y: number; a: number }; him: { x: number; y: number }; N: number; door: number; doorCell: number; readonly state: string };
}
interface Options {
  canvas: HTMLCanvasElement;
  W: number;
  H: number;
  /** What the bad video starts from. */
  page: CanvasImageSource;
  face: HTMLImageElement;
  volume: (v: number) => void;
  ended: (how: "caught" | "out") => void;
}
/** Steps a second (you, him), how much of his speed is left in a turn, and how fast he can turn (radians a second). Tuned with the user. */
const ME = 7, HIM = 8, SLOW = 0.2, TURN = 1.6;

export function startChase({ canvas, W, H, page, face, volume, ended }: Options): Chase {
  const ctx = canvas.getContext("2d")!;
  canvas.width = W;
  canvas.height = H;
  const R = 19, N = R * 3 + 1, B = 16, FPS = 40;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  // ---- the corridors: two steps wide so you can get past him, some rooms with a pillar, narrow gaps here and there.
  // Made of R x R blocks of 2 x 2 open cells with a wall between them.
  const map = new Uint8Array(N * N).fill(1);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x % 3 && y % 3) map[y * N + x] = 0;
  const joined = new Set<string>(), ways = new Uint8Array(R * R);
  const join = (x: number, y: number, a: number, b: number, narrow: boolean) => {
    const X = x + a, Y = y + b, key = [y * R + x, Y * R + X].sort((p, q) => p - q).join();
    if (X < 0 || Y < 0 || X >= R || Y >= R || joined.has(key)) return;
    joined.add(key); ways[y * R + x]++; ways[Y * R + X]++;
    const only = narrow ? (Math.random() * 2) | 0 : -1;
    for (let k = 0; k < 2; k++) if (only < 0 || only === k) map[a ? (y * 3 + 1 + k) * N + (a > 0 ? X : x) * 3 : (b > 0 ? Y : y) * 3 * N + x * 3 + 1 + k] = 0;
  };
  const stack = [[0, 0]], seen = new Set([0]);
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const free = DIRS.filter(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < R && y + b < R && !seen.has((y + b) * R + x + a));
    if (!free.length) { stack.pop(); continue; }
    const [a, b] = free[(Math.random() * free.length) | 0];
    join(x, y, a, b, false);
    seen.add((y + b) * R + x + a);
    stack.push([x + a, y + b]);
  }
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) for (const [a, b] of DIRS) if (ways[y * R + x] < 2 || Math.random() < 0.07) join(x, y, a, b, Math.random() < 0.3);
  for (let k = 0; k < 28; k++) { // rooms
    const x = (Math.random() * (R - 1)) | 0, y = (Math.random() * (R - 1)) | 0;
    for (let j = 1; j < 6; j++) for (let i = 1; i < 6; i++) map[(y * 3 + j) * N + x * 3 + i] = i === 3 && j === 3 ? 1 : 0;
  }
  const field = (sx: number, sy: number) => {
    const d = new Int16Array(N * N).fill(-1), q = [sy * N + sx];
    d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) for (const o of [1, -1, N, -N]) if (!map[q[i] + o] && d[q[i] + o] < 0) { d[q[i] + o] = d[q[i]] + 1; q.push(q[i] + o); }
    return d;
  };
  const cells = [...map.keys()].filter((i) => !map[i]);
  // you start face to face with him, 4 to 6 steps away, and he is never between you and the door
  let start = 0, from = 0, face0 = 0, door = 0, doorCell = 0, far = new Int16Array(), toDoor = far;
  const mix = <T,>(l: T[]) => l.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  search: for (const need of [2, 0, -99]) for (const i of mix(cells)) for (const [a, b] of mix(DIRS)) {
    const o = a + b * N;
    let run = 0;
    while (run < 8 && !map[i + o * (run + 1)]) run++;
    if (run < 6) continue;
    // and there is a free lane beside him all the way, so the first sidestep can work
    const lane = Math.abs(o) === 1 ? N : 1;
    if (![lane, -lane].some((l) => { for (let k = 0; k <= run; k++) if (map[i + o * k + l]) return false; return true; })) continue;
    far = field(i % N, (i / N) | 0);
    const most = Math.max(...far);
    for (const c of mix(cells.filter((c) => far[c] >= Math.min(55, most - 3))).slice(0, 12)) {
      const w = [1, -1, N, -N].find((w) => { const s = Math.abs(w) === 1 ? N : 1; return map[c + w] === 1 && map[c + w + s] === 1 && map[c + w - s] === 1; });
      if (!w) continue;
      toDoor = field(c % N, (c / N) | 0);
      if (toDoor[i + o * run] < toDoor[i] + need) continue;
      [start, from, face0, doorCell, door] = [i, i + o * run, Math.atan2(b, a), c, c + w];
      break search;
    }
  }
  map[door] = 2;
  const me = { x: (start % N) + 0.5, y: ((start / N) | 0) + 0.5, a: face0, z: 0, up: 0 };
  const him = { x: (from % N) + 0.5, y: ((from / N) | 0) + 0.5, mood: 1, until: 3, a: face0 + Math.PI };

  // ---- pictures
  const S = 128, tex = () => new Uint8Array(S * S * 3), exit = tex(), floor = tex(), roof = tex(), lampOn = tex(), lampOff = tex();
  const walls = [tex(), tex(), tex(), tex()]; // plain, damp, panelled, paper torn off
  const put = (t: Uint8Array, x: number, y: number, r: number, g: number, b: number) => { const i = (y * S + x) * 3, c = (v: number) => Math.max(0, Math.min(255, v)); t[i] = c(r); t[i + 1] = c(g); t[i + 2] = c(b); };
  const drip = Array.from({ length: S }, (_, x) => 30 + 26 * Math.sin(x * 0.11) + 14 * Math.sin(x * 0.37 + 1));
  const tear = Array.from({ length: S }, (_, x) => 46 + 14 * Math.sin(x * 0.09 + 2) + 5 * Math.sin(x * 0.8));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = Math.random() * 8 - 4;
    // the wallpaper: soft wide stripes with a column of little arrows in every other one
    const band = x % 32 < 16, ax = Math.abs((x % 32) - 24), arrow = !band && ax < 6 && (y + ax) % 16 < 3;
    const paper = [222 + n - (band ? 12 : 0) - (arrow ? 26 : 0), 198 + n - (band ? 12 : 0) - (arrow ? 28 : 0), 104 + n - (band ? 10 : 0) - (arrow ? 24 : 0)];
    const skirt = y >= 117, edge = y === 117 || y < 2;
    walls.forEach((t, k) => {
      let [r, g, b] = paper;
      if (k === 1) { const d = drip[x] - y, e = d > 0 ? 34 : d > -4 ? 62 : 0; r -= e; g -= e * 1.15; b -= e * 0.9; }
      if (k === 2 && y > 72) { const line = x % 32 < 2; r = 172 + n - (line ? 45 : 0); g = 138 + n - (line ? 45 : 0); b = 66 + n - (line ? 30 : 0); }
      if (k === 2 && y > 68 && y <= 74) { r = 236; g = 220; b = 150; }
      if (k === 3 && y > tear[x] && x > 14 && x < 112) { const e = y < tear[x] + 3 ? 50 : 0; r = 196 + n * 2 - e; g = 188 + n * 2 - e; b = 160 + n * 2 - e; }
      if (skirt) { r = 236 + n; g = 222 + n; b = 160 + n; }
      if (edge) { r = 120; g = 98; b = 44; }
      put(t, x, y, r, g, b);
    });
    const c = Math.random() * 22 - 11 + 5 * Math.sin(x * 0.2) * Math.sin(y * 0.15);
    put(floor, x, y, 168 + c, 142 + c, 82 + c);
    const line = x % 64 < 2 || y % 64 < 2, dot = Math.random() < 0.06 ? -22 : 0;
    const r0 = line ? 148 : 222 + n + dot, g0 = line ? 138 : 212 + n + dot, b0 = line ? 100 : 162 + n + dot;
    put(roof, x, y, r0, g0, b0);
    const lamp = x > 10 && x < 118 && y > 36 && y < 92, rim = lamp && (x < 14 || x > 114 || y < 40 || y > 88), bar = y === 64;
    lamp ? put(lampOn, x, y, rim ? 170 : 255, rim ? 165 : 255, rim ? 140 : bar ? 215 : 238) : put(lampOn, x, y, r0, g0, b0);
    lamp ? put(lampOff, x, y, rim ? 120 : 132, rim ? 115 : 126, rim ? 90 : 100) : put(lampOff, x, y, r0, g0, b0);
    const inDoor = x > 24 && x < 104 && y > 28, frame = x > 18 && x < 110 && y > 23, knob = x > 90 && x < 98 && y > 72 && y < 80, sign = y > 4 && y < 20 && x > 36 && x < 92;
    knob ? put(exit, x, y, 240, 210, 70) : sign ? put(exit, x, y, 40, 255, 90) : inDoor ? put(exit, x, y, 50 + n, 160 + n, 78 + n) : frame ? put(exit, x, y, 235, 235, 220) : put(exit, x, y, paper[0], paper[1], paper[2]);
  }
  // every block has its own wall and its own light, so places look different from each other
  const kind = Array.from({ length: R * R }, () => { const r = Math.random(); return r < 0.46 ? 0 : r < 0.64 ? 1 : r < 0.84 ? 2 : 3; });
  const bright = Array.from({ length: R * R }, () => { const r = Math.random(); return r < 0.2 ? 0.42 : r < 0.4 ? 0.72 : 1; });
  const block = (x: number, y: number) => Math.min(R - 1, Math.max(0, ((y - 1) / 3) | 0)) * R + Math.min(R - 1, Math.max(0, ((x - 1) / 3) | 0));
  // the light on the floor: brightest under a lamp, darker along the walls, blurred so nothing has a hard edge
  const Q = 8, M = N * Q;
  let light = new Float32Array(M * M);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const cx = (x / Q) | 0, cy = (y / Q) | 0; light[y * M + x] = map[cy * N + cx] ? 0.3 : bright[block(cx, cy)]; }
  for (let pass = 0; pass < 2; pass++) for (const o of [1, M]) {
    const l = new Float32Array(M * M);
    for (let i = 4 * M; i < M * M - 4 * M; i++) { let v = 0; for (let k = -4; k <= 4; k++) v += light[i + k * o]; l[i] = v / 9; }
    light = l;
  }
  const FS = 128, fc = document.createElement("canvas");
  fc.width = fc.height = FS;
  const fx = fc.getContext("2d", { willReadFrequently: true })!;
  fx.drawImage(face, 0, 0, FS, FS);
  const pic = fx.getImageData(0, 0, FS, FS).data;

  // ---- the 3D view
  const view = new Uint8ClampedArray(W * H * 3), old = new Uint8ClampedArray(W * H * 3), depth = new Float32Array(W);
  const plane = W > H ? 0.72 : 0.52, focal = W / (2 * plane), mid = H >> 1;
  const render = (alone = false) => {
    const eye = 0.5 + me.z; // how high you look from: 0 floor, 1 ceiling
    const dx = Math.cos(me.a), dy = Math.sin(me.a), px = -dy * plane, py = dx * plane;
    for (let y = 0; y < H; y++) {
      const off = y - mid + 0.5, down = off > 0, dist = ((down ? eye : 1 - eye) * focal) / Math.abs(off), fog = Math.max(0.2, 1 - dist / 20);
      if (dist > 30) { view.fill(20, y * W * 3, (y + 1) * W * 3); continue; }
      let fxp = me.x + dist * (dx - px), fyp = me.y + dist * (dy - py);
      const sx = (2 * dist * px) / W, sy = (2 * dist * py) / W;
      for (let x = 0, i = y * W * 3; x < W; x++, i += 3) {
        if (fxp > 0 && fyp > 0 && fxp < N && fyp < N) {
          const cx = fxp | 0, cy = fyp | 0, t = ((((fyp * S) & 127) * S) + ((fxp * S) & 127)) * 3;
          let img = floor, l = light[((fyp * Q) | 0) * M + ((fxp * Q) | 0)] * fog;
          if (!down) { img = roof; if (cx % 3 === 1 && cy % 3 === 1) { const on = bright[block(cx, cy)] > 0.5; img = on ? lampOn : lampOff; if (on && lampOn[t] > 250) l = Math.max(0.55, fog); } }
          view[i] = img[t] * l; view[i + 1] = img[t + 1] * l; view[i + 2] = img[t + 2] * l;
        }
        fxp += sx; fyp += sy;
      }
    }
    for (let x = 0; x < W; x++) {
      const c = (2 * x) / W - 1, rx = dx + px * c, ry = dy + py * c;
      let cx = me.x | 0, cy = me.y | 0, side = 0;
      const ax = Math.abs(1 / rx), ay = Math.abs(1 / ry), stx = rx < 0 ? -1 : 1, sty = ry < 0 ? -1 : 1;
      let tx = (rx < 0 ? me.x - cx : cx + 1 - me.x) * ax, ty = (ry < 0 ? me.y - cy : cy + 1 - me.y) * ay;
      do { if (tx < ty) { tx += ax; cx += stx; side = 0; } else { ty += ay; cy += sty; side = 1; } } while (!map[cy * N + cx]);
      const d = Math.max(0.05, side ? ty - ay : tx - ax);
      depth[x] = d;
      const hx = me.x + d * rx, hy = me.y + d * ry, isExit = map[cy * N + cx] === 2;
      // the open cell in front of this wall says which wallpaper and how much light
      const ox = side ? cx : cx - stx, oy = side ? cy - sty : cy, img = isExit ? exit : walls[kind[block(ox, oy)]];
      const hit = side ? hx : hy, u = ((hit - Math.floor(hit)) * S) | 0;
      const lx = side ? hx : hx - stx * 0.3, ly = side ? hy - sty * 0.3 : hy, li = light[((ly * Q) | 0) * M + ((lx * Q) | 0)] * 1.12;
      const h = focal / d, top = mid - h * (1 - eye), l = Math.max(isExit ? 0.75 : 0.06, Math.min(1, li) * Math.max(0.2, 1 - d / 20) * (side ? 0.74 : 1));
      for (let y = Math.max(0, Math.ceil(top)), end = Math.min(H, top + h); y < end; y++) {
        const t = (Math.min(S - 1, ((y - top) / h) * S) | 0) * S * 3 + u * 3, i = (y * W + x) * 3;
        view[i] = img[t] * l; view[i + 1] = img[t + 1] * l; view[i + 2] = img[t + 2] * l;
      }
    }
    // him: always flat, always facing you, never darker
    const ex = him.x - me.x, ey = him.y - me.y, z = ex * dx + ey * dy, s = -ex * dy + ey * dx;
    if (z > 0.12 && !alone) {
      const size = (focal / z) * 0.96, w = size * 1.1, x0 = W / 2 + (s / z) * focal - w / 2, y0 = mid + (focal / z) * eye - size;
      for (let x = Math.max(0, Math.ceil(x0)); x < Math.min(W, x0 + w); x++) {
        if (depth[x] < z) continue;
        const u = (((x - x0) / w) * FS) | 0;
        for (let y = Math.max(0, Math.ceil(y0)); y < Math.min(H, y0 + size); y++) {
          const t = ((((y - y0) / size) * FS) | 0) * FS * 4 + u * 4;
          if (pic[t + 3] < 128) continue;
          const i = (y * W + x) * 3;
          view[i] = pic[t]; view[i + 1] = pic[t + 1]; view[i + 2] = pic[t + 2];
        }
      }
    }
  };

  // ---- the bad video
  const out = ctx.createImageData(W, H), shown = out.data, prev = new Uint8ClampedArray(shown.length);
  ctx.drawImage(page, 0, 0, W, H);
  shown.set(ctx.getImageData(0, 0, W, H).data);
  const BW = Math.ceil(W / B), BH = Math.ceil(H / B), age = new Uint8Array(BW * BH), rough = new Uint8Array(BW * BH).fill(1);
  // q: 0 = the terrible start, 1 = the better picture later on
  const SA = (B / 2) ** 2;
  const encode = (turn: number, budget: number, q: number) => {
    prev.set(shown);
    const moved: [number, number, number][] = [];
    for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
      let sum = 0;
      for (let y = by * B; y < Math.min(H, by * B + B); y += 2) for (let x = bx * B; x < Math.min(W, bx * B + B); x += 2) { const i = (y * W + x) * 3; sum += Math.abs(view[i] - old[i]) + Math.abs(view[i + 1] - old[i + 1]); }
      const b = by * BW + bx;
      if (sum > SA * (15 - 13 * q)) moved.push([sum * (1 + age[b] * (0.35 + q)) * (0.6 + Math.random() * 0.8), b, sum]);
      else if (q > 0 && rough[b]) moved.push([Math.random(), b, 0]); // spare room: clean up what was left behind
    }
    moved.sort((p, q) => q[0] - p[0]);
    const n = BW * BH * budget;
    moved.forEach(([, b, sum], k) => {
      const x0 = (b % BW) * B, y0 = ((b / BW) | 0) * B, x1 = Math.min(W, x0 + B), y1 = Math.min(H, y0 + B);
      if (k >= n) { // no room for this block: drag along what was already there
        age[b] = Math.min(9, age[b] + 1);
        rough[b] = 1;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4, j = (y * W + Math.max(0, Math.min(W - 1, x + turn))) * 4; shown[i] = prev[j]; shown[i + 1] = prev[j + 1]; shown[i + 2] = prev[j + 2]; }
        return;
      }
      age[b] = 0;
      const step = !sum || q > 0.7 ? 1 : q > 0.35 ? 4 : sum > SA * 55 || k > n * 0.55 ? 8 : k > n * 0.2 ? 4 : 1;
      rough[b] = step > 1 || q < 1 ? 1 : 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4, j = ((y - (y % step)) * W + x - (x % step)) * 3; if (q === 1) { shown[i] = view[j]; shown[i + 1] = view[j + 1]; shown[i + 2] = view[j + 2]; } else { shown[i] = (view[j] & 0xf0) + 7; shown[i + 1] = (view[j + 1] & 0xf0) + 7; shown[i + 2] = (view[j + 2] & 0xe0) + 15; } }
    });
    old.set(view);
    ctx.putImageData(out, 0, 0);
  };
  const say = (t: string, y = H * 0.16) => { ctx.font = `bold ${Math.round(Math.min(W, H) * 0.085)}px Arial,sans-serif`; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#000"; ctx.fillStyle = "#fff"; ctx.strokeText(t, W / 2, y); ctx.fillText(t, W / 2, y); };

  // ---- playing
  const input = { go: 0, side: 0, turn: 0, look: 0, jump: 0 };
  const free = (x: number, y: number) => { for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) if (map[((y + b) | 0) * N + ((x + a) | 0)]) return false; return true; };
  let t = 0, state: "run" | "caught" | "out" = "run", dist = 9, timer = 0, stopped = false, way = far, wayCell = -1;
  // full speed at once. He is faster than you in a straight line; in a turn he drops to SLOW of his speed and can only turn so fast
  const step = (dt: number): typeof state => {
    t += dt;
    const turn = input.turn * 4.2 * dt + input.look;
    input.look = 0;
    me.a += turn;
    const len = Math.hypot(input.go, input.side) || 1, v = ME * dt * Math.min(1, len), f = input.go / len, s = input.side / len;
    const nx = me.x + (Math.cos(me.a) * f - Math.sin(me.a) * s) * v, ny = me.y + (Math.sin(me.a) * f + Math.cos(me.a) * s) * v;
    if (input.jump && me.z === 0) me.up = 2.5;
    if (me.up || me.z) { me.z += me.up * dt; me.up -= 9 * dt; if (me.z <= 0) me.z = me.up = 0; }
    if (free(nx, me.y)) me.x = nx;
    if (free(me.x, ny)) me.y = ny;
    // he takes the shortest way; now and then he stops to stare, or sprints
    if (t > him.until) { const r = Math.random(); him.mood = r < 0.16 ? 0 : r < 0.34 ? 1.15 : 1; him.until = t + (him.mood === 1 ? rnd(2, 5) : 0.9); }
    const mc = (me.y | 0) * N + (me.x | 0);
    if (mc !== wayCell) way = field(me.x | 0, me.y | 0), wayCell = mc;
    const hc = (him.y | 0) * N + (him.x | 0);
    const sees = (x: number, y: number) => { const d = Math.hypot(x - him.x, y - him.y); for (let k = 0.2; k < d; k += 0.2) if (!free(him.x + ((x - him.x) * k) / d, him.y + ((y - him.y) * k) / d)) return false; return true; };
    if (t > 1.2) {
      let gx = me.x, gy = me.y;
      if (!sees(gx, gy)) for (let c = hc, k = 0; k < 12 && way[c] > 0; k++) { // aim for the furthest step of the way that he can see
        c += [1, -1, N, -N].find((o) => way[c + o] >= 0 && way[c + o] < way[c]) ?? 0;
        const x = (c % N) + 0.5, y = ((c / N) | 0) + 0.5;
        if (k && !sees(x, y)) break;
        gx = x; gy = y;
      }
      const off = Math.atan2(gy - him.y, gx - him.x) - him.a, e = Math.atan2(Math.sin(off), Math.cos(off));
      him.a += Math.max(-TURN * dt, Math.min(TURN * dt, e));
      const v = HIM * him.mood * (Math.abs(e) > 0.12 ? SLOW : 1) * dt, vx = Math.cos(him.a) * v, vy = Math.sin(him.a) * v;
      if (free(him.x + vx, him.y)) him.x += vx;
      if (free(him.x, him.y + vy)) him.y += vy;
    }
    const near = Math.hypot(him.x - me.x, him.y - me.y);
    dist = Math.max(near, way[hc] * 0.8);
    volume(Math.max(0.12, Math.min(1, 1.25 - dist / 9)));
    if (near < 0.42) return "caught";
    if (mc === doorCell && Math.hypot((door % N) + 0.5 - me.x, ((door / N) | 0) + 0.5 - me.y) < 0.85) return "out";
    return "run";
  };
  let last = performance.now(), endAt = 0;
  // the first frame counts as already sent, without him: so on the old page only he shows up
  render(true);
  old.set(view);
  const frame = () => {
    if (stopped) return;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), a = me.a;
    last = now;
    if (state === "run") {
      for (let k = Math.ceil(dt / 0.02), d = dt / k; k > 0 && state === "run"; k--) state = step(d); // small steps, so nobody runs through anything
      render();
      // terrible for half a second, then only a trace of it when you turn fast
      const q = Math.max(0, Math.min(1, (t - 0.5) / 0.15));
      encode(Math.round((me.a - a) * focal), 0.2 + 0.72 * q, q);
      if (t < 2) say("RUN");
      say(`door ${toDoor[(me.y | 0) * N + (me.x | 0)] * 2} m`, H - 7);
      if (state !== "run") { endAt = now + (state === "caught" ? 1500 : 1600); volume(state === "caught" ? 1 : 0.12); }
    } else if (state === "caught") {
      const k = 1.5 + (1500 - (endAt - now)) / 700, w = Math.max(W, H * 1.2) * k;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(face, W / 2 - w * 0.49, H / 2 - w * 0.4, w, w * 0.803);
    } else say("ok you got out", H / 2);
    if (endAt && now > endAt && state !== "run") { stopped = true; return ended(state); }
    timer = window.setTimeout(frame, Math.max(4, 1000 / (t < 0.5 ? 20 : FPS) - (performance.now() - now)));
  };
  frame();
  return { input, stop: () => { stopped = true; clearTimeout(timer); }, debug: { me, him, N, door, doorCell, get state() { return state; } } };
}
