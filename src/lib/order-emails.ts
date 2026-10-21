import { and, eq } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { orderEmails, orderItems, orders, type OrderEmailKind } from '../db/schema.ts';
import { escapeHtml, sendEmail, type Email } from './email.ts';
import { formatINR } from './money.ts';
import { absoluteUrl } from './site.ts';

type Order = typeof orders.$inferSelect;
type Item = typeof orderItems.$inferSelect;

/** Where new-order alerts go. Blank means no alert is sent. */
export function shopAlertAddress() {
  return process.env.ORDER_ALERT_EMAIL?.trim() || null;
}

// ---------------------------------------------------------------------------
// Templates. Same look as the affiliate welcome email: paper background, lime card, ink text.
// ---------------------------------------------------------------------------

const SIGN_OFF = 'Joy, given shape.<br>Xo, PUFO';

function shell(inner: string, signOff: string | null = SIGN_OFF) {
  const logo = absoluteUrl('/brand/pufo-logo.png'); // email clients don't support SVG
  return `<div style="font-family:Helvetica,Arial,sans-serif;color:#121014;background:#F2F0EA;padding:32px;line-height:1.55">
<p style="margin:0 0 24px"><img src="${escapeHtml(logo)}" alt="PUFO" width="180" height="26" style="display:block;border:0;width:180px;height:auto"></p>
${inner}${signOff ? `\n<p style="margin-top:28px">${signOff}</p>` : ''}
</div>`;
}

const firstName = (order: Order) => order.name.trim().split(/\s+/)[0] || 'there';
const orderLink = (order: Order) => absoluteUrl(`/orders/${order.number}?t=${order.accessToken}`);
const addressLines = (order: Order) =>
  [order.name, order.addressLine1, order.addressLine2, `${order.city}, ${order.state} ${order.postcode}`].filter(Boolean) as string[];

function totalsRows(order: Order) {
  const rows: [string, string][] = [['Subtotal', formatINR(order.subtotal)]];
  if (order.discount > 0) rows.push([`Discount${order.promoCode ? ` (${order.promoCode})` : ''}`, `−${formatINR(order.discount)}`]);
  rows.push(['Shipping', order.shipping ? formatINR(order.shipping) : 'Free']);
  if (order.codFee > 0) rows.push(['COD handling', formatINR(order.codFee)]);
  rows.push(['Total', formatINR(order.total)]);
  return rows;
}

function itemsText(order: Order, items: Item[]) {
  return [
    ...items.map((i) => `${i.qty} × ${i.name} — ${formatINR(i.unitPrice * i.qty)}`),
    '',
    ...totalsRows(order).map(([label, value]) => `${label}: ${value}`)
  ];
}

function itemsHtml(order: Order, items: Item[]) {
  const cell = 'padding:6px 0;border-bottom:1px solid rgba(18,16,20,0.12)';
  const lines = items.map((i) => `<tr><td style="${cell}">${i.qty} × ${escapeHtml(i.name)}</td><td style="${cell};text-align:right">${formatINR(i.unitPrice * i.qty)}</td></tr>`);
  const totals = totalsRows(order).map(([label, value], n, all) => {
    const strong = n === all.length - 1;
    return `<tr><td style="padding:4px 0">${strong ? `<strong>${label}</strong>` : escapeHtml(label)}</td><td style="padding:4px 0;text-align:right">${strong ? `<strong>${value}</strong>` : value}</td></tr>`;
  });
  // Email clients ignore padding on <table>, so the white card is a padded <div> around it.
  return `<div style="margin:16px 0;padding:12px 20px;background:#FFFFFF;border-radius:16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${lines.join('')}${totals.join('')}</table></div>`;
}

function paymentLine(order: Order) {
  return order.paymentMethod === 'cod'
    ? `Pay ${formatINR(order.total)} in cash when it arrives.`
    : `Paid online: ${formatINR(order.total)}.`;
}

