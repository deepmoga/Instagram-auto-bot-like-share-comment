const express = require('express');
const { body } = require('express-validator');
const accountController = require('../controllers/accountController');

const router = express.Router();

const addAccountValidation = [
  body('platform').isIn(['instagram', 'facebook']).withMessage('platform must be instagram or facebook'),
  body('access_token').notEmpty().withMessage('access_token is required'),
  body('page_id').optional().isString(),
];

const updateConfigValidation = [
  body('language').optional().isIn(['punjabi', 'hindi', 'english', 'auto']).withMessage('Invalid language'),
  body('tone').optional().isIn(['professional', 'friendly', 'casual']).withMessage('Invalid tone'),
  body('custom_positive_reply').optional().isString(),
  body('custom_negative_reply').optional().isString(),
  body('auto_like_enabled').optional().isBoolean(),
  body('auto_reply_enabled').optional().isBoolean(),
  body('hide_spam_enabled').optional().isBoolean(),
];

router.get('/', accountController.listAccounts);
router.post('/', addAccountValidation, accountController.addAccount);
router.put('/:id', accountController.updateAccount);
router.delete('/:id', accountController.deleteAccount);
router.get('/:id/config', accountController.getConfig);
router.put('/:id/config', updateConfigValidation, accountController.updateConfig);
router.get('/:id/logs', accountController.getLogs);

module.exports = router;
