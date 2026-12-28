import { createError, type Send } from './playlist.ts';

export async function loadPlaylistConfig(send: Send = fetch): Promise<{ clientId: string; playlistId: string }> {
  const response = await send('/playlist-config.json');
  if (response.status === 404) throw createError('notSetUp');
  const config = await response.json().catch(() => null);
  if (!config) throw createError('badSetup');
  const { clientId, playlistId } = config;
  if (!clientId || !playlistId) throw createError('notSetUp');
  return { clientId, playlistId };
}