export function orderConfirmationEmail(order: Order, items: Item[]): Email {
  const first = firstName(order);
  const link = orderLink(order);
  const text = [
    `Hi ${first},`,
    '',
    `Thank you! Your order ${order.number} is confirmed. We’ll pack it by hand and email you when it ships.`,
    '',
    ...itemsText(order, items),
    '',
    paymentLine(order),
    '',
    'Delivering to:',
    ...addressLines(order),
    ...(order.giftNote ? ['', `Gift note (we’ll handwrite it on a PUFO card): ${order.giftNote}`] : []),
    '',
    `See your order any time: ${link}`,
    '',
    'Joy, given shape.',
    'Xo, PUFO'
  ].join('\n');
  const html = shell(`<p>Hi ${escapeHtml(first)},</p>
<p style="margin:16px 0;padding:20px;background:#B7F013;border-radius:16px">Thank you! Order <strong>${escapeHtml(order.number)}</strong> is confirmed.<br>We’ll pack it by hand and email you when it ships.</p>
${itemsHtml(order, items)}
<p>${paymentLine(order)}</p>
<p><strong>Delivering to</strong><br>${addressLines(order).map(escapeHtml).join('<br>')}</p>
${order.giftNote ? `<p><strong>Gift note</strong> (we’ll handwrite it on a PUFO card)<br><em>${escapeHtml(order.giftNote)}</em></p>` : ''}
<p><a href="${escapeHtml(link)}" style="color:#121014">See your order</a></p>`);
  return { to: order.email, subject: `Order ${order.number} is confirmed`, text, html };
}

export function orderShippedEmail(order: Order, items: Item[]): Email {
  const first = firstName(order);
  const link = orderLink(order);
  const tracking = order.trackingNumber ? `Tracking number: ${order.trackingNumber}` : null;
  const text = [
    `Hi ${first},`,
    '',
    `Good news: order ${order.number} is on its way to you.`,
    ...(tracking ? ['', tracking] : []),
    '',
    ...items.map((i) => `${i.qty} × ${i.name}`),
    '',
    order.paymentMethod === 'cod' ? `Please keep ${formatINR(order.total)} ready in cash for the delivery.` : 'It’s already paid for, so there’s nothing to pay on delivery.',
    '',
    `See your order any time: ${link}`,
    '',
    'Joy, given shape.',
    'Xo, PUFO'
  ].join('\n');
  const html = shell(`<p>Hi ${escapeHtml(first)},</p>
<p style="margin:16px 0;padding:20px;background:#B7F013;border-radius:16px">Good news: order <strong>${escapeHtml(order.number)}</strong> is on its way to you.${tracking ? `<br><br>Tracking number<br><strong style="font-size:20px;letter-spacing:0.04em">${escapeHtml(order.trackingNumber!)}</strong>` : ''}</p>
<p>${items.map((i) => `${i.qty} × ${escapeHtml(i.name)}`).join('<br>')}</p>
<p>${order.paymentMethod === 'cod' ? `Please keep <strong>${formatINR(order.total)}</strong> ready in cash for the delivery.` : 'It’s already paid for, so there’s nothing to pay on delivery.'}</p>
<p><a href="${escapeHtml(link)}" style="color:#121014">See your order</a></p>`);
  return { to: order.email, subject: `Order ${order.number} is on its way`, text, html };
}

export function orderCancelledEmail(order: Order): Email {
  const first = firstName(order);
  const refund = order.paymentStatus === 'refunded'
    ? `Your payment of ${formatINR(order.total)} will be refunded to the way you paid. Refunds usually take 5–7 working days to show up.`
    : 'Nothing was charged, so there’s nothing more you need to do.';
  const text = [
    `Hi ${first},`,
    '',
    `Your order ${order.number} has been cancelled.`,
    '',
    refund,
    '',
    `If this is a surprise, just reply to this email and we’ll sort it out.`,
    '',
    'Xo, PUFO'
  ].join('\n');
  const html = shell(`<p>Hi ${escapeHtml(first)},</p>
<p>Your order <strong>${escapeHtml(order.number)}</strong> has been cancelled.</p>
<p>${refund}</p>
<p>If this is a surprise, just reply to this email and we’ll sort it out.</p>`, 'Xo, PUFO');
  return { to: order.email, subject: `Order ${order.number} has been cancelled`, text, html };
}

