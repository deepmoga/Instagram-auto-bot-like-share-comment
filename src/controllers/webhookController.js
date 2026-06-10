const { SocialAccount, WebhookEvent } = require('../models');
const metaService = require('../services/metaService');
const { addCommentJob } = require('../queues/commentQueue');
const logger = require('../utils/logger');

/**
 * GET /api/webhook/:accountId
 * Meta webhook verification (hub.challenge handshake)
 */
async function verifyWebhook(req, res) {
  try {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && (await metaService.verifyWebhookToken(token))) {
      const { accountId } = req.params;
      const socialAccount = await SocialAccount.findByPk(accountId);
      if (socialAccount && !socialAccount.webhook_verified) {
        socialAccount.webhook_verified = true;
        await socialAccount.save();
      }

      return res.status(200).send(challenge);
    }

    return res.status(403).json({ success: false, message: 'Webhook verification failed', code: 403 });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * POST /api/webhook/:accountId
 * Receive comment events from Meta, persist, and enqueue for processing
 */
async function receiveWebhook(req, res) {
  try {
    const { accountId } = req.params;
    const payload = req.body;

    const socialAccount = await SocialAccount.findByPk(accountId);
    if (!socialAccount) {
      logger.error(`webhookController: social account ${accountId} not found`);
      return res.sendStatus(200);
    }

    await WebhookEvent.create({
      social_account_id: socialAccount.id,
      raw_payload: payload,
      processed: false,
    });

    await addCommentJob(payload, socialAccount.id);

    return res.sendStatus(200);
  } catch (error) {
    logger.error(`webhookController.receiveWebhook error: ${error.message}`);
    return res.sendStatus(200);
  }
}

module.exports = { verifyWebhook, receiveWebhook };
