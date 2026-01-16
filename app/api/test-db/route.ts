import { NextRequest, NextResponse } from 'next/server';
import { testConnection, query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Probando conexión a MySQL...');
    
    // Verificar variables de entorno
    const config = {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      database: process.env.DB_NAME || 'buscador_resoluciones',
      hasPassword: !!process.env.DB_PASSWORD
    };

    console.log('📋 Configuración:', config);

    // Probar conexión
    const isConnected = await testConnection();

    if (!isConnected) {
      return NextResponse.json({
        success: false,
        message: '❌ No se pudo conectar a MySQL',
        config: config
      }, { status: 500 });
    }

    // Intentar obtener usuarios
    const usuarios: any = await query('SELECT id, username, email, rol FROM usuarios');

    return NextResponse.json({
      success: true,
      message: '✅ Conexión exitosa a MySQL',
      config: config,
      totalUsuarios: Array.isArray(usuarios) ? usuarios.length : 0,
      usuarios: usuarios
    }, { status: 200 });

  } catch (error: any) {
    console.error('❌ Error de conexión:', error);
    
    return NextResponse.json({
      success: false,
      message: '❌ Error al conectar con la base de datos',
      error: error.message,
      code: error.code,
      config: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        database: process.env.DB_NAME || 'buscador_resoluciones',
      }
    }, { status: 500 });
  }
}
