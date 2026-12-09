const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'public', 'garments', 'raw');
const OUT_DIR = path.join(ROOT, 'public', 'garments');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');

// Confirmed mapping from Step 1 inspection
const ITEMS = [
  {
    rawFile: 'photo-01.jpg',
    productId: 'ribbed-star-knit-shirt',
    productName: 'CREAM RIBBED KNIT SHIRT',
    type: 'shirt',
    color: 'cream',
    side: 'front',
  },
  {
    rawFile: 'photo-02.jpg',
    productId: 'denim-half-zip-jacket',
    productName: 'FOREST DENIM HALF-ZIP JACKET',
    type: 'jacket',
    color: 'forest',
    side: 'front',
  },
  {
    rawFile: 'photo-03.jpg',
    productId: 'sacred-art-layered-polo',
    productName: 'BLACK LAYERED POLO SHIRT',
    type: 'shirt',
    color: 'black',
    side: 'front',
  },
  {
    rawFile: 'photo-04.jpg',
    productId: 'denim-half-zip-jacket',
    productName: 'INDIGO DENIM HALF-ZIP JACKET',
    type: 'jacket',
    color: 'indigo',
    side: 'front',
  },
  {
    rawFile: 'photo-05.jpg',
    productId: 'washed-half-zip-hoodie',
    productName: 'SAGE HALF-ZIP HOODIE',
    type: 'hoodie',
    color: 'sage',
    side: 'front',
  },
  {
    rawFile: 'photo-06.jpg',
    productId: 'sacred-art-layered-polo',
    productName: 'GREY LAYERED POLO SHIRT',
    type: 'shirt',
    color: 'grey',
    side: 'front',
  },
];

const TARGET_MAX_SIDE = 2048;
const PADDING_RATIO = 0.04; // 4% equal padding on all sides

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function medianRgb(samples) {
  if (!samples.length) return [128, 128, 128];
  const rs = samples.map((s) => s[0]).sort((a, b) => a - b);
  const gs = samples.map((s) => s[1]).sort((a, b) => a - b);
  const bs = samples.map((s) => s[2]).sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  return [rs[mid], gs[mid], bs[mid]];
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

async function removeBgWithImgly(inputPath) {
  // Run in an isolated Node child process so @imgly's bundled native libvips
  // cannot clash with the parent process's sharp native module on Windows.
  const tempOut = path.join(OUT_DIR, '.__tmp_imgly.png');
  const childCode = `
    import { removeBackground } from '@imgly/background-removal-node';
    import fs from 'node:fs';
    import { pathToFileURL } from 'node:url';
    const blob = await removeBackground(pathToFileURL(process.argv[1]).href, {
      output: { format: 'image/png', quality: 1 },
    });
    const buf = Buffer.from(await blob.arrayBuffer());
    fs.writeFileSync(process.argv[2], buf);
  `;

  try {
    execFileSync(
      process.execPath,
      ['--input-type=module', '-e', childCode, inputPath, tempOut],
      { cwd: ROOT, stdio: 'pipe' }
    );
    const buf = fs.readFileSync(tempOut);
    fs.unlinkSync(tempOut);
    return buf;
  } catch (err) {
    if (fs.existsSync(tempOut)) fs.unlinkSync(tempOut);
    throw err;
  }
}

function removeBgWithPythonRembg(inputPath, tempOutPath) {
  const pyScript = [
    'import sys',
    'from rembg import remove',
    'with open(sys.argv[1], "rb") as f: data = f.read()',
    'out = remove(data)',
    'with open(sys.argv[2], "wb") as f: f.write(out)',
  ].join('; ');

  try {
    execFileSync('python', ['-c', pyScript, inputPath, tempOutPath], {
      stdio: 'pipe',
    });
  } catch {
    console.log('Installing Python rembg fallback...');
    execFileSync('python', ['-m', 'pip', 'install', 'rembg', 'onnxruntime'], {
      stdio: 'inherit',
    });
    execFileSync('python', ['-c', pyScript, inputPath, tempOutPath], {
      stdio: 'inherit',
    });
  }
  const buf = fs.readFileSync(tempOutPath);
  fs.unlinkSync(tempOutPath);
  return buf;
}

async function removeBackgroundSmart(inputPath, tempName) {
  try {
    return await removeBgWithImgly(inputPath);
  } catch (err) {
    console.warn(
      `[@imgly/background-removal-node] failed on ${path.basename(inputPath)} (${err.message}). Falling back to Python rembg...`
    );
    const tempOut = path.join(OUT_DIR, `.__tmp_${tempName}.png`);
    return removeBgWithPythonRembg(inputPath, tempOut);
  }
}

function keepLargestComponent(rgba, w, h, alphaThreshold = 32) {
  const compId = new Int32Array(w * h);
  let bestComp = 0;
  let bestSize = 0;
  let currentComp = 0;

  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] < alphaThreshold || compId[i] !== 0) continue;
    currentComp++;
    const stack = [i];
    compId[i] = currentComp;
    let size = 0;

    while (stack.length > 0) {
      const p = stack.pop();
      size++;
      const px = p % w;
      if (px > 0 && rgba[(p - 1) * 4 + 3] >= alphaThreshold && compId[p - 1] === 0) {
        compId[p - 1] = currentComp;
        stack.push(p - 1);
      }
      if (px < w - 1 && rgba[(p + 1) * 4 + 3] >= alphaThreshold && compId[p + 1] === 0) {
        compId[p + 1] = currentComp;
        stack.push(p + 1);
      }
      if (p >= w && rgba[(p - w) * 4 + 3] >= alphaThreshold && compId[p - w] === 0) {
        compId[p - w] = currentComp;
        stack.push(p - w);
      }
      if (p + w < w * h && rgba[(p + w) * 4 + 3] >= alphaThreshold && compId[p + w] === 0) {
        compId[p + w] = currentComp;
        stack.push(p + w);
      }
    }

    if (size > bestSize) {
      bestSize = size;
      bestComp = currentComp;
    }
  }

  for (let i = 0; i < w * h; i++) {
    if (compId[i] !== bestComp) {
      rgba[i * 4 + 3] = 0;
    }
  }
}

