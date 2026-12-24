export function getSafeOAuthRedirect(fallbackPath = '/fast-browser/profile'): string {
  if (typeof window === 'undefined') {
    return `https://www.ababrowser.com${fallbackPath}`;
  }
  const { origin, pathname } = window.location;
  const cleanPath =
    pathname && pathname !== '/' ? pathname.replace(/\/+$/, '') : fallbackPath;
  return `${origin}${cleanPath}`;
}
