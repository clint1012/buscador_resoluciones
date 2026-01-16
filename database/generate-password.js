// Script para generar hash de contraseña
// Ejecutar con: node database/generate-password.js

const bcrypt = require('bcryptjs');

async function generatePasswordHash() {
  const password = 'admin';
  const saltRounds = 10;
  
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    console.log('\n==============================================');
    console.log('Hash generado para la contraseña "admin":');
    console.log('==============================================\n');
    console.log(hash);
    console.log('\n==============================================');
    console.log('Copia este hash y úsalo en tu INSERT SQL:');
    console.log('==============================================\n');
    console.log(`INSERT INTO usuarios (username, password, email, nombre_completo, rol)`);
    console.log(`VALUES ('admin', '${hash}', 'admin@resoluciones.com', 'Administrador del Sistema', 'admin');`);
    console.log('\n');
  } catch (error) {
    console.error('Error generando hash:', error);
  }
}

generatePasswordHash();
