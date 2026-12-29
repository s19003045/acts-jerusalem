// 城市的平面圖：地形、街道、房子、哪裡能站、哪裡會擋住。只有數字，不碰 3D，所以 node 可以直接檢查
// 座標：x 往東、z 往南、y 往上；大人約 1.43 高。聖殿山縮小成大約四分之一，城市也跟著縮
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rng = (s) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - (((z - cz) / rz) ** 2));

// ---- 城外的兩個地方（第二週）：真正的撒馬利亞和迦薩很遠，這裡只搭出故事需要的一小塊 ----
// x、z 是中心；box 是能走、能轉鏡頭的範圍 [x0, x1, z0, z1]；fine 是要用細格子畫地面的範圍（16 的倍數）
export const SITES = {
  samaria: { x: -32, z: -458, box: [-66, 2, -486, -426], fine: [-96, 32, -528, -400] },
  road: { x: -336, z: 44, box: [-376, -286, 20, 70], fine: [-400, -256, -16, 112] },
};
export const siteAt = (x, z, more = 14) => Object.values(SITES).find(({ box: b }) => x > b[0] - more && x < b[1] + more && z > b[2] - more && z < b[3] + more);
for (const [k, s] of Object.entries(SITES)) s.key = k;
export const POND = { x: -345, z: 51, r: 5.4, deep: 0.62 }; // 路旁的水：中間大約到大腿
export const TRACKS = { // 城外的土路
  samaria: { w: 3.6, p: [[-28, -404], [-31, -424], [-32, -444], [-32, -462], [-32, -484], [-38, -506]] },
  road: { w: 4.4, p: [[-262, 30], [-280, 37], [-300, 41], [-330, 41], [-352, 41], [-372, 45], [-396, 56]] },
};

// ---- 高度 ----
export const TOP = 20; // 聖殿平台
export const MOUNT = { x0: 40, x1: 116, z0: -124, z1: -20 };
export const HOLE = { x0: 63, x1: 69, z0: -47, z1: -35 }; // 戶勒大門的通道從平台中間走上來
export const kidron = (z) => 140 - 0.05 * clamp(z, 0, 60) - 0.28 * clamp(z - 60, 0, 90) + 0.05 * clamp(-z - 60, 0, 120);
const ripple = (x, z) => Math.sin(x * 0.061 + z * 0.037) * Math.cos(z * 0.049 - x * 0.023);
function raw(x, z) {
  const kx = kidron(z), r = Math.hypot(x - 10, z + 10);
  let y = 6 + 15 * bump(x, z, -62, -20, 62, 100) + 5.5 * bump(x, z, 68, 10, 27, 90) - 3.2 * Math.exp(-(((x - 28) / 13) ** 2)) * smooth(150, 110, Math.abs(z)) - 0.072 * clamp(z, 0, 140);
  y += 9 * smooth(-112, -160, z) * smooth(10, 50, x);
  y -= 15 * Math.exp(-(((x - kx) / 15) ** 2)) + 3 * smooth(kx - 20, kx, x);
  y += 34 * smooth(kx + 10, kx + 92, x) * (1 - 0.35 * smooth(20, 170, Math.abs(z + 40)));
  y -= 14 * smooth(134, 168, z) - 18 * smooth(172, 270, z);
  y -= 13 * smooth(-128, -158, x) - 20 * smooth(-162, -260, x);
  y += 12 * smooth(-180, -300, z) + (z < -250 ? 17 * bump(x, z, -30, -366, 170, 26) + 24 * bump(x, z, -46, -560, 70, 34) : 0); // 北邊的山脊擋住耶路撒冷；再過去是撒馬利亞城後面的山
  return y + ripple(x, z) * (0.35 + 5 * smooth(170, 330, r)) + 9 * smooth(260, 520, r) * (0.6 + 0.6 * ripple(x * 0.42 + 9, z * 0.5));
}
// 整平的地方：[x0, x1, z0, z1, 高度, 邊緣多寬]
export const FLATS = [
  [18, 40, 10, 36, 3.5, 8], [-22, 8, 30, 62, 6, 3.5], [9.5, 33, 37, 65.4, 4.5, 4], [6, 33, 67, 88, 4.2, 9],
  [-22, 6, -95, -67, 12, 5], [-31, -9, -61, -41, 12.6, 4], [54, 100, -20, -3, 9.6, 7],
  [-54, -10, -480, -438, 23, 14], [-366, -294, 30, 60, 12.6, 14],
];
export const PIT = [10, 24, 70, 84.6, 1.2]; // 水池挖下去的地方
export function land(x, z) {
  let y = raw(x, z);
  for (let i = 0; i < FLATS.length; i++) { const f = FLATS[i], s = f[5], dx = x < f[0] ? f[0] - x : x > f[1] ? x - f[1] : 0, dz = z < f[2] ? f[2] - z : z > f[3] ? z - f[3] : 0; if (dx >= s || dz >= s) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d < s) y = lerp(y, f[4], 1 - smooth(0, s, d)); }
  if (x > MOUNT.x0 + 1 && x < MOUNT.x1 - 1 && z > MOUNT.z0 + 1 && z < MOUNT.z1 - 1) y = Math.min(y, 9);
  if (x > PIT[0] && x < PIT[1] && z > PIT[2] && z < PIT[3]) y = PIT[4];
  if (x < -330) { const d = Math.hypot(x - POND.x, z - POND.z); if (d < POND.r) y -= POND.deep * smooth(POND.r, POND.r * 0.35, d); }
  return y;
}

