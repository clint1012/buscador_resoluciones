import { GoogleGenerativeAI } from '@google/generative-ai';

// Inicializar Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * Analiza el texto de un PDF y extrae la sumilla y fecha
 * @param pdfText - Texto extraído del PDF
 * @param nombreResolucion - Nombre del archivo de la resolución
 * @returns Objeto con sumilla y fecha extraídas
 */
export async function analizarResolucionConGemini(
  pdfText: string, 
  nombreResolucion: string
) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `
Eres un asistente especializado en análisis de resoluciones del Tribunal Constitucional peruano.

Analiza el siguiente texto y extrae:

1. **SUMILLA**: Un resumen COMPLETO y ESPECÍFICO de TODAS las acciones principales del documento. 
   REGLAS IMPORTANTES:
   - Si hay MÚLTIPLES acciones (dejar sin efecto, delegar, aprobar, etc.), INCLUYE TODAS en orden
   - Separa acciones múltiples con punto y coma (;)
   - Cada acción debe empezar con verbo en infinitivo
   - Incluye los detalles clave: QUÉ se hace, A QUIÉN afecta, PARA QUÉ propósito
   
   Ejemplos de BUENAS sumillas:
   - "Dejar sin efecto la Resolución XYZ; Delegar funciones de aprobación al Gerente de Administración"
   - "Aprobar el Plan Operativo 2025; Autorizar presupuesto de S/ 500,000; Designar comisión de seguimiento"
   - "Ratificar contrato de servicios con ABC SAC por S/ 200,000; Disponer publicación en portal institucional"
   
   Ejemplos de MALAS sumillas (muy generales):
   - "Aprobar documentos" ❌
   - "Delegar funciones" ❌
   - "Autorizar gasto" ❌

2. **FECHA**: La fecha de la resolución en formato DD/MM/YYYY

3. **NÚMERO**: El número oficial de la resolución (si está disponible)

4. **TIPO**: Determina el tipo de documento según estas reglas:
   - Si contiene "RA" o "RESOLUCIÓN ADMINISTRATIVA" → "Administrativa"
   - Si contiene "RSG" o "RESOLUCIÓN DE SECRETARÍA GENERAL" → "Secretaría General"
   - Si contiene "RG" o "RESOLUCIÓN DE GERENCIA" → "Gerencia"
   - Si contiene "ACUERDO DE SALA PLENA" o "ASP" → "Acuerdo Sala Plena"
   - Si contiene "DIRECTIVA" → "Directiva"
   - Si no coincide con ninguno → "Otro"

TEXTO DE LA RESOLUCIÓN:
---
Nombre del archivo: ${nombreResolucion}

${pdfText.substring(0, 5000)}

---

Responde ÚNICAMENTE en formato JSON con esta estructura:
{
  "sumilla": "texto de la sumilla",
  "fecha": "DD/MM/YYYY",
  "numero_resolucion": "número de la resolución",
  "tipo": "tipo del documento"
}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Intentar parsear la respuesta JSON
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);
      return {
        success: true,
        sumilla: data.sumilla || '',
        fecha: data.fecha || '',
        numero_resolucion: data.numero_resolucion || nombreResolucion,
        tipo: data.tipo || 'Administrativa'
      };
    }

    throw new Error('No se pudo parsear la respuesta de Gemini');
  } catch (error: any) {
    console.error('Error en Gemini:', error);
    
    // Detectar errores específicos
    let errorMessage = error.message;
    if (error.message?.includes('overloaded') || error.status === 503) {
      errorMessage = 'El servicio de Gemini está sobrecargado. Por favor, intenta de nuevo en unos momentos.';
    } else if (error.status === 429) {
      errorMessage = 'Se ha excedido el límite de solicitudes. Espera un momento antes de volver a intentar.';
    }
    
    return {
      success: false,
      error: errorMessage,
      sumilla: '',
      fecha: '',
      numero_resolucion: nombreResolucion,
      tipo: 'Administrativa'
    };
  }
}

/**
 * Procesa múltiples resoluciones en batch
 */
export async function analizarResoluciones(resoluciones: Array<{ texto: string; nombre: string }>) {
  const resultados = [];
  
  for (const res of resoluciones) {
    const resultado = await analizarResolucionConGemini(res.texto, res.nombre);
    resultados.push({
      nombre: res.nombre,
      ...resultado
    });
    
    // Pequeña pausa para no saturar la API
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  return resultados;
}
