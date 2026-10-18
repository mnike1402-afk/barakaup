import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import {
  validateImageMagicBytes,
  processAndOptimizeImage,
  generateSafeImageFilename,
  getStorageProvider,
  MAX_IMAGE_SIZE_BYTES,
} from '@/lib/storage';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const user = await requireAuth();

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Fayl yuklanmadi (No file uploaded)' }, { status: 400 });
    }

    // 1. File size check
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Fayl hajmi 5MB dan oshmasligi kerak (File size exceeds 5MB limit)' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 2. Magic bytes validation (JPEG, PNG, WebP)
    const magicCheck = validateImageMagicBytes(buffer);
    if (!magicCheck.valid) {
      return NextResponse.json(
        {
          error:
            'Noto‘g‘ri fayl formati. Faqat haqiqiy JPEG, PNG yoki WebP rasmlari qabul qilinadi.',
        },
        { status: 400 }
      );
    }

    // 3. Process, strip EXIF metadata, resize, and convert to WebP
    const optimizedBuffer = await processAndOptimizeImage(buffer);

    // 4. Save using storage provider abstraction (local disk or S3)
    const safeFilename = generateSafeImageFilename();
    const storage = getStorageProvider();
    const publicUrl = await storage.save(optimizedBuffer, safeFilename, 'image/webp');

    logger.info('Image uploaded and optimized to WebP', {
      userId: user.userId,
      originalSize: file.size,
      optimizedSize: optimizedBuffer.length,
      format: magicCheck.format,
      url: publicUrl,
    });

    return NextResponse.json({
      success: true,
      url: publicUrl,
      format: 'webp',
      size: optimizedBuffer.length,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Fayl yuklashda xatolik';
    const status = message.includes('UNAUTHORIZED') ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
