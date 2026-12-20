export interface SecurityHeaderOptions {
  isProduction: boolean;
}

export function buildContentSecurityPolicy({ isProduction }: SecurityHeaderOptions): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(isProduction ? [] : ["'unsafe-eval'"]),
    'https://maps.googleapis.com',
    'https://maps.gstatic.com',
    'https://apis.google.com',
    'https://www.gstatic.com',
  ].join(' ');

  const connectSrc = [
    "'self'",
    ...(isProduction ? [] : ['ws:', 'wss:']),
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://*.googleapis.com',
    'https://*.gstatic.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'https://firestore.googleapis.com',
    'https://*.firebaseio.com',
  ].join(' ');

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://img.youtube.com https://lh3.googleusercontent.com https://*.googleusercontent.com",
    "media-src 'self' data: blob:",
    "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://*.firebaseapp.com https://accounts.google.com",
    `connect-src ${connectSrc}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.run.app",
  ].join('; ');
}

export function buildSecurityHeaders(options: SecurityHeaderOptions): Record<string, string> {
  return {
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Content-Security-Policy': buildContentSecurityPolicy(options),
  };
}

export function buildSecurityTxt({
  baseUrl,
  contactEmail,
  now = new Date(),
}: {
  baseUrl: string;
  contactEmail?: string;
  now?: Date;
}): string {
  const cleanEmail =
    contactEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
      ? contactEmail.trim()
      : 'ecikvkkuppam@gmail.com';
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const expiresAt = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString();

  return [
    `# RFC 9116 security.txt for E.C.I St. Matthew's Church`,
    `Contact: mailto:${cleanEmail}`,
    `Expires: ${expiresAt}`,
    `Preferred-Languages: ta, en`,
    `Canonical: ${cleanBase}/.well-known/security.txt`,
    '',
  ].join('\n');
}
