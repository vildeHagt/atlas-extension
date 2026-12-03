// atlasPet.js
// Click-to-pet interaction: Atlas stops for a moment and hearts float up.
// Loaded before atlasDog.js, which attaches petAtlas as a click handler.

const PET_PAUSE_MS = 2200;
const PET_GLIDE_MS = 500;
const PET_GLIDE_PX = 25;

function petAtlas() {
  const img = document.getElementById("atlas-dog-walker");
  if (!img || img.dataset.digging || img.dataset.paused || img.dataset.fetching) return;
  if (atlasWasDragged()) return;

  pauseWalk(img);

  const rect = img.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top;
  for (let i = 0; i < 6; i++) {
    spawnHeart(x + (Math.random() - 0.5) * 40, y, i * 120);
  }
}

// Glides to a stop, holds, then eases back up to walking speed and continues
// toward the right edge at the original speed.
function pauseWalk(img) {
  img.dataset.paused = "true";
  const shouldRemove = img.removeTimer !== undefined;
  clearTimeout(img.removeTimer); // rescheduled on resume

  // Read the position before changing the transition, which would snap it to the end.
  const stopLeft = parseFloat(window.getComputedStyle(img).left) + PET_GLIDE_PX;
  img.style.transition = `left ${PET_GLIDE_MS}ms cubic-bezier(0, 0, 0.3, 1)`;
  img.style.left = `${stopLeft}px`;
  img.pause();
  const wagUrl = getWaggingAtlasImageUrl();
  if (typeof decodeGifFrames === "function" && typeof ImageDecoder !== "undefined") {
    decodeGifFrames(wagUrl).catch(() => {}); // preload so the wag starts without delay
  }
  setTimeout(() => {
    if (img.isConnected && !img.dataset.digging) img.setGif(wagUrl, true);
  }, PET_GLIDE_MS);

  setTimeout(() => {
    if (!img.isConnected || img.dataset.digging) return;
    img.setGif(getWalkingAtlasImageUrl(), true);
    img.style.transition = `left ${PET_GLIDE_MS}ms cubic-bezier(0.7, 0, 1, 1)`;
    img.style.left = `${stopLeft + PET_GLIDE_PX}px`;

    setTimeout(() => {
      delete img.dataset.paused;
      if (!img.isConnected || img.dataset.digging) return;

      const walkDuration = Number(img.dataset.walkDuration);
      const totalDistance = window.innerWidth + 300;
      const target = window.innerWidth + 150;
      const startLeft = stopLeft + PET_GLIDE_PX;
      const duration = (Math.max(target - startLeft, 0) / totalDistance) * walkDuration;

      img.style.transition = `left ${duration}ms linear`;
      img.style.left = `${target}px`;
      if (shouldRemove) img.removeTimer = setTimeout(() => img.remove(), duration);
    }, PET_GLIDE_MS);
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
