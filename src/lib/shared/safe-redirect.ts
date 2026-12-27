/** Where to go after signing in: the `redirectTo` page on this site, or the dashboard. */
export function safeRedirect(url: { origin: string; searchParams: { get(name: string): string | null } }) {
  const dashboard = `${url.origin}/dashboard`;
  try {
    const target = new URL(url.searchParams.get("redirectTo") ?? dashboard, url.origin);
    // The full URL, because a path such as `//evil.com` would be read as another site.
    return target.origin === url.origin ? target.href : dashboard;
  } catch {
    return dashboard;
  }
}
