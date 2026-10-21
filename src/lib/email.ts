import { absoluteUrl, site } from './site.ts';

export type Email = { to: string; subject: string; text: string; html: string };
export type SendResult = { sent: true } | { sent: false; reason: string };

/**
 * Sends through Resend's HTTP API when RESEND_API_KEY is set. Without a key the
 * email is printed to the server log instead, so local development needs no setup.
 */
export async function sendEmail(email: Email): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[email] RESEND_API_KEY is not set; not sending.\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}`);
    return { sent: false, reason: 'RESEND_API_KEY is not set' };
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || `PUFO <${site.email}>`, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
      signal: AbortSignal.timeout(10_000)
    });
    if (response.ok) return { sent: true };
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    return { sent: false, reason: body?.message ?? `Resend returned ${response.status}` };
  } catch (error) {
    return { sent: false, reason: error instanceof Error ? error.message : 'network error' };
  }
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

export function affiliateWelcomeEmail(input: { name: string; email: string; code: string; discountBps: number; commissionBps: number }): Email {
  const first = input.name.trim().split(/\s+/)[0] || 'there';
  const link = absoluteUrl(`/?ref=${input.code}`);
  const account = absoluteUrl('/account');
  const discount = `${input.discountBps / 100}%`;
  const commission = `${input.commissionBps / 100}%`;
  const text = [
    `Hi ${first},`,
    '',
    `Welcome to Earn with PUFO. Your application is approved.`,
    '',
    `Your code: ${input.code}`,
    `Your link: ${link}`,
    '',
    `Share either one. Customers who type ${input.code} at checkout get ${discount} off. Anyone who clicks your link is remembered for 30 days.`,
    `You earn ${commission} commission on every order credited to you. It becomes payable once the order is delivered.`,
    '',
    `See your orders and earnings any time at ${account}. Sign up or log in with this email address (${input.email}).`,
    '',
    'Joy, given shape.',
    'Xo, PUFO'
  ].join('\n');
  const logo = absoluteUrl('/brand/pufo-logo.png'); // email clients don't support SVG
  const html = `<div style="font-family:Helvetica,Arial,sans-serif;color:#121014;background:#F2F0EA;padding:32px;line-height:1.55">
<p style="margin:0 0 24px"><img src="${escapeHtml(logo)}" alt="PUFO" width="180" height="26" style="display:block;border:0;width:180px;height:auto"></p>
<p>Hi ${escapeHtml(first)},</p>
<p>Welcome to <strong>Earn with PUFO</strong>. Your application is approved.</p>
<p style="margin:24px 0;padding:20px;background:#B7F013;border-radius:16px">
Your code<br><strong style="font-size:26px;letter-spacing:0.04em">${escapeHtml(input.code)}</strong><br><br>
Your link<br><a href="${escapeHtml(link)}" style="color:#121014">${escapeHtml(link)}</a></p>
<p>Share either one. Customers who type <strong>${escapeHtml(input.code)}</strong> at checkout get ${discount} off. Anyone who clicks your link is remembered for 30 days.</p>
<p>You earn <strong>${commission} commission</strong> on every order credited to you. It becomes payable once the order is delivered.</p>
<p>See your orders and earnings any time in <a href="${escapeHtml(account)}" style="color:#121014">your PUFO account</a>. Sign up or log in with this email address (${escapeHtml(input.email)}).</p>
<p>Joy, given shape.<br>Xo, PUFO</p>
</div>`;
  return { to: input.email, subject: `You're in: your PUFO code is ${input.code}`, text, html };
}
