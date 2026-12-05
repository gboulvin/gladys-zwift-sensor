// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. `DEFAULT_CONFIG` mirrors the manifest defaults; the
// normalization keeps the rest of the code free of `undefined`.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Zwift account used to read the rider's state.
  zwift_username: '',
  zwift_password: '',
  // Zwift player id of the rider to follow (0 = not set).
  player_id: 0,
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    zwift_username: String(raw.zwift_username ?? DEFAULT_CONFIG.zwift_username).trim(),
    zwift_password: String(raw.zwift_password ?? DEFAULT_CONFIG.zwift_password),
    // Config may arrive as strings from a form.
    player_id: Number(raw.player_id ?? DEFAULT_CONFIG.player_id) || 0,
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

/** True when the account and the rider are filled in. */
export function isConfigured(config) {
  return Boolean(config.zwift_username && config.zwift_password && config.player_id > 0);
}
