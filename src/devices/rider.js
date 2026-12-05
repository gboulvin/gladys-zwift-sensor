// -----------------------------------------------------------------------------
// Device type: ZWIFT RIDER
// One device per Zwift player, polled through the Zwift cloud (src/zwift.js):
// online, power, heart rate, cadence, speed, altitude, distance and level.
//
// Beside its states, the device fires three scene triggers declared in the
// manifest: `ride_started`, `ride_ended` and `level_up`. They fire on the
// transition only (never on the first read after a start, nor on a poll that
// repeats the same state): the core admits 300 events per minute.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { createZwiftClient } from '../zwift.js';

const DEVICE_TYPE = 'rider';
const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = {
  ONLINE: 'online',
  POWER: 'power',
  HEART_RATE: 'heart_rate',
  CADENCE: 'cadence',
  SPEED: 'speed',
  ALTITUDE: 'altitude',
  DISTANCE: 'distance',
  LEVEL: 'level',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const RIDE_STARTED_TRIGGER = 'ride_started';
export const RIDE_ENDED_TRIGGER = 'ride_ended';
export const LEVEL_UP_TRIGGER = 'level_up';

// The profile (name, level) changes slowly: read it every 30 minutes at most.
const PROFILE_TTL_MS = 30 * 60 * 1000;

let client = createZwiftClient();
let latest = freshSnapshot();

function freshSnapshot() {
  return {
    known: false,
    online: false,
    power: 0,
    heart_rate: 0,
    cadence: 0,
    speed: 0,
    altitude: 0,
    distance: 0,
    level: 0,
    name: '',
    // null until the profile was read once.
    profileAt: null,
  };
}

/** Replace the Zwift client (tests) and forget the last known state. */
export function resetRider(newClient = createZwiftClient()) {
  client = newClient;
  latest = freshSnapshot();
}

/** Last state read from Zwift (what the widget and the scene action show). */
export function getRiderSnapshot() {
  return { ...latest };
}

function numberFeature(name, id, category, type, unit, min, max) {
  return {
    name,
    external_id: id,
    category,
    type,
    ...(unit ? { unit } : {}),
    min,
    max,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  };
}

/** Check the account and the player id: resolves the rider profile. */
export function readProfile(config) {
  return client.getProfile(config);
}

export const rider = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: [RIDE_STARTED_TRIGGER, RIDE_ENDED_TRIGGER, LEVEL_UP_TRIGGER],

  // The unique platform id of the device is the Zwift player id, never a name.
  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, String(config.player_id)).device;
  },

  /** Features, by key, so the widget reads the ids from the same source. */
  featureExternalId(gladys, config, key) {
    return gladys.externalIds(DEVICE_TYPE, String(config.player_id)).feature(key);
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, String(config.player_id));
    const { SENSOR, ENERGY_SENSOR, SPEED_SENSOR } = DEVICE_FEATURE_TYPES;
    const C = DEVICE_FEATURE_CATEGORIES;
    const U = DEVICE_FEATURE_UNITS;
    return {
      name: `Zwift ${config.player_id}`,
      external_id: ids.device,
      // Gladys polls once a minute at most: slower intervals are applied by
      // skipping polls (see createPoller in src/devices/index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        numberFeature(
          'Online',
          ids.feature(FEATURE.ONLINE),
          C.PRESENCE_SENSOR,
          SENSOR.BINARY,
          undefined,
          0,
          1,
        ),
        numberFeature(
          'Power',
          ids.feature(FEATURE.POWER),
          C.ENERGY_SENSOR,
          ENERGY_SENSOR.POWER,
          U.WATT,
          0,
          3000,
        ),
        numberFeature(
          'Heart rate',
          ids.feature(FEATURE.HEART_RATE),
          C.COUNTER_SENSOR,
          SENSOR.INTEGER,
          undefined,
          0,
          250,
        ),
        numberFeature(
          'Cadence',
          ids.feature(FEATURE.CADENCE),
          C.COUNTER_SENSOR,
          SENSOR.INTEGER,
          undefined,
          0,
          250,
        ),
        numberFeature(
          'Speed',
          ids.feature(FEATURE.SPEED),
          C.SPEED_SENSOR,
          SPEED_SENSOR.DECIMAL,
          U.KILOMETER_PER_HOUR,
          0,
          120,
        ),
        numberFeature(
          'Altitude',
          ids.feature(FEATURE.ALTITUDE),
          C.DISTANCE_SENSOR,
          SENSOR.DECIMAL,
          U.M,
          -100,
          5000,
        ),
        numberFeature(
          'Distance',
          ids.feature(FEATURE.DISTANCE),
          C.DISTANCE_SENSOR,
          SENSOR.DECIMAL,
          U.KM,
          0,
          10000,
        ),
        numberFeature(
          'Level',
          ids.feature(FEATURE.LEVEL),
          C.COUNTER_SENSOR,
          SENSOR.INTEGER,
          undefined,
          0,
          100,
        ),
      ],
    };
  },

  /** Periodic read, called by the poller. */
  async onPoll(gladys, config) {
    await refreshRider(gladys, config);
  },
};

/**
 * Read the rider from Zwift, publish the states and fire the scene triggers.
 * Resolves the new snapshot. A failed read throws and keeps the last state.
 */
export async function refreshRider(gladys, config) {
  if (!isConfigured(config)) {
    throw new Error('Zwift username, password and player id are not configured');
  }
  const state = await client.getRiderState(config);
  const previous = latest;
  const next = { ...previous, ...state, known: true };

  if (previous.profileAt === null || Date.now() - previous.profileAt >= PROFILE_TTL_MS) {
    try {
      const profile = await client.getProfile(config);
      next.name = profile.name;
      next.level = profile.level;
      next.profileAt = Date.now();
    } catch (err) {
      // The live state matters more than the profile: retry at the next poll.
      logger.warn(`Zwift profile not read: ${err.message}`);
    }
  }
  latest = next;

  const ids = gladys.externalIds(DEVICE_TYPE, String(config.player_id));
  await gladys.publishStates(
    Object.values(FEATURE).map((key) => ({
      device_feature_external_id: ids.feature(key),
      state: key === FEATURE.ONLINE ? Number(next.online) : next[key],
    })),
  );

  if (previous.known) {
    await fireEvents(gladys, ids.device, previous, next);
  }
  return getRiderSnapshot();
}

async function fireEvents(gladys, deviceId, previous, next) {
  // `data` is flat; only the keys declared as `fields` (filters) and
  // `variables` of the trigger are kept by the core.
  if (!previous.online && next.online) {
    await gladys.publishSceneEvent(RIDE_STARTED_TRIGGER, { device: deviceId });
  } else if (previous.online && !next.online) {
    await gladys.publishSceneEvent(RIDE_ENDED_TRIGGER, {
      device: deviceId,
      distance: previous.distance,
    });
  }
  if (previous.profileAt !== null && next.level > previous.level) {
    await gladys.publishSceneEvent(LEVEL_UP_TRIGGER, { device: deviceId, level: next.level });
  }
}
