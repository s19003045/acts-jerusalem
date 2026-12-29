// 誰長什麼樣子、穿什麼。改這裡就能換髮型、衣服顏色、鬍子、頭巾
// 名字、介紹、是經文人物還是想像人物，寫在 people.js
const S1 = '#e0ac84', S2 = '#d09a70', S3 = '#c08a60', S4 = '#a87048', S5 = '#7e5236'; // 膚色由淺到深
const B0 = '#241712', B1 = '#3a261a', B2 = '#573a26', B3 = '#74503a', G1 = '#8f8578', G2 = '#c9c1b2', G3 = '#ece6da'; // 髮色：黑、褐、灰、白
const CREAM = '#efe4cc', LINEN = '#f7f0e0', OAT = '#d9c39a', WHEAT = '#e2c88f', RUST = '#b5613c', BRICK = '#a04a34', WINE = '#8a3f3e', OCHRE = '#d19a48', OLIVE = '#8a8a52', DEEP = '#4a6a5c', SAGE = '#9ab09a', TEAL = '#5a8a8a', SEA = '#6f94a4', INDIGO = '#4e5f86', PLUM = '#7d5a72', ROSE = '#c98a7c', EARTH = '#9a7a56', CLAY = '#c4835a';

const kid = { eyeK: 1.12, jaw: 0.1, nose: 0.72, browK: 0.85, len: 0.31, flare: 1.06 };
const man = (o) => ({ skin: S2, hair: ['curly', B1], beard: ['short', B1], tunic: { c: CREAM, clavi: RUST }, belt: ['sash', EARTH], feet: ['sandal', '#8a5a38'], len: 0.45, ...o });
const woman = (o) => ({ skin: S1, hair: ['parted', B1], jaw: 0.13, nose: 0.84, lash: true, browK: 0.8, sx: 0.95, wide: 0.95, tunic: { c: CREAM, sleeve: 'long', hem: RUST }, belt: ['sash', CLAY], len: 0.55, flare: 1.06, feet: ['sandal', '#9a6a48'], ...o });
const greek = (o) => man({ tunic: { c: LINEN, clavi: DEEP, sleeve: 'short' }, len: 0.4, belt: ['leather', '#7a4a30'], ...o });
const soldier = (o) => man({ tunic: { c: '#a8483a', sleeve: 'short' }, len: 0.33, hat: ['helmet'], hair: ['shaved', B1], beard: null, belt: null, extra: [['mail']], feet: ['boot', '#6f472c'], wide: 1.05, ...o });
const guard = (o) => man({ tunic: { c: CREAM, hem: INDIGO, sleeve: 'half' }, len: 0.36, belt: ['sash', INDIGO, '#d9b45a'], hat: ['cap', '#7a5238'], extra: [['straps', '#7a5238']], feet: ['boot', '#6f472c'], wide: 1.04, ...o });
const priest = (o) => man({ tunic: { c: '#f0ebdf', sleeve: 'long' }, len: 0.55, belt: ['sash', '#f3e6cf', [INDIGO, WINE, '#8a4a7a']], hat: ['mitre'], feet: ['bare'], ...o });

