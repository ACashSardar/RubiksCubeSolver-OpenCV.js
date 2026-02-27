import java.util.*;

/**
 * Rubik's Cube Validator using Kociemba's verification method.
 *
 * Face order: [F=0, R=1, B=2, L=3, U=4, D=5]
 * Each face is a 3x3 matrix (row-major): String[3][3]
 * Centers define the color identity of each face.
 *
 * Checks performed:
 *  1. Correct structure (6 faces, 3x3 each)
 *  2. Each color appears exactly 9 times
 *  3. All 8 corner cubies exist exactly once
 *  4. Corner orientation sum ≡ 0 (mod 3)  — detects twisted corners
 *  5. All 12 edge cubies exist exactly once
 *  6. Edge orientation sum ≡ 0 (mod 2)    — detects flipped edges
 *  7. Permutation parity: corner parity == edge parity
 */
public class CubeValidator {

    private static final int F = 0, R = 1, B = 2, L = 3, U = 4, D = 5;

    public static class ValidationResult {
        public final boolean valid;
        public final String error;

        private ValidationResult(boolean valid, String error) {
            this.valid = valid;
            this.error = error;
        }

        public static ValidationResult ok() {
            return new ValidationResult(true, null);
        }

        public static ValidationResult fail(String message) {
            return new ValidationResult(false, message);
        }

        @Override
        public String toString() {
            return valid ? "{ valid: true }" : "{ valid: false, error: \"" + error + "\" }";
        }
    }

