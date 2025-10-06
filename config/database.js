// config/database.js
const sql = require('mssql');

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectTimeout: 30000,
    requestTimeout: 30000
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool = null;

const getConnection = async () => {
  try {
    if (!pool) {
      console.log('🔄 Intentando conectar a SQL Server...');
      console.log(`   Server: ${config.server}`);
      console.log(`   Database: ${config.database}`);
      console.log(`   User: ${config.user}`);
      
      pool = await sql.connect(config);
      console.log('✅ Conectado a SQL Server');
    }
    return pool;
  } catch (err) {
    console.error('❌ Error conectando a la base de datos:', err);
    pool = null; // Reset pool en caso de error
    throw err;
  }
};

// Manejo de errores de conexión
sql.on('error', err => {
  console.error('❌ Error de SQL Server:', err);
  pool = null;
});

module.exports = { getConnection, sql };