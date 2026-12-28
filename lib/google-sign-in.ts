import { createError } from './playlist.ts';

interface TokenResponse {
  access_token: string;
  expires_in: string;
  error?: string;
}

interface TokenClientOptions {
  client_id: string;
  scope: string;
  prompt: string;
  callback: (response: TokenResponse) => void;
  error_callback: (error: { type: string }) => void;
}

interface GoogleOauth2 {
  initTokenClient: (options: TokenClientOptions) => { requestAccessToken: () => void };
  hasGrantedAllScopes: (response: TokenResponse, scope: string) => boolean;
}

declare global {
  interface Window {
    google: { accounts: { oauth2: GoogleOauth2 } };
  }
}

const scriptUrl = 'https://accounts.google.com/gsi/client';
const scope = 'https://www.googleapis.com/auth/youtube';
const expiryMargin = 60_000;

let scriptPromise: Promise<void> | undefined;
let saved: { token: string; expiresAt: number } | undefined;

function loadScript() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      scriptPromise = undefined;
      reject(createError('signInUnreachable'));
    };
    document.head.append(script);
  });
  return scriptPromise;
}

export function forgetToken() {
  saved = undefined;
}

export async function getToken(clientId: string): Promise<string> {
  if (saved && Date.now() < saved.expiresAt - expiryMargin) return saved.token;
  await loadScript();
  const { oauth2 } = window.google.accounts;

  return new Promise((resolve, reject) => {
    oauth2
      .initTokenClient({
        client_id: clientId,
        scope,
        prompt: '',
        callback: (response) => {
          if (response.error) {
            reject(createError(response.error));
          } else if (!oauth2.hasGrantedAllScopes(response, scope)) {
            reject(createError('access_denied'));
          } else {
            saved = {
              token: response.access_token,
              expiresAt: Date.now() + Number(response.expires_in) * 1000,
            };
            resolve(saved.token);
          }
        },
        error_callback: ({ type }) => reject(createError(type)),
      })
      .requestAccessToken();
  });
}
