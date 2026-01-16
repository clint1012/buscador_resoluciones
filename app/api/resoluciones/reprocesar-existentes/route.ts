import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { segmentarTextoResolucion, obtenerResumenSecciones } from '@/lib/segmentador';
import { descargarPDFDesdeBDExterna } from '@/lib/bd-externa';
// @ts-ignore
import pdf from 'pdf-parse/lib/pdf-parse.js';

/**
 * Endpoint para reprocesar resoluciones existentes y segmentar su texto
 * GET: /api/resoluciones/reprocesar-existentes
 */
export async function GET(request: NextRequest) {
  try {
    console.log('🔄 Iniciando reprocesamiento de resoluciones existentes...');

    // 1. Obtener todas las resoluciones que tienen URL PDF pero no tienen contenido segmentado
    const resoluciones: any = await query(
      `SELECT r.id, r.numero_resolucion, r.url_pdf_externo, r.texto_completo_pdf
       FROM resoluciones r
       WHERE r.url_pdf_externo IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM resolucion_contenido rc WHERE rc.resolucion_id = r.id
       )
       ORDER BY r.id`
    );

    if (resoluciones.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No hay resoluciones para reprocesar',
        procesadas: 0
      });
    }

    console.log(`📋 Encontradas ${resoluciones.length} resoluciones para reprocesar`);

    const resultados = [];

    for (const resolucion of resoluciones) {
      try {
        console.log(`\n🔍 Procesando: ${resolucion.numero_resolucion} (ID: ${resolucion.id})`);

        let textoCompleto = resolucion.texto_completo_pdf;

        // Si no tiene texto guardado, descargarlo del PDF
        if (!textoCompleto || textoCompleto.trim().length < 100) {
          console.log(`📥 Descargando PDF desde: ${resolucion.url_pdf_externo}`);
          
          const resultadoDescarga = await descargarPDFDesdeBDExterna(resolucion.url_pdf_externo);
          
          if (!resultadoDescarga.success || !resultadoDescarga.buffer) {
            throw new Error(`Error al descargar PDF: ${resultadoDescarga.error}`);
          }

          const pdfData = await pdf(resultadoDescarga.buffer);
          textoCompleto = pdfData.text;
          
          console.log(`📝 Texto extraído: ${textoCompleto.length} caracteres`);
        } else {
          console.log(`📝 Usando texto existente: ${textoCompleto.length} caracteres`);
        }

        // Segmentar el texto
        const secciones = segmentarTextoResolucion(textoCompleto);
        const resumen = obtenerResumenSecciones(secciones);
        
        console.log(`📑 Segmentado en ${secciones.length} párrafos:`, resumen);

        // Guardar las secciones en la tabla resolucion_contenido
        for (const seccion of secciones) {
          await query(
            `INSERT INTO resolucion_contenido 
            (resolucion_id, seccion, numero_seccion, contenido, orden) 
            VALUES (?, ?, ?, ?, ?)`,
            [
              resolucion.id,
              seccion.seccion,
              seccion.numero_seccion,
              seccion.contenido,
              seccion.orden
            ]
          );
        }

        console.log(`✅ Guardadas ${secciones.length} secciones para ${resolucion.numero_resolucion}`);

        resultados.push({
          id: resolucion.id,
          numero_resolucion: resolucion.numero_resolucion,
          success: true,
          secciones_guardadas: secciones.length,
          resumen
        });

      } catch (error: any) {
        console.error(`❌ Error procesando ${resolucion.numero_resolucion}:`, error.message);
        
        resultados.push({
          id: resolucion.id,
          numero_resolucion: resolucion.numero_resolucion,
          success: false,
          error: error.message
        });
      }
    }

    const exitosos = resultados.filter(r => r.success).length;
    const fallidos = resultados.filter(r => !r.success).length;

    console.log(`\n✅ Reprocesamiento completado: ${exitosos} exitosos, ${fallidos} fallidos`);

    return NextResponse.json({
      success: true,
      message: `Reprocesamiento completado`,
      procesadas: resoluciones.length,
      exitosos,
      fallidos,
      resultados
    });

  } catch (error: any) {
    console.error('❌ Error en reprocesamiento:', error);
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
