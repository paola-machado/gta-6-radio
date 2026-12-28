import { useRef, useState } from 'react';
import { forgetToken, getToken } from '../lib/google-sign-in.ts';
import { loadPlaylistConfig } from '../lib/playlist-config.ts';
import { addToPlaylist, describeError, getReason } from '../lib/playlist.ts';
import type { Radio } from '../lib/radio.ts';
import { getVersionIds, type PlayableTrack } from '../lib/versions.ts';

export function usePlaylist(radio: Radio, track: PlayableTrack) {
  const [presentIds, setPresentIds] = useState<readonly string[]>([]);
  const [addingIds, setAddingIds] = useState<readonly string[]>([]);
  const isSending = useRef(false);
  const isPresent = presentIds.includes(track.videoId);

  async function send(playlistId: string, token: string) {
    const videoIds = getVersionIds(track);
    isSending.current = true;
    setAddingIds(videoIds);
    try {
      const result = await addToPlaylist({ token, playlistId, videoIds });
      setPresentIds((ids) => [...ids, ...videoIds]);
      radio.announce(`"${track.title}" ${result === 'added' ? 'was added to' : 'was already in'} your playlist.`);
    } finally {
      isSending.current = false;
      setAddingIds([]);
    }
  }

  async function add() {
    if (isPresent) {
      radio.announce(`"${track.title}" is already in your playlist.`);
      return;
    }
    if (isSending.current) return;

    radio.showMessage();
    try {
      const { clientId, playlistId } = await loadPlaylistConfig();
      const token = await getToken(clientId);
      if (!isSending.current) await send(playlistId, token);
    } catch (error) {
      if (getReason(error) === 'signInExpired') forgetToken();
      radio.showMessage(`"${track.title}" was not added. ${describeError(error)}`);
    }
  }

  return { add, isPresent, isAdding: addingIds.includes(track.videoId) };
}
