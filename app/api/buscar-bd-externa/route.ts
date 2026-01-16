import { NextRequest, NextResponse } from 'next/server';
import { queryBDExterna } from '@/lib/bd-externa';

/**
 * Endpoint para buscar resoluciones en la BD externa
 * GET: /api/buscar-bd-externa?numero=154
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const numero = searchParams.get('numero') || '';

    if (!numero) {
      return NextResponse.json(
        { error: 'Parámetro "numero" es requerido' },
        { status: 400 }
      );
    }

    // Buscar con diferentes variaciones
    const resultados: any = await queryBDExterna(
      `SELECT nid, cnum_resolucion, cnom_resolucion, fecha, ctxt_linkExterno
       FROM res_Resoluciones 
       WHERE cnum_resolucion LIKE ?
       ORDER BY fecha DESC
       LIMIT 10`,
      [`%${numero}%`]
    );

    return NextResponse.json({
      success: true,
      busqueda: numero,
      total_encontrados: resultados.length,
      resultados: resultados
    });

  } catch (error: any) {
    console.error('❌ Error buscando:', error);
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
