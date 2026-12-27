import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '../../../../../lib/db';
import { appOrigin } from '../../../../../lib/origin';
import { signSession, sessionCookie } from '../../../../../lib/session';
import { finishGoogleLogin, googleCookie, googleLoginEnabled, safeNext } from '../../../../../lib/google-login';

export const dynamic = 'force-dynamic';

function readAttempt(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Google sends them back here. Only someone already on the People list gets in. */
export async function GET(request) {
  if (!googleLoginEnabled()) redirect('/login');

  const query = new URL(request.url).searchParams;
  const jar = await cookies();
  const attempt = readAttempt(jar.get(googleCookie.name)?.value);
  jar.set(googleCookie.name, '', { ...googleCookie.options, maxAge: 0 });

  if (query.get('error') === 'access_denied') redirect('/login');
  const code = query.get('code');
  if (!code || !attempt?.state || query.get('state') !== attempt.state) redirect('/login?error=failed');

  let email = null;
  try {
    email = await finishGoogleLogin({ origin: await appOrigin(), code, attempt });
  } catch (err) {
    console.error('Google sign-in failed:', err.message);
  }
  if (!email) redirect('/login?error=failed');

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.active) redirect('/login?error=unknown');

  jar.set(sessionCookie.name, await signSession({ sub: user.id, role: user.role }), sessionCookie.options);
  redirect(safeNext(attempt.next));
}
