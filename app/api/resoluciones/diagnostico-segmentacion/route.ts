import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Endpoint de diagnóstico para ver el contenido segmentado
 * GET: /api/resoluciones/diagnostico-segmentacion?resolucionId=1
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const resolucionId = searchParams.get('resolucionId') || '1';

    // Obtener información de la resolución
    const resolucion: any = await query(
      `SELECT id, numero_resolucion, nombre_archivo, 
       LENGTH(texto_completo_pdf) as texto_length
       FROM resoluciones WHERE id = ?`,
      [resolucionId]
    );

    if (!Array.isArray(resolucion) || resolucion.length === 0) {
      return NextResponse.json(
        { error: 'Resolución no encontrada' },
        { status: 404 }
      );
    }

    const doc = resolucion[0];

    // Obtener las secciones segmentadas
    const secciones: any = await query(
      `SELECT id, seccion, numero_seccion, orden, 
       LENGTH(contenido) as contenido_length,
       SUBSTRING(contenido, 1, 200) as preview
       FROM resolucion_contenido
       WHERE resolucion_id = ?
       ORDER BY orden`,
      [resolucionId]
    );

    // Estadísticas por tipo de sección
    const estadisticas: any = await query(
      `SELECT 
        seccion, 
        COUNT(*) as cantidad,
        AVG(LENGTH(contenido)) as promedio_caracteres,
        SUM(LENGTH(contenido)) as total_caracteres
       FROM resolucion_contenido
       WHERE resolucion_id = ?
       GROUP BY seccion`,
      [resolucionId]
    );

    // Buscar algunas palabras comunes
    const palabrasTest = ['tribunal', 'constitucional', 'resolucion', 'aprobar', 'articulo'];
    const resultadosPalabras: any = {};

    for (const palabra of palabrasTest) {
      const contenidoCompleto = secciones.map((s: any) => s.preview).join(' ');
      const regex = new RegExp(`\\b${palabra}\\w*\\b`, 'gi');
      const matches = contenidoCompleto.match(regex) || [];
      resultadosPalabras[palabra] = {
        ocurrencias: matches.length,
        ejemplos: matches.slice(0, 3)
      };
    }

    return NextResponse.json({
      success: true,
      resolucion: {
        id: doc.id,
        numero_resolucion: doc.numero_resolucion,
        nombre_archivo: doc.nombre_archivo,
        texto_completo_length: doc.texto_length
      },
      segmentacion: {
        total_secciones: secciones.length,
        secciones: secciones,
        estadisticas_por_tipo: estadisticas
      },
      pruebas_palabras: resultadosPalabras,
      nota: 'Los previews solo muestran los primeros 200 caracteres de cada sección'
    });

  } catch (error: any) {
    console.error('❌ Error en diagnóstico:', error);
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
