import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const palabraClave = searchParams.get('palabra') || '';
    const resolucionId = searchParams.get('resolucionId');

    if (!palabraClave) {
      return NextResponse.json(
        { error: 'La palabra clave es requerida' },
        { status: 400 }
      );
    }

    // Preparar la palabra para búsqueda (agregar comodines para similitudes)
    // Convertir a raíz aproximada para buscar variaciones
    const palabraBase = palabraClave.toLowerCase().trim();
    const palabrasVariaciones = [
      `%${palabraBase}%`,
      `%${palabraBase}o%`,  // aprobar -> aprobado
      `%${palabraBase}a%`,  // aprobar -> aprobada
      `%${palabraBase}os%`, // aprobar -> aprobados
      `%${palabraBase}as%`, // aprobar -> aprobadas
      `%${palabraBase}ión%`, // aprobar -> aprobación
      `%${palabraBase}ando%`, // aprobar -> aprobando
    ];

    if (resolucionId) {
      // Buscar en un documento específico y contar ocurrencias
      const resultado: any = await query(
        `SELECT 
          id,
          numero_resolucion,
          nombre_archivo,
          sumilla,
          fecha_resolucion,
          texto_completo_pdf
        FROM resoluciones 
        WHERE id = ?`,
        [resolucionId]
      );

      if (!Array.isArray(resultado) || resultado.length === 0) {
        return NextResponse.json(
          { error: 'Resolución no encontrada' },
          { status: 404 }
        );
      }

      const doc = resultado[0];
      
      // Verificar si el documento tiene texto extraído
      if (!doc.texto_completo_pdf || doc.texto_completo_pdf.length < 10) {
        return NextResponse.json({
          success: false,
          error: 'Este documento no tiene texto extraído',
          mensaje: 'Por favor, reprocesa este PDF visitando: http://localhost:3000/api/resoluciones/reprocesar',
          resolucion: {
            id: doc.id,
            numero_resolucion: doc.numero_resolucion,
            nombre_archivo: doc.nombre_archivo
          }
        }, { status: 400 });
      }
      
      // Contar manualmente las ocurrencias con expresiones regulares
      const textoCompleto = doc.texto_completo_pdf;
      const regex = new RegExp(palabraBase, 'gi');
      const ocurrenciasExactas = (textoCompleto.match(regex) || []).length;

      // Buscar variaciones comunes
      const variacionesRegex = [
        new RegExp(`${palabraBase}o\\b`, 'gi'),
        new RegExp(`${palabraBase}a\\b`, 'gi'),
        new RegExp(`${palabraBase}os\\b`, 'gi'),
        new RegExp(`${palabraBase}as\\b`, 'gi'),
        new RegExp(`${palabraBase}ión\\b`, 'gi'),
        new RegExp(`${palabraBase}ando\\b`, 'gi'),
        new RegExp(`${palabraBase}ido\\b`, 'gi'),
        new RegExp(`${palabraBase}ida\\b`, 'gi'),
      ];

      let ocurrenciasSimilares = ocurrenciasExactas;
      const palabrasEncontradas = new Set<string>();
      
      variacionesRegex.forEach(regex => {
        const matches = textoCompleto.match(regex) || [];
        matches.forEach((match: string) => palabrasEncontradas.add(match.toLowerCase()));
        ocurrenciasSimilares += matches.length;
      });

      // Extraer contextos (primeras 10 ocurrencias con 150 caracteres antes y después)
      const contextos: Array<{texto: string, posicion: number, palabra: string}> = [];
      const regexGlobal = new RegExp(`\\b${palabraBase}\\w*\\b`, 'gi');
      let match;
      let contador = 0;
      const maxContextos = 10;
      const contextLength = 150;

      while ((match = regexGlobal.exec(textoCompleto)) !== null && contador < maxContextos) {
        const inicio = Math.max(0, match.index - contextLength);
        const fin = Math.min(textoCompleto.length, match.index + match[0].length + contextLength);
        const contexto = textoCompleto.substring(inicio, fin).trim();
        
        contextos.push({
          texto: contexto,
          posicion: match.index,
          palabra: match[0]
        });
        contador++;
      }

      return NextResponse.json({
        success: true,
        resolucion: {
          id: doc.id,
          numero_resolucion: doc.numero_resolucion,
          nombre_archivo: doc.nombre_archivo,
          sumilla: doc.sumilla,
          fecha_resolucion: doc.fecha_resolucion
        },
        busqueda: {
          palabra_buscada: palabraClave,
          ocurrencias_exactas: ocurrenciasExactas,
          ocurrencias_totales: ocurrenciasSimilares,
          variaciones_encontradas: Array.from(palabrasEncontradas),
          contextos: contextos
        }
      });

    } else {
      // Buscar en todos los documentos usando FULLTEXT
      const resultados: any = await query(
        `SELECT 
          id,
          numero_resolucion,
          nombre_archivo,
          sumilla,
          fecha_resolucion,
          tipo,
          estado,
          url_pdf_externo,
          MATCH(texto_completo_pdf) AGAINST(? IN NATURAL LANGUAGE MODE) as relevancia,
          LENGTH(texto_completo_pdf) - LENGTH(REPLACE(LOWER(texto_completo_pdf), LOWER(?), '')) / LENGTH(?) as ocurrencias_aproximadas
        FROM resoluciones 
        WHERE MATCH(texto_completo_pdf) AGAINST(? IN NATURAL LANGUAGE MODE)
          OR LOWER(sumilla) LIKE ?
          OR LOWER(numero_resolucion) LIKE ?
        ORDER BY relevancia DESC, ocurrencias_aproximadas DESC
        LIMIT 50`,
        [palabraClave, palabraClave, palabraClave, palabraClave, `%${palabraBase}%`, `%${palabraBase}%`]
      );

      return NextResponse.json({
        success: true,
        total: Array.isArray(resultados) ? resultados.length : 0,
        palabra_buscada: palabraClave,
        resultados: resultados || []
      });
    }

  } catch (error: any) {
    console.error('Error en búsqueda avanzada:', error);
    return NextResponse.json(
      { error: 'Error al realizar la búsqueda', detalle: error.message },
      { status: 500 }
    );
  }
}
