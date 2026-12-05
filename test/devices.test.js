import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  FEATURE,
  LEVEL_UP_TRIGGER,
  RIDE_ENDED_TRIGGER,
  RIDE_STARTED_TRIGGER,
  getRiderSnapshot,
  refreshRider,
  resetRider,
} from '../src/devices/rider.js';
import { normalizeConfig } from '../src/config.js';
import { CONFIG_VALUES, OFFLINE_RIDER, ONLINE_RIDER, fakeClient } from '../test-support/helpers.js';

const config = normalizeConfig(CONFIG_VALUES);
let client;

beforeEach(() => {
  client = fakeClient();
  resetRider(client);
});

test('nothing is discovered until the account is configured', () => {
  assert.deepEqual(buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(createFakeGladys(), config)) {
    for (const feature of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[key], undefined, `${feature.external_id} misses ${key}`);
      }
      assert.ok(feature.min <= feature.max, `${feature.external_id}: min > max`);
    }
  }
});

test('the device external id is built from the Zwift player id', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(device.external_id, gladys.externalIds('rider', '1234567').device);
  assert.equal(findBlueprintByDevice(gladys, device, config)?.key, 'rider');
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'x' }, config), undefined);
});

test('refreshRider publishes every state', async () => {
  const gladys = createFakeGladys();
  await refreshRider(gladys, config);
  const byFeature = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s.state]),
  );
  const id = (key) => gladys.externalIds('rider', '1234567').feature(key);
  assert.equal(byFeature[id(FEATURE.ONLINE)], 1);
  assert.equal(byFeature[id(FEATURE.POWER)], 210);
  assert.equal(byFeature[id(FEATURE.HEART_RATE)], 145);
  assert.equal(byFeature[id(FEATURE.SPEED)], 32.5);
  assert.equal(byFeature[id(FEATURE.LEVEL)], 12);
  assert.equal(getRiderSnapshot().name, 'Ann Ride');
});

test('refreshRider fires no event on the first read', async () => {
  const gladys = createFakeGladys();
  await refreshRider(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a ride start and a ride end each fire one event, on the transition only', async () => {
  const gladys = createFakeGladys();
  client.state = OFFLINE_RIDER;
  await refreshRider(gladys, config);
  client.state = ONLINE_RIDER;
  await refreshRider(gladys, config);
  await refreshRider(gladys, config);
  client.state = { ...OFFLINE_RIDER };
  await refreshRider(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [RIDE_STARTED_TRIGGER, RIDE_ENDED_TRIGGER],
  );
  const deviceId = gladys.externalIds('rider', '1234567').device;
  assert.equal(gladys.fake.sceneEvents[0].data.device, deviceId);
});

test('a level up fires level_up with the new level', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const gladys = createFakeGladys();
  await refreshRider(gladys, config);
  client.profile = { name: 'Ann Ride', level: 13 };
  t.mock.timers.setTime(31 * 60 * 1000);
  await refreshRider(gladys, config);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, LEVEL_UP_TRIGGER);
  assert.equal(event.data.level, 13);
});

test('a failed profile read does not stop the live state', async () => {
  const gladys = createFakeGladys();
  client.getProfile = async () => {
    throw new Error('boom');
  };
  const rider = await refreshRider(gladys, config);
  assert.equal(rider.power, 210);
});

test('refreshRider fails when the integration is not configured', async () => {
  await assert.rejects(refreshRider(createFakeGladys(), normalizeConfig()), /not configured/);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  const slow = { ...config, poll_frequency: 300 };
  assert.equal(await poll(gladys, device, slow), true);
  t.mock.timers.setTime(60_000);
  assert.equal(await poll(gladys, device, slow), false);
  t.mock.timers.setTime(280_000);
  assert.equal(await poll(gladys, device, slow), true);
});

test('the poller retries a failed read and ignores unknown devices', async () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  client.getRiderState = async () => {
    throw new Error('down');
  };
  await assert.rejects(poll(gladys, device, config), /down/);
  client.getRiderState = async () => ({ ...ONLINE_RIDER });
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, { external_id: 'other' }, config), false);
  assert.equal(await poll(gladys, device, normalizeConfig()), false);
});
