import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import bcrypt from 'bcryptjs';

// Función para verificar si el usuario es admin
function verificarAdmin(request: NextRequest) {
  const rol = request.cookies.get('rol')?.value;
  return rol === 'admin';
}

// PUT - Actualizar usuario
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const body = await request.json();
    const { email, nombre_completo, rol, activo, password } = body;

    // Si intenta cambiar rol o activo, debe ser admin
    if ((rol || activo !== undefined) && !verificarAdmin(request)) {
      return NextResponse.json(
        { error: 'Acceso denegado. Solo administradores pueden cambiar roles o estado.' },
        { status: 403 }
      );
    }

    // Si se proporciona nueva contraseña, hashearla
    let updates = [];
    let values = [];

    if (email) {
      updates.push('email = ?');
      values.push(email);
    }
    if (nombre_completo) {
      updates.push('nombre_completo = ?');
      values.push(nombre_completo);
    }
    if (rol) {
      updates.push('rol = ?');
      values.push(rol);
    }
    if (activo !== undefined) {
      updates.push('activo = ?');
      values.push(activo);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password = ?');
      values.push(hashedPassword);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No hay campos para actualizar' },
        { status: 400 }
      );
    }

    values.push(id);

    await query(
      `UPDATE usuarios SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return NextResponse.json({
      success: true,
      message: 'Usuario actualizado exitosamente'
    });

  } catch (error: any) {
    console.error('Error al actualizar usuario:', error);
    return NextResponse.json(
      { error: 'Error al actualizar usuario', detalle: error.message },
      { status: 500 }
    );
  }
}

// DELETE - Eliminar usuario
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verificar que sea admin
    if (!verificarAdmin(request)) {
      return NextResponse.json(
        { error: 'Acceso denegado. Solo administradores pueden eliminar usuarios.' },
        { status: 403 }
      );
    }

    const id = params.id;

    // No permitir eliminar al admin principal
    if (id === '1') {
      return NextResponse.json(
        { error: 'No se puede eliminar el usuario administrador principal' },
        { status: 403 }
      );
    }

    await query('DELETE FROM usuarios WHERE id = ?', [id]);

    return NextResponse.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });

  } catch (error: any) {
    console.error('Error al eliminar usuario:', error);
    return NextResponse.json(
      { error: 'Error al eliminar usuario', detalle: error.message },
      { status: 500 }
    );
  }
}