export function shopAlertEmail(order: Order, items: Item[], to: string): Email {
  const admin = absoluteUrl(`/admin/orders/${order.id}`);
  const method = order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online';
  const text = [
    `New order ${order.number} — ${formatINR(order.total)} (${method})`,
    '',
    ...itemsText(order, items),
    '',
    `${order.name} · ${order.email} · ${order.phone}`,
    ...addressLines(order).slice(1),
    ...(order.giftNote ? ['', `Gift note: ${order.giftNote}`] : []),
    '',
    `Open in admin: ${admin}`
  ].join('\n');
  const html = shell(`<p style="margin:0 0 16px;padding:20px;background:#B7F013;border-radius:16px">New order <strong>${escapeHtml(order.number)}</strong><br><strong style="font-size:26px">${formatINR(order.total)}</strong> · ${method}</p>
${itemsHtml(order, items)}
<p>${escapeHtml(order.name)} · <a href="mailto:${escapeHtml(order.email)}" style="color:#121014">${escapeHtml(order.email)}</a> · ${escapeHtml(order.phone)}<br>${addressLines(order).slice(1).map(escapeHtml).join('<br>')}</p>
${order.giftNote ? `<p><strong>Gift note:</strong> ${escapeHtml(order.giftNote)}</p>` : ''}
<p><a href="${escapeHtml(admin)}" style="color:#121014">Open in admin</a></p>`, null);
  return { to, subject: `New order ${order.number} · ${formatINR(order.total)}`, text, html };
}

// ---------------------------------------------------------------------------
// Sending. Each (order, kind) is sent at most once unless `force` is set (admin "Send again").
// ---------------------------------------------------------------------------

export type OrderEmailOutcome = 'sent' | 'not_sent' | 'failed' | 'skipped';

export async function sendOrderEmail(db: Database, orderId: number, kind: OrderEmailKind, opts: { force?: boolean } = {}): Promise<OrderEmailOutcome> {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order) return 'skipped';
  // Only tell a customer about a cancellation if they were told the order was confirmed:
  // an unpaid online checkout that times out was never theirs.
  if (kind === 'cancelled' && !(order.paymentMethod === 'cod' || order.paymentStatus === 'refunded')) return 'skipped';
  const to = kind === 'shop_alert' ? shopAlertAddress() : order.email;
  if (!to) return 'skipped';

  // Claim the row first: the unique (order, kind) index means only one caller wins.
  const claimed = await db.insert(orderEmails).values({ orderId, kind, to, status: 'sending' }).onConflictDoNothing().returning({ id: orderEmails.id });
  if (!claimed.length) {
    if (!opts.force) return 'skipped';
    await db.update(orderEmails).set({ to, status: 'sending', error: null, updatedAt: new Date().toISOString() }).where(and(eq(orderEmails.orderId, orderId), eq(orderEmails.kind, kind)));
  }

  const items = kind === 'cancelled' ? [] : await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  const email =
    kind === 'confirmation' ? orderConfirmationEmail(order, items)
    : kind === 'shipped' ? orderShippedEmail(order, items)
    : kind === 'cancelled' ? orderCancelledEmail(order)
    : shopAlertEmail(order, items, to);

  const result = await sendEmail(email);
  const status = result.sent ? 'sent' : result.reason === 'RESEND_API_KEY is not set' ? 'not_sent' : 'failed';
  await db
    .update(orderEmails)
    .set({ status, error: result.sent ? null : result.reason, updatedAt: new Date().toISOString() })
    .where(and(eq(orderEmails.orderId, orderId), eq(orderEmails.kind, kind)));
  return status;
}

/** Sends several kinds in order and never throws, so it is safe inside after() and webhooks. */
export async function sendOrderEmails(db: Database, orderId: number, kinds: OrderEmailKind[]) {
  for (const kind of kinds) {
    try {
      const outcome = await sendOrderEmail(db, orderId, kind);
      if (outcome === 'failed') console.warn(`[email] ${kind} for order ${orderId} failed; see Admin → Orders to send it again.`);
    } catch (error) {
      console.error(`[email] ${kind} for order ${orderId} threw`, error);
    }
  }
}
