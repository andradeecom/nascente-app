export function apiOrigin(): string | undefined {
  const value = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!value) return undefined;
  const url = new URL(value);
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && __DEV__)) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error('Invalid API origin');
  return url.origin;
}
