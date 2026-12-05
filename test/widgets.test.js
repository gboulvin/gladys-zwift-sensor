import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refreshRider, resetRider } from '../src/devices/rider.js';
import { RIDER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { CONFIG_VALUES, fakeClient } from '../test-support/helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig(CONFIG_VALUES);
const widget = WIDGETS[RIDER_STATUS_WIDGET];
const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

beforeEach(() => resetRider(fakeClient()));

test('the content is rendered exactly as sent, before and after a read', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await refreshRider(gladys, config);
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(
    status.items.some((item) => item.color === 'success'),
    'shows the rider online',
  );
});

test('the unconfigured content is valid and asks to configure', async () => {
  const content = await getContent(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button reads the rider and answers a short toast', async () => {
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, {
    actionKey: button.action.key,
    params: {},
    settings: {},
    config,
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang].length <= 200);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
