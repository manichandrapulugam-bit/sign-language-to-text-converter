import './style.css';

// DOM Elements
const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementsByClassName('output_canvas')[0];
const canvasCtx = canvasElement.getContext('2d');
const gestureOutput = document.getElementById('gesture-output');
const loadingElement = document.getElementById('loading');

// Display Loading
loadingElement.style.display = 'block';

// Logic for Recognizing Gesture (matches Python version)
function recognizeGesture(handLandmarks, handedness) {
    const tips = [8, 12, 16, 20];
    const pips = [6, 10, 14, 18];
    const fingersUp = [];

    for (let i = 0; i < tips.length; i++) {
        fingersUp.push(handLandmarks[tips[i]].y < handLandmarks[pips[i]].y);
    }

    const isLeft = handedness === "Left";
    let thumbUp;
    if (isLeft) {
        thumbUp = handLandmarks[4].x > handLandmarks[3].x;
    } else {
        thumbUp = handLandmarks[4].x < handLandmarks[3].x;
    }

    if (thumbUp && !fingersUp.includes(true)) {
        return "A / Thumbs Up";
    } else if (fingersUp[0] && !fingersUp[1] && !fingersUp[2] && !fingersUp[3] && !thumbUp) {
        return "D / Number 1";
    } else if (fingersUp[0] && fingersUp[1] && !fingersUp[2] && !fingersUp[3] && !thumbUp) {
        return "V / Peace";
    } else if (fingersUp[0] && fingersUp[1] && fingersUp[2] && !fingersUp[3] && !thumbUp) {
        return "W / Number 3";
    } else if (fingersUp.every(up => up) && thumbUp) {
        return "Open Hand / 5";
    } else if (fingersUp.every(up => !up) && !thumbUp) {
        return "S / Fist";
    } else {
        return "Unknown";
    }
}

// Event handler for each MediaPipe result
function onResults(results) {
    loadingElement.style.display = 'none';

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    // Draw the camera image directly to canvas so we don't have CSS positioning issues
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    
    let textOut = "Waiting...";

    if (results.multiHandLandmarks && results.multiHandedness) {
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
            const landmarks = results.multiHandLandmarks[i];
            const handednessInfo = results.multiHandedness[i].label; // "Left" or "Right"

            // Draw Landmarks
            window.drawConnectors(canvasCtx, landmarks, window.HAND_CONNECTIONS, {color: '#00FF00', lineWidth: 3});
            window.drawLandmarks(canvasCtx, landmarks, {color: '#FF0000', lineWidth: 1});

            // Predict Gesture based on the first hand
            textOut = recognizeGesture(landmarks, handednessInfo);
        }
    }
    canvasCtx.restore();

    // Update the DOM Text
    if (gestureOutput.innerText !== textOut) {
        gestureOutput.innerText = textOut;
        if(textOut !== "Waiting..." && textOut !== "Unknown") {
            gestureOutput.style.color = "var(--secondary-color)";
        } else {
            gestureOutput.style.color = "var(--text-main)";
        }
    }
}

// Initialize MediaPipe Hands
const hands = new window.Hands({locateFile: (file) => {
  return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults(onResults);

// Initialize MediaPipe Camera
const camera = new window.Camera(videoElement, {
  onFrame: async () => {
    await hands.send({image: videoElement});
  }, // Fixed comma here
  width: 640,
  height: 480
});

camera.start().catch((err) => {
    console.error("Error starting camera: ", err);
    loadingElement.innerText = "Camera Access Denied or Unavailable";
    loadingElement.style.backgroundColor = "rgba(255,0,0,0.8)";
});
