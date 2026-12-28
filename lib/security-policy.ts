export function createSecurityPolicy(nonce: string, isDevelopment = false) {
  const developmentScripts = isDevelopment ? " 'unsafe-eval'" : '';
  const developmentStyles = isDevelopment ? ["style-src 'self' 'unsafe-inline'"] : [];
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://www.youtube.com https://accounts.google.com/gsi/client${developmentScripts}`,
    ...developmentStyles,
    'frame-src https://www.youtube.com https://accounts.google.com/gsi/',
    "connect-src 'self' https://accounts.google.com/gsi/ https://youtube.googleapis.com/youtube/v3/",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}
