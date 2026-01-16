import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET - Listar resoluciones
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const busqueda = searchParams.get('busqueda') || '';
    const estado = searchParams.get('estado') || '';
    const fechaDesde = searchParams.get('fechaDesde') || '';
    const fechaHasta = searchParams.get('fechaHasta') || '';
    const limite = parseInt(searchParams.get('limite') || '50');
    const pagina = parseInt(searchParams.get('pagina') || '1');
    const offset = (pagina - 1) * limite;

    let sql = `
      SELECT 
        d.id_documento as id,
        d.numero_documento as numero_resolucion,
        d.titulo as nombre_archivo,
        d.resumen as sumilla,
        d.fecha_emision as fecha_resolucion,
        d.tipo_documento as tipo,
        d.estado_documento as estado,
        a.url_externa as url_pdf_externo,
        d.analizado_por_ia,
        u.username as usuario_registro,
        d.fecha_creacion
      FROM documentos d
      LEFT JOIN usuarios u ON d.usuario_registro_id = u.id
      LEFT JOIN archivos a ON d.id_documento = a.id_documento
      WHERE 1=1
    `;
    const params: any[] = [];

    // Filtro de búsqueda
    if (busqueda) {
      sql += ` AND (
        d.numero_documento LIKE ? OR
        d.titulo LIKE ? OR
        d.resumen LIKE ?
      )`;
      const searchTerm = `%${busqueda}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Filtro de estado
    if (estado) {
      sql += ` AND d.estado_documento = ?`;
      params.push(estado);
    }

    // Filtro de fecha desde
    if (fechaDesde) {
      sql += ` AND d.fecha_emision >= ?`;
      params.push(fechaDesde);
    }

    // Filtro de fecha hasta
    if (fechaHasta) {
      sql += ` AND d.fecha_emision <= ?`;
      params.push(fechaHasta);
    }

    sql += ` ORDER BY d.fecha_emision DESC, d.id_documento DESC LIMIT ? OFFSET ?`;
    params.push(limite, offset);

    const resoluciones = await query(sql, params);

    // Contar total
    let countSql = `SELECT COUNT(*) as total FROM documentos d WHERE 1=1`;
    const countParams: any[] = [];

    if (busqueda) {
      countSql += ` AND (
        d.numero_documento LIKE ? OR
        d.titulo LIKE ? OR
        d.resumen LIKE ?
      )`;
      const searchTerm = `%${busqueda}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    if (estado) {
      countSql += ` AND d.estado_documento = ?`;
      countParams.push(estado);
    }

    const countResult: any = await query(countSql, countParams);
    const total = countResult[0]?.total || 0;

    return NextResponse.json({
      success: true,
      data: resoluciones,
      pagination: {
        total,
        pagina,
        limite,
        totalPaginas: Math.ceil(total / limite)
      }
    });

  } catch (error: any) {
    console.error('Error obteniendo resoluciones:', error);
    return NextResponse.json(
      { error: 'Error en el servidor', detalle: error.message },
      { status: 500 }
    );
  }
}

// POST - Crear resolución manualmente
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { numero_resolucion, nombre_archivo, sumilla, fecha_resolucion, tipo, url_pdf_externo } = body;

    if (!numero_resolucion || !nombre_archivo || !sumilla || !fecha_resolucion) {
      return NextResponse.json(
        { error: 'Campos requeridos: numero_resolucion, nombre_archivo, sumilla, fecha_resolucion' },
        { status: 400 }
      );
    }

    const usuarioId = 1; // TODO: Obtener del token JWT

    const result: any = await query(
      `INSERT INTO resoluciones 
      (numero_resolucion, nombre_archivo, sumilla, fecha_resolucion, tipo, url_pdf_externo, analizado_por_ia, usuario_registro_id) 
      VALUES (?, ?, ?, ?, ?, ?, FALSE, ?)`,
      [numero_resolucion, nombre_archivo, sumilla, fecha_resolucion, tipo || 'Administrativa', url_pdf_externo, usuarioId]
    );

    return NextResponse.json({
      success: true,
      message: 'Resolución creada exitosamente',
      id: result.insertId
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error creando resolución:', error);
    return NextResponse.json(
      { error: 'Error en el servidor', detalle: error.message },
      { status: 500 }
    );
  }
}
