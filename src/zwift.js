// -----------------------------------------------------------------------------
// Zwift cloud client. Zwift has no official public API: like the Home
// Assistant integration (snicker/zwift_hass, built on zwift-client), this
// signs in with the rider's Zwift account (OAuth password grant of the Zwift
// mobile app) and reads the rider's live state from the game relay, which
// answers a protobuf `PlayerState`. A tiny protobuf reader is enough, so the
// SDK stays the only dependency.
//
// `fetch` is injectable: the tests never touch the network.
// -----------------------------------------------------------------------------

const AUTH_URL = 'https://secure.zwift.com/auth/realms/zwift/protocol/openid-connect/token';
const RELAY_URL = 'https://us-or-rly101.zwift.com';
const CLIENT_ID = 'Zwift_Mobile_Link';
// Refresh a little before the token really expires.
const EXPIRY_MARGIN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Decode the varint fields of a protobuf message into `{ fieldNumber: number }`.
 * Other wire types are skipped (the first occurrence of a field wins).
 * @param {Uint8Array} bytes
 */
export function decodeProtobuf(bytes) {
  const fields = {};
  let pos = 0;
  const readVarint = () => {
    let result = 0n;
    let shift = 0n;
    for (;;) {
      if (pos >= bytes.length) {
        throw new Error('Truncated protobuf message');
      }
      const byte = bytes[pos];
      pos += 1;
      result |= BigInt(byte & 0x7f) << shift;
      if (!(byte & 0x80)) {
        return result;
      }
      shift += 7n;
    }
  };
  while (pos < bytes.length) {
    const tag = Number(readVarint());
    const field = tag >> 3;
    const wireType = tag & 7;
    if (wireType === 0) {
      const value = Number(BigInt.asIntN(64, readVarint()));
      fields[field] ??= value;
    } else if (wireType === 1) {
      pos += 8;
    } else if (wireType === 2) {
      // Read the length first: `pos += readVarint()` would use a stale pos.
      const length = Number(readVarint());
      pos += length;
    } else if (wireType === 5) {
      pos += 4;
    } else {
      throw new Error(`Unsupported protobuf wire type ${wireType}`);
    }
  }
  return fields;
}

/**
 * Turn the raw `PlayerState` fields into readable values.
 * @param {Record<number, number>} f decoded fields
 */
export function playerStateToRider(f) {
  const altitudeCm = ((f[25] ?? 9000) - 9000) / 2;
  return {
    online: true,
    power: f[12] ?? 0,
    heart_rate: f[11] ?? 0,
    // The relay sends mm/h.
    speed: Math.round(((f[6] ?? 0) / 1e6) * 10) / 10,
    // Altitude is encoded in half-centimetres above -90 m.
    altitude: Math.round(altitudeCm / 10) / 10,
    distance: Math.round(((f[3] ?? 0) / 1000) * 100) / 100,
    cadence: Math.round(((f[9] ?? 0) * 60) / 1e6),
  };
}

export const OFFLINE_RIDER = {
  online: false,
  power: 0,
  heart_rate: 0,
  speed: 0,
  altitude: 0,
  distance: 0,
  cadence: 0,
};

export function createZwiftClient({ fetchImpl = fetch, now = Date.now } = {}) {
  let session = null;

  async function request(url, options) {
    const response = await fetchImpl(url, {
      ...options,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return response;
  }

  async function login(username, password) {
    const response = await request(AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'password',
        username,
        password,
      }).toString(),
    });
    if (response.status === 401 || response.status === 400) {
      throw new Error('Zwift refused the username or password');
    }
    if (!response.ok) {
      throw new Error(`Zwift sign-in failed (HTTP ${response.status})`);
    }
    const body = await response.json();
    session = {
      token: body.access_token,
      key: `${username}`,
      expiresAt: now() + Number(body.expires_in ?? 0) * 1000 - EXPIRY_MARGIN_MS,
    };
    return session;
  }

  async function token({ zwift_username: username, zwift_password: password }) {
    if (!username || !password) {
      throw new Error('Zwift username and password are not configured');
    }
    if (!session || session.key !== username || now() >= session.expiresAt) {
      await login(username, password);
    }
    return session.token;
  }

  async function authorized(config, path, accept) {
    const response = await request(`${RELAY_URL}${path}`, {
      headers: { Authorization: `Bearer ${await token(config)}`, Accept: accept },
    });
    if (response.status === 401) {
      // The token was revoked: sign in again at the next call.
      session = null;
    }
    return response;
  }

  return {
    /** Live state of the rider; the offline state when the rider is not in game. */
    async getRiderState(config) {
      const response = await authorized(
        config,
        `/relay/worlds/1/players/${Number(config.player_id)}`,
        'application/x-protobuf-lite',
      );
      if (response.status === 404 || response.status === 204) {
        return { ...OFFLINE_RIDER };
      }
      if (!response.ok) {
        throw new Error(`Zwift rider state failed (HTTP ${response.status})`);
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length === 0) {
        return { ...OFFLINE_RIDER };
      }
      return playerStateToRider(decodeProtobuf(bytes));
    },

    /** Profile of the rider: name and level. */
    async getProfile(config) {
      const response = await authorized(
        config,
        `/api/profiles/${Number(config.player_id)}`,
        'application/json',
      );
      if (!response.ok) {
        throw new Error(`Zwift profile failed (HTTP ${response.status})`);
      }
      const profile = await response.json();
      return {
        name: `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim(),
        // Zwift stores the level times 100.
        level: Math.floor(Number(profile.achievementLevel ?? 0) / 100),
      };
    },
  };
}
