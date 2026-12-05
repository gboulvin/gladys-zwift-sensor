// Shared test fixtures: a fake Zwift client, no network.
import { encodeFields } from './protobuf.js';
import { OFFLINE_RIDER } from '../src/zwift.js';

export const CONFIG_VALUES = {
  zwift_username: 'rider@example.com',
  zwift_password: 'secret',
  player_id: 1234567,
};

export const ONLINE_RIDER = {
  online: true,
  power: 210,
  heart_rate: 145,
  cadence: 88,
  speed: 32.5,
  altitude: 12.3,
  distance: 4.2,
};

/** A client whose rider state and profile the test sets. */
export function fakeClient({
  state = ONLINE_RIDER,
  profile = { name: 'Ann Ride', level: 12 },
} = {}) {
  const client = {
    state,
    profile,
    getRiderState: async () => ({ ...client.state }),
    getProfile: async () => ({ ...client.profile }),
  };
  return client;
}

export { OFFLINE_RIDER, encodeFields };
