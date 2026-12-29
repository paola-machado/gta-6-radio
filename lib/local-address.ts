const numericAddress = /^127\.0\.0\.1(:\d+)?$/;

export function getLocalhostUrl(host: string | null) {
  const match = host?.match(numericAddress);
  return match ? `http://localhost${match[1] ?? ''}/` : null;
}
