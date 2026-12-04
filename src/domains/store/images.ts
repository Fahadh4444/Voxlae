/** Inline images stay small enough for the existing JSONB draft/public snapshots. */
export const MAX_IMAGE_DATA_URL_LENGTH = 240 * 1024;
export const MAX_STORE_DOCUMENT_BYTES = 1_500_000;
export const MAX_STORE_REQUEST_BYTES = MAX_STORE_DOCUMENT_BYTES + 16_384;
export const MAX_IMAGE_DIMENSION = 2048;
export const jsonBytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).byteLength;

/** Accept only bounded base64 raster images, with matching signatures and bounded dimensions. */
export function isStoreImageDataUrl(value: string): boolean {
  if (value.length > MAX_IMAGE_DATA_URL_LENGTH) return false;
  const match = /^data:image\/(jpeg|webp);base64,((?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?)$/.exec(value);
  if (!match || !match[2]) return false;
  let bytes: string;
  try { bytes = atob(match[2]); if (btoa(bytes) !== match[2]) return false; } catch { return false; }
  return isRasterImage(bytes, match[1] as 'jpeg' | 'webp');
}

/** The image type of uploaded bytes, if they are a complete JPEG or WebP within the size limits. */
export function uploadedImageType(data: Uint8Array): 'jpeg' | 'webp' | null {
  let bytes = '';
  for (let at = 0; at < data.length; at += 32_768) bytes += String.fromCharCode(...data.subarray(at, at + 32_768));
  if (isRasterImage(bytes, 'webp')) return 'webp';
  if (isRasterImage(bytes, 'jpeg')) return 'jpeg';
  return null;
}

/** Checks a binary string's signature, structure and dimensions. */
function isRasterImage(bytes: string, type: 'jpeg' | 'webp'): boolean {
  const byte = (at: number) => bytes.charCodeAt(at);
  const u16 = (at: number) => (byte(at) << 8) | byte(at + 1);
  const little = (at: number, count: number) => { let value = 0; for (let i = 0; i < count; i++) value += byte(at + i) * 2 ** (8 * i); return value; };
  let width = 0, height = 0;
  if (type === 'jpeg') {
    if (bytes.length < 12 || byte(0) !== 255 || byte(1) !== 216 || byte(bytes.length - 2) !== 255 || byte(bytes.length - 1) !== 217) return false;
    let at = 2;
    while (at + 4 < bytes.length) {
      if (byte(at++) !== 255) return false;
      while (byte(at) === 255) at++;
      const marker = byte(at++);
      if (marker === 218 || marker === 217) break;
      const size = u16(at);
      if (size < 2 || at + size > bytes.length) return false;
      if ([192,193,194].includes(marker)) {
        if (size < 8) return false;
        height = u16(at + 3); width = u16(at + 5); break;
      }
      at += size;
    }
  } else {
    if (bytes.slice(0,4) !== 'RIFF' || bytes.slice(8,12) !== 'WEBP' || little(4,4) + 8 !== bytes.length) return false;
    const kind = bytes.slice(12,16);
    if (little(16,4) + 20 > bytes.length) return false;
    if (kind === 'VP8 ' && bytes.length >= 30 && bytes.slice(23,26) === '\x9d\x01\x2a') {
      width = little(26,2) & 16383; height = little(28,2) & 16383;
    } else if (kind === 'VP8L' && bytes.length >= 25 && byte(20) === 47) {
      width = 1 + (little(21,2) & 16383); height = 1 + ((little(22,3) >> 6) & 16383);
    } else if (kind === 'VP8X' && bytes.length >= 30 && !(byte(20) & 2)) {
      width = 1 + little(24,3); height = 1 + little(27,3);
    }
  }
  return width > 0 && height > 0 && width <= MAX_IMAGE_DIMENSION && height <= MAX_IMAGE_DIMENSION;
}

export function cropRectangle(width: number, height: number, aspect: number, zoom: number, x: number, y: number) {
  const cropWidth = Math.min(width, height * aspect) / Math.max(1, zoom);
  const cropHeight = cropWidth / aspect;
  return { x: (width - cropWidth) * Math.max(0, Math.min(100, x)) / 100, y: (height - cropHeight) * Math.max(0, Math.min(100, y)) / 100, width: cropWidth, height: cropHeight };
}
