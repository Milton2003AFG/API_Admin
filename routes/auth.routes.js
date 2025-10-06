// routes/auth.routes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

// Registro de administrador
router.post('/register',
  [
    body('nombreCompleto').trim().notEmpty().withMessage('El nombre es requerido'),
    body('email').isEmail().withMessage('Email inválido'),
    body('password').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
    body('telefono').optional().trim(),
    body('carnet').optional().trim(),
    body('idRol').isInt({ min: 1 }).withMessage('Rol inválido')
  ],
  authController.register
);

// Login
router.post('/login',
  [
    body('email').isEmail().withMessage('Email inválido'),
    body('password').notEmpty().withMessage('La contraseña es requerida')
  ],
  authController.login
);

// Obtener perfil del admin autenticado
router.get('/profile', verifyToken, authController.getProfile);

// Cambiar contraseña
router.put('/change-password',
  verifyToken,
  [
    body('currentPassword').notEmpty().withMessage('La contraseña actual es requerida'),
    body('newPassword').isLength({ min: 8 }).withMessage('La nueva contraseña debe tener al menos 8 caracteres')
  ],
  authController.changePassword
);

module.exports = router;