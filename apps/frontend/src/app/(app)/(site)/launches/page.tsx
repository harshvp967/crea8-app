export const dynamic = 'force-dynamic';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LaunchesComponent } from '@gitroom/frontend/components/launches/launches.component';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Calendar' : 'Launches'}`,
  description: '',
};
export default async function Index(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [cookieStore, head, params] = await Promise.all([
    cookies(),
    headers(),
    props.searchParams,
  ]);
  const loggedAuth = params?.loggedAuth;
  const hasLoggedAuth = Array.isArray(loggedAuth)
    ? loggedAuth.some(Boolean)
    : !!loggedAuth;
  // Proxy already redirects a missing session. This runs if that redirect did
  // not, so the calendar document is never sent to a signed-out browser. It
  // accepts the same session sources as the proxy (cookie, auth header,
  // loggedAuth), so the two checks cannot disagree and loop.
  const hasSession = !!cookieStore.get('auth')?.value || !!head.get('auth');
  if (!hasSession && !hasLoggedAuth) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) {
      if (typeof value === 'string') {
        query.set(key, value);
      }
    }
    const suffix = query.toString();
    redirect(suffix ? `/login?${suffix}` : '/login');
  }
  return <LaunchesComponent />;
}
