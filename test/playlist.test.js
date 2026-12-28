import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addToPlaylist, describeError } from '../public/playlist.js';

const song = { token: 'test-token', playlistId: 'PL&1', videoId: 'abc' };

function createApi(...answers) {
  const calls = [];
  const send = async (url, options) => {
    calls.push({ url: new URL(url), ...options });
    const { status = 200, body } = answers.shift();
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, send };
}

const refuse = (status, reason) => ({ status, body: { error: { errors: [{ reason }] } } });

test('adds a song that is not in the playlist', async () => {
  const { calls, send } = createApi({ body: { items: [] } }, { body: { id: 'item' } });
  assert.equal(await addToPlaylist({ ...song, send }), 'added');

  const [search, insert] = calls;
  assert.equal(search.url.origin, 'https://youtube.googleapis.com');
  assert.equal(search.url.searchParams.get('playlistId'), 'PL&1');
  assert.equal(search.url.searchParams.get('videoId'), 'abc');
  assert.equal(insert.method, 'POST');
  assert.equal(insert.url.searchParams.get('part'), 'snippet');
  assert.deepEqual(JSON.parse(insert.body), {
    snippet: { playlistId: 'PL&1', resourceId: { kind: 'youtube#video', videoId: 'abc' } },
  });
  for (const { url, headers } of calls) {
    assert.equal(headers.Authorization, 'Bearer test-token');
    assert.doesNotMatch(url.href, /test-token/);
  }
});

test('does not add a song twice', async () => {
  const { calls, send } = createApi({ body: { items: [{ id: 'item' }] } });
  assert.equal(await addToPlaylist({ ...song, send }), 'present');
  assert.equal(calls.length, 1);
});

test('treats a duplicate reported by YouTube as present', async () => {
  const { send } = createApi({ body: { items: [] } }, refuse(409, 'videoAlreadyInPlaylist'));
  assert.equal(await addToPlaylist({ ...song, send }), 'present');
});

test('passes on the reason when YouTube refuses', async () => {
  const { send } = createApi(refuse(403, 'quotaExceeded'));
  await assert.rejects(addToPlaylist({ ...song, send }), { reason: 'quotaExceeded' });
});

test('reports an expired sign-in whatever reason YouTube gives', async () => {
  const { send } = createApi(refuse(401, 'authError'));
  await assert.rejects(addToPlaylist({ ...song, send }), { reason: 'signInExpired' });
});

test('handles a refusal without details', async () => {
  const send = async () => new Response('Bad gateway', { status: 502 });
  await assert.rejects(addToPlaylist({ ...song, send }), { reason: 'status 502' });
});

test('explains known problems and names unknown ones', () => {
  assert.match(describeError({ reason: 'quotaExceeded' }), /tomorrow/);
  assert.match(describeError({ reason: 'popup_closed' }), /closed/);
  assert.match(describeError({ reason: 'status 502' }), /status 502/);
  assert.match(describeError(new TypeError('Failed to fetch')), /connection/);
});
