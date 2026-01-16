import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Endpoint para buscar una palabra específica en el contenido real
 * GET: /api/resoluciones/buscar-directo?palabra=aprobar&resolucionId=1
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const palabra = searchParams.get('palabra') || '';
    const resolucionId = searchParams.get('resolucionId') || '1';

    if (!palabra) {
      return NextResponse.json(
        { error: 'La palabra es requerida' },
        { status: 400 }
      );
    }

    // Crear función para regex flexible con raíces verbales comunes
    const crearRegexFlexible = (palabraBuscar: string) => {
      const palabraSinTildes = palabraBuscar
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      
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
        'a': '[aáàäâ]', 'e': '[eéèëê]', 'i': '[iíìïî]', 
        'o': '[oóòöô]', 'u': '[uúùüû]', 'n': '[nñ]'
      };
      
      // Si la palabra está en el diccionario, buscar por todas sus raíces
      if (raicesVerbales[palabraSinTildes]) {
        const raices = raicesVerbales[palabraSinTildes];
        const patterns = raices.map(raiz => {
          let pattern = raiz.split('').map(char => 
            caracteresEspeciales[char] || char
          ).join('');
          return pattern;
        });
        
        return new RegExp(`\\b(${patterns.join('|')})\\w*\\b`, 'gi');
      }
      
      // Búsqueda normal con caracteres especiales
      let pattern = palabraSinTildes.split('').map(char => 
        caracteresEspeciales[char] || char
      ).join('');
      
      return new RegExp(`\\b${pattern}\\w*\\b`, 'gi');
    };

    // Buscar todas las secciones (ya que necesitamos regex flexible)
    const resultados: any = await query(
      `SELECT 
        id,
        seccion,
        numero_seccion,
        orden,
        contenido,
        LENGTH(contenido) as length
       FROM resolucion_contenido
       WHERE resolucion_id = ?
       ORDER BY orden`,
      [resolucionId]
    );

    // Filtrar y extraer contextos manualmente con regex flexible
    const contextos = [];
    let totalOcurrencias = 0;
    const seccionesConPalabra = [];

    for (const seccion of resultados) {
      const contenido = seccion.contenido;
      const regex = crearRegexFlexible(palabra);
      let match;
      let ocurrenciasEnSeccion = 0;
      
      while ((match = regex.exec(contenido)) !== null) {
        totalOcurrencias++;
        ocurrenciasEnSeccion++;
        
        if (contextos.length < 10) {
          const inicio = Math.max(0, match.index - 150);
          const fin = Math.min(contenido.length, match.index + match[0].length + 150);
          const contexto = contenido.substring(inicio, fin).trim();
          
          contextos.push({
            texto: contexto,
            palabra: match[0],
            posicion: match.index,
            seccion: seccion.seccion,
            numero_seccion: seccion.numero_seccion,
            orden: seccion.orden,
            seccion_id: seccion.id
          });
        }
      }

      if (ocurrenciasEnSeccion > 0) {
        seccionesConPalabra.push({
          id: seccion.id,
          seccion: seccion.seccion,
          orden: seccion.orden,
          length: seccion.length,
          ocurrencias: ocurrenciasEnSeccion,
          preview: contenido.substring(0, 100) + '...'
        });
      }
    }

    return NextResponse.json({
      success: true,
      palabra_buscada: palabra,
      resolucion_id: parseInt(resolucionId),
      total_ocurrencias: totalOcurrencias,
      secciones_con_palabra: seccionesConPalabra.length,
      contextos: contextos,
      nota: 'Búsqueda inteligente: detecta verbos irregulares (aprobar → aprueba/apruébese/aprobó, pensar → piensa/pensó)',
      debug: {
        sql_resultados: seccionesConPalabra
      }
    });

  } catch (error: any) {
    console.error('❌ Error en búsqueda directa:', error);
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