export const LOOK = {
  // ---- 故事裡的孩子和家人（想像的人物）----
  eli: { ...kid, scale: 0.76, skin: S3, hair: ['boy', B1], eye: '#5a3420', tunic: { c: '#587a9e', clavi: '#f0dcae', hem: '#f0dcae', sleeve: 'short', patch: [[0.9, -0.2, 0.34, '#d08a52']] }, belt: ['rope', '#e6cf9c'], extra: [['bag', '#a86c3e']], feet: ['sandal', '#7a4a30'] },
  hana: { ...kid, scale: 0.68, skin: S2, hair: ['braids', B1], band: '#c8553c', lash: true, eye: '#4a3322', tunic: { c: '#8fb3a6', hem: '#f3e6cc', sleeve: 'half' }, belt: ['sash', '#d98a5a'], len: 0.4, flare: 1.14, extra: [['necklace', '#d98a3e']] },
  dora: woman({ scale: 0.92, skin: S1, hair: ['parted', G2], brow: G1, lines: true, lash: false, eye: '#5f5a48', tunic: { c: PLUM, hem: '#e4c98a', sleeve: 'long' }, belt: ['sash', '#c9a06a', '#7a3f4e'], hat: ['veil', '#f0e6d2', '#8a4a5a'], mantle: ['shawl', '#b0869a', '#f0e0c0'], lean: 0.17, wide: 1.0 }),
  jona: man({ scale: 1.03, wide: 1.1, skin: S4, hair: ['shaved', B0], beard: ['full', B0], browK: 1.3, tunic: { c: '#64786f', clavi: '#d9c39a', sleeve: 'short' }, belt: ['leather', '#5a3a26'], hat: ['keff', '#e2d3b2', '#7a4a30'], extra: [['apron', '#8f6242']], len: 0.4 }),
  rivka: woman({ scale: 0.97, skin: S2, tunic: { c: '#f0dfc0', hem: RUST, sleeve: 'half' }, belt: ['sash', RUST, '#f0dfc0'], hat: ['veil', '#c9784f', '#f3dcae'], extra: [['waist', '#f4ead6', '#8a9a5a']], earring: true }),
  sami: man({ scale: 0.98, wide: 1.12, belly: 1, skin: S3, hair: ['shaved', B2], beard: ['short', B2], tunic: { c: '#8f9f62', clavi: '#f0dfb4', sleeve: 'half' }, belt: ['sash', '#c8553c'], hat: ['turban', '#efe0bc', '#d9b27a'], nose: 1.25, extra: [['pouch']] }),
  scoff: man({ scale: 1.0, wide: 0.92, skin: S2, jaw: 0.24, hair: ['wavy', B0], beard: ['short', B0], browK: 1.35, tunic: { c: '#a9a08c', hem: '#5a4a5a' }, belt: ['sash', '#5a4a5a'], mantle: ['left', '#6f6478', '#c9b0a0'], nose: 1.15 }),
  widow1: woman({ scale: 0.9, skin: S3, hair: ['parted', G1], brow: G1, lines: true, lash: false, tunic: { c: '#6f7f8a', sleeve: 'long' }, belt: ['rope', '#a89878'], hat: ['veil', '#59687a', '#a8b4ba'], lean: 0.12 }),
  widow2: woman({ scale: 0.94, skin: S1, hair: ['parted', G2], brow: G1, lines: true, lash: false, tunic: { c: '#a07a62', sleeve: 'long', hem: '#5f4a44' }, belt: ['rope', '#6f5a48'], hat: ['veil', '#7a5f58', '#d9b8a0'], lean: 0.14 }),
  poor: man({ scale: 0.98, wide: 0.9, skin: S4, hair: ['wavy', B1], beard: ['full', B1], tunic: { c: '#a8947a', sleeve: 'short', patch: [[0.5, -0.22, 0.4, '#8a7a66'], [-1.0, 0.16, 0.34, '#c0a888'], [-0.3, -0.34, 0.3, '#7f6a58']] }, belt: ['rope', '#7a6248'], feet: ['bare'], len: 0.38 }),
  dora2: woman({ scale: 0.92, skin: S1, hair: ['parted', G2], brow: G1, lines: true, lash: false, eye: '#5f5a48', tunic: { c: PLUM, hem: '#e4c98a', sleeve: 'long' }, belt: ['sash', '#c9a06a', '#7a3f4e'], hat: ['veil', '#f0e6d2', '#8a4a5a'], mantle: ['both', '#a8553c', '#f0dcae'], lean: 0.17, wide: 1.0 }), // 披上外衣的阿嬤
  poor2: man({ scale: 0.98, wide: 0.9, skin: S4, hair: ['wavy', B1], beard: ['full', B1], tunic: { c: '#a8947a', sleeve: 'short', patch: [[0.5, -0.22, 0.4, '#8a7a66'], [-1.0, 0.16, 0.34, '#c0a888'], [-0.3, -0.34, 0.3, '#7f6a58']] }, belt: ['rope', '#7a6248'], feet: ['bare'], len: 0.38, mantle: ['both', '#a8553c', '#f0dcae'] }), // 第二週：穿著第一週收到的那件外衣
  dad: man({ scale: 1.0, wide: 0.94, skin: S1, hair: ['curly', G1], beard: ['full', G1], brow: G1, lines: true, tunic: { c: '#c2b498' }, belt: ['rope', '#8a7050'] }),
  weak: woman({ scale: 0.92, skin: S3, hair: ['parted', B1], eyeK: 1.06, tunic: { c: '#8fa88f', sleeve: 'half', hem: '#5f7a66' }, belt: ['sash', '#c98a5a'], hat: ['veil', '#efe2c8', '#c98a5a'] }),
  daughter: woman({ scale: 0.88, skin: S2, eyeK: 1.06, tunic: { c: '#d8a08a', sleeve: 'half', hem: '#8a4a4a' }, belt: ['sash', '#8a5a5a'], hat: ['veil', '#f0dcc4', '#c87a5a'] }),
  boy2: { ...kid, scale: 0.6, skin: S4, hair: ['curly', B0], few: true, tunic: { c: '#c8755a', sleeve: 'short', hem: '#f0d8a8' }, belt: ['rope', '#6f5038'], feet: ['bare'] },
  girl2: { ...kid, scale: 0.62, skin: S1, hair: ['braids', B2], band: '#5a8a8a', lash: true, tunic: { c: '#e8c078', hem: '#a8553c', sleeve: 'short' }, belt: ['rope', '#a8553c'], len: 0.38, flare: 1.12 },
  // ---- 經文裡的人物（長相是想像的）----
  peter: man({ scale: 1.06, wide: 1.1, skin: S4, hair: ['curly', '#6b5444'], beard: ['full', '#7a6350'], browK: 1.3, brow: '#5a4436', nose: 1.15, tunic: { c: '#54796a', clavi: '#e8d6a8', sleeve: 'half' }, belt: ['sash', '#7a4a30'], mantle: ['left', '#e0a64c', '#8a4a30'], lines: true }),
  john: man({ scale: 1.0, wide: 0.96, skin: S1, jaw: 0.13, hair: ['wavy', B2], beard: null, eyeK: 1.05, tunic: { c: '#a84f40', clavi: '#f3dcae' }, belt: ['sash', '#e0c48a'], mantle: ['both', '#f4ead4', '#a84f40'] }),
  andrew: man({ scale: 1.02, wide: 1.04, skin: S3, hair: ['wavy', G1], beard: ['full', '#9a8f80'], brow: '#7a6e60', tunic: { c: '#93925c', clavi: '#f0e2bc' }, belt: ['rope', '#6f5038'], mantle: ['left', '#5f7f96', '#e8dcc0'] }),
  james: man({ scale: 1.04, wide: 1.03, skin: S3, hair: ['wavy', B1], beard: ['short', B1], tunic: { c: '#c98a4e', clavi: '#6a3a2a' }, belt: ['sash', '#6a3a2a'], mantle: ['both', '#7a8f6a', '#f0e2bc'] }),
  philipA: man({ scale: 0.99, skin: S2, hair: ['curly', B2], beard: ['short', B2], tunic: { c: '#d8cba8', clavi: '#4e6f86' }, belt: ['sash', '#4e6f86'], mantle: ['left', '#b8674c', '#f0dcae'] }),
  thomas: man({ scale: 0.98, wide: 0.96, skin: S3, hair: ['curly', B0], beard: ['stubble', B0], tunic: { c: '#7f8f96', clavi: '#e8dcc4' }, belt: ['rope', '#a88a5a'], mantle: ['both', '#d8c49a', '#5a6a72'] }),
  bart: man({ scale: 1.01, wide: 1.06, skin: S2, hair: ['crown', B1], beard: ['full', B1], tunic: { c: '#efe2c4', clavi: '#8a3f3e' }, belt: ['sash', '#8a3f3e'], mantle: ['left', '#8f7a9a', '#efe2c4'] }),
  matt: man({ scale: 0.97, belly: 0.5, skin: S1, hair: ['roman', G1], beard: ['short', G1], brow: '#6f655a', tunic: { c: '#6a8a86', clavi: '#f0dfb4' }, belt: ['leather', '#6a452e'], mantle: ['both', '#c9a47a', '#6a4a3a'], extra: [['pouch', '#6a452e']] }),
  jamesA: man({ scale: 0.92, skin: S2, hair: ['wavy', B2], beard: ['short', B2], tunic: { c: '#cfa884' }, belt: ['sash', '#7f5a48'], mantle: ['both', '#e8dcc2', '#8a9a5a'] }),
  zealot: man({ scale: 1.02, wide: 1.04, skin: S4, hair: ['curly', B0], beard: ['full', B0], browK: 1.4, tunic: { c: '#9a5a44', sleeve: 'short' }, belt: ['leather', '#4a3224'], mantle: ['left', '#c9b890', '#4a5a4a'], len: 0.4 }),
  jude: man({ scale: 1.0, skin: S3, hair: ['curly', B1], beard: ['short', B1], tunic: { c: '#a8b08a', clavi: '#5a4a38' }, belt: ['rope', '#7a5a40'], mantle: ['left', '#e8d2a0', '#a8553c'] }),
  matthias: man({ scale: 0.99, wide: 0.97, skin: S2, hair: ['roman', B1], beard: ['short', B1], tunic: { c: '#e4d4b0', clavi: '#6a7f5a' }, belt: ['sash', '#6a7f5a'], mantle: ['both', '#8a6a5a', '#f0e0c0'] }),
  mary: woman({ scale: 0.96, skin: S2, hair: ['parted', '#5f4a3c'], lines: true, tunic: { c: '#d8a898', sleeve: 'long', hem: '#f4e6cc' }, belt: ['sash', '#f0e0c4'], hat: ['veil', '#5f7fa4', '#f0e2bc'], mantle: ['shawl', '#6f8fb0', '#f0e2bc'] }),
  healed: man({ scale: 1.0, wide: 0.92, skin: S3, hair: ['wavy', B2], beard: ['full', B2], eyeK: 1.06, tunic: { c: '#b49a78', sleeve: 'short', hem: '#8a6a4e', patch: [[-0.8, -0.18, 0.4, '#94785a'], [0.6, 0.2, 0.3, '#d0ba94']] }, belt: ['rope', '#8a6a48'], feet: ['bare'], len: 0.38 }),
  barnabas: man({ scale: 1.12, wide: 1.04, skin: S1, hair: ['curly', B2], beard: ['short', B2], tunic: { c: '#f4ead2', clavi: '#4e7f8a', hem: '#4e7f8a' }, belt: ['sash', '#4e7f8a', '#e8c98a'], mantle: ['left', '#7fa89c', '#f4ead2'], len: 0.47 }),
  stephen: greek({ scale: 1.0, skin: S1, hair: ['curly', B2], beard: null, eyeK: 1.08, tunic: { c: '#fbf4e4', clavi: '#c8553c', sleeve: 'half' }, mantle: ['left', '#d98a5a', '#fbf4e4'], len: 0.44 }),
  philip7: greek({ scale: 1.02, skin: S2, hair: ['curly', B1], beard: ['short', B1], tunic: { c: '#c9d2b4', clavi: '#5a6a3a' }, mantle: ['left', '#6f8a52', '#f0e6c8'] }),
  prochorus: greek({ scale: 0.98, skin: S3, hair: ['roman', B0], beard: ['stubble', B0], tunic: { c: '#e8c89a', clavi: '#8a3f3e' }, mantle: ['left', '#9a5a5a', '#e8c89a'] }),
  nicanor: greek({ scale: 1.03, wide: 1.05, skin: S2, hair: ['crown', B2], beard: ['short', B2], tunic: { c: '#b9c8cc', clavi: '#3f5a6a' }, mantle: ['both', '#4f6f82', '#e8e0c8'] }),
  timon: greek({ scale: 0.96, belly: 0.6, skin: S1, hair: ['curly', G1], beard: ['full', G1], brow: G1, tunic: { c: '#f0e2c0', clavi: '#8a7a3a' }, mantle: ['left', '#c0a04e', '#6a5a2e'] }),
  parmenas: greek({ scale: 1.01, wide: 0.95, skin: S4, hair: ['shaved', B0], beard: ['short', B0], tunic: { c: '#d8b8a0', clavi: '#6a4a5a' }, mantle: ['left', '#8a6a8a', '#e8d8c0'] }),
  nicolas: greek({ scale: 0.99, skin: S2, hair: ['wavy', B3], beard: ['full', B3], tunic: { c: '#eadfc8', clavi: '#a8653a' }, mantle: ['both', '#b8875a', '#6a4028'] }),
  annas: man({ scale: 0.98, wide: 1.04, skin: S1, hair: ['shaved', G2], beard: ['long', G3], brow: G2, lines: true, nose: 1.2, tunic: { c: '#e8dcc0', clavi: '#6a3f5a', hem: '#c9a24e', sleeve: 'long' }, belt: ['sash', '#6a3f5a', '#d9b45a'], hat: ['mitre', '#f4ecd8'], mantle: ['both', '#74466a', '#d9b45a'], len: 0.55 }),
  caiaphas: man({ scale: 1.03, wide: 1.1, belly: 0.4, skin: S2, hair: ['shaved', B1], beard: ['full', '#4a3a30'], browK: 1.4, nose: 1.15, tunic: { c: '#f0e4c8', hem: '#c9a24e', sleeve: 'long' }, belt: ['sash', '#3f4f7a', '#d9b45a'], hat: ['mitre', '#f8f2e2'], mantle: ['both', '#3f5484', '#d9b45a'], len: 0.55 }),
  gamaliel: man({ scale: 0.99, skin: S1, hair: ['shaved', G3], beard: ['long', G3], brow: G2, lines: true, tunic: { c: '#fbf6ea', sleeve: 'long' }, belt: ['sash', '#c9b890'], hat: ['turban', '#f0e6cf', '#e0d2b2'], mantle: ['both', '#f6eedc', '#3f5a8a'], len: 0.55, lean: 0.1 }),
  captain: guard({ scale: 1.05, skin: S3, beard: ['short', B0], hair: ['shaved', B0], browK: 1.4, tunic: { c: '#f0e6d0', hem: WINE, sleeve: 'half' }, belt: ['sash', WINE, '#d9b45a'], hat: ['cap', '#5a3a2c', '#e0b04a'], mantle: ['left', '#8a3f46', '#d9b45a'] }),
  guard1: guard({ scale: 1.03, skin: S4, beard: ['full', B0], hair: ['shaved', B0] }), guard2: guard({ scale: 0.99, wide: 0.96, skin: S2, beard: ['stubble', B1], hair: ['shaved', B1] }),
  angel: man({ scale: 1.08, skin: S2, hair: ['wavy', B1], beard: null, eyeK: 1.06, tunic: { c: '#ffffff', sleeve: 'long' }, belt: ['sash', '#ffe9b0'], feet: ['bare'], len: 0.56, folds: 10 }),
  elder1: man({ scale: 0.98, skin: S1, hair: ['shaved', G2], beard: ['long', G2], brow: G1, lines: true, tunic: { c: '#e4d8bc', sleeve: 'long' }, belt: ['sash', '#8a7a5a'], hat: ['turban', '#d8c8a0', '#c4b080'], mantle: ['both', '#8f8a6a', '#f0e6cc'], len: 0.54 }),
  elder2: man({ scale: 1.0, wide: 1.06, belly: 0.5, skin: S3, hair: ['shaved', G1], beard: ['full', G1], brow: G1, lines: true, tunic: { c: '#d8c8a8', sleeve: 'long' }, belt: ['sash', '#6a4a3a'], hat: ['turban', '#a85a48', '#c4745c'], mantle: ['left', '#d8b87a', '#7a4a30'], len: 0.54 }),
  elder3: man({ scale: 0.96, skin: S2, hair: ['shaved', B1], beard: ['long', '#6a5a4c'], lines: true, tunic: { c: '#f0e8d4', sleeve: 'long' }, belt: ['sash', '#4a5a72'], hat: ['turban', '#eee4cc', '#dccdaa'], mantle: ['both', '#6a7a8f', '#f0e8d4'], len: 0.54 }),
  elder4: man({ scale: 1.02, skin: S3, hair: ['shaved', B0], beard: ['full', B0], browK: 1.3, tunic: { c: '#e8dcc0', sleeve: 'long' }, belt: ['sash', '#8a5a3a'], hat: ['turban', '#6a7a5a', '#82926e'], mantle: ['both', '#b88a6a', '#f0e0c0'], len: 0.54 }),
  priest1: priest({ scale: 1.0, skin: S2, hair: ['shaved', B1], beard: ['full', B1] }), priest2: priest({ scale: 0.97, skin: S3, hair: ['shaved', G1], beard: ['long', G1], brow: G1, lines: true }), priest3: priest({ scale: 1.03, skin: S4, hair: ['shaved', B0], beard: ['short', B0] }),
  roman1: soldier({ scale: 1.03, skin: S1, hair: ['shaved', B3] }), roman2: soldier({ scale: 1.0, skin: S4, hair: ['shaved', B0], beard: ['stubble', B0] }), roman3: soldier({ scale: 0.98, wide: 1.1, skin: S2 }),
  // ---- 各國來的客人（徒 2:9–11）----
  parthian: man({ scale: 1.04, skin: S2, hair: ['wavy', B0], beard: ['full', B0], browK: 1.2, tunic: { c: '#b84f3e', hem: '#e8c060', sleeve: 'long', clavi: '#e8c060' }, belt: ['leather', '#5a3420'], hat: ['parthian', '#e8d6a8', '#d9a440'], legs: ['baggy', '#4f7a86'], feet: ['boot', '#7a4a30'], len: 0.3 }),
  egypt: man({ scale: 1.0, wide: 0.96, skin: S5, hair: ['shaved', B0], beard: null, earring: true, tunic: { c: '#ffffff', hem: '#3f8a94', sleeve: 'half' }, belt: ['sash', '#3f8a94', '#e0b04a'], extra: [['necklace', '#e0b04a']], len: 0.5 }),
  rome: man({ scale: 1.02, belly: 0.4, skin: S1, hair: ['roman', B3], beard: null, tunic: { c: '#fbf6ea', clavi: '#8a3f5a', sleeve: 'short' }, belt: null, extra: [['toga', '#f7f0de', '#8a3f5a']], len: 0.48 }),
  crete: man({ scale: 0.99, skin: S3, hair: ['wavy', B1], beard: ['short', B1], tunic: { c: '#6f98b4', hem: '#f4ead2', sleeve: 'short' }, belt: ['rope', '#e8d8b0'], hat: ['petasos', '#c9a46a'], extra: [['bag', '#7a5238']], len: 0.36 }),
  arab: man({ scale: 1.0, skin: S4, hair: ['shaved', B0], beard: ['short', B0], tunic: { c: '#e8d2a4', sleeve: 'long' }, belt: ['sash', '#a8483a', '#e8d2a4'], hat: ['keff', '#f4ead2', '#3a2a20', '#a8483a'], mantle: ['both', '#8a5f42', '#e8d2a4'], len: 0.54 }),
  phrygia: man({ scale: 0.98, skin: S2, hair: ['wavy', B2], beard: ['full', B2], tunic: { c: '#8a6f9a', hem: '#e8c98a', sleeve: 'long' }, belt: ['leather', '#7a4a30'], hat: ['phrygian', '#b84f3e'], legs: ['baggy', '#d8b87a'], feet: ['boot', '#8a5a38'], len: 0.34 }),
  // ---- 第二週的人 ----
  saul: man({ scale: 0.97, wide: 0.96, skin: S2, jaw: 0.2, hair: ['wavy', '#4a2a1a'], beard: ['short', '#4a2a1a'], browK: 1.35, eyeK: 1.05, tunic: { c: '#ece2cc', clavi: '#3f4a63', sleeve: 'half' }, belt: ['leather', '#5a3a26'], mantle: ['both', '#4c5a78', '#d8c8a0'], len: 0.48 }),
  lib1: greek({ scale: 1.02, wide: 1.04, skin: S2, hair: ['roman', G1], beard: ['short', G1], brow: '#6f655a', browK: 1.2, tunic: { c: '#e9dcc0', clavi: '#7a5a72' }, mantle: ['left', '#8a6f86', '#e9dcc0'], len: 0.47 }),
  lib2: greek({ scale: 0.98, belly: 0.4, skin: S3, hair: ['crown', B1], beard: ['full', B1], tunic: { c: '#d9c8a0', clavi: '#5a6a4a' }, mantle: ['both', '#a8875a', '#5a4632'], len: 0.47 }),
  wit1: man({ scale: 0.97, wide: 0.93, skin: S3, jaw: 0.22, hair: ['wavy', B1], beard: ['stubble', B1], tunic: { c: '#b8a888', clavi: '#5f5a4a' }, belt: ['rope', '#7a6248'], mantle: ['left', '#7f7a68', '#c8b890'] }),
  wit2: man({ scale: 1.01, wide: 1.06, skin: S2, hair: ['shaved', B2], beard: ['full', B2], tunic: { c: '#c8a888' }, belt: ['leather', '#5a3a26'], hat: ['turban', '#a89878', '#8a7a5c'] }),
  magus: man({ scale: 1.05, wide: 1.04, skin: S2, jaw: 0.22, hair: ['wavy', B0], beard: ['long', B0], browK: 1.3, nose: 1.15, earring: true, tunic: { c: '#5c4a86', hem: '#e0b04a', clavi: '#e0b04a', sleeve: 'long' }, belt: ['sash', '#c8553c', '#e0b04a'], hat: ['turban', '#c8553c', '#e0b04a'], mantle: ['both', '#2f6f78', '#e0b04a'], extra: [['necklace', '#e0b04a']], len: 0.55 }),
  ethiop: man({ scale: 1.05, wide: 1.03, skin: S5, hair: ['shaved', B0], beard: null, eyeK: 1.05, eye: '#3a2418', earring: true, tunic: { c: '#fdf8ec', hem: '#d9a440', sleeve: 'long' }, belt: ['sash', '#2f7f84', '#e0b04a'], hat: ['turban', '#fbf2dc', '#d9a440'], mantle: ['left', '#a8403a', '#e0b04a'], tassel: false /* 衣角的繸子是猶太人的記號（民 15:38） */, extra: [['necklace', '#e0b04a']], len: 0.55 }),
  driver: man({ scale: 0.98, skin: S5, hair: ['shaved', B0], beard: ['stubble', B0], tunic: { c: '#d8b878', sleeve: 'short', hem: '#2f7f84' }, belt: ['leather', '#5a3420'], len: 0.36 }),
  tirzah: { ...kid, scale: 0.7, skin: S3, hair: ['braids', B0], band: '#d9a440', lash: true, eye: '#4a3322', tunic: { c: '#c8705a', hem: '#f0d8a0', sleeve: 'half' }, belt: ['sash', '#4a6a5c'], len: 0.39, flare: 1.14 },
  saba: man({ scale: 0.95, skin: S3, hair: ['shaved', G2], beard: ['full', G2], brow: G1, lines: true, nose: 1.15, tunic: { c: '#a8a07a', clavi: '#6a4a3a', sleeve: 'half' }, belt: ['rope', '#7a5a40'], hat: ['keff', '#e8d8b4', '#8a4a3a'], mantle: ['left', '#8f5f4a', '#e8d8b4'], lean: 0.08 }),
  // ---- 小故事裡的人 ----
  sight: man({ scale: 1.0, wide: 0.94, skin: S3, hair: ['curly', B1], beard: ['short', B1], eyeK: 1.12, eye: '#4a5a52', tunic: { c: '#c9bfa0', clavi: '#4f7d8a', sleeve: 'short', patch: [[0.7, -0.2, 0.34, '#a8b4a4']] }, belt: ['rope', '#7a6248'], mantle: ['left', '#5f8f9c', '#efe4c8'], feet: ['bare'], len: 0.42 }),
  bearer: man({ scale: 0.95, wide: 1.12, skin: S4, hair: ['shaved', G1], beard: ['full', G1], brow: '#6f655a', lines: true, tunic: { c: '#b8856a', sleeve: 'short', clavi: '#5a4a3a' }, belt: ['leather', '#5a3a26'], hat: ['turban', '#e4d6b4', '#b8a078'], len: 0.4 }),
  samwoman: woman({ scale: 0.99, skin: S3, hair: ['parted', B0], eyeK: 1.04, tunic: { c: '#4f7a72', hem: '#e8c070', sleeve: 'half' }, belt: ['sash', '#c8703f', '#e8c070'], hat: ['veil', '#d8a24e', '#8a4a34'], earring: true, extra: [['necklace', '#c8553c']] }),
  libya: woman({ scale: 1.0, skin: S5, hair: ['parted', B0], eye: '#3a2418', tunic: { c: '#e0a04a', hem: '#6a3a5a', sleeve: 'half' }, belt: ['sash', '#6a3a5a', '#f0d8a0'], hat: ['turban', '#c8553c', '#e0a04a'], earring: true, extra: [['necklace', '#e8c060']] }),
};
// 路上的人：同一套身體、同一份動作，一次畫很多個。白色的衣服會染成不同顏色
export const CROWD = {
  man1: man({ tunic: { c: '#ffffff', clavi: '#8a4a34' }, belt: ['sash', '#a07a50'], hair: ['curly', B1], beard: ['short', B1] }),
  man2: man({ skin: S3, tunic: { c: '#f3ead6', clavi: '#4a5a6a' }, belt: ['rope', '#7a5a40'], hair: ['curly', B0], beard: ['full', B0], mantle: ['left', '#ffffff', '#7a5a48'] }),
  man3: man({ skin: S4, tunic: { c: '#ffffff' }, belt: ['leather', '#5a3a26'], hair: ['shaved', B0], beard: ['short', B0], hat: ['turban', '#efe2c4', '#d9c498'], len: 0.4 }),
  elder: man({ skin: S1, hair: ['shaved', G2], beard: ['long', G2], brow: G1, tunic: { c: '#f3ead6', sleeve: 'long' }, belt: ['sash', '#a08a60'], hat: ['turban', '#f0e6d0', '#ddd0b0'], mantle: ['both', '#ffffff', '#5a6a8a'], len: 0.54, lean: 0.1 }),
  woman1: woman({ tunic: { c: '#f0e2c8', sleeve: 'long', hem: '#9a5a48' }, hat: ['veil', '#ffffff', '#f4e8cc'] }),
  woman2: woman({ skin: S3, tunic: { c: '#ffffff', sleeve: 'half' }, belt: ['sash', '#8a5a4a'], hat: ['veil', '#f2e6cf', '#a8653f'], mantle: null }),
  traveler: man({ skin: S2, hair: ['wavy', B2], beard: ['full', B2], tunic: { c: '#ffffff', hem: '#d9b070', sleeve: 'long' }, belt: ['leather', '#6a452e'], hat: ['keff', '#f0e4c8', '#6a452e'], extra: [['bag', '#8a5f40']] }),
  boy: { ...kid, scale: 0.7, skin: S3, hair: ['curly', B0], few: true, tunic: { c: '#ffffff', sleeve: 'short' }, belt: ['rope', '#7a5a40'], feet: ['bare'] },
  girl: { ...kid, scale: 0.68, skin: S2, hair: ['braids', B1], band: '#c8705a', lash: true, tunic: { c: '#ffffff', sleeve: 'short' }, belt: ['rope', '#a8653f'], len: 0.38 },
  priest: priest({}),
};
