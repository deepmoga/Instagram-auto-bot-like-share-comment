const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');

const router = express.Router();

const createClientValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const updateClientValidation = [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('A valid email is required'),
  body('is_active').optional().isBoolean().withMessage('is_active must be a boolean'),
];

router.get('/dashboard', adminController.getDashboard);
router.get('/clients', adminController.listClients);
router.post('/clients', createClientValidation, adminController.createClient);
router.put('/clients/:id', updateClientValidation, adminController.updateClient);
router.delete('/clients/:id', adminController.deleteClient);

module.exports = router;
