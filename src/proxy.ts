import { NextResponse, type NextRequest } from 'next/server';
import { REF_COOKIE, REF_MAX_AGE } from '@/lib/referral';
import { SESSION_COOKIE } from '@/lib/session';

export function proxy(request: NextRequest) {
  const { nextUrl } = request;

  // Affiliate links (?ref=CODE): remember the code for 30 days, then redirect to the
  // clean URL so search engines only ever see one canonical version of each page.
  const ref = nextUrl.searchParams.get('ref');
  if (ref !== null) {
    const clean = nextUrl.clone();
    clean.searchParams.delete('ref');
    const response = NextResponse.redirect(clean, 307);
    const code = ref.trim().toUpperCase();
    if (/^[A-Z0-9]{3,20}$/.test(code)) {
      response.cookies.set(REF_COOKIE, code, { maxAge: REF_MAX_AGE, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
    }
    return response;
  }

  // Optimistic check only; pages and actions still verify the session and role.
  if ((nextUrl.pathname.startsWith('/admin') || nextUrl.pathname.startsWith('/account')) && !request.cookies.has(SESSION_COOKIE)) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  const response = NextResponse.next();
  if (nextUrl.pathname.startsWith('/admin')) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|og/|.*\\.(?:png|jpg|jpeg|svg|webp|avif|ico|txt|xml)$).*)']
};
