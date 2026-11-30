import { productTexturePath } from "../product-texture.ts";

const linear = Float64Array.from({ length: 256 }, (_, value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const encoded = Uint8Array.from({ length: 8193 }, (_, value) => {
  const c = value / 8192;
  return Math.round(
    255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055),
  );
});
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const encode = (value: number) => encoded[Math.round(clamp(value) * 8192)];

function percentile(histogram: Uint32Array, count: number, fraction: number) {
  const threshold = Math.max(1, Math.ceil(count * fraction));
  let seen = 0;
  for (let i = 0; i < histogram.length; i++) {
    seen += histogram[i];
    if (seen >= threshold) return i / 255;
  }
  return 1;
}

/** Calibrate to this photograph rather than replacing every dyed pixel with flat paint. */
export function createPhotographicDye(pixels: Uint8ClampedArray, hex: string) {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) throw new Error("Invalid dye colour.");
  const target = [1, 3, 5].map(
    (offset) => linear[parseInt(hex.slice(offset, offset + 2), 16)],
  );
  const dyeLight = new Uint32Array(256),
    dyeRatio = new Uint32Array(256);
  const darkLight = new Uint32Array(256),
    clothLight = new Uint32Array(256);
  let dyed = 0,
    opaque = 0,
    dark = 0;
  // A quarter of the pixels is ample for a robust exposure estimate, including small thumbnails.
  for (let i = 0; i < pixels.length; i += 16) {
    if (pixels[i + 3] < 220) continue;
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    const highByte = Math.max(r, g, b),
      lowByte = Math.min(r, g, b);
    const high = linear[highByte],
      low = linear[lowByte];
    clothLight[Math.round(high * 255)]++;
    opaque++;
    if (high < 0.28) {
      darkLight[Math.round(high * 255)]++;
      dark++;
    }
    if (high > 0.01 && (highByte - lowByte) / highByte > 0.22) {
      dyeLight[Math.round(high * 255)]++;
      dyeRatio[Math.round((low / high) * 255)]++;
      dyed++;
    }
  }
  const chromatic = dyed > 0 && dyed >= opaque * 0.015;
  const referenceHigh = Math.max(
    0.04,
    Math.min(
      0.95,
      chromatic
        ? percentile(dyeLight, dyed, 0.7)
        : dark
          ? percentile(darkLight, dark, 0.75)
          : 0.08,
    ),
  );
  const referenceLow =
    referenceHigh * (chromatic ? percentile(dyeRatio, dyed, 0.05) : 0);
  const white = Math.max(0.75, percentile(clothLight, opaque, 0.95));
  return (r: number, g: number, b: number, output: number[]) => {
    const highByte = Math.max(r, g, b),
      lowByte = Math.min(r, g, b);
    const neutral = highByte === 0 || (highByte - lowByte) / highByte < 0.09;
    // White resist, grey stitching and dark neutral trims retain their actual photographed texture.
    if ((highByte > 184 && highByte - lowByte < 23) || (chromatic && neutral)) {
      output[0] = r;
      output[1] = g;
      output[2] = b;
      return;
    }
    const high = linear[highByte],
      low = linear[lowByte];
    let coverage: number, illumination: number;
    if (chromatic) {
      const ratio = high ? low / high : 0;
      coverage = clamp(
        (1 - ratio) /
          Math.max(0.0001, 1 - referenceLow - ratio * (1 - referenceHigh)),
      );
      illumination =
        high / Math.max(0.0001, 1 - coverage + coverage * referenceHigh);
    } else {
      // Black/white photographs have no hue to isolate; retain their tonal ramp and ink grain.
      if (high >= white * 0.65) {
        output[0] = r;
        output[1] = g;
        output[2] = b;
        return;
      }
      coverage =
        high <= referenceHigh
          ? 1
          : clamp((white - high) / (white - referenceHigh));
      illumination = high <= referenceHigh ? high / referenceHigh : 1;
    }
    for (let channel = 0; channel < 3; channel++)
      output[channel] = encode(
        illumination * (1 - coverage + coverage * target[channel]),
      );
  };
}

export function dyePixel(
  r: number,
  g: number,
  b: number,
  hex: string,
): [number, number, number] {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) return [r, g, b];
  const output: [number, number, number] = [0, 0, 0];
  createPhotographicDye(new Uint8ClampedArray([r, g, b, 255]), hex)(
    r,
    g,
    b,
    output,
  );
  return output;
}

const images = new Map<string, Promise<HTMLImageElement>>();
export function loadPreviewImage(source: string) {
  const url = source.startsWith("https://cdn.sanity.io/")
    ? productTexturePath(source)
    : source;
  if (!images.has(url))
    images.set(
      url,
      new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => {
          images.delete(url);
          reject(new Error("Preview image unavailable."));
        };
        image.src = url;
      }),
    );
  return images.get(url)!;
}

/** Project a shared textile into the photographed silhouette; preserve alpha. */
export async function paintGarmentPreview(
  canvas: HTMLCanvasElement,
  source: string,
  colorHex: string,
  textureUrl?: string,
  resolution = 1000,
  preserveTopRatio = 0,
) {
  if (!/^#[a-f0-9]{6}$/i.test(colorHex)) throw new Error("Invalid dye colour.");
  const rgb = [0, 0, 0];
  const [image, texture] = await Promise.all([
    loadPreviewImage(source),
    textureUrl ? loadPreviewImage(textureUrl) : Promise.resolve(null),
  ]);
  const ratio = Math.min(
    1,
    resolution / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const width = Math.max(1, Math.round(image.naturalWidth * ratio)),
    height = Math.max(1, Math.round(image.naturalHeight * ratio));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Preview rendering is unavailable.");
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const original = ctx.getImageData(0, 0, width, height);
  const result = ctx.createImageData(width, height);
  let textile: ImageData | null = null;
  if (texture) {
    const tile = document.createElement("canvas");
    tile.width = width;
    tile.height = height;
    const tc = tile.getContext("2d");
    if (!tc) throw new Error("Fabric preview is unavailable.");
    const size = Math.max(80, Math.round(width * 0.95));
    for (let y = 0; y < height; y += size)
      for (let x = 0; x < width; x += size)
        tc.drawImage(texture, x, y, size, size);
    textile = tc.getImageData(0, 0, width, height);
  }
  const recolour = createPhotographicDye(
    textile?.data || original.data,
    colorHex,
  );
  for (let i = 0; i < original.data.length; i += 4) {
    const alpha = original.data[i + 3];
    if (!alpha) continue;
    const y = Math.floor(i / 4 / width);
    const trim =
      textile &&
      y < height * preserveTopRatio &&
      Math.min(original.data[i], original.data[i + 1], original.data[i + 2]) >
        175;
    const data = textile && !trim ? textile.data : original.data;
    recolour(data[i], data[i + 1], data[i + 2], rgb);
    const [r, g, b] = rgb;
    // Keep the construction's subtle light/shadow without repeating the old dye motif.
    const shade =
      textile && !trim
        ? 0.88 +
          (Math.max(
            original.data[i],
            original.data[i + 1],
            original.data[i + 2],
          ) /
            255) *
            0.12
        : 1;
    result.data[i] = Math.round(r * shade);
    result.data[i + 1] = Math.round(g * shade);
    result.data[i + 2] = Math.round(b * shade);
    result.data[i + 3] = alpha;
  }
  ctx.putImageData(result, 0, 0);
}
