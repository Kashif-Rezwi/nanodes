const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 8192;
const MAX_PIXELS = 16_000_000;
const SAMPLE_SIDE = 512;
const CELL_ASPECT = 0.6 / 1.05;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const DENSITY = " ░▒▓█";

export interface RasterImage {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly sampleWidth: number;
  readonly sampleHeight: number;
  // Each pair stores opacity and the dark ink contribution after transparency.
  readonly samples: Uint8Array;
}

function jpegDimensions(bytes: Uint8Array, view: DataView) {
  let offset = 2;
  while (offset < bytes.length && bytes[offset++] === 255) {
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) break;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) break;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame && length >= 8) {
      return { width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) };
    }
    offset += length;
  }
}

function readHeader(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  if (PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) {
    if (bytes.length >= 33 && view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452) {
      return { type: "image/png", width: view.getUint32(16), height: view.getUint32(20) };
    }
  } else if (bytes[0] === 255 && bytes[1] === 216) {
    const dimensions = jpegDimensions(bytes, view);
    if (dimensions) return { type: "image/jpeg", ...dimensions };
  } else {
    throw new Error("Choose a PNG or JPEG image.");
  }
  throw new Error("This image is incomplete or damaged.");
}

export async function decodeRaster(file: File, signal: AbortSignal): Promise<RasterImage> {
  if (file.size > MAX_FILE_BYTES) throw new Error("Choose an image up to 10 MiB.");
  const buffer = await file.arrayBuffer();
  signal.throwIfAborted();
  const { type, width, height } = readHeader(buffer);
  if (!width || !height) throw new Error("This image has invalid dimensions.");
  if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) {
    throw new Error("Choose an image up to 8,192 pixels per side and 16 megapixels.");
  }

  const bitmap = await createImageBitmap(new Blob([buffer], { type }), { imageOrientation: "from-image" })
    .catch(() => { throw new Error("This image could not be decoded."); });
  try {
    signal.throwIfAborted();
    const scale = Math.min(1, SAMPLE_SIDE / Math.max(bitmap.width, bitmap.height));
    const sampleWidth = Math.max(1, Math.round(bitmap.width * scale));
    const sampleHeight = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = sampleWidth;
    canvas.height = sampleHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image sampling is unavailable in this browser.");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, sampleWidth, sampleHeight);
    const { data } = context.getImageData(0, 0, sampleWidth, sampleHeight);
    const samples = new Uint8Array(sampleWidth * sampleHeight * 2);
    let visible = false;
    for (let pixel = 0; pixel < data.length; pixel += 4) {
      const alpha = data[pixel + 3];
      if (!alpha) continue;
      visible = true;
      const light = (0.2126 * data[pixel] + 0.7152 * data[pixel + 1] + 0.0722 * data[pixel + 2]) / 255;
      samples[pixel / 2] = alpha;
      samples[pixel / 2 + 1] = Math.round(alpha * (1 - light));
    }
    if (!visible) throw new Error("This image has no visible pixels.");
    return { name: file.name, width: bitmap.width, height: bitmap.height, sampleWidth, sampleHeight, samples };
  } finally {
    bitmap.close();
  }
}

export function sampleRaster(image: RasterImage, columns: number, rows: number | "auto", lightDetails: boolean) {
  const { width, height, sampleWidth, sampleHeight, samples } = image;
  const cellRatio = width / height / CELL_ASPECT;
  const gridWidth = Math.min(columns, Math.max(1, Math.round((rows === "auto" ? 512 : rows) * cellRatio)));
  const gridHeight = Math.min(rows === "auto" ? 512 : rows, Math.max(1, Math.round(gridWidth / cellRatio)));
  const left = " ".repeat(Math.floor((columns - gridWidth) / 2));
  const right = " ".repeat(columns - gridWidth - left.length);
  const dx = sampleWidth / gridWidth;
  const dy = sampleHeight / gridHeight;
  const lines: string[] = [];
  for (let row = 0; row < gridHeight; row++) {
    const top = row * dy;
    const bottom = Math.min(sampleHeight, (row + 1) * dy);
    let line = left;
    for (let column = 0; column < gridWidth; column++) {
      const start = column * dx;
      const end = Math.min(sampleWidth, (column + 1) * dx);
      let ink = 0;
      // Average the covered source area, including fractional edge pixels.
      for (let y = Math.floor(top); y < bottom; y++) {
        const weightY = Math.min(y + 1, bottom) - Math.max(y, top);
        for (let x = Math.floor(start); x < end; x++) {
          const offset = 2 * (y * sampleWidth + x);
          const weightX = Math.min(x + 1, end) - Math.max(x, start);
          const dark = samples[offset + 1];
          ink += weightY * weightX * (lightDetails ? samples[offset] - dark : dark);
        }
      }
      const shade = Math.round(ink / ((bottom - top) * (end - start) * 255) * (DENSITY.length - 1));
      line += DENSITY[Math.min(shade, DENSITY.length - 1)];
    }
    lines.push(line + right);
  }
  return lines;
}
