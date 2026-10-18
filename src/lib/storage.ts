import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { logger } from './logger';

export interface StorageProvider {
  save(buffer: Buffer, filename: string, mimeType: string): Promise<string>;
  delete(filename: string): Promise<boolean>;
}

export class LocalStorageProvider implements StorageProvider {
  private uploadDir: string;

  constructor(uploadDir?: string) {
    this.uploadDir = uploadDir || path.join(process.cwd(), 'public', 'uploads');
  }

  async save(buffer: Buffer, filename: string, _mimeType: string): Promise<string> {
    await fs.mkdir(this.uploadDir, { recursive: true });
    const filePath = path.join(this.uploadDir, filename);
    await fs.writeFile(filePath, buffer);
    return `/uploads/${filename}`;
  }

  async delete(filename: string): Promise<boolean> {
    try {
      const sanitized = path.basename(filename);
      const filePath = path.join(this.uploadDir, sanitized);
      await fs.unlink(filePath);
      return true;
    } catch (err) {
      logger.warn('Failed deleting file from local storage', { filename, err });
      return false;
    }
  }
}

/**
 * S3-compatible Storage Provider skeleton (for AWS S3, MinIO, Cloudflare R2).
 */
export class S3StorageProvider implements StorageProvider {
  private bucket = process.env.S3_BUCKET || 'barakaup-uploads';
  private endpoint = process.env.S3_ENDPOINT;

  async save(buffer: Buffer, filename: string, mimeType: string): Promise<string> {
    logger.info('S3 upload placeholder', { filename, size: buffer.length, mimeType, bucket: this.bucket });
    return `${this.endpoint || 'https://storage.barakaup.uz'}/${this.bucket}/${filename}`;
  }

  async delete(filename: string): Promise<boolean> {
    logger.info('S3 delete placeholder', { filename, bucket: this.bucket });
    return true;
  }
}

/**
 * Vercel Blob Storage Provider using official @vercel/blob SDK.
 */
export class VercelBlobStorageProvider implements StorageProvider {
  async save(buffer: Buffer, filename: string, mimeType: string): Promise<string> {
    const { put } = await import('@vercel/blob');
    const blob = await put(filename, buffer, {
      access: 'public',
      contentType: mimeType,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }

  async delete(urlOrFilename: string): Promise<boolean> {
    try {
      const { del } = await import('@vercel/blob');
      await del(urlOrFilename, { token: process.env.BLOB_READ_WRITE_TOKEN });
      return true;
    } catch (err) {
      logger.warn('Failed deleting blob from Vercel Blob', { urlOrFilename, err });
      return false;
    }
  }
}

export function getStorageProvider(): StorageProvider {
  if (
    process.env.STORAGE_DRIVER === 'vercel-blob' ||
    Boolean(process.env.VERCEL && process.env.BLOB_READ_WRITE_TOKEN)
  ) {
    return new VercelBlobStorageProvider();
  }
  if (process.env.STORAGE_DRIVER === 's3' && process.env.S3_BUCKET) {
    return new S3StorageProvider();
  }
  if (process.env.VERCEL) {
    logger.warn(
      '⚠️ [STORAGE WARNING] Running on Vercel without BLOB_READ_WRITE_TOKEN. Local uploads will not persist.'
    );
  }
  return new LocalStorageProvider();
}

/**
 * Validates magic bytes to ensure file is genuinely a JPEG, PNG, or WebP image.
 * Prevents file extension spoofing and malicious executable uploads.
 */
export function validateImageMagicBytes(buffer: Buffer): { valid: boolean; format?: string } {
  if (!buffer || buffer.length < 12) {
    return { valid: false };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, format: 'jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, format: 'png' };
  }

  // WebP: RIFF ... WEBP (52 49 46 46 .... 57 45 42 50)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { valid: true, format: 'webp' };
  }

  return { valid: false };
}

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Megabytes

/**
 * Optimizes an uploaded image:
 * - Strips EXIF metadata to prevent privacy/geo-tracking leak
 * - Resizes if larger than 1200x1200 maintaining aspect ratio
 * - Converts to optimized WebP format
 */
export async function processAndOptimizeImage(inputBuffer: Buffer): Promise<Buffer> {
  return await sharp(inputBuffer)
    .rotate() // Auto-orient based on EXIF before stripping
    .resize(1200, 1200, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 85, effort: 4 })
    .toBuffer();
}

/**
 * Generates an unpredictable, cryptographically safe filename.
 */
export function generateSafeImageFilename(): string {
  return `${crypto.randomUUID()}.webp`;
}
