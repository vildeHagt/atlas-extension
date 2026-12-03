// atlasDog.js
// Injects and animates Atlas the dog walking across the screen every x minutes

const ATLAS_URL = chrome.runtime.getURL("gifs/atlasWalk.gif");
const XMAS_URL = chrome.runtime.getURL("gifs/christmas-atlas.gif");
const FALL_URL = chrome.runtime.getURL("gifs/fall-atlasWalk.gif");
const GHOST_URL = chrome.runtime.getURL("gifs/atlasGhost.gif");
const ATLAS_DIGGING = chrome.runtime.getURL("gifs/atlasDigging.gif");
const XMAS_DIGGING = chrome.runtime.getURL("gifs/christmas-atlasDigging-snow.gif");
const FALL_DIGGING = chrome.runtime.getURL("gifs/atlas-diggingFall.gif");
const GHOST_DIGGING = chrome.runtime.getURL("gifs/ghostGrave.gif");

function getCarryingAtlasImageUrl() {
  const now = new Date().getMonth();
  switch (now) {
    case 8:
      return chrome.runtime.getURL("gifs/fall-atlasWalkBall.gif");
    case 9:
      return chrome.runtime.getURL("gifs/atlasGhostBall.gif");
    case 11:
      return chrome.runtime.getURL("gifs/christmas-atlasWalkBall.gif");
  }

  return chrome.runtime.getURL("gifs/atlasWalkBall.gif");
}

function getWaggingAtlasImageUrl() {
  const now = new Date().getMonth();
  switch (now) {
    case 8:
      return chrome.runtime.getURL("gifs/fall-atlasWag.gif");
    case 9:
      return chrome.runtime.getURL("gifs/atlasGhostWag.gif");
    case 11:
      return chrome.runtime.getURL("gifs/christmas-atlasWag.gif");
  }

  return chrome.runtime.getURL("gifs/atlasWag.gif");
}

function getWalkingAtlasImageUrl() {
  const now = new Date().getMonth();
  switch (now) {
    case 8:
      return FALL_URL;
    case 9:
      return GHOST_URL;
    case 11:
      return XMAS_URL;
  }

  return ATLAS_URL;
}

function getDiggingAtlasImageUrl() {
  const now = new Date().getMonth();
  switch (now) {
    case 8:
      return FALL_DIGGING;
    case 9:
      return GHOST_DIGGING;
    case 11:
      return XMAS_DIGGING;
  }

  return ATLAS_DIGGING;
}

const ATLAS_ID = "atlas-dog-walker";

chrome.storage.sync.get({ atlasInterval: 3, atlasSpeed: 2 }, (items) => {
  const INTERVAL_MINUTES = parseInt(items.atlasInterval, 10);
  const speed = parseInt(items.atlasSpeed, 10);
  const invertedSpeed = 11 - speed;
  const WALK_DURATION = 2000 * invertedSpeed;

  walkAtlasDog(WALK_DURATION);
  setInterval(() => walkAtlasDog(WALK_DURATION), INTERVAL_MINUTES * 60 * 1000);
});

function walkAtlasDog(walkDuration) {
  injectWalkingAtlasDog(walkDuration);
  const img = document.getElementById(ATLAS_ID);
  if (!img) return;
  img.style.left = "-150px";
  img.style.right = "";

  const digPosition = diggingPosition();
  const totalDistance = window.innerWidth + 300; // -150 to innerWidth + 150
  const distanceToDigPosition = digPosition + 150; // Distance from start to dig position
  const timeToDigPosition =
    (distanceToDigPosition / totalDistance) * walkDuration;

  setTimeout(() => {
    img.style.left = `${window.innerWidth + 150}px`;
  }, 100);

  if (smellsSomethingGood()) {
    setTimeout(() => {
      diggingAtlas();
    }, timeToDigPosition);
  } else {
    img.removeTimer = setTimeout(() => img.remove(), walkDuration);
  }
}

function injectWalkingAtlasDog(walkDuration) {
  var img = document.getElementById(ATLAS_ID);
  if (img != null) {
    img.remove();
  }
  img = createAtlasSprite(getWalkingAtlasImageUrl());
  img.id = ATLAS_ID;
  img.style.position = "fixed";
  img.style.bottom = "0px";
  img.style.left = "-150px";
  img.style.right = "";
  img.style.height = "60px";
  img.style.zIndex = 99999;
  img.style.transition = `left ${walkDuration}ms linear`;
  img.dataset.walkDuration = walkDuration;
  img.style.cursor = "pointer";
  img.addEventListener("click", petAtlas);
  attachBallDrag(img);
  document.body.appendChild(img);
}

function diggingAtlas() {
  const img = document.getElementById(ATLAS_ID);
  if (!img) return;
  if (img.dataset.fetching) return; // busy chasing a ball

  clearTimeout(img.removeTimer);
  img.dataset.digging = "true";
  const currentLeft = window.getComputedStyle(img).left;
  img.setGif(getDiggingAtlasImageUrl());
  img.style.transition = "none";
  img.style.left = currentLeft;
  img.style.height = "50px";
  img.style.position = "fixed";
  img.style.bottom = "-2px";

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      img.style.willChange = "bottom";
      img.style.transition = "bottom 10000ms ease-in";
      img.style.bottom = "-60px";
    });
  });
}

function diggingPosition() {
  return Math.floor(Math.random() * window.innerWidth);
}

function smellsSomethingGood() {
  const shouldDig = Math.random() < 0.5;
  return shouldDig;
}
