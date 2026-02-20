class Cube {
  /*
   * W(4)
   * G(0) R(1) B(2) O(3)
   * Y(5)
   */

  constructor() {
    this.N = 3;
    this.colorMap = ["G", "R", "B", "O", "W", "Y"];
    this.dirMap = ["F", "R", "B", "L", "U", "D"];
    // Create 6 sides, each a 3x3 grid
    this.arr = Array.from({ length: 6 }, (_, color) =>
      Array.from({ length: this.N }, () =>
        Array(this.N).fill(this.colorMap[color]),
      ),
    );
  }

  resetCube() {
    for (let color = 0; color < 6; color++) {
      for (let i = 0; i < this.N; i++) {
        for (let j = 0; j < this.N; j++) {
          this.arr[color][i][j] = this.colorMap[color];
        }
      }
    }
  }

  isSolved() {
    return this.arr.every((side, color) =>
      side.every((row) =>
        row.every((sticker) => sticker === this.colorMap[color]),
      ),
    );
  }

  // --- ROTATION UTILITIES ---

  clockwiseTurn(side) {
    // Transpose
    for (let i = 0; i < this.N; i++) {
      for (let j = 0; j <= i; j++) {
        [side[i][j], side[j][i]] = [side[j][i], side[i][j]];
      }
    }
    // Horizontal Flip
    side.forEach((row) => row.reverse());
  }

  antiClockwiseTurn(side) {
    // Transpose
    for (let i = 0; i < this.N; i++) {
      for (let j = 0; j <= i; j++) {
        [side[i][j], side[j][i]] = [side[j][i], side[i][j]];
      }
    }
    // Vertical Flip
    for (let i = 0; i < Math.floor(this.N / 2); i++) {
      [side[i], side[this.N - 1 - i]] = [side[this.N - 1 - i], side[i]];
    }
  }

  /* U-move */
  moveU() {
    // Top face rotates 90 degrees clockwise
    this.clockwiseTurn(this.arr[4]);
    // Snapshot of the front face's top row
    let temp = [...this.arr[0][0]];
    // Cycle top rows: Front <- Right <- Back <- Left <- Front
    this.arr[0][0] = [...this.arr[1][0]];
    this.arr[1][0] = [...this.arr[2][0]];
    this.arr[2][0] = [...this.arr[3][0]];
    this.arr[3][0] = temp;
  }

  /* U'-move */
  moveUp() {
    this.antiClockwiseTurn(this.arr[4]);
    let temp = [...this.arr[3][0]];
    this.arr[3][0] = [...this.arr[2][0]];
    this.arr[2][0] = [...this.arr[1][0]];
    this.arr[1][0] = [...this.arr[0][0]];
    this.arr[0][0] = temp;
  }

  /* R-move */
  moveR() {
    this.clockwiseTurn(this.arr[1]);
    // Column snapshots
    const up = [this.arr[4][0][2], this.arr[4][1][2], this.arr[4][2][2]];
    const back = [this.arr[2][0][0], this.arr[2][1][0], this.arr[2][2][0]];
    const down = [this.arr[5][0][2], this.arr[5][1][2], this.arr[5][2][2]];
    const front = [this.arr[0][0][2], this.arr[0][1][2], this.arr[0][2][2]];

    // D -> F
    for (let i = 0; i < 3; i++) this.arr[0][i][2] = down[i];
    // F -> U
    for (let i = 0; i < 3; i++) this.arr[4][i][2] = front[i];
    // U -> B (reversed)
    for (let i = 0; i < 3; i++) this.arr[2][i][0] = up[2 - i];
    // B -> D (reversed)
    for (let i = 0; i < 3; i++) this.arr[5][i][2] = back[2 - i];
  }

  /* R'-move */
  moveRp() {
    this.antiClockwiseTurn(this.arr[1]);
    const up = [this.arr[4][0][2], this.arr[4][1][2], this.arr[4][2][2]];
    const back = [this.arr[2][0][0], this.arr[2][1][0], this.arr[2][2][0]];
    const down = [this.arr[5][0][2], this.arr[5][1][2], this.arr[5][2][2]];
    const front = [this.arr[0][0][2], this.arr[0][1][2], this.arr[0][2][2]];

    for (let i = 0; i < 3; i++) this.arr[0][i][2] = up[i];
    for (let i = 0; i < 3; i++) this.arr[5][i][2] = front[i];
    for (let i = 0; i < 3; i++) this.arr[2][i][0] = down[2 - i];
    for (let i = 0; i < 3; i++) this.arr[4][i][2] = back[2 - i];
  }

  /* L-move */
  moveL() {
    this.clockwiseTurn(this.arr[3]);
    const up = [this.arr[4][0][0], this.arr[4][1][0], this.arr[4][2][0]];
    const front = [this.arr[0][0][0], this.arr[0][1][0], this.arr[0][2][0]];
    const down = [this.arr[5][0][0], this.arr[5][1][0], this.arr[5][2][0]];
    const back = [this.arr[2][0][2], this.arr[2][1][2], this.arr[2][2][2]];

    for (let i = 0; i < 3; i++) this.arr[0][i][0] = up[i];
    for (let i = 0; i < 3; i++) this.arr[5][i][0] = front[i];
    for (let i = 0; i < 3; i++) this.arr[2][i][2] = down[2 - i];
    for (let i = 0; i < 3; i++) this.arr[4][i][0] = back[2 - i];
  }

  /* L'-move */
  moveLp() {
    this.antiClockwiseTurn(this.arr[3]);
    const up = [this.arr[4][0][0], this.arr[4][1][0], this.arr[4][2][0]];
    const front = [this.arr[0][0][0], this.arr[0][1][0], this.arr[0][2][0]];
    const down = [this.arr[5][0][0], this.arr[5][1][0], this.arr[5][2][0]];
    const back = [this.arr[2][0][2], this.arr[2][1][2], this.arr[2][2][2]];

    for (let i = 0; i < 3; i++) this.arr[4][i][0] = front[i];
    for (let i = 0; i < 3; i++) this.arr[0][i][0] = down[i];
    for (let i = 0; i < 3; i++) this.arr[5][i][0] = back[2 - i];
    for (let i = 0; i < 3; i++) this.arr[2][i][2] = up[2 - i];
  }

  /* F-move */
  moveF() {
    // Rotate front face
    this.clockwiseTurn(this.arr[0]);

    // Capture affected stickers (snapshots)
    const up = [this.arr[4][2][0], this.arr[4][2][1], this.arr[4][2][2]];
    const right = [this.arr[1][0][0], this.arr[1][1][0], this.arr[1][2][0]];
    const down = [this.arr[5][0][0], this.arr[5][0][1], this.arr[5][0][2]];
    const left = [this.arr[3][0][2], this.arr[3][1][2], this.arr[3][2][2]];

    for (let i = 0; i < 3; i++) this.arr[1][i][0] = up[i]; // U row -> R col
    for (let i = 0; i < 3; i++) this.arr[5][0][i] = right[2 - i]; // R col -> D row (rev)
    for (let i = 0; i < 3; i++) this.arr[3][i][2] = down[i]; // D row -> L col
    for (let i = 0; i < 3; i++) this.arr[4][2][i] = left[2 - i]; // L col -> U row (rev)
  }

  moveFp() {
    this.antiClockwiseTurn(this.arr[0]);
    const up = [this.arr[4][2][0], this.arr[4][2][1], this.arr[4][2][2]];
    const right = [this.arr[1][0][0], this.arr[1][1][0], this.arr[1][2][0]];
    const down = [this.arr[5][0][0], this.arr[5][0][1], this.arr[5][0][2]];
    const left = [this.arr[3][0][2], this.arr[3][1][2], this.arr[3][2][2]];

    for (let i = 0; i < 3; i++) this.arr[4][2][i] = right[i];
    for (let i = 0; i < 3; i++) this.arr[3][i][2] = up[2 - i];
    for (let i = 0; i < 3; i++) this.arr[5][0][i] = left[i];
    for (let i = 0; i < 3; i++) this.arr[1][i][0] = down[2 - i];
  }

  /* M-move (Middle slice between L and R) */
  moveM() {
    const up = [this.arr[4][0][1], this.arr[4][1][1], this.arr[4][2][1]];
    const front = [this.arr[0][0][1], this.arr[0][1][1], this.arr[0][2][1]];
    const down = [this.arr[5][0][1], this.arr[5][1][1], this.arr[5][2][1]];
    const back = [this.arr[2][0][1], this.arr[2][1][1], this.arr[2][2][1]];

    for (let i = 0; i < 3; i++) this.arr[0][i][1] = up[i];
    for (let i = 0; i < 3; i++) this.arr[5][i][1] = front[i];
    for (let i = 0; i < 3; i++) this.arr[2][i][1] = down[2 - i];
    for (let i = 0; i < 3; i++) this.arr[4][i][1] = back[2 - i];
  }

  moveMp() {
    const up = [this.arr[4][0][1], this.arr[4][1][1], this.arr[4][2][1]];
    const front = [this.arr[0][0][1], this.arr[0][1][1], this.arr[0][2][1]];
    const down = [this.arr[5][0][1], this.arr[5][1][1], this.arr[5][2][1]];
    const back = [this.arr[2][0][1], this.arr[2][1][1], this.arr[2][2][1]];

    for (let i = 0; i < 3; i++) this.arr[4][i][1] = front[i];
    for (let i = 0; i < 3; i++) this.arr[0][i][1] = down[i];
    for (let i = 0; i < 3; i++) this.arr[5][i][1] = back[2 - i];
    for (let i = 0; i < 3; i++) this.arr[2][i][1] = up[2 - i];
  }

  /* D-move (Down face) */
  moveD() {
    this.clockwiseTurn(this.arr[5]);
    let temp = [...this.arr[0][2]];
    this.arr[0][2] = [...this.arr[3][2]];
    this.arr[3][2] = [...this.arr[2][2]];
    this.arr[2][2] = [...this.arr[1][2]];
    this.arr[1][2] = temp;
  }

  moveDp() {
    this.antiClockwiseTurn(this.arr[5]);
    let temp = [...this.arr[0][2]];
    this.arr[0][2] = [...this.arr[1][2]];
    this.arr[1][2] = [...this.arr[2][2]];
    this.arr[2][2] = [...this.arr[3][2]];
    this.arr[3][2] = temp;
  }

  /* E-move (Equatorial slice between U and D) */
  moveE() {
    const front = [...this.arr[0][1]];
    const right = [...this.arr[1][1]];
    const back = [...this.arr[2][1]];
    const left = [...this.arr[3][1]];

    this.arr[1][1] = front;
    this.arr[2][1] = right;
    this.arr[3][1] = back;
    this.arr[0][1] = left;
  }

  moveEp() {
    const front = [...this.arr[0][1]];
    const right = [...this.arr[1][1]];
    const back = [...this.arr[2][1]];
    const left = [...this.arr[3][1]];

    this.arr[0][1] = left;
    this.arr[3][1] = back;
    this.arr[2][1] = right;
    this.arr[1][1] = front;
  }

  /* Wide Moves */
  moveWideR() {
    this.moveR();
    this.moveMp();
  }

  moveWideRp() {
    this.moveRp();
    this.moveM();
  }

  toString() {
    // Flattens the 3D array into a single sequence of characters
    return this.arr.flat(2).join("");
  }

  scramble(scrambledFaces) {
    this.arr = scrambledFaces;
  }
}

export default Cube;
