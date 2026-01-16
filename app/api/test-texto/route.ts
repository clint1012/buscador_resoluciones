import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const resolucionId = searchParams.get('resolucion_id') || '2';
    
    // Buscar secciones que contengan "plan" e "institucional"
    const secciones = await query(`
      SELECT id, seccion, orden, 
             SUBSTRING(contenido, 1, 500) as preview,
             LENGTH(contenido) as longitud
      FROM resolucion_contenido 
      WHERE resolucion_id = ?
      AND LOWER(contenido) LIKE '%plan%'
      AND LOWER(contenido) LIKE '%estrat%'
      AND LOWER(contenido) LIKE '%institucional%'
      ORDER BY orden
      LIMIT 5
    `, [resolucionId]) as any[];
    
    // Tomar la primera sección y buscar el texto exacto
    if (secciones.length > 0) {
      const primeraSeccion = secciones[0];
      const contenidoCompleto = await query(`
        SELECT contenido FROM resolucion_contenido WHERE id = ?
      `, [primeraSeccion.id]) as any[];
      
      const contenido = contenidoCompleto[0].contenido;
      
      // Buscar el índice donde aparece "plan"
      const indexPlan = contenido.toLowerCase().indexOf('plan');
      const indexEstrategico = contenido.toLowerCase().indexOf('estratégico', indexPlan);
      const indexInstitucional = contenido.toLowerCase().indexOf('institucional', indexEstrategico);
      
      // Extraer fragmento alrededor de "Plan Estratégico Institucional"
      const fragmento = contenido.substring(
        Math.max(0, indexPlan - 50),
        Math.min(contenido.length, indexInstitucional + 100)
      );
      
      return NextResponse.json({
        success: true,
        seccionesEncontradas: secciones.length,
        primeraSeccion: {
          id: primeraSeccion.id,
          seccion: primeraSeccion.seccion,
          orden: primeraSeccion.orden,
          longitud: primeraSeccion.longitud
        },
        indices: {
          plan: indexPlan,
          estrategico: indexEstrategico,
          institucional: indexInstitucional,
          distanciaPlanEstrategico: indexEstrategico - indexPlan,
          distanciaEstrategicoInstitucional: indexInstitucional - indexEstrategico
        },
        fragmentoConTexto: fragmento,
        caracteresEntrepalabras: {
          entrePlanYEstrategico: contenido.substring(indexPlan + 4, indexEstrategico),
          entreEstrategicoEInstitucional: contenido.substring(indexEstrategico + 11, indexInstitucional)
        }
      });
    }
    
    return NextResponse.json({
      success: false,
      message: 'No se encontraron secciones con las tres palabras'
    });
    
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}
