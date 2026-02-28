import Cube from "./Cube.js";
import Roux from "./Roux.js";

let faceIdx = 0,
  src = null,
  hsv = null,
  cap = null,
  stream = null,
  preview = null,
  listOfFaces = [],
  canCapture = false;
let facesName = ["FRONT", "RIGHT", "BACK", "LEFT", "TOP", "BOTTOM"];
let video = document.getElementById("videoInput");
let status = document.getElementById("status");
let scanBtn = document.getElementById("scanBtn");
let saveBtn = document.getElementById("saveBtn");
let deleteBtn = document.getElementById("deleteBtn");
let rotateBtn = document.getElementById("rotateBtn");
let restartBtn = document.getElementById("restartBtn");
let solveBtn = document.getElementById("solveBtn");
let scannedFacesContainer = document.getElementById("scannedFacesContainer");
let stepsToPerformContainer = document.getElementById(
  "stepsToPerformContainer",
);

function onOpenCvReady() {
  status.innerText = `Cube scanner is scanning the ${facesName[faceIdx]} Face`;
  startCamera();
}

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
    video.srcObject = stream;
    video.play();
    processVideo();
  } catch (err) {
    console.error("Camera Error: " + err);
  }
}

function classifyColor(h, s, v) {
  if (s < 50 && v > 150)
    return { name: "White", hex: "#FFFFFF", cubeCode: "W" };
  if (v < 50) return { name: "Black", hex: "#000000", cubeCode: "_" };
  if (h < 5 || h > 170) return { name: "Red", hex: "#FF0000", cubeCode: "R" };
  if (h < 25) return { name: "Orange", hex: "#FF8C00", cubeCode: "O" };
  if (h < 50) return { name: "Yellow", hex: "#FFFF00", cubeCode: "Y" };
  if (h < 80) return { name: "Green", hex: "#00FF00", cubeCode: "G" };
  if (h < 130) return { name: "Blue", hex: "#0000FF", cubeCode: "B" };
  return { name: "Unknown", hex: "#333", cubeCode: "_" };
}

function initOpenCV() {
  src = new cv.Mat(video.height, video.width, cv.CV_8UC4);
  hsv = new cv.Mat();
  cap = new cv.VideoCapture(video);
}

async function render() {
  if (!src) initOpenCV();
  const cells = document.querySelectorAll(".cell");
  try {
    cap.read(src);

    // Convert to HSV for stable color detection
    cv.cvtColor(src, hsv, cv.COLOR_RGBA2RGB);
    cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

    const centerX = src.cols / 2;
    const centerY = src.rows / 2;
    const offset = 80; // Distance between squares

    let currentFaceData = [];

    // Loop through 3x3 grid positions
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        let x = centerX + c * offset;
        let y = centerY + r * offset;

        // Get HSV values
        let pixel = hsv.ucharPtr(y, x);
        let color = classifyColor(pixel[0], pixel[1], pixel[2]);
        currentFaceData.push(color);

        // Draw UI Boxes on the src frame
        let p1 = new cv.Point(x - 5, y - 5);
        let p2 = new cv.Point(x + 5, y + 5);
        cv.rectangle(src, p1, p2, [255, 255, 255, 255], 2);
      }
    }

    // Update the small preview grid in HTML
    currentFaceData.forEach((color, i) => {
      cells[i].style.backgroundColor = color.hex;
    });

    if (canCapture) {
      preview = currentFaceData;
    }

    cv.imshow("canvasOutput", src);
  } catch (err) {
    console.error(err);
  }
}

async function processVideo() {
  while (true) {
    await render();
    await new Promise((res) => setTimeout(res, 10));
  }
}

function renderPreveiw() {
  let previewGrid = document.getElementById("previewGrid");
  previewGrid.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    let cell = document.createElement("div");
    cell.classList.add("cell");
    cell.style.backgroundColor = preview[i].hex;
    previewGrid.appendChild(cell);
  }
}

function resetPreveiw() {
  let previewGrid = document.getElementById("previewGrid");
  let dummyImg = document.createElement("img");
  dummyImg.src =
    "https://imgs.search.brave.com/XykIvwYigz7bg8UY0hCn9alZ74Lz9TIE8QR1miq7PZE/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90NC5m/dGNkbi5uZXQvanBn/LzA2LzU3LzM3LzAx/LzM2MF9GXzY1NzM3/MDE1MF9wZE5lRzVw/akk5NzZaYXNWYktO/OVZxSDFyZm95a2RZ/VS5qcGc";
  previewGrid.innerHTML = "";
  previewGrid.append(dummyImg);
  preview = null;
}

function transpose() {
  let mat = convert1Dto2D(preview);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < i; j++) {
      let temp = mat[i][j];
      mat[i][j] = mat[j][i];
      mat[j][i] = temp;
    }
  }
  preview = convert2Dto1D(mat);
}

function horizontalFlip() {
  let mat = convert1Dto2D(preview);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 1; j++) {
      let temp = mat[i][j];
      mat[i][j] = mat[i][2 - j];
      mat[i][2 - j] = temp;
    }
  }
  preview = convert2Dto1D(mat);
}

function convert1Dto2D(arr) {
  let mat = [
    ["", "", ""],
    ["", "", ""],
    ["", "", ""],
  ];
  let offset = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      mat[i][j] = arr[offset + j];
    }
    offset += 3;
  }
  return mat;
}