// ---- 街道：[x, z] 的折線與寬度 ----
export const STREETS = {
  main: { w: 5, p: [[46, 124], [35, 106], [30.5, 90], [29.6, 66], [29.4, 50], [29.4, 30], [31, 10], [35, -10], [35.6, -40], [35.6, -92], [34, -118]] },
  temple: { w: 5, p: [[31, 10], [42, 3], [56, -5], [76, -6], [97, -6]] },
  steps: { w: 3.6, p: [[18, 38], [12, 25], [-2, 13], [-14, 0], [-18, -20], [-19, -39], [-7, -62], [-6, -68]] },
  south: { w: 3.4, p: [[28, 65.8], [4, 65], [-26, 65], [-55, 42]] },
  upper: { w: 4, p: [[-18, -20], [-50, -22], [-90, -26]] },
  ridge: { w: 4, p: [[-56, -64], [-55, -22], [-55, 42]] },
  east: { w: 3, p: [[30, 66], [48, 60], [66, 48], [70, 20], [68, -4]] },
  low: { w: 3, p: [[35, 106], [60, 97], [82, 78], [88, 40], [88, -4]] },
  north: { w: 3.4, p: [[34, -114], [10, -112], [-8, -130], [-12, -158]] },
};
export function lineAt(p, d) { let i = 1, L = 0; for (; i < p.length; i++) { const s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= L + s || i === p.length - 1) { const k = clamp((d - L) / s); return { x: lerp(p[i - 1][0], p[i][0], k), z: lerp(p[i - 1][1], p[i][1], k), yaw: Math.atan2(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) }; } L += s; } }
export const lineLen = (p) => p.reduce((s, a, i) => (i ? s + Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0), 0);
export function toLine(p, x, z) { let best = 1e18, a = p[0]; for (let i = 1; i < p.length; i++) { const b = p[i], ax = x - a[0], az = z - a[1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp((ax * dx + az * dz) / (dx * dx + dz * dz || 1)), ex = ax - dx * t, ez = az - dz * t, d = ex * ex + ez * ez; if (d < best) best = d; a = b; } return Math.sqrt(best); } // 開場要算幾十萬次，所以不拆陣列

// ---- 城牆。第三道城牆是西元 41 年以後才開始蓋的，所以沒有 ----
export const WALLS = [
  [[40, -97], [0, -98], [-60, -90], [-121, -86], [-125, -30], [-119, 30], [-101, 74], [-71, 104], [-24, 124], [34, 134], [56, 134.5], [88, 124], [105, 98], [112, 60], [115, 20], [115.4, -20]],
  [[-60, -90], [-54, -130], [-14, -162], [36, -141]],
];
export const GATES = [[46, 134.2, 0.02], [-123, -56, Math.PI / 2 - 0.07], [-13, -161.6, -0.6], [-30, -94, 0.13]];
const CITY = [...WALLS[0].slice(3), [116, -97], [36, -141], [-14, -162], [-54, -130], [-60, -90]];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// ---- 有名字的地方：鏡頭看哪裡、走進去從哪裡開始 ----
export const PLACES = {
  home: { name: '哈拿家的院子', at: [-3, 7, 50.5], from: [6.9, 50.3, -1.57], note: '想像的家。使徒行傳說信徒「在家中擘餅」，沒有寫是誰家、在哪條街。', ref: '徒 2:46' },
  upper: { name: '樓上的房間', at: [-6, 9.6, 37], from: [-7, 41, Math.PI], note: '經文只說「他們所坐的屋子」，沒有說是哪一間，也沒有說一定在樓上。', ref: '徒 2:2' },
  roof: { name: '屋頂', at: [-16, 9.8, 51], from: [-14.6, 45.4, 0.2], note: '耶路撒冷的屋頂多半是平的，夏天的晚上可以坐人、吹風、晾東西。', ref: '' },
  plaza: { name: '門前的廣場', at: [15, 5.4, 51], from: [22.5, 55, -1.6], note: '五旬節眾人聚集的地方，經文沒有指明，放在門前是示意。', ref: '徒 2:6' },
  pool: { name: '階梯水池', at: [17, 3.4, 77], from: [17, 68.4, 0], note: '照西羅亞池、潔淨池這類有階梯的水池做的。三千人在哪裡受洗，經文沒有說。', ref: '徒 2:41' },
  market: { name: '市集', at: [29.4, 4.4, 24], from: [29.4, 37, Math.PI], note: '後來的猶太文獻說，週一和週四是鄉下人進城趕集的日子。', ref: '' },
  gate: { name: '美門', at: [100.5, 21, -76], from: [104.6, -70, -2.2], note: '「美門」是哪一座門，學者看法不同。這裡放在聖殿朝東的銅門。', ref: '徒 3:2' },
  porch: { name: '所羅門的廊下', at: [105, 21, -66], from: [101, -58, 2.4], note: '聖殿平台東邊的長廊，兩排柱子。信徒常在這裡聚集。', ref: '徒 3:11；5:12' },
  council: { name: '公會', at: [-8, 13, -81], from: [3, -78.6, -1.7], note: '猶太人的最高議會，議員坐成半圓。實際的地點有好幾種說法。', ref: '徒 4:5–7' },
  prison: { name: '外監', at: [-20, 13.6, -50], from: [-18, -43.4, 3.1], note: '關使徒的地方。位置和樣子都是想像的。', ref: '徒 5:18' },
  samaria: { name: '撒馬利亞的城門口', at: [-32, 24, -462], from: [-31, -446, Math.PI], note: '撒馬利亞在耶路撒冷北邊，走路要兩、三天。這裡把它搬近了，只搭出城門口。經文沒有說是哪一座城。', ref: '徒 8:5', out: 'samaria' },
  road: { name: '往迦薩的路', at: [-336, 13.6, 43], from: [-322, 45, -1.6], note: '從耶路撒冷下到迦薩，大約八十公里。「有水的地方」在哪裡，經文沒有寫，後人猜了好幾個泉水。', ref: '徒 8:26、36', out: 'road' },
  temple: { name: '聖殿', at: [78, 23, -72], from: [90, -36, -2.8], note: '希律王擴建的第二聖殿，西元 70 年被毀。平台比照考古研究，建築是簡化的。', ref: '徒 2:46' },
};

// ---- 平台、樓梯、樓上：可以站的面。y 是固定高度，或 [axis, 起點, 高度, 終點, 高度] 的斜坡 ----
const M = MOUNT, H = HOLE;
export const DECKS = [
  [M.x0, M.x1, M.z0, H.z0, TOP], [M.x0, H.x0, H.z0, M.z1, TOP], [H.x1, M.x1, H.z0, M.z1, TOP], [H.x0, H.x1, H.z1, M.z1, TOP],
  [H.x0, H.x1, H.z0, M.z1 + 0.6, ['z', M.z1, 13, H.z0, TOP]],
  [56, 98, M.z1, -9, ['z', M.z1, 13, -9, 9.6]],
  [96, 99, -82, -72, ['x', 96, TOP + 0.9, 99, TOP]], [76, 96, -88, -66, TOP + 0.9],
  [107.4, 116, M.z0, -33, TOP + 0.24],
  [4, 40, -82.5, -77.5, ['x', 4, 12, 40, TOP]],
  [29.6, 32.6, -55.5, -54, ['z', -55.5, 4.9, -54, 5.7]], [29.6, 32.6, -54, -29, ['z', -54, 5.7, -29, TOP]], [29.6, 41, -29, -24.4, TOP], // 羅賓遜拱門：從街上走樓梯上聖殿西南角
  [7.6, 9.8, 45.6, 55.4, ['x', 7.6, 6, 9.8, 4.5]],
  [-5, 3.4, 42, 43.6, ['x', -5, 9, 3.4, 6]], [-20, -5, 42, 43.9, 9], [-16, 4, 32, 42, 9], [-20, -12, 42, 60, 9],
  [10.8, 23.2, 70, 74.4, ['z', 70, 4.2, 74.4, 1.9]], [10.8, 23.2, 74.4, 83.8, 1.9],
];
// 鋪了石板的平地（畫在 land.js 的 pad）：比原本的坡地高出來的地方，腳要踩在石板上
export const PADS = [[9.8, 29, 37.4, 65.8, 4.56], [19, 39, 11, 35.6, 3.57], [-12, 7.6, 42, 60, 6.05], [4, 7.6, 42.4, 61, 6.045], [-20, 7, -94, -68, 12.05], [-28, -9.4, -58, -41.4, 12.65], [54, 100, -9, -3, 9.66], [7, 28.6, 66, 71, 4.25]];
const deckY = (d, x, z) => { const y = d[4]; if (typeof y === 'number') return y; const [ax, a, ya, b, yb] = y; return lerp(ya, yb, clamp(((ax === 'x' ? x : z) - a) / (b - a))); };
// 站在 (x, z) 時腳底多高。ref 是現在的高度：樓上和樓下重疊時，選踩得到的那一層
export function groundAt(x, z, ref = 99) {
  let y = -99; for (const d of DECKS) if (x >= d[0] && x <= d[1] && z >= d[2] && z <= d[3]) { const h = deckY(d, x, z); if (h <= ref + 0.75 && h > y) y = h; }
  let g = x > M.x0 && x < M.x1 && z > M.z0 && z < M.z1 ? -50 : land(x, z); for (const q of PADS) if (x > q[0] && x < q[1] && z > q[2] && z < q[3] && q[4] > g && q[4] < g + 1.6 && q[4] <= ref + 0.75) g = q[4]; return y > -99 && y >= g - 0.6 ? y : g;
}

// 頭上的樓梯或平台太低，站不進去（例如樓梯底下）
export const under = (x, z, y) => DECKS.some((d) => { if (x < d[0] || x > d[1] || z < d[2] || z > d[3]) return false; const h = deckY(d, x, z) - y; return h > 0.62 && h < 1.5; });

// ---- 會擋住人的東西：軸向的方塊 [x0, x1, z0, z1, 底, 頂] ----
const P = (x, z, r, y0, y1) => [x - r, x + r, z - r, z + r, y0, y1];
export const BLOCKS = [
  // 哈拿家：北棟（樓下）、樓上的牆與柱、西棟、矮牆
  [-20, 4, 32, 42, 5, 8.9], [-20, -16, 32, 42, 9, 12.2], [-16, 4, 31.6, 32.3, 9, 12.2], [3.6, 4.2, 32, 34, 9, 12.2], [3.6, 4.2, 40, 42, 9, 12.2], [3.6, 4.2, 34, 40, 9, 9.9], P(-16, 41.8, 0.4, 9, 12), P(-9.4, 41.8, 0.4, 9, 12), P(-2.7, 41.8, 0.4, 9, 12), P(3.8, 41.8, 0.4, 9, 12), [-2.7, 3.8, 41.6, 42, 9, 9.9],
  [-20, -12, 44, 60, 5, 8.7], [-20.3, -19.8, 42, 60, 9, 9.8], [-20, -12, 59.8, 60.3, 9, 9.8], [-12.2, -11.8, 44, 60, 9, 9.8], [-12, -5, 43.7, 44, 9, 9.8],
  [-12, 4, 59.8, 60.3, 5, 7.3], [3.7, 4.3, 42.4, 47.6, 5, 7.3], [3.7, 4.3, 53.4, 60.3, 5, 7.3], [-5, 3.2, 41.9, 43.4, 5, 6.4],
  P(1.6, 57.6, 0.75, 5, 7), P(-9.9, 57.4, 0.6, 5, 9), P(2.2, 45.4, 0.7, 5, 7.2),
  // 廣場邊、水池邊
  [9.6, 10.8, 69, 85.4, 1, 5], [23.2, 24.4, 69, 85.4, 1, 5], [9.6, 24.4, 83.8, 85.4, 1, 5],
  // 聖殿平台的圍牆與門廊的柱子
  [M.x0 - 0.6, M.x0 + 0.6, M.z0, -83, TOP - 8, TOP + 7], [M.x0 - 0.6, M.x0 + 0.6, -77, -29.1, TOP - 8, TOP + 7], [M.x0 - 0.6, M.x0 + 0.6, -24.3, M.z1, TOP - 8, TOP + 7], [M.x0 - 0.6, M.x0 + 0.6, M.z0, M.z1, 0, TOP - 8], [M.x0, M.x1, M.z0 - 0.8, M.z0 + 0.8, TOP - 8, TOP + 7], [M.x1 - 0.9, M.x1 + 0.8, M.z0, M.z1, TOP - 8, TOP + 7],
  [M.x0, H.x0, M.z1 - 0.6, M.z1 + 0.6, 5, TOP + 7], [H.x1, M.x1, M.z1 - 0.6, M.z1 + 0.6, 5, TOP + 7], [H.x0, H.x1, M.z1 - 0.6, M.z1 + 0.6, 16.4, TOP + 7],
  [H.x0 - 0.5, H.x0, H.z0, M.z1, 10, TOP + 0.9], [H.x1, H.x1 + 0.5, H.z0, M.z1, 10, TOP + 0.9], [H.x0, H.x1, H.z1 - 0.3, H.z1 + 0.2, 18.8, TOP + 0.9],
  // 內院：婦女院四面牆，朝東的美門開著
  [76, 96.4, -88.6, -87.6, TOP, TOP + 6], [76, 96.4, -66.4, -65.4, TOP, TOP + 6], [95.4, 96.4, -88, -79.4, TOP, TOP + 6], [95.4, 96.4, -74.6, -66, TOP, TOP + 6], [48, 76.6, -90, -64, TOP, TOP + 17],
  // 石欄（soreg）：外國人不能再往裡走
  [46, 99, -95.3, -94.9, TOP, TOP + 0.8], [46, 99, -59.1, -58.7, TOP, TOP + 0.8], [45.8, 46.2, -95, -59, TOP, TOP + 0.8],
  // 皇家柱廊的後牆
  [42, 114, -21.6, -20.4, TOP, TOP + 9],
  // 公會：西、北、南牆；東邊有門通到橋
  [-20.6, -20, -94, -68, 11, 17], [-20, 4, -94.6, -94, 11, 17], [3.4, 4, -94, -82.6, 11, 17], [3.4, 4, -77.4, -70, 11, 17],
  // 監牢
  [-28.4, -27.8, -58, -46, 12, 17], [-28, -13, -58.6, -58, 12, 17], [-13.2, -12.6, -58, -46, 12, 17], [-28, -18.2, -46.4, -46, 12, 17], [-15.8, -13, -46.4, -46, 12, 17],
];
// 撒馬利亞的城門、矮牆、井、樹；往迦薩的路旁邊的樹和大石頭
BLOCKS.push([-49, -34.6, -481, -479.8, 22, 25.4], [-29.4, -15, -481, -479.8, 22, 25.4], [-36.2, -34.2, -481.6, -479.2, 22, 28], [-29.8, -27.8, -481.6, -479.2, 22, 28], P(-22.6, -470.4, 0.95, 22, 24), P(-44.6, -466.4, 0.35, 22, 26), P(-333.4, 47.6, 0.3, 12, 16), P(-350.6, 47.4, 0.3, 12, 16), P(-327.6, 50.4, 0.8, 12, 14), P(-339.8, 56.6, 0.3, 12, 16));
for (let i = 0; i < 23; i++) BLOCKS.push(P(108.4, -122 + i * 4, 0.42, TOP, TOP + 7), P(111.8, -122 + i * 4, 0.42, TOP, TOP + 7));
for (let i = 0; i < 18; i++) for (const z of [-33.4, -29.4, -25.4]) BLOCKS.push(P(44 + i * 4, z, 0.45, TOP, TOP + 9));

// ---- 市集的攤子：[x, z, 面向, 賣什麼, 哪幾天有]。面向是客人站的那一邊 ----
const E = Math.PI / 2;
export const STALLS = [
  [24.4, 32.2, E, 'fig', 'all'], [24.4, 27.4, E, 'jar', 'all'], [24.4, 22.4, E, 'cloth', 'all'], [24.4, 17.2, E, 'grain', 'fair'], [34.6, 32.4, -E, 'fish', 'all'], [34.6, 27.4, -E, 'fruit', 'all'], [34.6, 22.2, -E, 'stone', 'all'], [34.6, 17, -E, 'lamp', 'fair'],
  [20.4, 14.6, 0.5, 'veg', 'fair'], [38.6, 13.6, -0.5, 'bird', 'fair'], [19.4, 29.4, E, 'oil', 'fair'], [39.4, 29.8, -E, 'spice', 'fair'], [39.4, 24.6, -E, 'basket', 'fair'],
];
export const openOn = (when, day) => (day %= 7) !== 6 && (when === 'all' || day === 1 || day === 4 || day === 0);

// ---- 房子：照街道與地形排出來 ----
const KEEP = [[-23.5, 10.5, 28.6, 64], [8.6, 28, 35, 66], [5, 29, 66, 90], [16, 42.5, 9, 37], [-24, 7, -98, -65], [-33, -7.5, -63, -39.5], [52, 101, -20, -1.5], [M.x0 - 1.5, M.x1 + 2, M.z0 - 20, M.z1 + 1], [3, 41, -85.5, -74.5], [28, 34, -57, -22], [-122, -92, -84, -6]];
const kept = (x, z, r) => KEEP.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);
export const HOUSES = [];
(() => {
  const R = rng(515151), streets = Object.values(STREETS);
  const put = (zone, [x0, x1, z0, z1], step, ang, size, tall, prob = 1, rich = false) => {
    const c = Math.cos(ang), s = Math.sin(ang), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step / 2) + 1;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const u = i * step + (R() - 0.5) * step * 0.16 + (j % 2) * step * 0.3, v = j * step + (R() - 0.5) * step * 0.16, x = mx + u * c + v * s, z = mz - u * s + v * c, w = lerp(size[0], size[1], R()), d = lerp(size[0], size[1], R()), skip = R() > prob, hh = R(), turn = R(), id = R();
      const rad = Math.max(w, d) * 0.58; if (skip || x < x0 || x > x1 || z < z0 || z > z1 || kept(x, z, rad)) continue;
      if (zone !== 'out' && (!inside(CITY, x, z) || WALLS.some((W) => toLine(W, x, z) < rad + 2))) continue; if (zone === 'out' && WALLS.some((W) => toLine(W, x, z) < rad + 5)) continue;
      if (streets.some((q) => toLine(q.p, x, z) < q.w / 2 + rad * 0.86)) continue; if (HOUSES.some((h) => Math.hypot(h.x - x, h.z - z) < (Math.max(h.w, h.d) + Math.max(w, d)) * 0.5)) continue;
      const r = ang + (turn - 0.5) * 0.22, ys = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => land(x + (a * w * Math.cos(r) + b * d * Math.sin(r)) / 2, z + (-a * w * Math.sin(r) + b * d * Math.cos(r)) / 2)), lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo > (rich ? 6 : 4.4)) continue;
      HOUSES.push({ x, z, w, d, r, y: lerp(lo, hi, 0.72), base: lo - 0.6, h: lerp(tall[0], tall[1], hh * hh), rich, zone, id });
    }
  };
  put('upper', [-92, -22, -64, 40], 14.6, 0.06, [9.6, 12.6], [3.4, 5], 1, true);
  put('lower', [-14, 109, -1, 128], 6.3, -0.16, [4.4, 6.2], [2.5, 5.6]);
  put('west', [-104, -14, 40, 118], 6.7, 0.42, [4.6, 6.4], [2.5, 5.2], 0.92);
  put('north', [-46, 32, -154, -100], 6.6, 0.24, [4.6, 6.2], [2.5, 5.2], 0.95);
  put('mid', [-24, 30, -64, 28], 6.8, 0.1, [4.6, 6.4], [2.6, 5.4], 0.95);
  // 空地再補上小一點的房子，家家戶戶靠在一起，中間只留窄巷
  for (const [zone, x0, x1, z0, z1, tries] of [['lower', -14, 109, -1, 128, 9000], ['west', -104, -14, 40, 118, 5000], ['mid', -46, 30, -64, 28, 4200], ['north', -50, 32, -154, -98, 3200]]) for (let i = 0; i < tries; i++) {
    const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), w = lerp(3.2, 5.6, R()), d = lerp(3.2, 5, R()), hh = R(), turn = R(), id = R(), rad = Math.max(w, d) * 0.56; if (kept(x, z, rad) || !inside(CITY, x, z) || WALLS.some((W) => toLine(W, x, z) < rad + 1.7) || streets.some((q) => toLine(q.p, x, z) < q.w / 2 + rad * 0.9)) continue;
    let r = 0, gap = 1e9; for (const h of HOUSES) { const g = Math.hypot(h.x - x, h.z - z) - (Math.max(h.w, h.d) + Math.max(w, d)) * 0.5; if (g < gap) { gap = g; r = h.r; } if (gap < 0.12) break; } if (gap < 0.12 || gap > 9) continue; r += (turn - 0.5) * 0.1;
    const ys = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => land(x + (a * w * Math.cos(r) + b * d * Math.sin(r)) / 2, z + (-a * w * Math.sin(r) + b * d * Math.cos(r)) / 2)), lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo > 4) continue; HOUSES.push({ x, z, w, d, r, y: lerp(lo, hi, 0.72), base: lo - 0.6, h: lerp(2.4, 4.4, hh * hh), rich: false, zone, id });
  }
  put('out', [-60, 24, -230, -168], 19, 0.3, [5, 7.5], [2.5, 3.6], 0.5); put('out', [60, 130, -200, -150], 21, 0, [5, 7.5], [2.5, 3.6], 0.45);
  // 撒馬利亞城門後面的房子：[x, z, 寬, 深, 轉多少, 高]
  for (const [x, z, w, d, r, h] of [[-45.5, -485.5, 6.4, 5.4, 0.08, 3.6], [-51.8, -478.6, 5.2, 5.8, 0.3, 2.9], [-39.2, -490.4, 5, 4.8, -0.12, 4.6], [-24.6, -486.2, 6, 5.2, -0.1, 3.4], [-17.8, -484, 5.6, 5, 0.12, 4.2], [-11.4, -478.4, 5, 5.6, -0.3, 3], [-26.6, -494.2, 5.4, 5, 0.1, 5], [-47, -494.6, 6, 5, 0.2, 4.8], [-55, -488.4, 5, 5, 0.4, 3.8], [-18.4, -493.4, 5.2, 5.2, -0.2, 4.9], [-36.8, -500.6, 5.6, 5, 0.05, 4.4], [-10.6, -488.2, 5, 5, -0.4, 3.9], [-28.4, -503.4, 5, 5, -0.1, 4.6], [-49.6, -504, 5.4, 5, 0.16, 4.4], [-57.6, -468, 5, 5.4, 0.12, 3.1], [-6.6, -468.6, 5, 5.4, -0.1, 3.3]]) {
    const ys = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => land(x + (a * w * Math.cos(r) + b * d * Math.sin(r)) / 2, z + (-a * w * Math.sin(r) + b * d * Math.cos(r)) / 2)), lo = Math.min(...ys), hi = Math.max(...ys); HOUSES.push({ x, z, w, d, r, y: lerp(lo, hi, 0.72), base: lo - 0.6, h, rich: false, zone: 'samaria', id: (x * -0.37) % 1 });
  }
})();

