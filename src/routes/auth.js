const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');

const router = express.Router();

const loginValidation = [
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

router.post('/admin/login', loginValidation, authController.adminLogin);
router.post('/client/login', loginValidation, authController.clientLogin);

module.exports = router;
