import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
// @ts-ignore
import pdf from 'pdf-parse/lib/pdf-parse.js';
import axios from 'axios';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resolucionId } = body;

    // Obtener la resolución
    const resoluciones: any = await query(
      'SELECT id, numero_resolucion, nombre_archivo, url_pdf_externo FROM resoluciones WHERE id = ?',
      [resolucionId]
    );

    if (!Array.isArray(resoluciones) || resoluciones.length === 0) {
      return NextResponse.json(
        { error: 'Resolución no encontrada' },
        { status: 404 }
      );
    }

    const resolucion = resoluciones[0];

    if (!resolucion.url_pdf_externo) {
      return NextResponse.json(
        { error: 'Esta resolución no tiene URL de PDF' },
        { status: 400 }
      );
    }

    console.log(`📥 Descargando PDF: ${resolucion.url_pdf_externo}`);

    // Descargar el PDF
    const response = await axios.get(resolucion.url_pdf_externo, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const buffer = Buffer.from(response.data);
    
    console.log(`📄 PDF descargado: ${buffer.length} bytes`);

    // Extraer texto del PDF
    const pdfData = await pdf(buffer);
    const textoExtraido = pdfData.text;

    console.log(`📝 Texto extraído: ${textoExtraido.length} caracteres`);

    // Actualizar en la base de datos
    await query(
      'UPDATE resoluciones SET texto_completo_pdf = ? WHERE id = ?',
      [textoExtraido, resolucionId]
    );

    return NextResponse.json({
      success: true,
      message: 'Texto extraído y guardado exitosamente',
      resolucion: {
        id: resolucion.id,
        numero_resolucion: resolucion.numero_resolucion,
        caracteres_extraidos: textoExtraido.length,
        muestra: textoExtraido.substring(0, 500)
      }
    });

  } catch (error: any) {
    console.error('Error reprocesando PDF:', error);
    return NextResponse.json(
      { 
        error: 'Error al reprocesar PDF', 
        detalle: error.message,
        stack: error.response?.data || error.toString()
      },
      { status: 500 }
    );
  }
}

// GET - Reprocesar todas las resoluciones sin texto
export async function GET(request: NextRequest) {
  try {
    // Obtener todas las resoluciones sin texto
    const resoluciones: any = await query(
      `SELECT id, numero_resolucion, nombre_archivo, url_pdf_externo 
       FROM resoluciones 
       WHERE (texto_completo_pdf IS NULL OR LENGTH(texto_completo_pdf) < 100)
       AND url_pdf_externo IS NOT NULL`
    );

    if (!Array.isArray(resoluciones) || resoluciones.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No hay resoluciones para reprocesar'
      });
    }

    const resultados = [];

    for (const res of resoluciones) {
      try {
        console.log(`Procesando: ${res.numero_resolucion}`);
        
        const response = await axios.get(res.url_pdf_externo, {
          responseType: 'arraybuffer',
          timeout: 30000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });

        const buffer = Buffer.from(response.data);
        const pdfData = await pdf(buffer);
        const textoExtraido = pdfData.text;

        await query(
          'UPDATE resoluciones SET texto_completo_pdf = ? WHERE id = ?',
          [textoExtraido, res.id]
        );

        resultados.push({
          id: res.id,
          numero: res.numero_resolucion,
          success: true,
          caracteres: textoExtraido.length
        });

      } catch (error: any) {
        resultados.push({
          id: res.id,
          numero: res.numero_resolucion,
          success: false,
          error: error.message
        });
      }
    }

    return NextResponse.json({
      success: true,
      total_procesadas: resultados.length,
      exitosas: resultados.filter(r => r.success).length,
      fallidas: resultados.filter(r => !r.success).length,
      resultados
    });

  } catch (error: any) {
    console.error('Error reprocesando:', error);
    return NextResponse.json(
      { error: 'Error al reprocesar', detalle: error.message },
      { status: 500 }
    );
  }
}
