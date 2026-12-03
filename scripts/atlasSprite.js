// atlasSprite.js
// Plays a GIF on a canvas so it can be paused and resumed, which a plain <img> can't do.
// Uses ImageDecoder (Chrome); falls back to a normal <img> where it's unavailable.

const atlasFrameCache = new Map();

function decodeGifFrames(url) {
  if (!atlasFrameCache.has(url)) {
    atlasFrameCache.set(
      url,
      (async () => {
        const data = await (await fetch(url)).arrayBuffer();
        const decoder = new ImageDecoder({ data, type: "image/gif" });
        await decoder.tracks.ready;
        const count = decoder.tracks.selectedTrack.frameCount;
        const frames = [];
        for (let i = 0; i < count; i++) {
          const { image } = await decoder.decode({ frameIndex: i });
          const duration = Math.max((image.duration || 100000) / 1000, 20); // µs -> ms
          frames.push({ bitmap: await createImageBitmap(image), duration });
          image.close();
        }
        decoder.close();
        return frames;
      })()
    );
  }
  return atlasFrameCache.get(url);
}

function createAtlasSprite(url) {
  if (typeof ImageDecoder === "undefined") {
    const img = document.createElement("img");
    img.src = url;
    img.setGif = (newUrl) => {
      img.src = newUrl;
    };
    img.pause = () => {};
    img.resume = () => {};
    return img;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let frames = [];
  let index = 0;
  let timer = null;
  let paused = false;
  let loadId = 0;

  function draw() {
    const { bitmap } = frames[index];
    if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);
  }

  function tick() {
    if (!canvas.isConnected) return;
    index = (index + 1) % frames.length;
    draw();
    timer = setTimeout(tick, frames[index].duration);
  }

  canvas.setGif = async (newUrl) => {
    const id = ++loadId;
    clearTimeout(timer);
    try {
      const decoded = await decodeGifFrames(newUrl);
      if (id !== loadId) return;
      frames = decoded;
      index = 0;
      draw();
      if (!paused) timer = setTimeout(tick, frames[0].duration);
    } catch (e) {
      console.warn("Atlas: could not decode GIF", e);
    }
  };

  canvas.pause = () => {
    paused = true;
    clearTimeout(timer);
  };

  canvas.resume = () => {
    if (!paused) return;
    paused = false;
    if (frames.length) timer = setTimeout(tick, frames[index].duration);
  };

  canvas.setGif(url);
  return canvas;
}
