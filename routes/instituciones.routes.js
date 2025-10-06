const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const institucionesController = require('../controllers/instituciones.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);

router.get('/', institucionesController.getAll);
router.get('/:id', institucionesController.getById);
router.post('/',
  [
    body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
    body('idDepartamento').optional().isInt().withMessage('Departamento inválido'),
    body('idMunicipio').optional().isInt().withMessage('Municipio inválido'),
    body('nombreContacto').optional().trim(),
    body('emailContacto').optional().isEmail().withMessage('Email inválido'),
    body('telefonoContacto').optional().trim()
  ],
  institucionesController.create
);
router.put('/:id', institucionesController.update);
router.patch('/:id/estado', institucionesController.toggleEstado);
router.delete('/:id', institucionesController.delete);

module.exports = router;