import { redirect } from 'next/navigation';
import { currentUser } from '../../lib/auth';
import { googleLoginEnabled, passwordLoginEnabled, safeNext } from '../../lib/google-login';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

const PROBLEMS = {
  unknown: 'That Google account is not on the Workspace. Use your work account, or ask an admin to add you.',
  failed: 'Google sign-in did not finish. Please try again.',
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const next = safeNext(params?.next);
  if (await currentUser()) redirect(next);
  return (
    <LoginForm
      next={next}
      google={googleLoginEnabled()}
      passwords={passwordLoginEnabled()}
      problem={Object.hasOwn(PROBLEMS, params?.error || '') ? PROBLEMS[params.error] : ''}
    />
  );
}
