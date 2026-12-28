import { forgetToken, getToken } from './google-sign-in.ts';
import { loadPlaylistConfig } from './playlist-config.ts';
import { addToPlaylist, describeError, getReason } from './playlist.ts';
import { getVersionIds, type PlayableTrack } from './versions.ts';

interface PlaylistButtonOptions {
  button: HTMLElement;
  label: HTMLElement;
  getTrack: () => PlayableTrack;
  announce: (text: string) => void;
  showMessage: (text?: string) => void;
}

const labels = { ready: 'Add to playlist', adding: 'Adding…', present: 'In playlist' };

export function createPlaylistButton({ button, label, getTrack, announce, showMessage }: PlaylistButtonOptions) {
  const presentIds = new Set<string>();
  let addingIds: string[] = [];

  function getState({ videoId }: PlayableTrack): keyof typeof labels {
    if (presentIds.has(videoId)) return 'present';
    return addingIds.includes(videoId) ? 'adding' : 'ready';
  }

  function render() {
    const state = getState(getTrack());
    if (button.dataset.state === state) return;
    button.dataset.state = state;
    label.textContent = labels[state];
  }

  async function send(track: PlayableTrack, playlistId: string, token: string) {
    const { title } = track;
    const videoIds = getVersionIds(track);
    addingIds = videoIds;
    render();
    try {
      const result = await addToPlaylist({ token, playlistId, videoIds });
      for (const videoId of videoIds) presentIds.add(videoId);
      announce(`"${title}" ${result === 'added' ? 'was added to' : 'was already in'} your playlist.`);
    } finally {
      addingIds = [];
      render();
    }
  }

  async function add() {
    const track = getTrack();
    if (presentIds.has(track.videoId)) {
      announce(`"${track.title}" is already in your playlist.`);
      return;
    }
    if (addingIds.length > 0) return;

    showMessage();
    try {
      const { clientId, playlistId } = await loadPlaylistConfig();
      const token = await getToken(clientId);
      if (addingIds.length === 0) await send(track, playlistId, token);
    } catch (error) {
      if (getReason(error) === 'signInExpired') forgetToken();
      showMessage(`"${track.title}" was not added. ${describeError(error)}`);
    }
  }

  button.addEventListener('click', add);
  return { render };
}
