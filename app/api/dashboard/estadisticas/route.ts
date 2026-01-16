import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    // Total de documentos
    const totalResult: any = await query(
      'SELECT COUNT(*) as total FROM documentos'
    );
    const totalResoluciones = totalResult[0].total;

    // Documentos este mes
    const esteMesResult: any = await query(
      `SELECT COUNT(*) as total FROM documentos 
       WHERE MONTH(fecha_emision) = MONTH(CURRENT_DATE()) 
       AND YEAR(fecha_emision) = YEAR(CURRENT_DATE())`
    );
    const resolucionesEsteMes = esteMesResult[0].total;

    // Documentos hoy
    const hoyResult: any = await query(
      `SELECT COUNT(*) as total FROM documentos 
       WHERE DATE(fecha_emision) = CURRENT_DATE()`
    );
    const resolucionesHoy = hoyResult[0].total;

    // Usuarios activos
    const usuariosResult: any = await query(
      `SELECT COUNT(*) as total FROM usuarios WHERE activo = 1`
    );
    const usuariosActivos = usuariosResult[0].total;

    // Documentos analizados por IA
    const analizadasResult: any = await query(
      `SELECT COUNT(*) as total FROM documentos WHERE analizado_por_ia = 1`
    );
    const resolucionesAnalizadas = analizadasResult[0].total;

    // Documentos con contenido completo
    const conTextoResult: any = await query(
      `SELECT COUNT(*) as total FROM documentos 
       WHERE resumen IS NOT NULL AND LENGTH(resumen) > 50`
    );
    const resolucionesConTexto = conTextoResult[0].total;

    // Promedio mensual (últimos 6 meses)
    const promedioResult: any = await query(
      `SELECT AVG(mensual) as promedio FROM (
        SELECT COUNT(*) as mensual 
        FROM documentos 
        WHERE fecha_emision >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
        GROUP BY YEAR(fecha_emision), MONTH(fecha_emision)
      ) as meses`
    );
    const promedioMensual = Math.round(promedioResult[0].promedio || 0);

    // Por tipo de documento
    const porTipoResult: any = await query(
      `SELECT 
        tipo_documento,
        COUNT(*) as cantidad
       FROM documentos 
       WHERE tipo_documento IS NOT NULL
       GROUP BY tipo_documento`
    );

    const porTipo = {
      resoluciones_administrativas: 0,
      acuerdos_sala_plena: 0,
      otros: 0
    };

    porTipoResult.forEach((item: any) => {
      const tipo = item.tipo_documento?.toLowerCase() || '';
      if (tipo.includes('resolucion') || tipo.includes('administrativa')) {
        porTipo.resoluciones_administrativas += item.cantidad;
      } else if (tipo.includes('acuerdo') || tipo.includes('sala plena')) {
        porTipo.acuerdos_sala_plena += item.cantidad;
      } else {
        porTipo.otros += item.cantidad;
      }
    });

    return NextResponse.json({
      success: true,
      estadisticas: {
        totalResoluciones,
        resolucionesEsteMes,
        resolucionesHoy,
        usuariosActivos,
        resolucionesAnalizadas,
        resolucionesConTexto,
        promedioMensual,
        ultimaActualizacion: new Date().toISOString(),
        porTipo
      }
    });

  } catch (error: any) {
    console.error('Error obteniendo estadísticas:', error);
    return NextResponse.json(
      { 
        error: 'Error al obtener estadísticas',
        detalle: error.message 
      },
      { status: 500 }
    );
  }
}
