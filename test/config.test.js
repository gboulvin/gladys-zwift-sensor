import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces the values coming from a form', () => {
  const config = normalizeConfig({
    zwift_username: ' a@b.c ',
    player_id: '42',
    poll_frequency: '120',
  });
  assert.equal(config.zwift_username, 'a@b.c');
  assert.equal(config.player_id, 42);
  assert.equal(config.poll_frequency, 120);
});

test('an invalid player id falls back to 0', () => {
  assert.equal(normalizeConfig({ player_id: 'abc' }).player_id, 0);
});

test('isConfigured needs the account and the player id', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(
    isConfigured(normalizeConfig({ zwift_username: 'a', zwift_password: 'b', player_id: 1 })),
    true,
  );
  assert.equal(isConfigured(normalizeConfig({ zwift_username: 'a', player_id: 1 })), false);
});
