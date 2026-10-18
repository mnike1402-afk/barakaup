import { NextResponse } from 'next/server';
import { handlePaymeJsonRpc } from '@/lib/payments/payme';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const body = await request.json().catch(() => ({}));

    const result = await handlePaymeJsonRpc(authHeader, body);
    return NextResponse.json(result.response, { status: result.status });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error: {
          code: -32300,
          message: {
            uz: 'Serverda ichki xatolik yuz berdi',
            ru: 'Внутренняя ошибка сервера',
          },
        },
      },
      { status: 200 }
    );
  }
}