// 走路時的碰撞：斜著放的房子也算。r 是身體半徑，回傳推出來之後的位置
export const SOLID = { extra: [] };
const near = new Map(), CELL = 12;
const cellsOf = (x0, x1, z0, z1, f) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) f(`${i}|${j}`); };
const add = (o, x0, x1, z0, z1) => cellsOf(x0 - 1, x1 + 1, z0 - 1, z1 + 1, (k) => (near.get(k) ?? near.set(k, []).get(k)).push(o));
for (const h of HOUSES) { const q = Math.hypot(h.w, h.d) / 2; add({ cx: h.x, cz: h.z, hw: h.w / 2, hd: h.d / 2, c: Math.cos(h.r), s: Math.sin(h.r), y0: h.base, y1: h.y + h.h, house: h }, h.x - q, h.x + q, h.z - q, h.z + q); }
for (const b of BLOCKS) add({ cx: (b[0] + b[1]) / 2, cz: (b[2] + b[3]) / 2, hw: (b[1] - b[0]) / 2, hd: (b[3] - b[2]) / 2, c: 1, s: 0, y0: b[4], y1: b[5] }, b[0], b[1], b[2], b[3]);
export const around = (x, z) => near.get(`${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`) ?? [];
const local = (o, x, z) => { const dx = x - o.cx, dz = z - o.cz; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };
export function push(x, z, y, r = 0.3) {
  for (let n = 0; n < 3; n++) { let hit = false; for (const o of [...around(x, z), ...SOLID.extra]) { if (y + 1.15 < o.y0 || y + 0.55 > o.y1) continue; const [u, v] = local(o, x, z), a = o.hw + r - Math.abs(u), b = o.hd + r - Math.abs(v); if (a <= 0 || b <= 0) continue; hit = true; const [du, dv] = a < b ? [Math.sign(u || 1) * a, 0] : [0, Math.sign(v || 1) * b]; x += du * o.c + dv * o.s; z += -du * o.s + dv * o.c; } if (!hit) break; }
  return [x, z];
}
// 從 a 看到 b，中間有沒有房子擋住；鏡頭用
// 會自己收起來的屋頂（樓上的房間、外監）：從外面看的時候，鏡頭要繞過它們。[x0, x1, z0, z1, y0, y1]
const LIDS = [[-20.4, 4.4, 31.5, 42.5, 12, 13.6], [-29, -12, -59.2, -45.4, 16, 17.6]];
export const lidded = (a, b) => LIDS.some(([x0, x1, z0, z1, y0, y1]) => { if (a[0] > x0 && a[0] < x1 && a[2] > z0 && a[2] < z1) return false; for (let i = 1; i <= 24; i++) { const t = i / 24, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t); if (x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1) return true; } return false; });
export function blocked(a, b, skip = 0.6) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(L / 0.55); for (let i = 1; i <= n; i++) { const t = i / n; if (t * L < skip) continue; const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t); if (y < land(x, z) + 0.3 && !(x > M.x0 && x < M.x1 && z > M.z0 && z < M.z1)) return t; for (const o of around(x, z)) { if (y < o.y0 || y > o.y1 + 0.35) continue; const [u, v] = local(o, x, z); if (Math.abs(u) < o.hw + 0.25 && Math.abs(v) < o.hd + 0.25) return t; } } return 0;
}