// Clean only stray residual trouser regions left by background removal while keeping top intact
function cleanResidualTrousersAndSample(rgba, w, h) {
  // 1. Threshold away faint semi-transparent ghosts (removes 06's faint jean ghost & 01's line)
  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] < 145) {
      rgba[i * 4 + 3] = 0;
    }
  }

  keepLargestComponent(rgba, w, h, 145);

  // 2. Find opaque vertical span
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 0) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const spanH = Math.max(1, maxY - minY);

  // 3. Sample hero top color from clean center-chest window
  const topSamples = [];
  const cx0 = Math.floor(w * 0.42);
  const cx1 = Math.floor(w * 0.6);
  const cy0 = Math.floor(minY + spanH * 0.32);
  const cy1 = Math.floor(minY + spanH * 0.52);
  for (let y = cy0; y <= cy1; y += 2) {
    for (let x = cx0; x <= cx1; x += 2) {
      const i = (y * w + x) * 4;
      if (rgba[i + 3] > 200) {
        topSamples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
      }
    }
  }
  const topColor = medianRgb(topSamples);

  // 4. Sample bottom-most 6% pixels to detect if trousers remain attached below the top hem
  const bottomSamples = [];
  const botStart = Math.max(minY, maxY - Math.round(spanH * 0.06));
  for (let y = botStart; y <= maxY; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (rgba[i + 3] > 160) {
        bottomSamples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
      }
    }
  }
  const bottomColor = medianRgb(bottomSamples);
  const topLum = 0.299 * topColor[0] + 0.587 * topColor[1] + 0.114 * topColor[2];
  const bottomLum =
    0.299 * bottomColor[0] + 0.587 * bottomColor[1] + 0.114 * bottomColor[2];

  const isDarkTopOverLightPants = topLum < 55 && bottomLum > 140;
  const isNeutralTopOverBlueJeans =
    Math.abs(topColor[2] - topColor[0]) < 12 && bottomColor[2] - bottomColor[0] > 14;

  // 5. Only run bottom-trouser flood-fill when distinct trousers are confirmed at bottom
  if ((isDarkTopOverLightPants || isNeutralTopOverBlueJeans) && bottomSamples.length > 0) {
    const safeCeilingY = Math.floor(minY + spanH * 0.66);
    const visited = new Uint8Array(w * h);
    const queue = [];

    const hasNearbyWhiteStripe = (x, y) => {
      for (let dx = -7; dx <= 7; dx++) {
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        const i = (y * w + nx) * 4;
        if (rgba[i + 3] > 140 && rgba[i] > 195 && rgba[i + 1] > 195 && rgba[i + 2] > 195) {
          return true;
        }
      }
      return false;
    };

    const matchesBottomPant = (idx) => {
      const a = rgba[idx * 4 + 3];
      if (a === 0) return false;
      const r = rgba[idx * 4];
      const g = rgba[idx * 4 + 1];
      const b = rgba[idx * 4 + 2];
      const dTop = colorDist(r, g, b, topColor[0], topColor[1], topColor[2]);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (isDarkTopOverLightPants) {
        return lum > 115;
      }
      // Blue jeans under neutral grey top: preserve blue/white striped hem
      const x = idx % w;
      const y = Math.floor(idx / w);
      if (hasNearbyWhiteStripe(x, y)) return false;
      return b > r + 10 && dTop > 38;
    };

    for (let y = Math.max(safeCeilingY, maxY - Math.round(spanH * 0.12)); y <= maxY; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (!visited[idx] && matchesBottomPant(idx)) {
          visited[idx] = 1;
          rgba[idx * 4 + 3] = 0;
          queue.push(idx);
        }
      }
    }

    let head = 0;
    const dirs = [-1, 1, -w, w];
    while (head < queue.length) {
      const cur = queue[head++];
      const cx = cur % w;
      const cy = Math.floor(cur / w);

      for (const d of dirs) {
        const nxt = cur + d;
        if (nxt < 0 || nxt >= w * h) continue;
        const nx = nxt % w;
        const ny = Math.floor(nxt / w);
        if (ny < safeCeilingY) continue;
        if (Math.abs(nx - cx) + Math.abs(ny - cy) !== 1) continue;
        if (visited[nxt]) continue;
        if (matchesBottomPant(nxt)) {
          visited[nxt] = 1;
          rgba[nxt * 4 + 3] = 0;
          queue.push(nxt);
        }
      }
    }

    // Remove any tiny horizontal crease line remaining between removed pant legs
    const creaseStartY = safeCeilingY + Math.round(spanH * 0.04);
    for (let y = creaseStartY; y <= maxY; y++) {
      let x = 0;
      while (x < w) {
        if (rgba[(y * w + x) * 4 + 3] > 0) {
          const start = x;
          while (x < w && rgba[(y * w + x) * 4 + 3] > 0) x++;
          if (x - start <= Math.round(w * 0.04)) {
            for (let k = start; k < x; k++) {
              rgba[(y * w + k) * 4 + 3] = 0;
            }
          }
        } else {
          x++;
        }
      }
    }
  }

  keepLargestComponent(rgba, w, h, 32);
  return topColor;
}

