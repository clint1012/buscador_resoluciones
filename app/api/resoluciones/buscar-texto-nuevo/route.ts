import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Endpoint de búsqueda de texto en resoluciones segmentadas
 * GET: /api/resoluciones/buscar-texto?palabra=xxx&resolucionId=123
 */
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

    // NO remover tildes - el regex las manejará con el diccionario de caracteres especiales
    const palabraBase = palabraClave.toLowerCase().trim();

    // Detectar si es una frase (múltiples palabras) o una palabra individual
    const esFrase = palabraBase.includes(' ');
    const palabras = palabraBase.split(/\s+/).filter(p => p.length > 0);

    // ==========================================
    // CREAR REGEX (usado en ambos modos de búsqueda)
    // ==========================================
    
    // Diccionario de raíces verbales irregulares en español
    const raicesVerbales: Record<string, string[]> = {
      'aprobar': ['aprob', 'aprueb'],
      'pensar': ['pens', 'piens'],
      'cerrar': ['cerr', 'cierr'],
      'comenzar': ['comenz', 'comienz'],
      'contar': ['cont', 'cuent'],
      'encontrar': ['encontr', 'encuentr'],
      'recordar': ['record', 'recuerd'],
      'jugar': ['jug', 'jueg'],
      'poder': ['pod', 'pued'],
      'querer': ['quer', 'quier'],
      'volver': ['volv', 'vuelv']
    };
    
    const caracteresEspeciales: Record<string, string> = {
      'a': '[aáàäâAÁÀÄÂ]', 'e': '[eéèëêEÉÈËÊ]', 'i': '[iíìïîIÍÌÏÎ]', 
      'o': '[oóòöôOÓÒÖÔ]', 'u': '[uúùüûUÚÙÜÛ]', 'n': '[nñNÑ]'
    };
    
    const crearRegexFlexible = (palabra: string) => {
      // Si la palabra está en el diccionario, buscar por todas sus raíces
      if (raicesVerbales[palabra]) {
        const raices = raicesVerbales[palabra];
        const patterns = raices.map(raiz => {
          return raiz.split('').map(char => 
            caracteresEspeciales[char] || char
          ).join('');
        });
        
        return new RegExp(`\\b(${patterns.join('|')})\\w*\\b`, 'gi');
      }
      
      // Búsqueda normal con caracteres especiales
      let pattern = palabra.split('').map(char => 
        caracteresEspeciales[char] || char
      ).join('');
      
      return new RegExp(`\\b${pattern}\\w*\\b`, 'gi');
    };

    // Crear regex para frases o palabras
    let regex: RegExp;
    if (esFrase) {
      // Crear pattern flexible para cada palabra con límites de palabra
      const patternPalabras = palabras.map(palabra => {
        const pattern = palabra.split('').map(char => {
          const charLower = char.toLowerCase();
          // Si el caracter está en el diccionario, usar el patrón flexible
          if (caracteresEspeciales[charLower]) {
            return caracteresEspeciales[charLower];
          }
          // Para letras comunes sin tilde, permitir mayúsculas/minúsculas
          if (/[a-z]/.test(charLower)) {
            return `[${charLower}${char.toUpperCase()}]`;
          }
          // Para otros caracteres (números, espacios, etc.), mantener igual
          return char;
        }).join('');
        // Agregar límites de palabra (\b) para evitar coincidencias parciales
        return `\\b${pattern}\\b`;
      });
      
      // Permitir espacios, saltos de línea y tabs entre palabras
      regex = new RegExp(patternPalabras.join('\\s+'), 'gi');
    } else {
      regex = crearRegexFlexible(palabraBase);
    }

    if (resolucionId) {
      // ==========================================
      // BÚSQUEDA EN UN DOCUMENTO ESPECÍFICO
      // ==========================================

      // Obtener información de la resolución
      const resolucion: any = await query(
        `SELECT id, numero_resolucion, nombre_archivo, sumilla, fecha_resolucion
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

      // Buscar en las secciones del documento
      const secciones: any = await query(
        `SELECT id, seccion, numero_seccion, contenido, orden
         FROM resolucion_contenido
         WHERE resolucion_id = ?
         ORDER BY orden`,
        [resolucionId]
      );

      if (!Array.isArray(secciones) || secciones.length === 0) {
        return NextResponse.json({
          success: false,
          error: 'Este documento no tiene contenido segmentado',
          mensaje: 'Reprocesa este documento en: /api/resoluciones/reprocesar-existentes',
          resolucion: {
            id: doc.id,
            numero_resolucion: doc.numero_resolucion
          }
        }, { status: 400 });
      }

      // Contar ocurrencias y extraer contextos
      
      let ocurrenciasExactas = 0;
      const palabrasEncontradas = new Set<string>();
      const contextos: Array<{
        texto: string;
        posicion: number;
        palabra: string;
        seccion: string;
        numero_seccion: number | null;
        orden: number;
      }> = [];

      const contextLength = 150;
      const maxContextos = 10;

      // Procesar cada sección
      for (const seccion of secciones) {
        const textoSeccion = seccion.contenido;
        let match;

        while ((match = regex.exec(textoSeccion)) !== null) {
          ocurrenciasExactas++;
          palabrasEncontradas.add(match[0].toLowerCase());

          if (contextos.length < maxContextos) {
            const inicio = Math.max(0, match.index - contextLength);
            const fin = Math.min(textoSeccion.length, match.index + match[0].length + contextLength);
            const contexto = textoSeccion.substring(inicio, fin).trim();

            contextos.push({
              texto: contexto,
              posicion: match.index,
              palabra: match[0],
              seccion: seccion.seccion,
              numero_seccion: seccion.numero_seccion,
              orden: seccion.orden
            });
          }
        }
      }

      // Buscar variaciones (opcional)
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

      let ocurrenciasTotales = ocurrenciasExactas;
      for (const seccion of secciones) {
        variacionesRegex.forEach(regexVar => {
          const matches = seccion.contenido.match(regexVar) || [];
          matches.forEach((match: string) => palabrasEncontradas.add(match.toLowerCase()));
          ocurrenciasTotales += matches.length;
        });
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
          ocurrencias_totales: ocurrenciasTotales,
          variaciones_encontradas: Array.from(palabrasEncontradas),
          contextos: contextos
        },
        estadisticas: {
          total_secciones: secciones.length
        }
      });

    } else {
      // ==========================================
      // BÚSQUEDA EN TODOS LOS DOCUMENTOS
      // ==========================================

      const resultados: any = await query(
        `SELECT DISTINCT
          r.id,
          r.numero_resolucion,
          r.nombre_archivo,
          r.sumilla,
          r.fecha_resolucion,
          r.tipo,
          r.estado,
          r.url_pdf_externo,
          MATCH(rc.contenido) AGAINST(? IN NATURAL LANGUAGE MODE) as relevancia,
          COUNT(rc.id) as secciones_con_ocurrencias
        FROM resoluciones r
        INNER JOIN resolucion_contenido rc ON r.id = rc.resolucion_id
        WHERE MATCH(rc.contenido) AGAINST(? IN NATURAL LANGUAGE MODE)
          OR LOWER(r.sumilla) LIKE ?
          OR LOWER(r.numero_resolucion) LIKE ?
        GROUP BY r.id
        ORDER BY relevancia DESC, r.fecha_resolucion DESC
        LIMIT 50`,
        [
          palabraClave,
          palabraClave,
          `%${palabraBase}%`,
          `%${palabraBase}%`
        ]
      );

      // Para cada resultado, contar las ocurrencias reales usando el mismo regex
      const resultadosConOcurrencias = [];

      for (const doc of resultados) {
        const secciones: any = await query(
          `SELECT contenido FROM resolucion_contenido WHERE resolucion_id = ?`,
          [doc.id]
        );

        let ocurrencias = 0;
        
        // Usar el mismo regex que para búsqueda en documento específico
        for (const seccion of secciones) {
          const textoSeccion = seccion.contenido;
          let match;
          const regexCopia = new RegExp(regex.source, regex.flags); // Clonar regex
          
          while ((match = regexCopia.exec(textoSeccion)) !== null) {
            ocurrencias++;
          }
        }

        if (ocurrencias > 0) {
          resultadosConOcurrencias.push({
            ...doc,
            ocurrencias_encontradas: ocurrencias
          });
        }
      }

      return NextResponse.json({
        success: true,
        resultados: resultadosConOcurrencias,
        total: resultadosConOcurrencias.length,
        palabra_buscada: palabraClave
      });
    }

  } catch (error: any) {
    console.error('❌ Error en búsqueda:', error);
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
