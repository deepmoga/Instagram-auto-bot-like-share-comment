const express = require('express');

const router = express.Router();

router.get('/', (req, res) => res.redirect('/login'));

router.get('/login', (req, res) => res.render('login'));

// Super admin pages
router.get('/admin/dashboard', (req, res) => res.render('admin/dashboard'));
router.get('/admin/clients', (req, res) => res.render('admin/clients'));
router.get('/admin/settings', (req, res) => res.render('admin/settings'));

// Client pages
router.get('/client/dashboard', (req, res) => res.render('client/dashboard'));
router.get('/client/accounts', (req, res) => res.render('client/accounts'));
router.get('/client/accounts/:id/config', (req, res) =>
  res.render('client/config', { accountId: req.params.id })
);
router.get('/client/accounts/:id/logs', (req, res) =>
  res.render('client/logs', { accountId: req.params.id })
);

module.exports = router;
