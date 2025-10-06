// controllers/admin.controller.js
const { validationResult } = require('express-validator');
const { getConnection, sql } = require('../config/database');

const getAll = async (req, res) => {
  try {
    const pool = await getConnection();
    
    const result = await pool.request()
      .query(`
        SELECT a.idAdmin, a.nombreCompleto, a.email, a.telefono, a.carnet,
               a.idRol, r.nombreRol, a.estado, a.fechaCreacion
        FROM administradores a
        INNER JOIN rolesAdmin r ON a.idRol = r.idRol
        ORDER BY a.fechaCreacion DESC
      `);

    res.json({
      error: false,
      data: result.recordset
    });
  } catch (err) {
    console.error('Error en getAll:', err);
    res.status(500).json({ error: true, message: 'Error al obtener administradores' });
  }
};

const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getConnection();

    const result = await pool.request()
      .input('idAdmin', sql.Int, id)
      .query(`
        SELECT a.idAdmin, a.nombreCompleto, a.email, a.telefono, a.carnet,
               a.idRol, r.nombreRol, a.estado, a.fechaCreacion
        FROM administradores a
        INNER JOIN rolesAdmin r ON a.idRol = r.idRol
        WHERE a.idAdmin = @idAdmin
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: true, message: 'Administrador no encontrado' });
    }

    res.json({
      error: false,
      data: result.recordset[0]
    });
  } catch (err) {
    console.error('Error en getById:', err);
    res.status(500).json({ error: true, message: 'Error al obtener administrador' });
  }
};

const update = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: true, errors: errors.array() });
    }

    const { id } = req.params;
    const { nombreCompleto, email, telefono, carnet } = req.body;

    // Verificar que el admin solo pueda editar su propio perfil o que sea super admin
    if (req.admin.idAdmin !== parseInt(id) && req.admin.idRol !== 1) {
      return res.status(403).json({ error: true, message: 'No tienes permisos para editar este perfil' });
    }

    const pool = await getConnection();

    // Verificar si existe el administrador
    const checkAdmin = await pool.request()
      .input('idAdmin', sql.Int, id)
      .query('SELECT idAdmin FROM administradores WHERE idAdmin = @idAdmin');

    if (checkAdmin.recordset.length === 0) {
      return res.status(404).json({ error: true, message: 'Administrador no encontrado' });
    }

    // Verificar email único (si se está cambiando)
    if (email) {
      const checkEmail = await pool.request()
        .input('email', sql.NVarChar, email)
        .input('idAdmin', sql.Int, id)
        .query('SELECT idAdmin FROM administradores WHERE email = @email AND idAdmin != @idAdmin');

      if (checkEmail.recordset.length > 0) {
        return res.status(400).json({ error: true, message: 'El email ya está en uso' });
      }
    }

    // Verificar carnet único (si se está cambiando)
    if (carnet) {
      const checkCarnet = await pool.request()
        .input('carnet', sql.NVarChar, carnet)
        .input('idAdmin', sql.Int, id)
        .query('SELECT idAdmin FROM administradores WHERE carnet = @carnet AND idAdmin != @idAdmin');

      if (checkCarnet.recordset.length > 0) {
        return res.status(400).json({ error: true, message: 'El carnet ya está en uso' });
      }
    }

    // Construir query de actualización dinámico
    let updateFields = [];
    let request = pool.request().input('idAdmin', sql.Int, id);

    if (nombreCompleto) {
      updateFields.push('nombreCompleto = @nombreCompleto');
      request.input('nombreCompleto', sql.NVarChar, nombreCompleto);
    }
    if (email) {
      updateFields.push('email = @email');
      request.input('email', sql.NVarChar, email);
    }
    if (telefono !== undefined) {
      updateFields.push('telefono = @telefono');
      request.input('telefono', sql.NVarChar, telefono || null);
    }
    if (carnet !== undefined) {
      updateFields.push('carnet = @carnet');
      request.input('carnet', sql.NVarChar, carnet || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: true, message: 'No hay campos para actualizar' });
    }

    updateFields.push('fechaActualizado = SYSUTCDATETIME()');

    await request.query(`
      UPDATE administradores 
      SET ${updateFields.join(', ')}
      WHERE idAdmin = @idAdmin
    `);

    res.json({
      error: false,
      message: 'Administrador actualizado exitosamente'
    });
  } catch (err) {
    console.error('Error en update:', err);
    res.status(500).json({ error: true, message: 'Error al actualizar administrador' });
  }
};

const toggleEstado = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getConnection();

    // No permitir desactivar al propio usuario
    if (req.admin.idAdmin === parseInt(id)) {
      return res.status(400).json({ error: true, message: 'No puedes desactivar tu propia cuenta' });
    }

    const result = await pool.request()
      .input('idAdmin', sql.Int, id)
      .query(`
        UPDATE administradores 
        SET estado = ~estado, fechaActualizado = SYSUTCDATETIME()
        OUTPUT INSERTED.estado
        WHERE idAdmin = @idAdmin
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: true, message: 'Administrador no encontrado' });
    }

    res.json({
      error: false,
      message: 'Estado actualizado exitosamente',
      data: { estado: result.recordset[0].estado }
    });
  } catch (err) {
    console.error('Error en toggleEstado:', err);
    res.status(500).json({ error: true, message: 'Error al actualizar estado' });
  }
};

const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getConnection();

    // No permitir eliminar al propio usuario
    if (req.admin.idAdmin === parseInt(id)) {
      return res.status(400).json({ error: true, message: 'No puedes eliminar tu propia cuenta' });
    }

    const result = await pool.request()
      .input('idAdmin', sql.Int, id)
      .query('DELETE FROM administradores WHERE idAdmin = @idAdmin');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: true, message: 'Administrador no encontrado' });
    }

    res.json({
      error: false,
      message: 'Administrador eliminado exitosamente'
    });
  } catch (err) {
    console.error('Error en delete:', err);
    res.status(500).json({ error: true, message: 'Error al eliminar administrador' });
  }
};

module.exports = {
  getAll,
  getById,
  update,
  toggleEstado,
  delete: deleteAdmin
};