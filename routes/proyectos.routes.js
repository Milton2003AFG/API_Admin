// routes/proyectos.routes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const proyectosController = require('../controllers/proyectos.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(verifyToken);

// Listar todos los proyectos
router.get('/', proyectosController.getAll);

// Obtener un proyecto por ID
router.get('/:id', proyectosController.getById);

// Crear proyecto
router.post('/',
  [
    body('idInstitucion').isInt().withMessage('ID de institución inválido'),
    body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
    body('descripcion').optional().trim(),
    body('capacidad').isInt({ min: 1 }).withMessage('La capacidad debe ser mayor a 0'),
    body('horasServicio').isInt({ min: 1 }).withMessage('Las horas de servicio deben ser mayores a 0'),
    body('fechaInicio').optional().isISO8601().withMessage('Fecha de inicio inválida'),
    body('fechaFin').optional().isISO8601().withMessage('Fecha de fin inválida'),
    body('idModalidad').optional().isInt().withMessage('Modalidad inválida'),
    body('carreras').optional().isArray().withMessage('Carreras debe ser un array'),
    body('habilidades').optional().isArray().withMessage('Habilidades debe ser un array'),
    body('idiomas').optional().isArray().withMessage('Idiomas debe ser un array')
  ],
  proyectosController.create
);

// Actualizar proyecto
router.put('/:id',
  [
    body('nombre').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío'),
    body('capacidad').optional().isInt({ min: 1 }).withMessage('La capacidad debe ser mayor a 0'),
    body('horasServicio').optional().isInt({ min: 1 }).withMessage('Las horas de servicio deben ser mayores a 0'),
    body('fechaInicio').optional().isISO8601().withMessage('Fecha de inicio inválida'),
    body('fechaFin').optional().isISO8601().withMessage('Fecha de fin inválida')
  ],
  proyectosController.update
);

// Activar/Desactivar proyecto
router.patch('/:id/estado', proyectosController.toggleEstado);

// Eliminar proyecto
router.delete('/:id', proyectosController.delete);

// Gestionar carreras de un proyecto
router.put('/:id/carreras', proyectosController.updateCarreras);

// Gestionar habilidades de un proyecto
router.put('/:id/habilidades', proyectosController.updateHabilidades);

// Gestionar idiomas de un proyecto
router.put('/:id/idiomas', proyectosController.updateIdiomas);

module.exports = router;