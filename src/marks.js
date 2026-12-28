// 劇本常用的站位和名單：誰坐哪張墊子、公會的石椅、十二使徒、七個人
export const P = Math.PI, E = P / 2, W = -P / 2, N = P;
export const TWELVE = ['peter', 'john', 'andrew', 'james', 'philipA', 'thomas', 'bart', 'matt', 'jamesA', 'zealot', 'jude', 'matthias'];
export const SEVEN = ['stephen', 'philip7', 'prochorus', 'nicanor', 'timon', 'parmenas', 'nicolas'];
export const all = (ids, f) => Object.fromEntries(ids.map((id, i) => [id, f(id, i)]));
export const ADULT = ['man1', 'man2', 'man3', 'elder', 'woman1', 'woman2', 'traveler', 'traveler'], MIX = [...ADULT, 'boy', 'girl'];
export const SEAT = { w: [-6.1, 51.4, E], e: [-0.7, 51.4, W], n1: [-5.3, 49.95, 0], n2: [-4.05, 49.9, 0], n3: [-2.75, 49.9, 0], n4: [-1.5, 49.95, 0], s1: [-5.3, 52.85, N], s2: [-4.05, 52.9, N], s3: [-2.75, 52.9, N], s4: [-1.5, 52.85, N] }; // 矮桌旁邊的坐墊
export const seat = (k, o = {}) => [...SEAT[k], 'sit', { seat: 0.08, ...o }];
// 公會的石椅：第幾排、第幾度（180 是正中央）
export const bench = (row, deg, o = {}) => { const a = (deg * P) / 180, R = [5.02, 6.37, 7.72][row]; return [-6.4 + Math.cos(a) * R, -81 + Math.sin(a) * R, Math.atan2(-Math.cos(a), -Math.sin(a)), 'bench', { seat: 0.42, y: row * 0.42, ...o }]; };
export const benchMob = (list) => list.map(([row, deg]) => { const [x, z, yaw] = bench(row, deg); return { x, z, yaw, h: 12.05 + row * 0.42 }; });
export const roomSpots = [[-6, 35.3], [-7.7, 35.6], [-4.3, 35.6], [-9.4, 36.2], [-2.6, 36.2], [-11, 37], [-1, 37], [-6.9, 33.8], [-5.1, 33.8], [-8.7, 34.1], [-3.3, 34.1], [-10.5, 34.7]];
export const COUNCIL = { caiaphas: bench(0, 173), annas: bench(0, 189), gamaliel: bench(0, 216, { L: 'staff', R: 'lap' }), elder1: bench(0, 148), elder2: bench(0, 124), elder3: bench(0, 238), elder4: bench(0, 258) };
export const COUNCIL_MOB = { council: { n: 14, spots: benchMob([[1, 106], [1, 124], [1, 141], [1, 158], [1, 176], [1, 194], [1, 212], [1, 229], [1, 247], [2, 118], [2, 142], [2, 168], [2, 196], [2, 222]]), types: ['elder', 'man3', 'elder', 'priest'], clip: 'bench' } };
