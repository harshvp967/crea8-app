import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Could not join',
  description: '',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params.error;
  const message =
    (Array.isArray(raw) ? raw[0] : raw) || 'This invite could not be used.';

  return (
    <main className="join-screen">
      <h1>Could not join</h1>
      <p className="join-error">{message}</p>
      <p className="join-error">
        Ask the person who invited you to send a new invite link.
      </p>
      <div className="join-actions">
        <Link href="/schedule">Go to your workspace</Link>
      </div>
    </main>
  );
}
