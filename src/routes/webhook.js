const express = require('express');
const webhookController = require('../controllers/webhookController');

const router = express.Router();

router.get('/:accountId', webhookController.verifyWebhook);
router.post('/:accountId', webhookController.receiveWebhook);

module.exports = router;