// 1px alpha erode + slight feather + halo color decontamination
function cleanAlphaEdges(rgba, w, h) {
  const alphaOrig = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    alphaOrig[i] = rgba[i * 4 + 3];
  }

  // 1px morphological erosion on 4-neighborhood
  const eroded = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      eroded[idx] = Math.min(
        alphaOrig[idx],
        alphaOrig[idx - 1],
        alphaOrig[idx + 1],
        alphaOrig[idx - w],
        alphaOrig[idx + w]
      );
    }
  }

  // Slight 1px feather along edge transitions
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const a = eroded[idx];
      if (a > 245) {
        rgba[idx * 4 + 3] = 255;
        continue;
      }
      if (a === 0) {
        const maxNeighbor = Math.max(
          eroded[idx - 1],
          eroded[idx + 1],
          eroded[idx - w],
          eroded[idx + w]
        );
        if (maxNeighbor === 0) {
          rgba[idx * 4 + 3] = 0;
          continue;
        }
      }
      const avg =
        (eroded[idx] * 4 +
          eroded[idx - 1] +
          eroded[idx + 1] +
          eroded[idx - w] +
          eroded[idx + w]) /
        8;
      rgba[idx * 4 + 3] = Math.round(avg);
    }
  }

  // Color decontamination: replace edge RGB with nearest interior pixel RGB (no white halo)
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const idx = y * w + x;
      const a = rgba[idx * 4 + 3];
      if (a > 0 && a < 245) {
        let sumR = 0,
          sumG = 0,
          sumB = 0,
          cnt = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nIdx = (y + dy) * w + (x + dx);
            if (rgba[nIdx * 4 + 3] >= 245) {
              sumR += rgba[nIdx * 4];
              sumG += rgba[nIdx * 4 + 1];
              sumB += rgba[nIdx * 4 + 2];
              cnt++;
            }
          }
        }
        if (cnt > 0) {
          rgba[idx * 4] = Math.round(sumR / cnt);
          rgba[idx * 4 + 1] = Math.round(sumG / cnt);
          rgba[idx * 4 + 2] = Math.round(sumB / cnt);
        }
      }
    }
  }
}