    /**
     * Validates a scrambled Rubik's cube state.
     *
     * @param faces String[6][3][3] — 6 faces, each a 3x3 grid of color strings.
     *              Face order: F, R, B, L, U, D
     * @return ValidationResult with valid=true or valid=false and an error message.
     */
    public static ValidationResult validate(String[][][] faces) {

        // ── 1. Structure check ────────────────────────────────────────────────
        if (faces == null || faces.length != 6) {
            return ValidationResult.fail("Cube must have exactly 6 faces.");
        }
        for (int f = 0; f < 6; f++) {
            if (faces[f] == null || faces[f].length != 3) {
                return ValidationResult.fail("Face " + f + " must have 3 rows.");
            }
            for (int row = 0; row < 3; row++) {
                if (faces[f][row] == null || faces[f][row].length != 3) {
                    return ValidationResult.fail("Face " + f + ", row " + row + " must have 3 columns.");
                }
            }
        }

        // ── 2. Color count check ──────────────────────────────────────────────
        String[] centerColors = new String[6];
        for (int f = 0; f < 6; f++) {
            centerColors[f] = faces[f][1][1];
        }

        // All 6 centers must be unique
        Set<String> uniqueColors = new HashSet<>(Arrays.asList(centerColors));
        if (uniqueColors.size() != 6) {
            return ValidationResult.fail("Centers must all have distinct colors. Found duplicate center colors.");
        }

        // Map color string → face index
        Map<String, Integer> colorToFace = new HashMap<>();
        for (int f = 0; f < 6; f++) {
            colorToFace.put(centerColors[f], f);
        }

        // Count and validate each sticker
        Map<String, Integer> colorCount = new HashMap<>();
        for (int f = 0; f < 6; f++) {
            for (int row = 0; row < 3; row++) {
                for (int col = 0; col < 3; col++) {
                    String color = faces[f][row][col];
                    if (!colorToFace.containsKey(color)) {
                        return ValidationResult.fail(
                            "Unknown color \"" + color + "\" at face " + f + " [" + row + "][" + col + "]. Not a center color.");
                    }
                    colorCount.merge(color, 1, Integer::sum);
                }
            }
        }
        for (String color : uniqueColors) {
            if (colorCount.getOrDefault(color, 0) != 9) {
                return ValidationResult.fail(
                    "Color \"" + color + "\" appears " + colorCount.get(color) + " times instead of 9.");
            }
        }

        // ── Helper: sticker → face index ─────────────────────────────────────
        // s(f, r, c) returns the face-index that the sticker color belongs to
        // We'll use a lambda-friendly inner method via a small interface below.

        // ── 3 & 4. Corner cubies + orientation ───────────────────────────────
        //
        // Each corner: 3 sticker positions [face, row, col]
        // First sticker is always on U or D face (canonical axis).
        // Orientation = which slot (0, 1, or 2) holds the U/D color.
        //
        int[][][] cornerStickers = {
            {{U,2,2}, {F,0,2}, {R,0,0}}, // UFR
            {{U,0,2}, {R,0,2}, {B,0,0}}, // UBR
            {{U,0,0}, {B,0,2}, {L,0,0}}, // UBL
            {{U,2,0}, {L,0,2}, {F,0,0}}, // UFL
            {{D,0,2}, {R,2,0}, {F,2,2}}, // DFR
            {{D,2,2}, {B,2,0}, {R,2,2}}, // DBR
            {{D,2,0}, {L,2,2}, {B,2,2}}, // DBL
            {{D,0,0}, {F,2,0}, {L,2,0}}, // DFL
        };

        int cornerOriSum = 0;
        String[] cornerIds = new String[8];

        for (int i = 0; i < 8; i++) {
            int[] faceIdx = new int[3];
            for (int k = 0; k < 3; k++) {
                int cf = cornerStickers[i][k][0];
                int cr = cornerStickers[i][k][1];
                int cc = cornerStickers[i][k][2];
                faceIdx[k] = colorToFace.get(faces[cf][cr][cc]);
            }

            // Identity = sorted triple
            int[] sorted = faceIdx.clone();
            Arrays.sort(sorted);
            cornerIds[i] = sorted[0] + "," + sorted[1] + "," + sorted[2];

            // Orientation: which slot holds U or D color?
            int ori = -1;
            for (int k = 0; k < 3; k++) {
                if (faceIdx[k] == U || faceIdx[k] == D) {
                    ori = k;
                    break;
                }
            }
            if (ori == -1) {
                return ValidationResult.fail("Corner " + i + " has no U/D sticker — impossible state.");
            }
            cornerOriSum += ori;
        }

        // All 8 corners must be distinct
        Set<String> cornerSet = new HashSet<>(Arrays.asList(cornerIds));
        if (cornerSet.size() != 8) {
            return ValidationResult.fail("Duplicate or missing corner cubies detected.");
        }

        // Corner orientation sum must be divisible by 3
        if (cornerOriSum % 3 != 0) {
            return ValidationResult.fail(
                "Invalid corner orientation (sum=" + cornerOriSum + "). One or more corners are twisted.");
        }

        // ── 5 & 6. Edge cubies + orientation ─────────────────────────────────
        //
        // Each edge: 2 sticker positions. First sticker is canonical.
        // U/D edges:  oriented if U/D color is on U/D face.
        // M-layer:    oriented if F/B color is on F/B face.
        //
        int[][][] edgeStickers = {
            {{U,2,1}, {F,0,1}}, // UF
            {{U,1,2}, {R,0,1}}, // UR
            {{U,0,1}, {B,0,1}}, // UB
            {{U,1,0}, {L,0,1}}, // UL
            {{D,0,1}, {F,2,1}}, // DF
            {{D,1,2}, {R,2,1}}, // DR
            {{D,2,1}, {B,2,1}}, // DB
            {{D,1,0}, {L,2,1}}, // DL
            {{F,1,2}, {R,1,0}}, // FR  (M-layer)
            {{B,1,0}, {R,1,2}}, // BR  (M-layer)
            {{B,1,2}, {L,1,0}}, // BL  (M-layer)
            {{F,1,0}, {L,1,2}}, // FL  (M-layer)
        };

        int edgeOriSum = 0;
        String[] edgeIds = new String[12];

        for (int i = 0; i < 12; i++) {
            int canonicalFace = edgeStickers[i][0][0]; // face of first sticker position

            int fa = colorToFace.get(faces[edgeStickers[i][0][0]][edgeStickers[i][0][1]][edgeStickers[i][0][2]]);
            int fb = colorToFace.get(faces[edgeStickers[i][1][0]][edgeStickers[i][1][1]][edgeStickers[i][1][2]]);

            // Identity = sorted pair
            int lo = Math.min(fa, fb), hi = Math.max(fa, fb);
            edgeIds[i] = lo + "," + hi;

            // Orientation
            int ori;
            if (canonicalFace == U || canonicalFace == D) {
                // U/D edge: oriented if the color in the U/D slot is actually U or D
                ori = (fa == U || fa == D) ? 0 : 1;
            } else {
                // M-layer edge: oriented if the color in the F/B slot is F or B
                ori = (fa == F || fa == B) ? 0 : 1;
            }
            edgeOriSum += ori;
        }

        // All 12 edges must be distinct
        Set<String> edgeSet = new HashSet<>(Arrays.asList(edgeIds));
        if (edgeSet.size() != 12) {
            return ValidationResult.fail("Duplicate or missing edge cubies detected.");
        }

        // Edge orientation sum must be divisible by 2
        if (edgeOriSum % 2 != 0) {
            return ValidationResult.fail(
                "Invalid edge orientation (sum=" + edgeOriSum + "). One or more edges are flipped.");
        }

        // ── 7. Permutation parity ─────────────────────────────────────────────
        //
        // Corner parity must equal edge parity.
        //
        String[] sortedCornerIds = cornerIds.clone();
        Arrays.sort(sortedCornerIds);
        int[] cornerPerm = new int[8];
        for (int i = 0; i < 8; i++) {
            cornerPerm[i] = Arrays.asList(sortedCornerIds).indexOf(cornerIds[i]);
        }

        String[] sortedEdgeIds = edgeIds.clone();
        Arrays.sort(sortedEdgeIds);
        int[] edgePerm = new int[12];
        for (int i = 0; i < 12; i++) {
            edgePerm[i] = Arrays.asList(sortedEdgeIds).indexOf(edgeIds[i]);
        }

        int cornerParity = permParity(cornerPerm);
        int edgeParity   = permParity(edgePerm);

        if (cornerParity != edgeParity) {
            return ValidationResult.fail(
                "Permutation parity error. The cube cannot be solved (e.g., two pieces are swapped).");
        }

        // ── All checks passed ─────────────────────────────────────────────────
        return ValidationResult.ok();
    }

