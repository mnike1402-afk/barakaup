import { NextResponse } from 'next/server';
import { handleUzumWebhook } from '@/lib/payments/uzum';

export async function POST(request: Request) {
  try {
    const signature = request.headers.get('x-uzum-signature') || request.headers.get('x-signature');
    const rawBody = await request.text();

    const result = await handleUzumWebhook(rawBody, signature);
    return NextResponse.json(result.body, { status: result.status });
  } catch (err: unknown) {
    return NextResponse.json({ error: 'Uzum webhook processing failed' }, { status: 500 });
  }
}
