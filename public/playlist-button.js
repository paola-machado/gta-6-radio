import { forgetToken, getToken } from './google-sign-in.js';
import { loadPlaylistConfig } from './playlist-config.js';
import { addToPlaylist, describeError } from './playlist.js';
import { getVersionIds } from './versions.js';

const labels = { ready: 'Add to playlist', adding: 'Adding…', present: 'In playlist' };

export function createPlaylistButton({ button, label, getTrack, announce, showMessage }) {
  const presentIds = new Set();
  let addingIds = [];

  function getState({ videoId }) {
    if (presentIds.has(videoId)) return 'present';
    return addingIds.includes(videoId) ? 'adding' : 'ready';
  }

  function render() {
    const state = getState(getTrack());
    if (button.dataset.state === state) return;
    button.dataset.state = state;
    label.textContent = labels[state];
  }

  async function send(track, playlistId, token) {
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
      if (error.reason === 'signInExpired') forgetToken();
      showMessage(`"${track.title}" was not added. ${describeError(error)}`);
    }
  }

  button.addEventListener('click', add);
  return { render };
}
