// The rice leaf photo check, run entirely in the browser with onnxruntime-web: the photo
// never leaves the phone. The engine (~14 MB) and the model load only when the photo
// check is first used, then the browser caches them.
(function () {
  "use strict";
  const base = new URL("./", document.baseURI); // .../futels-agriculture/
  let ready = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("could not load " + src));
      document.head.appendChild(s);
    });
  }

  function load() {
    if (!ready) {
      ready = (async () => {
        if (!window.ort) await loadScript(new URL("ort/ort.wasm.min.js", base).href);
        ort.env.wasm.wasmPaths = new URL("ort/", base).href;
        ort.env.wasm.numThreads = 1; // more threads would need cross-origin isolation headers
        // The small description is always re-checked with the server; its `version` (set by
        // `ricedet cls-export`) then names the model file, so a new model replaces a cached old one.
        const meta = await (await fetch(new URL("model/rice-classifier.json", base), { cache: "no-cache" })).json();
        const model = new URL("model/rice-classifier.onnx", base);
        if (meta.version) model.searchParams.set("v", meta.version);
        const session = await ort.InferenceSession.create(model.href, {
          executionProviders: ["wasm"],
          // Lower peak memory: phones with little RAM close the tab when it runs out.
          enableCpuMemArena: false,
          enableMemPattern: false,
        });
        return { meta, session };
      })().catch((e) => {
        ready = null; // let the next try start again (e.g. after a dropped connection)
        throw e;
      });
    }
    return ready;
  }

  // The width and height a JPEG or PNG file says it has (before any EXIF rotation), read
  // from its first bytes without decoding the picture; null for other formats.
  function storedSize(bytes) {
    const b = bytes;
    if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
      const at = (i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
      return { width: at(16), height: at(20) };
    }
    if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; } // fill byte
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; } // no length
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
      }
      if (m === 0xd9 || m === 0xda) return null; // image data reached without a size
      i += 2 + ((b[i + 2] << 8) | b[i + 3]);
    }
    return null;
  }

  // True for a HEIC/HEIF photo (many Android phones can save their photos this way).
  // Chrome can't open these, so they're read with libheif instead (see decodeHeif).
  function isHeif(b) {
    if (b.length < 16 || String.fromCharCode(b[4], b[5], b[6], b[7]) !== "ftyp") return false;
    const brands = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];
    const boxEnd = Math.min(b.length, ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0);
    for (let i = 8; i + 4 <= boxEnd; i += 4) {
      if (i === 12) continue; // the minor version, not a brand
      if (brands.includes(String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]))) return true;
    }
    return false;
  }

  // libheif (heif/libheif-bundle.js, about 2 MB), loaded only the first time a HEIC
  // photo needs it.
  let heifLib = null;
  function loadHeif() {
    if (!heifLib) {
      heifLib = (async () => {
        if (!window.libheif) await loadScript(new URL("heif/libheif-bundle.js", base).href);
        let lib = window.libheif;
        if (typeof lib === "function") lib = lib();
        if (lib && !lib.HeifDecoder && typeof lib.then === "function") lib = await lib;
        if (!lib || !lib.HeifDecoder) throw new Error("libheif did not load");
        return lib;
      })().catch((e) => {
        heifLib = null;
        throw e;
      });
    }
    return heifLib;
  }

  // Decodes a HEIC photo into a canvas, upright (libheif applies the photo's rotation).
  async function decodeHeif(bytes) {
    const lib = await loadHeif();
    const decoder = new lib.HeifDecoder();
    const images = decoder.decode(bytes);
    try {
      const image = images && images[0];
      if (!image) throw new Error("no image in the HEIC file");
      const width = image.get_width(), height = image.get_height();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      const pixels = ctx.createImageData(width, height);
      await new Promise((resolve, reject) =>
        image.display(pixels, (shown) => (shown ? resolve() : reject(new Error("HEIC could not be decoded")))));
      ctx.putImageData(pixels, 0, 0);
      return { src: canvas, width, height, done: () => { canvas.width = canvas.height = 0; } };
    } finally {
      for (const image of images || []) if (image && image.free) image.free();
      if (decoder.free) decoder.free();
    }
  }

  // Turns the photo into something a canvas can draw. A phone camera's photo is 12 to 50
  // megapixels: decoded whole it takes 50 to 200 MB, which low-end phones don't have
  // spare, so the browser is asked to decode it already shrunk (`shorter`: about this many
  // px on the shorter side) where it can. Some phones' browsers can't read a photo with
  // createImageBitmap (the in-app browsers of Instagram and Facebook hand over photos it
  // rejects), so an <img> is tried next. If neither can read it, the error says
  // PHOTO_UNREADABLE, which the app shows as "this photo couldn't be opened".
  async function decode(blob, size, shorter) {
    const tries = [];
    if (size && shorter && Math.min(size.width, size.height) > shorter * 1.5) {
      // Only the width is given, so the browser keeps the proportions whether or not it
      // turns the photo upright first; either way the shorter side stays >= `shorter`.
      const resizeWidth = Math.round(size.width * shorter / Math.min(size.width, size.height));
      tries.push({ imageOrientation: "from-image", resizeWidth, resizeQuality: "high" });
    }
    tries.push({ imageOrientation: "from-image" });
    let first = null;
    for (const options of tries) {
      try {
        const bitmap = await createImageBitmap(blob, options);
        return { src: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close && bitmap.close() };
      } catch (e) {
        first = first || e;
      }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!img.naturalWidth) throw first;
      return { src: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error("PHOTO_UNREADABLE");
    }
  }

  // Opens the photo the phone handed over, about `shorter` px on its shorter side where
  // the browser can shrink it while decoding. A HEIC photo the browser can't open is read
  // with libheif; if that fails too, the error is still PHOTO_UNREADABLE.
  async function openPhoto(bytes, shorter) {
    try {
      return await decode(new Blob([bytes]), storedSize(bytes), shorter);
    } catch (e) {
      if (!isHeif(bytes)) throw e;
      try {
        return await decodeHeif(bytes);
      } catch (heifError) {
        console.warn("HEIC photo could not be read", heifError);
        throw e;
      }
    }
  }

  // A JPEG copy of the photo for the app to show (longer side at most `longest` px), or
  // null if the photo can't be opened. The app can't show HEIC photos itself, and a small
  // copy saves memory.
  async function preview(bytes, longest = 1280) {
    try {
      if (!bytes || !bytes.length) return null;
      const photo = await openPhoto(bytes, Math.round(longest * 0.75));
      const scale = Math.min(1, longest / Math.max(photo.width, photo.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(photo.width * scale));
      canvas.height = Math.max(1, Math.round(photo.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(photo.src, 0, 0, canvas.width, canvas.height);
      photo.done();
      const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      return jpeg ? new Uint8Array(await jpeg.arrayBuffer()) : null;
    } catch (e) {
      return null;
    }
  }

  // Same preparation as in training. Training never saw full-size photos: each was first
  // shrunk to a `cache` px (shorter side) JPEG (ricedet/classify.py, prepare), so do that
  // too, then shorter side to `resize`, centre crop `input`, ImageNet mean/std, channels
  // first. Skipping the cached copy changed the top answer on 4 of 5 test photos.
  async function toTensor(bytes, meta) {
    if (!bytes || !bytes.length) throw new Error("PHOTO_UNREADABLE"); // an empty file from the phone
    // Decoded at about twice the cached size, then shrunk as before.
    const photo = await openPhoto(bytes, 2 * (meta.cache || 288));
    const shrink = Math.min(1, (meta.cache || 288) / Math.min(photo.width, photo.height));
    const cached = document.createElement("canvas");
    cached.width = Math.round(photo.width * shrink);
    cached.height = Math.round(photo.height * shrink);
    const cctx = cached.getContext("2d");
    cctx.imageSmoothingQuality = "high";
    cctx.drawImage(photo.src, 0, 0, cached.width, cached.height);
    photo.done();
    const jpeg = await new Promise((resolve) => cached.toBlob(resolve, "image/jpeg", 0.92));
    // If the browser can't make the JPEG copy, the shrunk canvas itself is used.
    const small = jpeg ? await decode(jpeg) : { src: cached, width: cached.width, height: cached.height, done: () => {} };
    const size = meta.input;
    const scale = meta.resize / Math.min(small.width, small.height);
    const w = small.width * scale, h = small.height * scale;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small.src, (size - w) / 2, (size - h) / 2, w, h);
    small.done();
    const px = ctx.getImageData(0, 0, size, size).data;
    const plane = size * size, data = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      for (let c = 0; c < 3; c++) data[c * plane + i] = (px[i * 4 + c] / 255 - meta.mean[c]) / meta.std[c];
    }
    return new ort.Tensor("float32", data, [1, 3, size, size]);
  }

  // The in-app browser of a social app, if the page is open in one ("" otherwise). Photos
  // often don't come through there, so the app suggests opening the page in Chrome.
  function inAppBrowser() {
    const ua = navigator.userAgent || "";
    if (/Instagram/i.test(ua)) return "Instagram";
    if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return "Facebook";
    if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return "TikTok";
    if (/\bLine\//.test(ua)) return "LINE";
    return "";
  }

  // On Android, opens this page in Chrome (an intent link, which in-app browsers hand to
  // Android). Returns false where that isn't possible (an iPhone), so the app shows the
  // menu steps instead.
  function openInChrome() {
    if (!/Android/i.test(navigator.userAgent || "")) return false;
    const here = location.href.replace(/^https?:\/\//, "");
    location.href = "intent://" + here + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" +
      encodeURIComponent(location.href) + ";end";
    return true;
  }

  async function classify(bytes) {
    const { meta, session } = await load();
    const out = await session.run({ image: await toTensor(bytes, meta) });
    const logits = Array.from(out.logits.data);
    const max = Math.max(...logits);
    const exp = logits.map((v) => Math.exp(v - max));
    const sum = exp.reduce((a, b) => a + b, 0);
    return { classes: meta.classes, probs: exp.map((v) => v / sum) };
  }

  window.futelsRice = { classify, preview, warmUp: () => load().then(() => true), inAppBrowser, openInChrome };
})();
