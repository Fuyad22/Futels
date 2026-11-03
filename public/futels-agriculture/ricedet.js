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
        });
        return { meta, session };
      })().catch((e) => {
        ready = null; // let the next try start again (e.g. after a dropped connection)
        throw e;
      });
    }
    return ready;
  }

  // Same preparation as in training. Training never saw full-size photos: each was first
  // shrunk to a `cache` px (shorter side) JPEG (ricedet/classify.py, prepare), so do that
  // too, then shorter side to `resize`, centre crop `input`, ImageNet mean/std, channels
  // first. Skipping the cached copy changed the top answer on 4 of 5 test photos.
  async function toTensor(bytes, meta) {
    const photo = await createImageBitmap(new Blob([bytes]), { imageOrientation: "from-image" });
    const shrink = Math.min(1, (meta.cache || 288) / Math.min(photo.width, photo.height));
    const cached = document.createElement("canvas");
    cached.width = Math.round(photo.width * shrink);
    cached.height = Math.round(photo.height * shrink);
    const cctx = cached.getContext("2d");
    cctx.imageSmoothingQuality = "high";
    cctx.drawImage(photo, 0, 0, cached.width, cached.height);
    photo.close && photo.close();
    const jpeg = await new Promise((resolve) => cached.toBlob(resolve, "image/jpeg", 0.92));
    const bitmap = await createImageBitmap(jpeg);
    const size = meta.input;
    const scale = meta.resize / Math.min(bitmap.width, bitmap.height);
    const w = bitmap.width * scale, h = bitmap.height * scale;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h);
    bitmap.close && bitmap.close();
    const px = ctx.getImageData(0, 0, size, size).data;
    const plane = size * size, data = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      for (let c = 0; c < 3; c++) data[c * plane + i] = (px[i * 4 + c] / 255 - meta.mean[c]) / meta.std[c];
    }
    return new ort.Tensor("float32", data, [1, 3, size, size]);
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

  window.futelsRice = { classify, warmUp: () => load().then(() => true) };
})();
