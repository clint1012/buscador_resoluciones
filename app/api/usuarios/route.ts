import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import bcrypt from 'bcryptjs';

// Función para verificar si el usuario es admin
function verificarAdmin(request: NextRequest) {
  const username = request.cookies.get('username')?.value;
  const rol = request.cookies.get('rol')?.value;
  
  if (rol !== 'admin') {
    return false;
  }
  return true;
}

// GET - Listar todos los usuarios
export async function GET(request: NextRequest) {
  try {
    // Verificar que sea admin
    if (!verificarAdmin(request)) {
      return NextResponse.json(
        { error: 'Acceso denegado. Solo administradores pueden ver usuarios.' },
        { status: 403 }
      );
    }

    const usuarios = await query(
      `SELECT id, username, email, nombre_completo, rol, activo, fecha_creacion, fecha_actualizacion 
       FROM usuarios 
       ORDER BY fecha_creacion DESC`
    );

    return NextResponse.json({
      success: true,
      usuarios
    });
  } catch (error: any) {
    console.error('Error al obtener usuarios:', error);
    return NextResponse.json(
      { error: 'Error al obtener usuarios', detalle: error.message },
      { status: 500 }
    );
  }
}

// POST - Crear nuevo usuario
export async function POST(request: NextRequest) {
  try {
    // Verificar que sea admin
    if (!verificarAdmin(request)) {
      return NextResponse.json(
        { error: 'Acceso denegado. Solo administradores pueden crear usuarios.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { username, password, email, nombre_completo, rol } = body;

    // Validaciones
    if (!username || !password || !email) {
      return NextResponse.json(
        { error: 'Username, password y email son requeridos' },
        { status: 400 }
      );
    }

    // Verificar si el usuario ya existe
    const usuarioExistente: any = await query(
      'SELECT id FROM usuarios WHERE username = ? OR email = ?',
      [username, email]
    );

    if (Array.isArray(usuarioExistente) && usuarioExistente.length > 0) {
      return NextResponse.json(
        { error: 'El username o email ya está registrado' },
        { status: 400 }
      );
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insertar usuario
    const resultado: any = await query(
      `INSERT INTO usuarios (username, password, email, nombre_completo, rol, activo) 
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [username, hashedPassword, email, nombre_completo || username, rol || 'usuario']
    );

    return NextResponse.json({
      success: true,
      message: 'Usuario creado exitosamente',
      userId: resultado.insertId
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error al crear usuario:', error);
    return NextResponse.json(
      { error: 'Error al crear usuario', detalle: error.message },
      { status: 500 }
    );
  }
}
