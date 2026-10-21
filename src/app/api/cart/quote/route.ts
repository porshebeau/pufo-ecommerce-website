import { z } from 'zod';
import { getDb } from '@/db/client';
import { quoteCart } from '@/lib/quote';

const schema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), qty: z.number().int().min(1).max(20) })).max(50),
  code: z.string().trim().max(20).optional(),
  paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay')
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid cart' }, { status: 400 });
  return Response.json(await quoteCart(getDb(), parsed.data));
}
