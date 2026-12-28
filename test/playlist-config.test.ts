import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { loadPlaylistConfig } from '../public/playlist-config.ts';

const root = join(import.meta.dirname, '..');
const answer = (body: string, status = 200) => async () => new Response(body, { status });
const filled = { clientId: 'id.apps.googleusercontent.com', playlistId: 'PL1' };

test('reads the settings of this copy', async () => {
  assert.deepEqual(await loadPlaylistConfig(answer(JSON.stringify(filled))), filled);
});

test('reports a copy that is not set up', async () => {
  const missing = { reason: 'notSetUp' };
  await assert.rejects(loadPlaylistConfig(answer('Not found', 404)), missing);
  await assert.rejects(loadPlaylistConfig(answer(JSON.stringify({ ...filled, clientId: '' }))), missing);
  await assert.rejects(loadPlaylistConfig(answer(JSON.stringify({ ...filled, playlistId: '' }))), missing);
});

test('reports a settings file that cannot be read', async () => {
  await assert.rejects(loadPlaylistConfig(answer('{ clientId: ')), { reason: 'badSetup' });
  await assert.rejects(loadPlaylistConfig(answer('null')), { reason: 'badSetup' });
});

test('ships an empty example that counts as not set up', async () => {
  const example = await readFile(join(root, 'public/playlist-config.example.json'), 'utf8');
  assert.deepEqual(Object.keys(JSON.parse(example)), Object.keys(filled));
  await assert.rejects(loadPlaylistConfig(answer(example)), { reason: 'notSetUp' });
});