// Compute tight bounding box, 4% padding, resize longest side to 2048px, measure neckline
async function finalizeOutputs(rgba, w, h, outPngPath, outWebpPath) {
  let minX = w,
    minY = h,
    maxX = 0,
    maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);

  // Measure collar/neckline center position (top-most opaque edge near center X)
  const centerXStart = minX + Math.floor(cropW * 0.45);
  const centerXEnd = minX + Math.floor(cropW * 0.55);
  let necklineYSum = 0;
  let necklineCount = 0;
  for (let x = centerXStart; x <= centerXEnd; x++) {
    for (let y = minY; y <= maxY; y++) {
      if (rgba[(y * w + x) * 4 + 3] > 180) {
        necklineYSum += y;
        necklineCount++;
        break;
      }
    }
  }
  const avgNeckY = necklineCount > 0 ? necklineYSum / necklineCount : minY;

  // 4% equal padding on all sides
  const padPx = Math.round(Math.max(cropW, cropH) * PADDING_RATIO);
  const paddedW = cropW + padPx * 2;
  const paddedH = cropH + padPx * 2;

  const scale = TARGET_MAX_SIDE / Math.max(paddedW, paddedH);
  const finalW = Math.round(paddedW * scale);
  const finalH = Math.round(paddedH * scale);

  const neckFromPaddedTop = avgNeckY - minY + padPx;
  const necklineTopRatio = Number((neckFromPaddedTop / paddedH).toFixed(4));

  const pipeline = sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .extend({
      top: padPx,
      bottom: padPx,
      left: padPx,
      right: padPx,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .resize(finalW, finalH, {
      fit: 'fill',
      kernel: sharp.kernel.lanczos3,
    });

  await pipeline.clone().png({ compressionLevel: 9 }).toFile(outPngPath);
  await pipeline.clone().webp({ quality: 92, alphaQuality: 95 }).toFile(outWebpPath);

  return {
    width: finalW,
    height: finalH,
    aspectRatio: Number((finalW / finalH).toFixed(4)),
    necklineTopRatio,
  };
}

async function main() {
  // Remove old non-raw files in public/garments/ while preserving raw/
  for (const entry of fs.readdirSync(OUT_DIR)) {
    if (entry === 'raw' || entry === '.gitkeep') continue;
    const full = path.join(OUT_DIR, entry);
    if (fs.statSync(full).isFile()) {
      fs.unlinkSync(full);
    }
  }

  const processed = [];
  const failed = [];
  const manifestItems = [];

  for (const item of ITEMS) {
    const inputPath = path.join(RAW_DIR, item.rawFile);
    const baseName = `${item.productId}-${item.color}-${item.side}`;
    const outPngPath = path.join(OUT_DIR, `${baseName}.png`);
    const outWebpPath = path.join(OUT_DIR, `${baseName}.webp`);

    console.log(`Processing ${item.rawFile} -> ${baseName}.png/.webp ...`);

    try {
      const bgRemovedPng = await removeBackgroundSmart(inputPath, baseName);
      const { data, info } = await sharp(bgRemovedPng)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const rgba = Buffer.from(data);
      const topRgb = cleanResidualTrousersAndSample(rgba, info.width, info.height);
      cleanAlphaEdges(rgba, info.width, info.height);

      const metrics = await finalizeOutputs(
        rgba,
        info.width,
        info.height,
        outPngPath,
        outWebpPath
      );

      const sampledHex = rgbToHex(topRgb[0], topRgb[1], topRgb[2]);

      processed.push(baseName);
      manifestItems.push({
        rawFile: `raw/${item.rawFile}`,
        productId: item.productId,
        productName: item.productName,
        type: item.type,
        color: item.color,
        side: item.side,
        hex: sampledHex,
        png: `/garments/${baseName}.png`,
        webp: `/garments/${baseName}.webp`,
        ...metrics,
      });

      console.log(
        `  OK: ${metrics.width}x${metrics.height}, hex=${sampledHex}, neckRatio=${metrics.necklineTopRatio}`
      );
    } catch (err) {
      console.error(`  FAILED ${item.rawFile}:`, err);
      failed.push({ file: item.rawFile, error: err.message });
    }
  }

  const productMap = new Map();
  for (const m of manifestItems) {
    if (!productMap.has(m.productId)) {
      productMap.set(m.productId, { hasFront: false, hasBack: false });
    }
    const entry = productMap.get(m.productId);
    if (m.side === 'front') entry.hasFront = true;
    if (m.side === 'back') entry.hasBack = true;
  }

  const productsWithoutBack = Array.from(productMap.entries())
    .filter(([, flags]) => !flags.hasBack)
    .map(([id]) => id);

  const manifest = {
    generatedAt: new Date().toISOString(),
    processedCount: processed.length,
    failedCount: failed.length,
    productsWithoutBack,
    assets: manifestItems,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));

  console.log('\n=== PROCESSING SUMMARY ===');
  console.log(`Processed : ${processed.length}`);
  console.log(`Failed    : ${failed.length}`);
  console.log(`No back   : ${productsWithoutBack.join(', ') || 'none'}`);
  console.log(`Manifest  : ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
