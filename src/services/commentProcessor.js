const { SocialAccount, ReplyConfig, CommentLog, WebhookEvent } = require('../models');
const { decrypt } = require('../utils/encryption');
const claudeService = require('./claudeService');
const metaService = require('./metaService');
const logger = require('../utils/logger');

/**
 * Extract a normalized comment payload from a Meta webhook entry.
 * @param {object} webhookPayload
 * @returns {{ commentId: string, text: string, fromId: string, fromName: string, hasMedia: boolean }|null}
 */
function extractCommentData(webhookPayload) {
  const entry = webhookPayload?.entry?.[0];
  const change = entry?.changes?.[0];
  const value = change?.value;

  if (!value) return null;

  if (webhookPayload.object === 'instagram') {
    const text = value.text || '';
    const hasMedia = !!value.media && !text.trim();
    return {
      commentId: value.id,
      text,
      fromId: value.from?.id,
      fromName: value.from?.username || value.from?.id,
      hasMedia,
    };
  }

  if (webhookPayload.object === 'page') {
    const text = value.message || '';
    const hasMedia = !text.trim() && !!value.attachment;
    return {
      commentId: value.comment_id,
      text,
      fromId: value.from?.id,
      fromName: value.from?.name || value.from?.id,
      hasMedia,
    };
  }

  return null;
}

/**
 * Process a single comment webhook job: classify, like, reply, hide, and log.
 * @param {{ webhookPayload: object, socialAccountId: number }} jobData
 */
async function processComment(jobData) {
  const { webhookPayload, socialAccountId } = jobData;

  // Step 1: Load social account with ReplyConfig
  const socialAccount = await SocialAccount.findByPk(socialAccountId, {
    include: [{ model: ReplyConfig, as: 'replyConfig' }],
  });

  if (!socialAccount) {
    logger.error(`commentProcessor: social account ${socialAccountId} not found`);
    return;
  }

  const replyConfig = socialAccount.replyConfig;

  // Step 2: Decrypt access token
  const accessToken = decrypt(socialAccount.access_token);

  // Step 3: Extract comment data from payload
  const commentData = extractCommentData(webhookPayload);
  if (!commentData || !commentData.commentId) {
    logger.error(`commentProcessor: unable to extract comment data for account ${socialAccountId}`);
    return;
  }

  const { commentId, text, fromId, fromName, hasMedia } = commentData;

  // Step 4: Skip own comments
  if (fromId && socialAccount.account_id && fromId === socialAccount.account_id) {
    logger.info(`commentProcessor: skipping own comment ${commentId} for account ${socialAccountId}`);
    return;
  }

  // Step 5: Mark webhook_event as processed
  const webhookEvent = await WebhookEvent.findOne({
    where: { social_account_id: socialAccountId, processed: false },
    order: [['id', 'ASC']],
  });
  if (webhookEvent) {
    await webhookEvent.update({ processed: true });
  }

  // Step 6: Start timer
  const startTime = Date.now();

  // Step 7: Classify comment
  const classification = await claudeService.classifyComment(text, hasMedia);

  // Step 8: Hide spam/abusive comments if enabled
  if ((classification.is_abusive || classification.type === 'spam') && replyConfig?.hide_spam_enabled) {
    await metaService.hideComment(commentId, accessToken);

    await CommentLog.create({
      social_account_id: socialAccountId,
      comment_id: commentId,
      commenter_name: fromName,
      comment_text: text,
      comment_type: classification.type,
      sentiment_score: classification.sentiment_score,
      reply_sent: false,
      reply_text: null,
      liked: false,
      hidden: true,
      processing_time_ms: Date.now() - startTime,
    });

    logger.info(
      `Processed comment ${commentId} for account ${socialAccountId} - type: ${classification.type} - processing time: ${Date.now() - startTime}ms`
    );
    return;
  }

  // Step 9: Auto-like
  let liked = false;
  if (replyConfig?.auto_like_enabled) {
    liked = await metaService.likeComment(commentId, accessToken);
  }

  // Step 10: Auto-reply
  let replySent = false;
  let replyText = null;
  if (replyConfig?.auto_reply_enabled) {
    replyText = await claudeService.generateReply(
      {
        text,
        type: classification.type,
        sentiment_score: classification.sentiment_score,
        language: classification.language,
        key_issue: classification.key_issue,
      },
      {
        language: replyConfig.language,
        tone: replyConfig.tone,
        custom_positive_reply: replyConfig.custom_positive_reply,
        custom_negative_reply: replyConfig.custom_negative_reply,
      }
    );

    if (replyText) {
      const replyResult = await metaService.replyToComment(commentId, replyText, accessToken);
      replySent = !!replyResult;
    }
  }

  // Step 11: Save log
  await CommentLog.create({
    social_account_id: socialAccountId,
    comment_id: commentId,
    commenter_name: fromName,
    comment_text: text,
    comment_type: classification.type,
    sentiment_score: classification.sentiment_score,
    reply_sent: replySent,
    reply_text: replyText,
    liked,
    hidden: false,
    processing_time_ms: Date.now() - startTime,
  });

  // Step 12: Log completion
  logger.info(
    `Processed comment ${commentId} for account ${socialAccountId} - type: ${classification.type} - processing time: ${Date.now() - startTime}ms`
  );
}

module.exports = { processComment };
