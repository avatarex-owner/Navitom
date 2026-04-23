export function getAppUrl() {
  return (
    process.env.FRONTEND_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    "http://localhost:3001"
  ).replace(/\/+$/, "");
}

export function buildAppUrl(pathname: string) {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${getAppUrl()}${normalizedPath}`;
}
