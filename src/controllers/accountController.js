const { Op } = require('sequelize');
const { validationResult } = require('express-validator');
const { SocialAccount, ReplyConfig, CommentLog } = require('../models');
const { encrypt } = require('../utils/encryption');
const metaService = require('../services/metaService');

/**
 * GET /api/client/accounts
 */
async function listAccounts(req, res) {
  try {
    const accounts = await SocialAccount.findAll({
      where: { client_id: req.user.id },
      attributes: { exclude: ['access_token'] },
      include: [{ model: ReplyConfig, as: 'replyConfig' }],
    });

    return res.status(200).json({
      success: true,
      data: accounts,
      message: 'Accounts fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * POST /api/client/accounts
 */
async function addAccount(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const { platform, access_token, page_id } = req.body;

    const accountInfo = await metaService.getAccountInfo(access_token);
    if (!accountInfo) {
      return res.status(400).json({
        success: false,
        message: 'Unable to verify access token with Meta Graph API',
        code: 400,
      });
    }

    const encryptedToken = encrypt(access_token);

    const socialAccount = await SocialAccount.create({
      client_id: req.user.id,
      platform,
      account_id: accountInfo.id,
      account_name: accountInfo.username || accountInfo.name,
      access_token: encryptedToken,
      page_id: page_id || null,
      webhook_verified: false,
      is_active: true,
    });

    await ReplyConfig.create({ social_account_id: socialAccount.id });

    return res.status(201).json({
      success: true,
      data: {
        id: socialAccount.id,
        platform: socialAccount.platform,
        account_id: socialAccount.account_id,
        account_name: socialAccount.account_name,
        page_id: socialAccount.page_id,
        is_active: socialAccount.is_active,
      },
      message: 'Social account added successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * PUT /api/client/accounts/:id
 */
async function updateAccount(req, res) {
  try {
    const { id } = req.params;
    const { account_name, page_id, access_token, is_active } = req.body;

    const account = await SocialAccount.findOne({ where: { id, client_id: req.user.id } });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Social account not found', code: 404 });
    }

    if (account_name !== undefined) account.account_name = account_name;
    if (page_id !== undefined) account.page_id = page_id;
    if (is_active !== undefined) account.is_active = is_active;
    if (access_token !== undefined) account.access_token = encrypt(access_token);

    await account.save();

    return res.status(200).json({
      success: true,
      data: {
        id: account.id,
        platform: account.platform,
        account_name: account.account_name,
        page_id: account.page_id,
        is_active: account.is_active,
      },
      message: 'Social account updated successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * DELETE /api/client/accounts/:id
 */
async function deleteAccount(req, res) {
  try {
    const { id } = req.params;

    const account = await SocialAccount.findOne({ where: { id, client_id: req.user.id } });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Social account not found', code: 404 });
    }

    await account.destroy();

    return res.status(200).json({
      success: true,
      data: { id: Number(id) },
      message: 'Social account removed successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * GET /api/client/accounts/:id/config
 */
async function getConfig(req, res) {
  try {
    const { id } = req.params;

    const account = await SocialAccount.findOne({ where: { id, client_id: req.user.id } });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Social account not found', code: 404 });
    }

    let config = await ReplyConfig.findOne({ where: { social_account_id: id } });
    if (!config) {
      config = await ReplyConfig.create({ social_account_id: id });
    }

    return res.status(200).json({
      success: true,
      data: config,
      message: 'Reply config fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * PUT /api/client/accounts/:id/config
 */
async function updateConfig(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const { id } = req.params;
    const {
      language,
      tone,
      custom_positive_reply,
      custom_negative_reply,
      auto_like_enabled,
      auto_reply_enabled,
      hide_spam_enabled,
    } = req.body;

    const account = await SocialAccount.findOne({ where: { id, client_id: req.user.id } });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Social account not found', code: 404 });
    }

    let config = await ReplyConfig.findOne({ where: { social_account_id: id } });
    if (!config) {
      config = await ReplyConfig.create({ social_account_id: id });
    }

    if (language !== undefined) config.language = language;
    if (tone !== undefined) config.tone = tone;
    if (custom_positive_reply !== undefined) config.custom_positive_reply = custom_positive_reply;
    if (custom_negative_reply !== undefined) config.custom_negative_reply = custom_negative_reply;
    if (auto_like_enabled !== undefined) config.auto_like_enabled = auto_like_enabled;
    if (auto_reply_enabled !== undefined) config.auto_reply_enabled = auto_reply_enabled;
    if (hide_spam_enabled !== undefined) config.hide_spam_enabled = hide_spam_enabled;

    await config.save();

    return res.status(200).json({
      success: true,
      data: config,
      message: 'Reply config updated successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * GET /api/client/accounts/:id/logs
 */
async function getLogs(req, res) {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20, type, start_date, end_date } = req.query;

    const account = await SocialAccount.findOne({ where: { id, client_id: req.user.id } });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Social account not found', code: 404 });
    }

    const where = { social_account_id: id };

    if (type) {
      where.comment_type = type;
    }

    if (start_date || end_date) {
      where.created_at = {};
      if (start_date) where.created_at[Op.gte] = new Date(start_date);
      if (end_date) where.created_at[Op.lte] = new Date(end_date);
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const { count, rows } = await CommentLog.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: limitNum,
      offset,
    });

    return res.status(200).json({
      success: true,
      data: {
        logs: rows,
        pagination: {
          total: count,
          page: pageNum,
          limit: limitNum,
          total_pages: Math.ceil(count / limitNum),
        },
      },
      message: 'Comment logs fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

module.exports = {
  listAccounts,
  addAccount,
  updateAccount,
  deleteAccount,
  getConfig,
  updateConfig,
  getLogs,
};
