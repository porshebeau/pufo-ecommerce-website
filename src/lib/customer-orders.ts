import { desc, eq } from 'drizzle-orm';
import { timingSafeEqual } from 'node:crypto';
import { getDb } from '@/db/client';
import { orderItems, orders } from '@/db/schema';

export async function getOrderForViewer(number: string, token: string | undefined, userId: number | undefined) {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.number, number));
  if (!order) return null;
  const tokenOk = Boolean(token) && token!.length === order.accessToken.length && timingSafeEqual(Buffer.from(token!), Buffer.from(order.accessToken));
  if (!tokenOk && !(userId && order.userId === userId)) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

export async function listOrdersForUser(userId: number) {
  return getDb().select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.id));
}
