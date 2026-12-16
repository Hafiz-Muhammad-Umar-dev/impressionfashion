import { apiRequest } from './api';

const MAX_DIMENSION = 1000;
// Keep the base64 data URL comfortably under 1 MB so it fits Upstash Redis /
// Vercel KV request and value limits on the free tier.
const MAX_OUTPUT_BYTES = 700 * 1024;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load the selected image.'));
    img.src = src;
  });
}

function base64Size(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  return Math.ceil((dataUrl.length - comma - 1) * 0.75);
}

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image is too large (maximum 20 MB).');
  }

  const originalDataUrl = await readFileAsDataUrl(file);
  if (file.type === 'image/svg+xml') {
    return originalDataUrl;
  }

  const img = await loadImage(originalDataUrl);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (!width || !height) return originalDataUrl;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return originalDataUrl;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  let output = canvas.toDataURL('image/webp', 0.82);
  if (!output.startsWith('data:image/webp')) {
    output = canvas.toDataURL('image/jpeg', 0.82);
  }

  // If the compressed image is still too large, lower quality / dimensions.
  let quality = 0.75;
  let scale = 0.85;
  while (base64Size(output) > MAX_OUTPUT_BYTES && quality > 0.35) {
    if (quality <= 0.5 && scale < 1) {
      width = Math.max(320, Math.round(width * scale));
      height = Math.max(320, Math.round(height * scale));
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);
    }
    output = canvas.toDataURL(
      output.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
      quality
    );
    quality -= 0.1;
    scale = Math.max(0.5, scale - 0.1);
  }

  return output;
}

export async function uploadProductImage(file: File): Promise<string> {
  const dataUrl = await compressImageFile(file);
  const res = await apiRequest<{ url: string }>('/admin/upload', {
    method: 'POST',
    admin: true,
    body: { dataUrl },
  });
  return res.url;
}
