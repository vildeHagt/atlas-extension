// atlasPet.js
// Click-to-pet interaction: Atlas stops for a moment and hearts float up.
// Loaded before atlasDog.js, which attaches petAtlas as a click handler.

const PET_PAUSE_MS = 1500;

function petAtlas() {
  const img = document.getElementById("atlas-dog-walker");
  if (!img || img.dataset.digging || img.dataset.paused) return;

  pauseWalk(img);

  const rect = img.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top;
  for (let i = 0; i < 6; i++) {
    spawnHeart(x + (Math.random() - 0.5) * 40, y, i * 120);
  }
}

// Freezes the dog in place, then resumes toward the right edge with the
// remaining distance at the original speed.
function pauseWalk(img) {
  img.dataset.paused = "true";
  img.pause();
  // Pausing cancels the original removal; it's rescheduled on resume.
  const shouldRemove = img.removeTimer !== undefined;
  clearTimeout(img.removeTimer);
  // Read the position first: cancelling the transition makes it snap to the end value.
  const currentLeft = window.getComputedStyle(img).left;
  img.style.transition = "none";
  img.style.left = currentLeft;

  setTimeout(() => {
    delete img.dataset.paused;
    img.resume();
    if (!img.isConnected || img.dataset.digging) return;

    const walkDuration = Number(img.dataset.walkDuration);
    const totalDistance = window.innerWidth + 300;
    const target = window.innerWidth + 150;
    const remaining = Math.max(target - parseFloat(img.style.left), 0);
    const duration = (remaining / totalDistance) * walkDuration;

    img.getBoundingClientRect(); // flush so the transition starts from here
    img.style.transition = `left ${duration}ms linear`;
    img.style.left = `${target}px`;
    if (shouldRemove) img.removeTimer = setTimeout(() => img.remove(), duration);
  }, PET_PAUSE_MS);
}

function spawnHeart(x, y, delay) {
  const el = document.createElement("div");
  el.textContent = "❤️";
  el.style.cssText = `position:fixed;left:${x}px;top:${y}px;font-size:16px;
    pointer-events:none;z-index:100000;opacity:0;`;
  document.body.appendChild(el);
  const drift = (Math.random() - 0.5) * 60;
  const rise = 50 + Math.random() * 30;
  const anim = el.animate(
    [
      { transform: "translate(-50%, 0)", opacity: 1 },
      { transform: `translate(calc(-50% + ${drift}px), ${-rise}px)`, opacity: 0 },
    ],
    { duration: 1000, delay, easing: "ease-out" }
  );
  anim.onfinish = () => el.remove();
}
