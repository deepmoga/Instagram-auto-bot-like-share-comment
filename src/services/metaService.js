const axios = require('axios');
const logger = require('../utils/logger');
const settingsService = require('./settingsService');
require('dotenv').config();

const BASE_URL = 'https://graph.facebook.com/v19.0';

/**
 * Like a comment.
 * @param {string} commentId
 * @param {string} accessToken
 * @returns {Promise<boolean>}
 */
async function likeComment(commentId, accessToken) {
  try {
    await axios.post(`${BASE_URL}/${commentId}/likes`, null, {
      params: { access_token: accessToken },
    });
    return true;
  } catch (error) {
    logger.error(`metaService.likeComment error: ${error.response?.data?.error?.message || error.message}`);
    return false;
  }
}

/**
 * Reply to a comment.
 * @param {string} commentId
 * @param {string} replyText
 * @param {string} accessToken
 * @returns {Promise<{id: string}|null>}
 */
async function replyToComment(commentId, replyText, accessToken) {
  try {
    const response = await axios.post(`${BASE_URL}/${commentId}/replies`, null, {
      params: { message: replyText, access_token: accessToken },
    });
    return { id: response.data.id };
  } catch (error) {
    logger.error(`metaService.replyToComment error: ${error.response?.data?.error?.message || error.message}`);
    return null;
  }
}

/**
 * Hide a comment.
 * @param {string} commentId
 * @param {string} accessToken
 * @returns {Promise<boolean>}
 */
async function hideComment(commentId, accessToken) {
  try {
    await axios.post(`${BASE_URL}/${commentId}`, null, {
      params: { is_hidden: true, access_token: accessToken },
    });
    return true;
  } catch (error) {
    logger.error(`metaService.hideComment error: ${error.response?.data?.error?.message || error.message}`);
    return false;
  }
}

/**
 * Get account info for the access token's owner.
 * @param {string} accessToken
 * @returns {Promise<{id: string, name: string, username: string}|null>}
 */
async function getAccountInfo(accessToken) {
  try {
    const response = await axios.get(`${BASE_URL}/me`, {
      params: { fields: 'id,name,username', access_token: accessToken },
    });
    return response.data;
  } catch (error) {
    logger.error(`metaService.getAccountInfo error: ${error.response?.data?.error?.message || error.message}`);
    return null;
  }
}

/**
 * Verify a webhook hub.verify_token against the configured token.
 * @param {string} token
 * @returns {Promise<boolean>}
 */
async function verifyWebhookToken(token) {
  const verifyToken = await settingsService.getSetting('WEBHOOK_VERIFY_TOKEN');
  return !!verifyToken && token === verifyToken;
}

module.exports = {
  likeComment,
  replyToComment,
  hideComment,
  getAccountInfo,
  verifyWebhookToken,
};
