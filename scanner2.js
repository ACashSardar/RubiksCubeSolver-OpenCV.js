let video = document.getElementById("videoInput");
let canvasFrame = document.getElementById("canvasOutput");
let ctx = canvasFrame.getContext("2d");
let stream = null;

function onOpenCvReady() {
  document.getElementById("status").innerText = "OpenCV.js is Ready!";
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
  if (s < 50 && v > 150) return { name: "White", hex: "#FFFFFF" };
  if (v < 50) return { name: "Black/Shadow", hex: "#000000" };
  if (h < 7 || h > 170) return { name: "Red", hex: "#FF0000" };
  if (h < 22) return { name: "Orange", hex: "#FF8C00" };
  if (h < 35) return { name: "Yellow", hex: "#FFFF00" };
  if (h < 85) return { name: "Green", hex: "#00FF00" };
  if (h < 130) return { name: "Blue", hex: "#0000FF" };
  return { name: "Unknown", hex: "#333" };
}

function processVideo() {
  let src = new cv.Mat(video.height, video.width, cv.CV_8UC4);
  let hsv = new cv.Mat();
  let cap = new cv.VideoCapture(video);

  const FPS = 30;
  const cells = document.querySelectorAll(".cell");

  function render() {
    try {
      cap.read(src);

      // Convert to HSV for stable color detection
      cv.cvtColor(src, hsv, cv.COLOR_RGBA2RGB);
      cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

      const centerX = src.cols / 2;
      const centerY = src.rows / 2;
      const offset = 100; // Distance between squares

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
          let p1 = new cv.Point(x - 25, y - 25);
          let p2 = new cv.Point(x + 25, y + 25);
          cv.rectangle(src, p1, p2, [255, 255, 255, 255], 2);
        }
      }

      // Update the small preview grid in HTML
      currentFaceData.forEach((color, i) => {
        cells[i].style.backgroundColor = color.hex;
      });

      cv.imshow("canvasOutput", src);

      setTimeout(render, 1000 / FPS);
    } catch (err) {
      console.error(err);
    }
  }
  render();
}

document.getElementById("scanBtn").onclick = () => {
  console.log("Face Captured!");
  // Here you would save the currentFaceData to a 6-face array
};
