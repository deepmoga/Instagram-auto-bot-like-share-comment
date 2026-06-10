const { Setting } = require('../models');
const { encrypt, decrypt } = require('../utils/encryption');
const logger = require('../utils/logger');

// Settings that are configurable via the admin dashboard, with their .env fallback name.
const MANAGED_KEYS = {
  ANTHROPIC_API_KEY: 'ANTHROPIC_API_KEY',
  META_APP_SECRET: 'META_APP_SECRET',
  WEBHOOK_VERIFY_TOKEN: 'WEBHOOK_VERIFY_TOKEN',
};

const CACHE_TTL_MS = 60 * 1000;
const cache = new Map(); // key -> { value, expiresAt }

function invalidateCache(key) {
  if (key) {
    cache.delete(key);
  } else {
    cache.clear();
  }
}

/**
 * Get a setting value, preferring the DB (encrypted) value and falling back to process.env.
 * @param {string} key
 * @returns {Promise<string|null>}
 */
async function getSetting(key) {
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let value = null;

  try {
    const row = await Setting.findByPk(key);
    if (row && row.value) {
      value = decrypt(row.value);
    }
  } catch (error) {
    logger.error(`settingsService.getSetting error for ${key}: ${error.message}`);
  }

  if (!value) {
    value = process.env[key] || null;
  }

  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}

/**
 * Save (upsert) a setting value, encrypted at rest.
 * @param {string} key
 * @param {string} value
 */
async function setSetting(key, value) {
  if (value === undefined || value === null || value === '') {
    await Setting.destroy({ where: { key } });
    invalidateCache(key);
    return;
  }

  const encryptedValue = encrypt(String(value));

  const [row] = await Setting.findOrCreate({
    where: { key },
    defaults: { value: encryptedValue },
  });

  if (row.value !== encryptedValue) {
    row.value = encryptedValue;
    await row.save();
  }

  invalidateCache(key);
}

/**
 * Get all managed settings, with a flag indicating whether each is configured (via DB or env)
 * and a masked preview of the configured value.
 * @returns {Promise<object>}
 */
async function getManagedSettingsStatus() {
  const result = {};

  for (const key of Object.keys(MANAGED_KEYS)) {
    let dbConfigured = false;
    try {
      const row = await Setting.findByPk(key);
      dbConfigured = !!(row && row.value);
    } catch (error) {
      logger.error(`settingsService.getManagedSettingsStatus error for ${key}: ${error.message}`);
    }

    const envConfigured = !!process.env[key];
    const value = await getSetting(key);

    result[key] = {
      configured: !!value,
      source: dbConfigured ? 'database' : envConfigured ? 'env' : 'none',
      masked: value ? maskValue(value) : null,
    };
  }

  return result;
}

function maskValue(value) {
  if (value.length <= 8) {
    return '*'.repeat(value.length);
  }
  return `${value.slice(0, 4)}${'*'.repeat(Math.max(value.length - 8, 4))}${value.slice(-4)}`;
}

module.exports = {
  MANAGED_KEYS,
  getSetting,
  setSetting,
  getManagedSettingsStatus,
  invalidateCache,
};
