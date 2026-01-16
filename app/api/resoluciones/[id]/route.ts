import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET - Obtener una resolución específica
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    const resoluciones: any = await query(
      `SELECT r.*, u.username as usuario_registro
       FROM resoluciones r
       LEFT JOIN usuarios u ON r.usuario_registro_id = u.id
       WHERE r.id = ?`,
      [id]
    );

    if (!Array.isArray(resoluciones) || resoluciones.length === 0) {
      return NextResponse.json(
        { error: 'Resolución no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: resoluciones[0]
    });

  } catch (error: any) {
    console.error('Error obteniendo resolución:', error);
    return NextResponse.json(
      { error: 'Error en el servidor', detalle: error.message },
      { status: 500 }
    );
  }
}

// PUT - Actualizar resolución
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const body = await request.json();
    const { sumilla, fecha_resolucion, tipo, estado, numero_resolucion } = body;

    const usuarioId = 1; // TODO: Obtener del token JWT

    // Construir query dinámica
    const updates: string[] = [];
    const values: any[] = [];

    if (sumilla !== undefined) {
      updates.push('sumilla = ?');
      values.push(sumilla);
    }
    if (fecha_resolucion !== undefined) {
      updates.push('fecha_resolucion = ?');
      values.push(fecha_resolucion);
    }
    if (tipo !== undefined) {
      updates.push('tipo = ?');
      values.push(tipo);
    }
    if (estado !== undefined) {
      updates.push('estado = ?');
      values.push(estado);
    }
    if (numero_resolucion !== undefined) {
      updates.push('numero_resolucion = ?');
      values.push(numero_resolucion);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No hay campos para actualizar' },
        { status: 400 }
      );
    }

    updates.push('modificado_manualmente = TRUE');
    updates.push('usuario_modificacion_id = ?');
    values.push(usuarioId);
    values.push(id);

    await query(
      `UPDATE resoluciones SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    // Registrar en historial
    await query(
      `INSERT INTO historial_resoluciones 
       (resolucion_id, campo_modificado, valor_nuevo, usuario_id, motivo) 
       VALUES (?, 'modificacion_manual', ?, ?, 'Actualización manual')`,
      [id, JSON.stringify(body), usuarioId]
    );

    return NextResponse.json({
      success: true,
      message: 'Resolución actualizada exitosamente'
    });

  } catch (error: any) {
    console.error('Error actualizando resolución:', error);
    return NextResponse.json(
      { error: 'Error en el servidor', detalle: error.message },
      { status: 500 }
    );
  }
}

// DELETE - Eliminar resolución
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    await query('DELETE FROM resoluciones WHERE id = ?', [id]);

    return NextResponse.json({
      success: true,
      message: 'Resolución eliminada exitosamente'
    });

  } catch (error: any) {
    console.error('Error eliminando resolución:', error);
    return NextResponse.json(
      { error: 'Error en el servidor', detalle: error.message },
      { status: 500 }
    );
  }
}
