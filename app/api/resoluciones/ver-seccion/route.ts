import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Ver el contenido completo de una sección específica
 * GET: /api/resoluciones/ver-seccion?resolucionId=1&seccionId=6
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const resolucionId = searchParams.get('resolucionId') || '1';
    const seccionId = searchParams.get('seccionId');

    if (seccionId) {
      // Ver una sección específica
      const seccion: any = await query(
        `SELECT * FROM resolucion_contenido WHERE id = ?`,
        [seccionId]
      );

      if (!Array.isArray(seccion) || seccion.length === 0) {
        return NextResponse.json({ error: 'Sección no encontrada' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        seccion: seccion[0]
      });
    } else {
      // Ver todas las secciones de una resolución
      const secciones: any = await query(
        `SELECT 
          id,
          seccion,
          numero_seccion,
          orden,
          LENGTH(contenido) as caracteres,
          contenido
         FROM resolucion_contenido
         WHERE resolucion_id = ?
         ORDER BY orden`,
        [resolucionId]
      );

      return NextResponse.json({
        success: true,
        total: secciones.length,
        secciones: secciones
      });
    }

  } catch (error: any) {
    console.error('❌ Error:', error);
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
