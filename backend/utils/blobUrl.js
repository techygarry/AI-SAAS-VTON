// Utility to build absolute public URLs for files served from /uploads

export function getBaseUrl(req) {
  // Prefer explicit BACKEND_URL if provided
  if (process.env.BACKEND_URL) {
    return process.env.BACKEND_URL;
  }

  // Derive from request when available (handles proxies)
  if (req) {
    const forwardedProto = req.headers?.['x-forwarded-proto'];
    const forwardedHost = req.headers?.['x-forwarded-host'];
    const proto = forwardedProto || req.protocol || 'http';
    const host = forwardedHost || req.get?.('host');
    if (host) {
      return `${proto}://${host}`;
    }
  }

  // Fallback to localhost
  return `http://localhost:${process.env.PORT || 5000}`;
}

export function createUploadUrl(pathOrRelative, req) {
  if (!pathOrRelative) return pathOrRelative;
  // Normalize to path under uploads
  let relative = String(pathOrRelative).replace(/^\/+/, '');
  if (relative.startsWith('uploads/')) {
    relative = relative.slice('uploads/'.length);
  }
  // Ensure forward slashes
  relative = relative.replace(/\\/g, '/');

  const base = getBaseUrl(req);
  return `${base}/uploads/${relative}`;
}

export function ensureAbsoluteUrl(urlOrPath, req) {
  if (!urlOrPath) return urlOrPath;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return createUploadUrl(urlOrPath, req);
}

export default { getBaseUrl, createUploadUrl, ensureAbsoluteUrl };


