// atlasBall.js
// Drag out from Atlas to pull a tennis ball; release to throw it. He chases it,
// picks it up and carries it off screen.
// Loaded before atlasDog.js, which calls attachBallDrag on the dog.

const BALL_SIZE = 9;
const BALL_GRAVITY = 1800; // px/s^2
const DOG_RUN_SPEED = 280; // px/s
const GRAB_MAX_SPEED = 220; // px/s, ball speed he can still catch
const DRAG_THRESHOLD = 6;
const THROW_SAMPLE_MS = 100;
const MAX_THROW_SPEED = 2000;

let atlasLastDragEnd = -1000;

function atlasWasDragged() {
  return performance.now() - atlasLastDragEnd < 100;
}

function createTennisBall() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", BALL_SIZE);
  svg.setAttribute("height", BALL_SIZE);
  const circle = document.createElementNS(ns, "circle");
  circle.setAttribute("cx", "10");
  circle.setAttribute("cy", "10");
  circle.setAttribute("r", "9.5");
  circle.setAttribute("fill", "#d4e23a");
  circle.setAttribute("stroke", "#8a9a1a");
  const seam = document.createElementNS(ns, "path");
  seam.setAttribute("d", "M3 4 Q10 10 3 16 M17 4 Q10 10 17 16");
  seam.setAttribute("stroke", "#fff");
  seam.setAttribute("stroke-width", "1.6");
  seam.setAttribute("fill", "none");
  svg.append(circle, seam);

  const ball = document.createElement("div");
  ball.style.cssText = `position:fixed;left:0;top:0;width:${BALL_SIZE}px;height:${BALL_SIZE}px;
    pointer-events:none;z-index:100001;`;
  ball.appendChild(svg);
  return ball;
}

function placeBall(ball, x, y) {
  ball.style.transform = `translate(${x - BALL_SIZE / 2}px, ${y - BALL_SIZE / 2}px)`;
}

function attachBallDrag(img) {
  img.draggable = false;
  img.style.touchAction = "none";
  img.style.userSelect = "none";

  img.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || img.dataset.digging || img.dataset.paused || img.dataset.fetching) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    let ball = null;
    let samples = [];
    let stopFollow = null;
    let ballX = startX;

    const onMove = (ev) => {
      if (!ball) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < DRAG_THRESHOLD) return;
        ball = startBallDrag(img);
        stopFollow = followBall(img, () => ballX);
      }
      ballX = ev.clientX;
      const now = performance.now();
      samples.push({ x: ev.clientX, y: ev.clientY, t: now });
      samples = samples.filter((s) => now - s.t <= THROW_SAMPLE_MS);
      placeBall(ball, ev.clientX, ev.clientY);
    };

    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!ball) return;
      atlasLastDragEnd = performance.now();

      let vx = 0;
      let vy = 0;
      const first = samples[0];
      const last = samples[samples.length - 1];
      if (first && last && last.t > first.t) {
        vx = ((last.x - first.x) / (last.t - first.t)) * 1000;
        vy = ((last.y - first.y) / (last.t - first.t)) * 1000;
      }
      const speed = Math.hypot(vx, vy);
      if (speed > MAX_THROW_SPEED) {
        vx *= MAX_THROW_SPEED / speed;
        vy *= MAX_THROW_SPEED / speed;
      }
      throwBall(img, ball, ev.clientX, ev.clientY, vx, vy, stopFollow, (px) => (ballX = px));
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
}

// Freezes the dog where he stands, makes him excited, and returns the ball to drag.
function startBallDrag(img) {
  img.dataset.fetching = "true";
  clearTimeout(img.removeTimer);
  const left = window.getComputedStyle(img).left;
  img.style.transition = "none";
  img.style.left = left;
  img.setGif(getWaggingAtlasImageUrl(), true);

  const ball = createTennisBall();
  document.body.appendChild(ball);
  return ball;
}

