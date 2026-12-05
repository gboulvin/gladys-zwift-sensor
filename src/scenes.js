// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene, declared in the
// manifest `scene_actions` and registered by index.js with
// `gladys.onSceneAction(key, ...)`. Handlers receive the resolved fields and
// return the declared scalar `outputs`; throwing fails this action only.
//
// Scene TRIGGERS are fired by the device, see src/devices/rider.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshRider } from './devices/rider.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the rider from Zwift now, instead of waiting for the next poll, and
  // hand the values to the following actions of the scene.
  async refresh_rider(gladys, { config }) {
    logger.info('Scene action refresh_rider');
    const rider = await refreshRider(gladys, config);
    return {
      online: rider.online,
      power: rider.power,
      heart_rate: rider.heart_rate,
      speed: rider.speed,
    };
  },
};