function convert2Dto1D(mat) {
  let arr = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      arr.push(mat[i][j]);
    }
  }
  return arr;
}

scanBtn.onclick = async () => {
  canCapture = true;
  await new Promise((res) => setTimeout(res, 50));
  render();
  renderPreveiw();
  canCapture = false;
};

saveBtn.onclick = () => {
  if (listOfFaces.length >= 6) {
    return;
  }
  if (!preview) return;
  listOfFaces.push(preview);
  const headingPlusFaceContainer = document.createElement("div");
  headingPlusFaceContainer.classList.add("heading-plus-face-container");
  const heading = document.createElement("h");
  heading.textContent = facesName[faceIdx];
  headingPlusFaceContainer.appendChild(heading);
  const face = document.createElement("div");
  face.classList.add("single-face-container");
  for (let i = 0; i < 9; i++) {
    let cell = document.createElement("div");
    cell.classList.add("cell");
    cell.style.backgroundColor = listOfFaces[faceIdx][i].hex;
    face.appendChild(cell);
  }
  headingPlusFaceContainer.append(face);
  scannedFacesContainer.append(headingPlusFaceContainer);
  faceIdx++;
  status.innerText =
    faceIdx < 6
      ? `Cube scanner is scanning ${facesName[faceIdx]} Face`
      : "Scanning completed for all the faces.";
  resetPreveiw();
};

deleteBtn.onclick = () => {
  resetPreveiw();
};

rotateBtn.onclick = () => {
  if (!preview) return;
  transpose();
  horizontalFlip();
  renderPreveiw();
};

restartBtn.onclick = () => {
  resetPreveiw();
  faceIdx = 0;
  listOfFaces = [];
  scannedFacesContainer.innerHTML = "";
  stepsToPerformContainer.innerHTML = "";
  status.innerText = `Cube scanner is scanning the ${facesName[faceIdx]} Face`;
};

solveBtn.onclick = async () => {
  stepsToPerformContainer.innerHTML =
    "<h5>🧠🤓 Hold on, The Rubik's Cube Solver is thinking...</h5>";
  await new Promise((res) => setTimeout(res, 100));
  listOfFaces = [
    [
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
    ],
    [
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
    ],
    [
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
    ],
    [
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
    ],
    [
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Red",
        hex: "#FF0000",
        cubeCode: "R",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
    ],
    [
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Blue",
        hex: "#0000FF",
        cubeCode: "B",
      },
      {
        name: "Orange",
        hex: "#FF8C00",
        cubeCode: "O",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Yellow",
        hex: "#FFFF00",
        cubeCode: "Y",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "Green",
        hex: "#00FF00",
        cubeCode: "G",
      },
      {
        name: "White",
        hex: "#FFFFFF",
        cubeCode: "W",
      },
    ],
  ];
  if (listOfFaces.length < 6) return;

  // if (!KociembaValidator(listOfFaces)) {
  //   stepsToPerformContainer.innerHTML = `<h2>INVALID CUBE INPUT</h2>`;
  //   return;
  // }

  let scrambledFaces = [];
  for (let fi = 0; fi < 6; fi++) {
    let arr = listOfFaces[fi].map((e) => e.cubeCode);
    let mat = convert1Dto2D(arr);
    scrambledFaces.push(mat);
  }
  let cube = new Cube();
  cube.resetCube();
  cube.scramble(scrambledFaces);
  let roux = new Roux(cube);
  let listOfLogs = await roux.solve(cube);
  stepsToPerformContainer.innerHTML = "";
  for (let lg of listOfLogs) {
    if (lg.includes("BLOCK") || lg.includes("CMLL") || lg.includes("LSE"))
      stepsToPerformContainer.innerHTML += `<h2>${lg}</h2>`;
    else stepsToPerformContainer.innerHTML += `<p>${lg}</p>`;
  }
};

onOpenCvReady();

function KociembaValidator(listOfFaces) {
  let cubeAsString = "";
  // Index:            0      1      2      3      4      5
  // Our order:        F1-F9, R1-R9, B1-B9, L1-L9, U1-U9, D1-D9
  // Kociemba order:   U1-U9, R1-R9, F1-F9, D1-D9, L1-L9, B1-B9
  let idxOrderForKociemba = [4, 1, 0, 5, 3, 2];
  // for (let i = 0; i < 6; i++) {
  //   let faceAsArray = listOfFaces[idxOrderForKociemba[i]];
  //   for (let item of faceAsArray) cubeAsString += item.cubeCode;
  // }
  cubeAsString = "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB";
  try {
    const myCube = cubeJs.fromString(cubeAsString);
    myCube.initSolver();
    let status = myCube.solve();
    return true;
  } catch (e) {
    console.log("INVALID CUBE", e);

    return false;
  }
  return true;
}

// // GGGOOOGGGRRRGGGRRRBBBRRRBBBOOOBBBOOOWWWWWWWWWYYYYYYYYY
// // OOWOORGRRGBYWRYRRORWYGGRYGGYBGYYBBYOBOWWBGWOBBWOGWYWBO
// // WWWWWWWWWRRRGGGRRRGGGOOOGGGYYYYYYYYYOOOBBBOOOBBBRRRBBB
// // UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB
