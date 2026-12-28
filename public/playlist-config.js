import { createError } from './playlist.js';

export async function loadPlaylistConfig(send = fetch) {
  const response = await send('playlist-config.json');
  if (response.status === 404) throw createError('notSetUp');
  const config = await response.json().catch(() => null);
  if (!config) throw createError('badSetup');
  const { clientId, playlistId } = config;
  if (!clientId || !playlistId) throw createError('notSetUp');
  return { clientId, playlistId };
}
