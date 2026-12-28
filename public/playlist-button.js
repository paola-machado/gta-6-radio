import { forgetToken, getToken } from './google-sign-in.js';
import { loadPlaylistConfig } from './playlist-config.js';
import { addToPlaylist, describeError } from './playlist.js';

const labels = { ready: 'Add to playlist', adding: 'Adding…', present: 'In playlist' };

export function createPlaylistButton({ button, label, getTrack, announce, showMessage }) {
  const presentIds = new Set();
  let addingId;

  function getState({ videoId }) {
    if (presentIds.has(videoId)) return 'present';
    return addingId === videoId ? 'adding' : 'ready';
  }

  function render() {
    const state = getState(getTrack());
    if (button.dataset.state === state) return;
    button.dataset.state = state;
    label.textContent = labels[state];
  }

  async function send({ videoId, title }, playlistId, token) {
    addingId = videoId;
    render();
    try {
      const result = await addToPlaylist({ token, playlistId, videoId });
      presentIds.add(videoId);
      announce(`"${title}" ${result === 'added' ? 'was added to' : 'was already in'} your playlist.`);
    } finally {
      addingId = undefined;
      render();
    }
  }

  async function add() {
    const track = getTrack();
    if (presentIds.has(track.videoId)) {
      announce(`"${track.title}" is already in your playlist.`);
      return;
    }
    if (addingId) return;

    showMessage();
    try {
      const { clientId, playlistId } = await loadPlaylistConfig();
      const token = await getToken(clientId);
      if (!addingId) await send(track, playlistId, token);
    } catch (error) {
      if (error.reason === 'signInExpired') forgetToken();
      showMessage(`"${track.title}" was not added. ${describeError(error)}`);
    }
  }

  button.addEventListener('click', add);
  return { render };
}
