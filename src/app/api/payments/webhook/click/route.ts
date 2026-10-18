import { NextResponse } from 'next/server';
import { handleClickWebhook } from '@/lib/payments/click';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let params: any = {};

    if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.formData();
      params = Object.fromEntries(formData.entries());
    } else {
      params = await request.json().catch(() => ({}));
    }

    const result = await handleClickWebhook(params);
    return NextResponse.json(result);
  } catch (err: unknown) {
    return NextResponse.json({
      error: -8,
      error_note: 'Internal server error processing Click webhook',
    });
  }
}
