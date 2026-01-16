import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Endpoint de diagnóstico para verificar contenido segmentado
 * GET /api/resoluciones/diagnostico?numero=153-2025
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const numero = searchParams.get('numero');

    if (!numero) {
      return NextResponse.json(
        { error: 'Parámetro "numero" requerido' },
        { status: 400 }
      );
    }

    // Buscar la resolución
    const resoluciones: any = await query(
      `SELECT id, numero_resolucion, nombre_archivo, sumilla
       FROM resoluciones 
       WHERE numero_resolucion LIKE ?`,
      [`%${numero}%`]
    );

    if (!resoluciones || resoluciones.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Resolución no encontrada',
        numero_buscado: numero
      });
    }

    const resolucion = resoluciones[0];

    // Obtener el contenido segmentado
    const secciones: any = await query(
      `SELECT id, seccion, numero_seccion, 
              SUBSTRING(contenido, 1, 200) as preview_contenido,
              LENGTH(contenido) as longitud_contenido,
              orden
       FROM resolucion_contenido
       WHERE resolucion_id = ?
       ORDER BY orden`,
      [resolucion.id]
    );

    // Buscar específicamente "plan estrategico" en el contenido
    const busquedaTest: any = await query(
      `SELECT seccion, numero_seccion, orden,
              LOCATE('plan', LOWER(contenido)) as pos_plan,
              LOCATE('estrategico', LOWER(contenido)) as pos_estrategico,
              LOCATE('estratégico', LOWER(contenido)) as pos_estrategico_tilde,
              LOCATE('institucional', LOWER(contenido)) as pos_institucional
       FROM resolucion_contenido
       WHERE resolucion_id = ?
       AND (LOWER(contenido) LIKE '%plan%' OR LOWER(contenido) LIKE '%estrateg%')
       ORDER BY orden`,
      [resolucion.id]
    );

    return NextResponse.json({
      success: true,
      resolucion: {
        id: resolucion.id,
        numero_resolucion: resolucion.numero_resolucion,
        nombre_archivo: resolucion.nombre_archivo,
        sumilla: resolucion.sumilla
      },
      estadisticas: {
        total_secciones: secciones.length,
        secciones_con_plan: busquedaTest.length
      },
      secciones_preview: secciones,
      busqueda_plan_estrategico: busquedaTest
    });

  } catch (error: any) {
    console.error('Error en diagnóstico:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Error en el servidor', 
        detalle: error.message 
      },
      { status: 500 }
    );
  }
}
