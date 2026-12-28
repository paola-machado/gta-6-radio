import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addToPlaylist, describeError, type Send } from '../public/playlist.ts';

const song = { token: 'test-token', playlistId: 'PL&1', videoIds: ['abc'] };

interface Answer {
  status?: number;
  body: object;
}

interface Call {
  url: URL;
  method?: string;
  headers: Headers;
  body: string;
}

function createApi(...answers: Answer[]) {
  const calls: Call[] = [];
  const send: Send = async (url, { method, headers, body: sent } = {}) => {
    calls.push({ url: new URL(url), method, headers: new Headers(headers), body: String(sent) });
    const { status = 200, body } = answers.shift() ?? assert.fail(`Unexpected call to ${url}`);
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, send };
}

const refuse = (status: number, reason: string): Answer => ({ status, body: { error: { errors: [{ reason }] } } });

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
    assert.equal(headers.get('Authorization'), 'Bearer test-token');
    assert.doesNotMatch(url.href, /test-token/);
  }
});

test('does not add a song twice', async () => {
  const { calls, send } = createApi({ body: { items: [{ id: 'item' }] } });
  assert.equal(await addToPlaylist({ ...song, send }), 'present');
  assert.equal(calls.length, 1);
});

test('adds the playing version when neither version is in the playlist', async () => {
  const { calls, send } = createApi({ body: { items: [] } }, { body: { items: [] } }, { body: { id: 'item' } });
  assert.equal(await addToPlaylist({ ...song, videoIds: ['video', 'song'], send }), 'added');
  assert.deepEqual(calls.slice(0, 2).map(({ url }) => url.searchParams.get('videoId')), ['video', 'song']);
  assert.equal(JSON.parse(calls[2].body).snippet.resourceId.videoId, 'video');
});

test('does not add a song whose other version is in the playlist', async () => {
  const { calls, send } = createApi({ body: { items: [] } }, { body: { items: [{ id: 'item' }] } });
  assert.equal(await addToPlaylist({ ...song, videoIds: ['video', 'song'], send }), 'present');
  assert.equal(calls.length, 2);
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
