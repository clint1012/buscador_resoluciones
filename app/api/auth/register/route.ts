import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, email, password, nombre_completo } = body;

    // Validar campos requeridos
    if (!username || !password || !email) {
      return NextResponse.json(
        { error: 'Usuario, email y contraseña son requeridos' },
        { status: 400 }
      );
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      );
    }

    // Verificar si el usuario ya existe
    const existingUsers: any = await query(
      'SELECT id FROM usuarios WHERE username = ? OR email = ?',
      [username, email]
    );

    if (Array.isArray(existingUsers) && existingUsers.length > 0) {
      return NextResponse.json(
        { error: 'El usuario o email ya existe' },
        { status: 409 }
      );
    }

    // Hashear la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insertar nuevo usuario
    const result: any = await query(
      'INSERT INTO usuarios (username, password, email, nombre_completo, rol) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, email, nombre_completo || null, 'usuario']
    );

    // Obtener el ID del usuario insertado
    const userId = result.insertId;

    // Generar token JWT
    const token = jwt.sign(
      { 
        id: userId, 
        username: username,
        rol: 'usuario' 
      },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: '24h' }
    );

    // Preparar respuesta
    const userResponse = {
      id: userId,
      username: username,
      email: email,
      nombre_completo: nombre_completo,
      rol: 'usuario'
    };

    // Crear respuesta con cookie
    const response = NextResponse.json(
      { 
        success: true,
        message: 'Usuario registrado exitosamente',
        user: userResponse,
        token
      },
      { status: 201 }
    );

    // Establecer cookies
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 86400, // 24 horas
      path: '/'
    });

    response.cookies.set('isAuthenticated', 'true', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 86400,
      path: '/'
    });

    return response;

  } catch (error) {
    console.error('Error en registro:', error);
    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    );
  }
}
