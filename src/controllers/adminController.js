const bcrypt = require('bcryptjs');
const { Op, fn, col, literal } = require('sequelize');
const { validationResult } = require('express-validator');
const { Client, SocialAccount, CommentLog } = require('../models');
const settingsService = require('../services/settingsService');

const SALT_ROUNDS = 12;

/**
 * GET /api/admin/dashboard
 */
async function getDashboard(req, res) {
  try {
    const totalClients = await Client.count();
    const totalAccounts = await SocialAccount.count();

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const commentsToday = await CommentLog.count({
      where: { created_at: { [Op.gte]: startOfDay } },
    });

    const topAccounts = await CommentLog.findAll({
      attributes: ['social_account_id', [fn('COUNT', col('CommentLog.id')), 'comment_count']],
      where: { created_at: { [Op.gte]: startOfDay } },
      group: ['social_account_id', 'socialAccount.id'],
      order: [[literal('comment_count'), 'DESC']],
      limit: 5,
      include: [{ model: SocialAccount, as: 'socialAccount', attributes: ['id', 'account_name', 'platform'] }],
    });

    return res.status(200).json({
      success: true,
      data: {
        total_clients: totalClients,
        total_accounts: totalAccounts,
        comments_today: commentsToday,
        top_accounts: topAccounts,
      },
      message: 'Dashboard data fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * GET /api/admin/clients
 */
async function listClients(req, res) {
  try {
    const clients = await Client.findAll({
      attributes: {
        include: [[fn('COUNT', col('socialAccounts.id')), 'account_count']],
        exclude: ['password_hash'],
      },
      include: [{ model: SocialAccount, as: 'socialAccounts', attributes: [] }],
      group: ['Client.id'],
      subQuery: false,
    });

    return res.status(200).json({
      success: true,
      data: clients,
      message: 'Clients fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * POST /api/admin/clients
 */
async function createClient(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const { name, email, password } = req.body;

    const existing = await Client.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already in use', code: 409 });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const client = await Client.create({ name, email, password_hash });

    return res.status(201).json({
      success: true,
      data: { id: client.id, name: client.name, email: client.email, is_active: client.is_active },
      message: 'Client created successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * PUT /api/admin/clients/:id
 */
async function updateClient(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const { id } = req.params;
    const { name, email, is_active } = req.body;

    const client = await Client.findByPk(id);
    if (!client) {
      return res.status(404).json({ success: false, message: 'Client not found', code: 404 });
    }

    if (name !== undefined) client.name = name;
    if (email !== undefined) client.email = email;
    if (is_active !== undefined) client.is_active = is_active;

    await client.save();

    return res.status(200).json({
      success: true,
      data: { id: client.id, name: client.name, email: client.email, is_active: client.is_active },
      message: 'Client updated successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * DELETE /api/admin/clients/:id
 */
async function deleteClient(req, res) {
  try {
    const { id } = req.params;

    const client = await Client.findByPk(id);
    if (!client) {
      return res.status(404).json({ success: false, message: 'Client not found', code: 404 });
    }

    client.is_active = false;
    await client.save();

    return res.status(200).json({
      success: true,
      data: { id: client.id, is_active: client.is_active },
      message: 'Client deactivated successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * GET /api/admin/settings
 */
async function getSettings(req, res) {
  try {
    const settings = await settingsService.getManagedSettingsStatus();

    return res.status(200).json({
      success: true,
      data: settings,
      message: 'Settings fetched successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * PUT /api/admin/settings
 */
async function updateSettings(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const allowedKeys = Object.keys(settingsService.MANAGED_KEYS);
    const updates = req.body || {};

    for (const key of Object.keys(updates)) {
      if (!allowedKeys.includes(key)) {
        return res.status(400).json({ success: false, message: `Unknown setting: ${key}`, code: 400 });
      }
    }

    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(updates, key)) {
        await settingsService.setSetting(key, updates[key]);
      }
    }

    const settings = await settingsService.getManagedSettingsStatus();

    return res.status(200).json({
      success: true,
      data: settings,
      message: 'Settings updated successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

module.exports = {
  getDashboard,
  listClients,
  createClient,
  updateClient,
  deleteClient,
  getSettings,
  updateSettings,
};
