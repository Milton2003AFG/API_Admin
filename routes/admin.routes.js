// routes/admin.routes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const adminController = require('../controllers/admin.controller');
const { verifyToken, verifyRole } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(verifyToken);

// Listar todos los administradores (solo super admin)
router.get('/', verifyRole(1), adminController.getAll);

// Obtener un administrador por ID
router.get('/:id', adminController.getById);

// Actualizar perfil de administrador
router.put('/:id',
  [
    body('nombreCompleto').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío'),
    body('email').optional().isEmail().withMessage('Email inválido'),
    body('telefono').optional().trim(),
    body('carnet').optional().trim()
  ],
  adminController.update
);

// Activar/Desactivar administrador (solo super admin)
router.patch('/:id/estado', verifyRole(1), adminController.toggleEstado);

// Eliminar administrador (solo super admin)
router.delete('/:id', verifyRole(1), adminController.delete);

module.exports = router;