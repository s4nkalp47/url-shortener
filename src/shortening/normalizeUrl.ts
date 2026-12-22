const MAX_URL_LENGTH = 2048; // matches VARCHAR(2048)

export function normalizeUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;

  try {
    const url = new URL(input);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.href.length > MAX_URL_LENGTH) return null;
    return url.href;
  } catch {
    return null; // new URL() throws on invalid input
  }
}