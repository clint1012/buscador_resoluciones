/**
 * Segmenta el texto de una resolución en secciones estructuradas
 */

interface Seccion {
  seccion: 'encabezado' | 'antecedentes' | 'considerando' | 'resolutivo' | 'firma' | 'otro';
  numero_seccion: number | null;
  contenido: string;
  orden: number;
}

export function segmentarTextoResolucion(textoCompleto: string): Seccion[] {
  const secciones: Seccion[] = [];
  let orden = 1;

  // Dividir por párrafos (doble salto de línea o más)
  const parrafos = textoCompleto
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(p => p.length > 20); // Ignorar párrafos muy cortos

  for (const parrafo of parrafos) {
    const parrafoLower = parrafo.toLowerCase();
    let seccion: Seccion['seccion'] = 'otro';
    let numeroSeccion: number | null = null;

    // Detectar encabezado (primeros párrafos con tribunal, exp, etc)
    if (orden <= 3 && (
      parrafoLower.includes('tribunal constitucional') ||
      parrafoLower.includes('expediente') ||
      parrafoLower.includes('resolución') ||
      /\d{3,4}-\d{4}/i.test(parrafo)
    )) {
      seccion = 'encabezado';
    }
    
    // Detectar antecedentes
    else if (
      parrafoLower.includes('antecedente') ||
      parrafoLower.includes('vistos') ||
      parrafoLower.includes('el recurso') ||
      parrafoLower.includes('la demanda')
    ) {
      seccion = 'antecedentes';
    }
    
    // Detectar considerandos
    else if (
      parrafoLower.match(/considerando[:\s]*/i) ||
      parrafoLower.match(/^\d+\.\s*que/i) ||
      parrafoLower.match(/fundamento[:\s]*/i)
    ) {
      seccion = 'considerando';
      
      // Extraer número de considerando
      const matchNum = parrafo.match(/^(\d+)\./);
      if (matchNum) {
        numeroSeccion = parseInt(matchNum[1]);
      }
    }
    
    // Detectar resolutivos
    else if (
      parrafoLower.includes('se resuelve') ||
      parrafoLower.includes('resuelve:') ||
      parrafoLower.match(/^(declarar|aprobar|autorizar|disponer)/i) ||
      parrafoLower.includes('artículo')
    ) {
      seccion = 'resolutivo';
      
      // Extraer número de artículo si existe
      const matchArt = parrafo.match(/artículo\s+(\d+)/i);
      if (matchArt) {
        numeroSeccion = parseInt(matchArt[1]);
      }
    }
    
    // Detectar firma
    else if (
      parrafoLower.includes('regístrese') ||
      parrafoLower.includes('comuníquese') ||
      parrafoLower.includes('publíquese') ||
      parrafoLower.match(/firmado|suscrito/i) ||
      (parrafo.length < 100 && /[A-Z\s\.]{10,}/.test(parrafo)) // Nombres en mayúsculas
    ) {
      seccion = 'firma';
    }

    secciones.push({
      seccion,
      numero_seccion: numeroSeccion,
      contenido: parrafo,
      orden: orden++
    });
  }

  return secciones;
}

/**
 * Obtiene un resumen de las secciones encontradas
 */
export function obtenerResumenSecciones(secciones: Seccion[]) {
  const resumen = {
    total_parrafos: secciones.length,
    encabezados: secciones.filter(s => s.seccion === 'encabezado').length,
    antecedentes: secciones.filter(s => s.seccion === 'antecedentes').length,
    considerandos: secciones.filter(s => s.seccion === 'considerando').length,
    resolutivos: secciones.filter(s => s.seccion === 'resolutivo').length,
    firmas: secciones.filter(s => s.seccion === 'firma').length,
    otros: secciones.filter(s => s.seccion === 'otro').length,
  };

  return resumen;
}
