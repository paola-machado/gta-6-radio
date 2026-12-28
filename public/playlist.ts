export type Send = (url: string, options?: RequestInit) => Promise<Response>;

interface ApiCall {
  token: string;
  query: Record<string, string>;
  body?: object;
  send: Send;
}

interface PlaylistAddition {
  token: string;
  playlistId: string;
  videoIds: string[];
  send?: Send;
}

const apiUrl = 'https://youtube.googleapis.com/youtube/v3/playlistItems';

const explanations: Record<string, string> = {
  notSetUp: 'This copy of the radio has no playlist yet. The README explains how to set one up.',
  badSetup: 'The file public/playlist-config.json has a mistake in it. Compare it with the example file next to it.',
  signInUnreachable: 'Google sign-in could not be reached. Check your connection and try again.',
  signInExpired: 'Your sign-in ran out. Press the button again to sign in.',
  popup_failed_to_open: 'Your browser blocked the sign-in window. Allow pop-ups for this page and try again.',
  popup_closed: 'The sign-in window was closed.',
  access_denied: 'Google did not get your permission to change the playlist.',
  accessNotConfigured: 'The YouTube Data API is not turned on in your Google project.',
  quotaExceeded: 'The free daily YouTube limit is used up. Try again tomorrow.',
  playlistNotFound: 'YouTube could not find the playlist.',
  playlistItemsNotAccessible: 'This Google account cannot change the playlist.',
  playlistContainsMaximumNumberOfVideos: 'The playlist is full.',
  videoNotFound: 'YouTube no longer has this video.',
};

export function createError(reason: string) {
  return Object.assign(new Error(`Playlist problem: ${reason}`), { reason });
}

export function getReason(error: unknown) {
  if (typeof error !== 'object' || error === null || !('reason' in error)) return undefined;
  return typeof error.reason === 'string' ? error.reason : undefined;
}

export function describeError(error: unknown) {
  const reason = getReason(error);
  if (!reason) return 'YouTube could not be reached. Check your connection and try again.';
  return explanations[reason] ?? `YouTube refused it (${reason}).`;
}

async function callApi({ token, query, body, send }: ApiCall) {
  const response = await send(`${apiUrl}?${new URLSearchParams(query)}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  if (response.ok) return response.json();
  if (response.status === 401) throw createError('signInExpired');
  const details = await response.json().catch(() => null);
  throw createError(details?.error?.errors?.[0]?.reason ?? `status ${response.status}`);
}

export async function addToPlaylist({
  token,
  playlistId,
  videoIds,
  send = fetch,
}: PlaylistAddition): Promise<'added' | 'present'> {
  for (const videoId of videoIds) {
    const { items } = await callApi({ token, query: { part: 'id', playlistId, videoId }, send });
    if (items?.length > 0) return 'present';
  }

  try {
    await callApi({
      token,
      query: { part: 'snippet' },
      body: { snippet: { playlistId, resourceId: { kind: 'youtube#video', videoId: videoIds[0] } } },
      send,
    });
    return 'added';
  } catch (error) {
    if (getReason(error) === 'videoAlreadyInPlaylist') return 'present';
    throw error;
  }
}
