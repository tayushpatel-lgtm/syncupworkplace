import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { appOrigin } from '../../../../lib/origin';
import { googleCookie, googleLoginEnabled, startGoogleLogin } from '../../../../lib/google-login';

export const dynamic = 'force-dynamic';

/** Send them to Google, remembering this attempt in a short-lived cookie. */
export async function GET(request) {
  if (!googleLoginEnabled()) redirect('/login');

  const next = new URL(request.url).searchParams.get('next');
  const { url, attempt } = startGoogleLogin({ origin: await appOrigin(), next });
  (await cookies()).set(googleCookie.name, JSON.stringify(attempt), googleCookie.options);
  redirect(url);
}