    /** Compute parity of a permutation: 0 = even, 1 = odd. */
    private static int permParity(int[] perm) {
        boolean[] visited = new boolean[perm.length];
        int parity = 0;
        for (int i = 0; i < perm.length; i++) {
            if (!visited[i]) {
                int cycleLen = 0;
                int j = i;
                while (!visited[j]) {
                    visited[j] = true;
                    j = perm[j];
                    cycleLen++;
                }
                if (cycleLen % 2 == 0) parity ^= 1;
            }
        }
        return parity;
    }

    // ── Example usage ─────────────────────────────────────────────────────────
    public static void main(String[] args) {
        // Color scheme: F=G, R=R, B=O, L=B, U=W, D=Y
        String[][][] solved = {
            {{"G","G","G"},{"G","G","G"},{"G","G","G"}}, // F
            {{"R","R","R"},{"R","R","R"},{"R","R","R"}}, // R
            {{"O","O","O"},{"O","O","O"},{"O","O","O"}}, // B
            {{"B","B","B"},{"B","B","B"},{"B","B","B"}}, // L
            {{"W","W","W"},{"W","W","W"},{"W","W","W"}}, // U
            {{"Y","Y","Y"},{"Y","Y","Y"},{"Y","Y","Y"}}, // D
        };
        System.out.println("Solved cube:         " + validate(solved));

        // Twisted corner: manually rotate UFR corner CW
        // Cycle: U[2][2] <- R[0][0] <- F[0][2] <- U[2][2]
        String[][][] twistedCorner = deepCopy(solved);
        String tmp = twistedCorner[U][2][2];
        twistedCorner[U][2][2] = twistedCorner[R][0][0];
        twistedCorner[R][0][0] = twistedCorner[F][0][2];
        twistedCorner[F][0][2] = tmp;
        System.out.println("Twisted corner:      " + validate(twistedCorner));

        // Flipped edge: flip UF edge
        String[][][] flippedEdge = deepCopy(solved);
        String tmp2 = flippedEdge[U][2][1];
        flippedEdge[U][2][1] = flippedEdge[F][0][1];
        flippedEdge[F][0][1] = tmp2;
        System.out.println("Flipped edge:        " + validate(flippedEdge));

        // Swapped corners: swap UFR and UBR corners
        String[][][] swappedCorners = deepCopy(solved);
        // Swap U stickers
        String t1 = swappedCorners[U][2][2]; swappedCorners[U][2][2] = swappedCorners[U][0][2]; swappedCorners[U][0][2] = t1;
        // Swap side stickers
        String t2 = swappedCorners[F][0][2]; swappedCorners[F][0][2] = swappedCorners[B][0][0]; swappedCorners[B][0][0] = t2;
        String t3 = swappedCorners[R][0][0]; swappedCorners[R][0][0] = swappedCorners[R][0][2]; swappedCorners[R][0][2] = t3;
        System.out.println("Swapped corners:     " + validate(swappedCorners));
    }

    private static String[][][] deepCopy(String[][][] original) {
        String[][][] copy = new String[6][3][3];
        for (int f = 0; f < 6; f++)
            for (int r = 0; r < 3; r++)
                copy[f][r] = original[f][r].clone();
        return copy;
    }
}