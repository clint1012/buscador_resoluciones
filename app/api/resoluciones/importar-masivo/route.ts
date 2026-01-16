import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { buscarPDFEnBDExterna } from '@/lib/bd-externa';
import { segmentarTextoResolucion } from '@/lib/segmentador';
import pdfParse from 'pdf-parse';

export async function POST(request: Request) {
  try {
    const { limite = 50, offset = 0 } = await request.json();

    console.log(`📦 Iniciando importación masiva desde BD externa (límite: ${limite}, offset: ${offset})`);

    // Obtener todos los documentos de la BD externa
    const documentosExternos = await buscarPDFEnBDExterna('', limite, offset);

    if (!documentosExternos.success || !documentosExternos.documentos) {
      return NextResponse.json({
        success: false,
        error: 'No se pudieron obtener documentos de la BD externa',
        detalle: documentosExternos.error
      }, { status: 500 });
    }

    const resultados = {
      total: documentosExternos.documentos.length,
      exitosos: 0,
      fallidos: 0,
      yaExistentes: 0,
      detalles: [] as any[]
    };

    for (const doc of documentosExternos.documentos) {
      try {
        const numeroResolucion = doc.numero || '';
        
        // Verificar si ya existe
        const existente: any = await query(
          `SELECT id, numero_resolucion FROM resoluciones WHERE numero_resolucion = ?`,
          [numeroResolucion]
        );

        if (existente.length > 0) {
          resultados.yaExistentes++;
          resultados.detalles.push({
            numero: numeroResolucion,
            estado: 'ya_existe',
            mensaje: 'Documento ya registrado'
          });
          continue;
        }

        // Detectar tipo
        let tipoResolucion = 'Otro';
        if (numeroResolucion.match(/\bRA\b/i)) tipoResolucion = 'Administrativa';
        else if (numeroResolucion.match(/\bRSG\b/i)) tipoResolucion = 'Secretaría General';
        else if (numeroResolucion.match(/\bRG\b/i)) tipoResolucion = 'General';
        else if (numeroResolucion.match(/\bASP\b/i)) tipoResolucion = 'Aspecto';
        else if (numeroResolucion.match(/\bDIRECTIVA\b/i)) tipoResolucion = 'Directiva';

        // Extraer fecha del texto del PDF si está disponible
        let fechaResolucion = null;
        if (doc.urlPDF) {
          try {
            const pdfResponse = await fetch(doc.urlPDF);
            const buffer = await pdfResponse.arrayBuffer();
            const pdfData = await pdfParse(Buffer.from(buffer));
            const textoExtraido = pdfData.text;

            // Buscar fecha en formato: "Lima, 17 de diciembre de 2025"
            const meses: Record<string, string> = {
              'enero': '01', 'febrero': '02', 'marzo': '03', 'abril': '04',
              'mayo': '05', 'junio': '06', 'julio': '07', 'agosto': '08',
              'septiembre': '09', 'octubre': '10', 'noviembre': '11', 'diciembre': '12'
            };

            const matchFecha = textoExtraido.match(/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+de\s+(\d{4})/i);
            if (matchFecha) {
              const dia = matchFecha[1].padStart(2, '0');
              const mes = meses[matchFecha[2].toLowerCase()];
              const anio = matchFecha[3];
              fechaResolucion = `${anio}-${mes}-${dia}`;
            }

            // Insertar en la BD local
            const result: any = await query(
              `INSERT INTO resoluciones (
                numero_resolucion, 
                nombre_archivo, 
                sumilla, 
                tipo, 
                fecha_resolucion,
                url_pdf_externo,
                estado,
                usuario_registro_id
              ) VALUES (?, ?, ?, ?, ?, ?, 'activo', 1)`,
              [
                numeroResolucion,
                `${numeroResolucion}.pdf`,
                doc.sumilla || 'Sin sumilla',
                tipoResolucion,
                fechaResolucion,
                doc.urlPDF
              ]
            );

            const resolucionId = result.insertId;

            // Segmentar y guardar contenido
            const secciones = segmentarTextoResolucion(textoExtraido);
            
            for (let i = 0; i < secciones.length; i++) {
              const sec = secciones[i];
              await query(
                `INSERT INTO resolucion_contenido (
                  resolucion_id, 
                  seccion, 
                  numero_seccion, 
                  contenido, 
                  orden
                ) VALUES (?, ?, ?, ?, ?)`,
                [
                  resolucionId,
                  sec.seccion,
                  sec.numero_seccion || null,
                  sec.contenido,
                  sec.orden
                ]
              );
            }

            resultados.exitosos++;
            resultados.detalles.push({
              numero: numeroResolucion,
              estado: 'exitoso',
              mensaje: `Importado con ${secciones.length} secciones`,
              fecha: fechaResolucion
            });

          } catch (pdfError: any) {
            resultados.fallidos++;
            resultados.detalles.push({
              numero: numeroResolucion,
              estado: 'error_pdf',
              mensaje: `Error al procesar PDF: ${pdfError.message}`
            });
          }
        } else {
          resultados.fallidos++;
          resultados.detalles.push({
            numero: numeroResolucion,
            estado: 'sin_url',
            mensaje: 'No tiene URL de PDF'
          });
        }

      } catch (error: any) {
        resultados.fallidos++;
        resultados.detalles.push({
          numero: doc.numero,
          estado: 'error',
          mensaje: error.message
        });
      }
    }

    console.log(`✅ Importación completada: ${resultados.exitosos} exitosos, ${resultados.fallidos} fallidos, ${resultados.yaExistentes} ya existentes`);

    return NextResponse.json({
      success: true,
      resultados
    });

  } catch (error: any) {
    console.error('❌ Error en importación masiva:', error);
    return NextResponse.json({
      success: false,
      error: 'Error en la importación masiva',
      detalle: error.message
    }, { status: 500 });
  }
}
