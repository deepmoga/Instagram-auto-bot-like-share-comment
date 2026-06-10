const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { Admin, Client } = require('../models');

const JWT_EXPIRES_IN = '24h';

/**
 * POST /api/auth/admin/login
 */
async function adminLogin(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const { email, password } = req.body;

    const admin = await Admin.findOne({ where: { email } });
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', code: 401 });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', code: 401 });
    }

    const token = jwt.sign({ id: admin.id, role: admin.role }, process.env.JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    return res.status(200).json({
      success: true,
      data: { token, admin: { id: admin.id, email: admin.email, role: admin.role } },
      message: 'Login successful',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

/**
 * POST /api/auth/client/login
 */
async function clientLogin(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, code: 400 });
    }

    const { email, password } = req.body;

    const client = await Client.findOne({ where: { email } });
    if (!client) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', code: 401 });
    }

    if (!client.is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated', code: 403 });
    }

    const isMatch = await bcrypt.compare(password, client.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', code: 401 });
    }

    const token = jwt.sign({ id: client.id, role: 'client' }, process.env.JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    return res.status(200).json({
      success: true,
      data: { token, client: { id: client.id, name: client.name, email: client.email } },
      message: 'Login successful',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message, code: 500 });
  }
}

module.exports = { adminLogin, clientLogin };