// While the ball is held, Atlas runs along the ground after it and wags when he catches up.
function followBall(img, getBallX) {
  let raf = 0;
  let prev = performance.now();
  let mode = "wag";
  let left = parseFloat(img.style.left);

  function setMode(next) {
    if (next === mode) return;
    mode = next;
    img.setGif(next === "run" ? getWalkingAtlasImageUrl() : getWaggingAtlasImageUrl(), true);
  }

  function frame(now) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    if (!img.isConnected) return;

    const width = img.getBoundingClientRect().width;
    const ballX = getBallX();
    const faceLeft = ballX < left + width / 2;
    const targetLeft = faceLeft ? ballX - 4 : ballX - width + 4;
    const dist = targetLeft - left;

    if (Math.abs(dist) > 6) {
      left += Math.sign(dist) * Math.min(Math.abs(dist), DOG_RUN_SPEED * dt);
      img.style.left = `${left}px`;
      img.style.transform = faceLeft ? "scaleX(-1)" : "";
      setMode("run");
    } else {
      setMode("wag");
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function simulateBall(ball, x, y, vx, vy, onMove, canGrab) {
  return new Promise((resolve) => {
    const r = BALL_SIZE / 2;
    const startedAt = performance.now();
    let prev = startedAt;

    function frame(now) {
      const dt = Math.min((now - prev) / 1000, 0.033);
      prev = now;
      vy += BALL_GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;

      const floor = window.innerHeight - r - 2;
      if (y >= floor) {
        y = floor;
        if (Math.abs(vy) > 120) {
          vy = -vy * 0.55;
          vx *= 0.85;
        } else {
          vy = 0;
          vx *= Math.pow(0.3, dt); // rolling friction
        }
      }
      if (x < r) {
        x = r;
        vx = -vx * 0.6;
      } else if (x > window.innerWidth - r) {
        x = window.innerWidth - r;
        vx = -vx * 0.6;
      }
      if (y < r) {
        y = r;
        vy = Math.abs(vy) * 0.5;
      }
      placeBall(ball, x, y);
      onMove(x);
      if (canGrab(x, y, vx, vy)) {
        resolve({ x, y });
        return;
      }

      const resting = y >= floor && vy === 0 && Math.abs(vx) < 12;
      if (resting || now - startedAt > 6000) {
        resolve({ x, y });
        return;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

async function throwBall(img, ball, x, y, vx, vy, stopFollow, setBallX) {
  // Atlas keeps chasing the ball while it is in the air and rolling.
  // He can snatch the ball mid-roll once it is slow and within reach of his mouth.
  const canGrab = (bx, by, bvx, bvy) => {
    if (!img.isConnected) return true;
    const floor = window.innerHeight - BALL_SIZE / 2 - 2;
    if (by < floor - 6 || Math.abs(bvy) > 150 || Math.abs(bvx) > GRAB_MAX_SPEED) return false;
    const rect = img.getBoundingClientRect();
    const mouthX = bx < rect.left + rect.width / 2 ? rect.left : rect.right;
    return Math.abs(mouthX - bx) < 14;
  };
  const rest = await simulateBall(ball, x, y, vx, vy, setBallX, canGrab);
  stopFollow();
  if (!img.isConnected) {
    ball.remove();
    return;
  }
  await runToBall(img, rest);
  if (!img.isConnected) {
    ball.remove();
    return;
  }
  // The ball is part of the carrying GIF, so the loose ball is swapped out.
  ball.remove();
  img.style.transform = "";
  img.setGif(getCarryingAtlasImageUrl(), true);
  walkOffWithBall(img);
}

async function runToBall(img, ballPos) {
  img.setGif(getWalkingAtlasImageUrl(), true);
  const rect = img.getBoundingClientRect();
  const faceLeft = ballPos.x < rect.left + rect.width / 2;
  img.style.transform = faceLeft ? "scaleX(-1)" : "";
  const targetLeft = faceLeft ? ballPos.x - 4 : ballPos.x - rect.width + 4;
  const duration = (Math.abs(targetLeft - rect.left) / DOG_RUN_SPEED) * 1000;

  img.style.transition = `left ${duration}ms linear`;
  img.style.left = `${targetLeft}px`;
  await sleep(duration);
}

function walkOffWithBall(img) {
  const walkDuration = Number(img.dataset.walkDuration);
  const totalDistance = window.innerWidth + 300;
  const target = window.innerWidth + 150;
  const remaining = Math.max(target - parseFloat(img.style.left), 0);
  const duration = (remaining / totalDistance) * walkDuration;

  img.getBoundingClientRect(); // flush so the transition starts from here
  img.style.transition = `left ${duration}ms linear`;
  img.style.left = `${target}px`;
  img.removeTimer = setTimeout(() => img.remove(), duration);
  delete img.dataset.fetching;
}
