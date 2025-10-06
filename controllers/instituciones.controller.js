const { validationResult } = require('express-validator');
const { getConnection, sql } = require('../config/database');

const getAll = async (req, res) => {
  try {
    const { estado } = req.query;
    const pool = await getConnection();

    let query = `
      SELECT i.idInstitucion, i.nombre, i.nombreContacto, i.emailContacto, 
             i.telefonoContacto, i.estado, i.fechaCreación,
             d.nombre as departamento, m.nombre as municipio
      FROM instituciones i
      LEFT JOIN departamentos d ON i.idDepartamento = d.idDepartamento
      LEFT JOIN municipios m ON i.idMunicipio = m.idMunicipio
    `;

    if (estado !== undefined) {
      query += ` WHERE i.estado = ${estado === 'true' || estado === '1' ? 1 : 0}`;
    }

    query += ' ORDER BY i.nombre';

    const result = await pool.request().query(query);

    res.json({
      error: false,
      data: result.recordset
    });
  } catch (err) {
    console.error('Error en getAll:', err);
    res.status(500).json({ error: true, message: 'Error al obtener instituciones' });
  }
};

const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getConnection();

    const result = await pool.request()
      .input('idInstitucion', sql.Int, id)
      .query(`
        SELECT i.*, d.nombre as departamento, m.nombre as municipio
        FROM instituciones i
        LEFT JOIN departamentos d ON i.idDepartamento = d.idDepartamento
        LEFT JOIN municipios m ON i.idMunicipio = m.idMunicipio
        WHERE i.idInstitucion = @idInstitucion
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: true, message: 'Institución no encontrada' });
    }

    res.json({
      error: false,
      data: result.recordset[0]
    });
  } catch (err) {
    console.error('Error en getById:', err);
    res.status(500).json({ error: true, message: 'Error al obtener institución' });
  }
};

const create = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: true, errors: errors.array() });
    }

    const { nombre, idDepartamento, idMunicipio, nombreContacto, emailContacto, telefonoContacto } = req.body;
    const pool = await getConnection();

    const result = await pool.request()
      .input('nombre', sql.NVarChar, nombre)
      .input('idDepartamento', sql.Int, idDepartamento || null)
      .input('idMunicipio', sql.Int, idMunicipio || null)
      .input('nombreContacto', sql.NVarChar, nombreContacto || null)
      .input('emailContacto', sql.NVarChar, emailContacto || null)
      .input('telefonoContacto', sql.NVarChar, telefonoContacto || null)
      .query(`
        INSERT INTO instituciones (nombre, idDepartamento, idMunicipio, nombreContacto, emailContacto, telefonoContacto)
        OUTPUT INSERTED.idInstitucion
        VALUES (@nombre, @idDepartamento, @idMunicipio, @nombreContacto, @emailContacto, @telefonoContacto)
      `);

    res.status(201).json({
      error: false,
      message: 'Institución creada exitosamente',
      data: { idInstitucion: result.recordset[0].idInstitucion }
    });
  } catch (err) {
    console.error('Error en create:', err);
    res.status(500).json({ error: true, message: 'Error al crear institución' });
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, idDepartamento, idMunicipio, nombreContacto, emailContacto, telefonoContacto } = req.body;
    const pool = await getConnection();

    let updateFields = [];
    let request = pool.request().input('idInstitucion', sql.Int, id);

    if (nombre) {
      updateFields.push('nombre = @nombre');
      request.input('nombre', sql.NVarChar, nombre);
    }
    if (idDepartamento !== undefined) {
      updateFields.push('idDepartamento = @idDepartamento');
      request.input('idDepartamento', sql.Int, idDepartamento || null);
    }
    if (idMunicipio !== undefined) {
      updateFields.push('idMunicipio = @idMunicipio');
      request.input('idMunicipio', sql.Int, idMunicipio || null);
    }
    if (nombreContacto !== undefined) {
      updateFields.push('nombreContacto = @nombreContacto');
      request.input('nombreContacto', sql.NVarChar, nombreContacto || null);
    }
    if (emailContacto !== undefined) {
      updateFields.push('emailContacto = @emailContacto');
      request.input('emailContacto', sql.NVarChar, emailContacto || null);
    }
    if (telefonoContacto !== undefined) {
      updateFields.push('telefonoContacto = @telefonoContacto');
      request.input('telefonoContacto', sql.NVarChar, telefonoContacto || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: true, message: 'No hay campos para actualizar' });
    }

    updateFields.push('fechaActualizado = SYSUTCDATETIME()');

    await request.query(`
      UPDATE instituciones 
      SET ${updateFields.join(', ')}
      WHERE idInstitucion = @idInstitucion
    `);

    res.json({
      error: false,
      message: 'Institución actualizada exitosamente'
    });
  } catch (err) {
    console.error('Error en update:', err);
    res.status(500).json({ error: true, message: 'Error al actualizar institución' });
  }
};

const toggleEstado = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getConnection();

    const result = await pool.request()
      .input('idInstitucion', sql.Int, id)
      .query(`
        UPDATE instituciones 
        SET estado = ~estado, fechaActualizado = SYSUTCDATETIME()
        OUTPUT INSERTED.estado
        WHERE idInstitucion = @idInstitucion
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: true, message: 'Institución no encontrada' });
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

const deleteInstitucion = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getConnection();

    const result = await pool.request()
      .input('idInstitucion', sql.Int, id)
      .query('DELETE FROM instituciones WHERE idInstitucion = @idInstitucion');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: true, message: 'Institución no encontrada' });
    }

    res.json({
      error: false,
      message: 'Institución eliminada exitosamente'
    });
  } catch (err) {
    console.error('Error en delete:', err);
    res.status(500).json({ error: true, message: 'Error al eliminar institución' });
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  toggleEstado,
  delete: deleteInstitucion
};