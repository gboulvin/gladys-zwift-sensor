import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import {
  resetRider,
  RIDE_STARTED_TRIGGER,
  LEVEL_UP_TRIGGER,
  RIDE_ENDED_TRIGGER,
  refreshRider,
} from '../src/devices/rider.js';
import { normalizeConfig } from '../src/config.js';
import { CONFIG_VALUES, OFFLINE_RIDER, ONLINE_RIDER, fakeClient } from '../test-support/helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig(CONFIG_VALUES);
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

let client;
beforeEach(() => {
  client = fakeClient();
  resetRider(client);
});

test('refresh_rider reads the rider and returns only declared outputs', async () => {
  const outputs = await SCENE_ACTIONS.refresh_rider(createFakeGladys(), { fields: {}, config });
  assert.deepEqual(outputs, { online: true, power: 210, heart_rate: 145, speed: 32.5 });
  const declared = keysOf(declaration('scene_actions', 'refresh_rider').outputs);
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
});

test('refresh_rider fails when the integration is not configured', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_rider(createFakeGladys(), { fields: {}, config: normalizeConfig() }),
    /not configured/,
  );
});

test('every event data only carries keys its trigger declares', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const gladys = createFakeGladys();
  client.state = OFFLINE_RIDER;
  await refreshRider(gladys, config);
  client.state = ONLINE_RIDER;
  await refreshRider(gladys, config);
  client.state = OFFLINE_RIDER;
  client.profile = { name: 'Ann Ride', level: 13 };
  t.mock.timers.setTime(31 * 60 * 1000);
  await refreshRider(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key).sort(),
    [LEVEL_UP_TRIGGER, RIDE_ENDED_TRIGGER, RIDE_STARTED_TRIGGER].sort(),
  );
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declaration('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
      assert.ok(value === null || typeof value !== 'object');
    }
    assert.equal(data.device, gladys.externalIds('rider', '1234567').device);
  }
});

test('test_connection reports the rider in four languages', async () => {
  const message = await ACTIONS.test_connection(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /Ann Ride/);
  }
});

test('test_connection asks to fill in the settings first', async () => {
  const message = await ACTIONS.test_connection(createFakeGladys(), { config: normalizeConfig() });
  assert.ok(message.en && message.fr && message.de && message.es);
});
