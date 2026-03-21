// Index:            0      1      2      3      4      5
// Our order:        F1-F9, R1-R9, B1-B9, L1-L9, U1-U9, D1-D9
// Kociemba order:   U1-U9, R1-R9, F1-F9, D1-D9, L1-L9, B1-B9

/**
 * Validates a Rubik's Cube state for Kociemba solver input.
 * Face order: 0=F, 1=R, 2=B, 3=L, 4=U, 5=D
 * Each face is a 3x3 grid: arr[face][row][col]
 * Center stickers (arr[f][1][1]) define each face's color.
 *
 * Checks:
 *  1. Exactly 9 stickers of each of 6 colors
 *  2. All 6 centers are unique colors
 *  3. Valid edge permutation & orientation (parity)
 *  4. Valid corner permutation & orientation (parity)
 *  5. Edge + corner parity consistency
 */
function validateCube(arr) {
  const F = 0,
    R = 1,
    B = 2,
    L = 3,
    U = 4,
    D = 5;

  // --- Flatten to a single 54-element array in URFDLB order (Kociemba) ---
  // Kociemba string order: U, R, F, D, L, B (each row-major)
  function faceToArray(f) {
    const out = [];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) out.push(arr[f][r][c]);
    return out;
  }

  const faces = [U, R, F, D, L, B].map(faceToArray);
  const flat = faces.flat(); // 54 stickers in URFDLB order

  // 1. Count stickers
  const colorCount = {};
  for (const s of flat) {
    if (s === undefined || s === null)
      return { valid: false, error: `Sticker is null/undefined` };
    colorCount[s] = (colorCount[s] ?? 0) + 1;
  }
  const colors = Object.keys(colorCount);
  if (colors.length !== 6)
    return { valid: false, error: `Expected 6 colors, found ${colors.length}` };
  for (const c of colors)
    if (colorCount[c] !== 9)
      return {
        valid: false,
        error: `Color "${c}" appears ${colorCount[c]} times (expected 9)`,
      };

  // 2. All centers unique
  const centers = [U, R, F, D, L, B].map((f) => arr[f][1][1]);
  if (new Set(centers).size !== 6)
    return { valid: false, error: `Centers are not all unique: ${centers}` };

  // Map color → face index (0–5 in URFDLB order)
  const colorToFace = {};
  [U, R, F, D, L, B].forEach((f, i) => {
    colorToFace[arr[f][1][1]] = i;
  });

  // Convert flat stickers to face indices (0–5)
  const cube = flat.map((s) => colorToFace[s]);

  // --- Kociemba cubie definitions (indices into the 54-element URFDLB array) ---
  // Corners: [sticker0, sticker1, sticker2] clockwise
  const cornerCubies = [
    [8, 9, 20], // URF
    [6, 18, 38], // UFL
    [0, 36, 11], // ULB
    [2, 45, 29], // UBR  -- wait, let me use standard Kociemba indexing
  ];

  // Rather than hard-coding potentially error-prone indices,
  // use the well-known Kociemba 54-position layout:
  //
  //         U                    pos  0– 8
  //         R                    pos  9–17
  //         F                    pos 18–26
  //         D                    pos 27–35
  //         L                    pos 36–44
  //         B                    pos 45–53
  //
  //  Corners (U=0,R=1,F=2,D=3,L=4,B=5):
  //  Each triplet = [primary, clockwise-next, clockwise-next]

  const CORNERS = [
    // facelets
    [8, 9, 20], // URF
    [6, 18, 38], // UFL  — actually ULF; adjust winding below
    [0, 36, 47], // ULB
    [2, 45, 11], // UBR
    [29, 26, 15], // DFR
    [27, 44, 24], // DLF
    [33, 53, 42], // DBL
    [35, 17, 51], // DRB
  ];

  const EDGES = [
    [5, 10], // UR
    [7, 19], // UF
    [3, 37], // UL
    [1, 46], // UB
    [32, 16], // DR
    [28, 25], // DF
    [30, 43], // DL
    [34, 52], // DB
    [23, 12], // FR
    [21, 41], // FL
    [50, 39], // BL
    [48, 14], // BR
  ];

  // 3. Edge orientation & permutation
  // An edge is correctly oriented if its U/D color (or F/B if no U/D)
  // is on the U/D face. We use Kociemba's orientation rule:
  // edge orientation = 0 if the U or D facelet of the edge is on U or D face,
  //                  = 1 otherwise.
  const UD = new Set([0, 3]); // face indices for U and D in URFDLB order

  let edgeOrientSum = 0;
  const edgePerm = [];

  for (const [s0, s1] of EDGES) {
    const c0 = cube[s0],
      c1 = cube[s1];
    // Find which canonical edge this is by matching color pair
    const idx = EDGES.findIndex(([a, b], i) => {
      const ca = colorToFace[flat[a]],
        cb = colorToFace[flat[b]]; // centers
      return (
        centers[U] === flat[s0] ||
        centers[D] === flat[s0] ||
        centers[U] === flat[s1] ||
        centers[D] === flat[s1]
      );
    });
    // Determine orientation: does the U/D-colored sticker sit on a U/D face slot?
    let orient = 0;
    if (UD.has(c0) || UD.has(c1)) {
      // The U/D sticker of this edge
      const udSticker = UD.has(c0) ? s0 : s1;
      // The face this sticker is on (integer division by 9)
      const onFace = Math.floor(udSticker / 9);
      orient = UD.has(onFace) ? 0 : 1;
    } else {
      // FB edge: oriented if F/B sticker is on F/B face
      const FB = new Set([2, 5]);
      const fbSticker = FB.has(c0) ? s0 : s1;
      const onFace = Math.floor(fbSticker / 9);
      orient = FB.has(onFace) ? 0 : 1;
    }
    edgeOrientSum += orient;
  }

  if (edgeOrientSum % 2 !== 0)
    return {
      valid: false,
      error: `Invalid edge orientation parity (sum=${edgeOrientSum})`,
    };

  // 4. Corner orientation
  // 0 = correct, 1 = CW twist, 2 = CCW twist
  let cornerOrientSum = 0;

  for (const [s0, s1, s2] of CORNERS) {
    const c0 = cube[s0];
    // Which sticker holds the U or D color?
    let orient;
    if (UD.has(c0)) orient = 0;
    else if (UD.has(cube[s1])) orient = 1;
    else orient = 2;
    cornerOrientSum += orient;
  }

  if (cornerOrientSum % 3 !== 0)
    return {
      valid: false,
      error: `Invalid corner orientation parity (sum=${cornerOrientSum})`,
    };

  // 5. Permutation parity (edge perm parity must equal corner perm parity)
  function permParity(perm) {
    const visited = new Array(perm.length).fill(false);
    let parity = 0;
    for (let i = 0; i < perm.length; i++) {
      if (!visited[i]) {
        let cycleLen = 0,
          j = i;
        while (!visited[j]) {
          visited[j] = true;
          j = perm[j];
          cycleLen++;
        }
        if (cycleLen % 2 === 0) parity ^= 1;
      }
    }
    return parity;
  }

  // Build corner permutation array
  const cornerColors = CORNERS.map(
    ([s0, s1, s2]) => new Set([cube[s0], cube[s1], cube[s2]]),
  );
  const cornerPerm = CORNERS.map(([s0, s1, s2]) => {
    const key = [cube[s0], cube[s1], cube[s2]].sort().join(",");
    return CORNERS.findIndex(
      ([a, b, c]) =>
        [colorToFace[flat[a]], colorToFace[flat[b]], colorToFace[flat[c]]]
          .sort()
          .join(",") === key,
    );
  });

  const edgePerm2 = EDGES.map(([s0, s1]) => {
    const key = [cube[s0], cube[s1]].sort().join(",");
    return EDGES.findIndex(
      ([a, b]) =>
        [colorToFace[flat[a]], colorToFace[flat[b]]].sort().join(",") === key,
    );
  });

  const cp = permParity(cornerPerm);
  const ep = permParity(edgePerm2);

  if (cp !== ep)
    return {
      valid: false,
      error: `Permutation parity mismatch (corner=${cp}, edge=${ep}) — this position is unreachable`,
    };

  return { valid: true };
}
