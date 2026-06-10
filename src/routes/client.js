const express = require('express');
const clientController = require('../controllers/clientController');

const router = express.Router();

router.get('/dashboard', clientController.getDashboard);

module.exports = router;
