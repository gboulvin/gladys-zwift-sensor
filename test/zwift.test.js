import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createZwiftClient, decodeProtobuf, playerStateToRider } from '../src/zwift.js';
import { encodeFields } from '../test-support/protobuf.js';
import { CONFIG_VALUES } from '../test-support/helpers.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

test('decodeProtobuf reads varints and skips the other wire types', () => {
  const bytes = Uint8Array.from([
    ...encodeFields({ 3: 4200, 12: 210 }),
    0x41,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0, // field 8, fixed64
    0x4a,
    2,
    1,
    2, // field 9, length-delimited
    0x55,
    0,
    0,
    0,
    0, // field 10, fixed32
    ...encodeFields({ 11: 145 }),
  ]);
  assert.deepEqual(decodeProtobuf(bytes), { 3: 4200, 12: 210, 11: 145 });
});

test('decodeProtobuf refuses a truncated message', () => {
  assert.throws(() => decodeProtobuf(Uint8Array.from([0x18, 0x80])), /Truncated/);
});

test('playerStateToRider converts the raw units', () => {
  const rider = playerStateToRider({
    3: 4200,
    6: 32_500_000,
    9: 88_000_000,
    11: 145,
    12: 210,
    25: 9000 + 2 * 1230,
  });
  assert.deepEqual(rider, {
    online: true,
    power: 210,
    heart_rate: 145,
    speed: 32.5,
    altitude: 12.3,
    distance: 4.2,
    cadence: 5280,
  });
});

test('the client signs in once, then reuses the token', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.includes('openid-connect/token')) {
      return json({ access_token: 'tok', expires_in: 3600 });
    }
    return new Response(encodeFields({ 11: 150, 12: 200 }), { status: 200 });
  };
  const client = createZwiftClient({ fetchImpl });
  const first = await client.getRiderState(CONFIG_VALUES);
  await client.getRiderState(CONFIG_VALUES);
  assert.equal(first.power, 200);
  assert.equal(calls.filter((c) => c.url.includes('token')).length, 1);
  const relay = calls.find((c) => c.url.includes('/players/1234567'));
  assert.equal(relay.options.headers.Authorization, 'Bearer tok');
});

test('the client signs in again when the token expired', async () => {
  let clock = 0;
  let logins = 0;
  const fetchImpl = async (url) => {
    if (url.includes('token')) {
      logins += 1;
      return json({ access_token: 't', expires_in: 120 });
    }
    return new Response(encodeFields({ 12: 1 }), { status: 200 });
  };
  const client = createZwiftClient({ fetchImpl, now: () => clock });
  await client.getRiderState(CONFIG_VALUES);
  clock = 61_000;
  await client.getRiderState(CONFIG_VALUES);
  assert.equal(logins, 2);
});

test('a rider who is not in game is offline', async () => {
  const fetchImpl = async (url) =>
    url.includes('token')
      ? json({ access_token: 't', expires_in: 3600 })
      : new Response('', { status: 404 });
  const state = await createZwiftClient({ fetchImpl }).getRiderState(CONFIG_VALUES);
  assert.equal(state.online, false);
  assert.equal(state.power, 0);
});

test('a wrong password is reported clearly, without the password', async () => {
  const fetchImpl = async () => json({}, 401);
  await assert.rejects(
    createZwiftClient({ fetchImpl }).getRiderState(CONFIG_VALUES),
    (err) => /username or password/.test(err.message) && !err.message.includes('secret'),
  );
});

test('the client needs the account to be configured', async () => {
  await assert.rejects(createZwiftClient({ fetchImpl: fetch }).getProfile({}), /not configured/);
});

test('getProfile returns the name and the level', async () => {
  const fetchImpl = async (url) =>
    url.includes('token')
      ? json({ access_token: 't', expires_in: 3600 })
      : json({ firstName: 'Ann', lastName: 'Ride', achievementLevel: 1250 });
  const profile = await createZwiftClient({ fetchImpl }).getProfile(CONFIG_VALUES);
  assert.deepEqual(profile, { name: 'Ann Ride', level: 12 });
});
