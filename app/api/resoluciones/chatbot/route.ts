import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Inicializar Gemini para preguntas complejas
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * SISTEMA DE MEMORIA CONVERSACIONAL
 */
interface MensajeHistorial {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  resolucion_id?: number;
}

interface ContextoConversacion {
  historial: MensajeHistorial[];
  documentoActivo?: number;
  temaActual?: string;
  ultimasEntidades: {
    personas?: string[];
    facultades?: string[];
    documentos?: string[];
  };
}

// Almacenamiento temporal de contextos (en producción usar Redis/DB)
const contextosActivos = new Map<string, ContextoConversacion>();

/**
 * UTILIDADES PARA BÚSQUEDA INTELIGENTE
 */

// Normalizar texto: quitar acentos y convertir a minúsculas
function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Quita acentos
    .replace(/[¿?¡!.,;:]/g, '');
}

// Diccionario de sinónimos para expandir búsquedas
const sinonimos: { [key: string]: string[] } = {
  'resolucion': ['resolucion', 'rsg', 'documento', 'disposicion', 'acuerdo'],
  'facultad': ['facultad', 'atribucion', 'poder', 'competencia', 'autorizacion'],
  'delegar': ['delegar', 'asignar', 'conferir', 'otorgar', 'transferir'],
  'persona': ['persona', 'funcionario', 'servidor', 'empleado', 'trabajador'],
  'firmante': ['firmante', 'suscriptor', 'autoridad', 'emisor'],
  'fecha': ['fecha', 'dia', 'cuando', 'momento', 'periodo'],
  'vigente': ['vigente', 'activo', 'vigencia', 'validez', 'efectivo'],
  'presupuesto': ['presupuesto', 'financiero', 'economico', 'gasto', 'recursos'],
  'personal': ['personal', 'rrhh', 'recursos humanos', 'trabajadores'],
  'contratacion': ['contratacion', 'compra', 'adquisicion', 'proveedor'],
};

// Expandir palabra con sinónimos
function expandirConSinonimos(palabra: string): string[] {
  const normalizada = normalizarTexto(palabra);
  for (const [clave, valores] of Object.entries(sinonimos)) {
    if (valores.includes(normalizada)) {
      return valores;
    }
  }
  return [normalizada];
}

// Detectar número de documento en la pregunta (RSG-XXX-YYYY, etc.)
function extraerNumeroDocumento(texto: string): string | null {
  const patron = /\b(RSG|RES|R\.S\.G|R\.S\.)?[-\s]?(\d{2,4})[-\s]?(\d{4})[-\s]?(SG|TC|SGTC)?/i;
  const match = texto.match(patron);
  if (match) {
    // Normalizar formato
    return match[0].toUpperCase().replace(/\s+/g, '-');
  }
  return null;
}

/**
 * FASE 1: RESOLUCIÓN DE REFERENCIAS CONTEXTUALES
 */
function resolverReferencias(pregunta: string, contexto: ContextoConversacion): string {
  let preguntaResuelta = pregunta;
  
  // Resolver pronombres y referencias
  const referencias = [
    { patron: /\b(él|el|ella|esa persona|ese)\b/gi, reemplazo: contexto.ultimasEntidades.personas?.[0] || '' },
    { patron: /\b(eso|esa|ese documento|lo anterior)\b/gi, reemplazo: contexto.temaActual || '' },
    { patron: /\b(ellos|ellas|esas personas)\b/gi, reemplazo: contexto.ultimasEntidades.personas?.join(' y ') || '' },
  ];
  
  referencias.forEach(ref => {
    if (ref.reemplazo) {
      preguntaResuelta = preguntaResuelta.replace(ref.patron, ref.reemplazo);
    }
  });
  
  console.log(`🔄 Pregunta con referencias resueltas: ${preguntaResuelta}`);
  return preguntaResuelta;
}

/**
 * FASE 3: ENRUTAMIENTO INTELIGENTE (¿BD o Gemini?)
 */
async function decidirEnfoque(pregunta: string, contexto: ContextoConversacion): Promise<'database' | 'gemini' | 'hybrid'> {
  const preguntaNorm = normalizarTexto(pregunta);
  
  // Casos que SIEMPRE van a BD (datos exactos)
  const patronesBD = [
    /quien.*firm/,
    /fecha.*emision/,
    /numero.*documento/,
    /lista.*persona/,
    /cuantos.*documento/,
    /base.*legal/,
    /articulo/,
  ];
  
  if (patronesBD.some(p => p.test(preguntaNorm))) {
    return 'database';
  }
  
  // Casos que necesitan Gemini (razonamiento complejo)
  const patronesGemini = [
    /por\s*que|porque|cual.*razon|motivo.*por/,
    /compara|diferencia|similitud|versus/,
    /contradice|contradic|conflicto/,
    /implic|significa|consecuencia/,
    /que\s*pasaria\s*si|supongamos|hipotetico/,
    /explica|explicame/,
    /resumen.*completo|analisis.*profundo/,
  ];
  
  if (patronesGemini.some(p => p.test(preguntaNorm))) {
    return 'gemini';
  }
  
  // Casos híbridos (necesita datos + razonamiento)
  const patronesHibridos = [
    /relaciona|vincula|conecta/,
    /tendencia|patron|cambio.*tiempo/,
    /mas.*frecuente|menos.*comun/,
  ];
  
  if (patronesHibridos.some(p => p.test(preguntaNorm))) {
    return 'hybrid';
  }
  
  // Por defecto: intentar BD primero
  return 'database';
}

/**
 * FASE 3: CONSULTA CON GEMINI (Para preguntas complejas)
 */
async function consultarConGemini(pregunta: string, contexto: ContextoConversacion, datosBD?: any): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    // Construir contexto de la conversación
    let prompt = `Eres un asistente experto en análisis de documentos administrativos y resoluciones del Tribunal Constitucional peruano.

CONTEXTO DE LA CONVERSACIÓN:
${contexto.historial.slice(-3).map(m => `${m.role === 'user' ? 'Usuario' : 'Asistente'}: ${m.content}`).join('\n')}

`;

    // Si hay datos de BD, incluirlos
    if (datosBD) {
      prompt += `\nDATOS DE LA BASE DE DATOS:\n${JSON.stringify(datosBD, null, 2)}\n`;
    }
    
    // Si hay documento activo, obtener su información
    if (contexto.documentoActivo) {
      const docInfo: any = await query(
        `SELECT numero_documento, tipo_documento, titulo, resumen, motivo, decision_principal, materia
         FROM documentos WHERE id_documento = ?`,
        [contexto.documentoActivo]
      );
      
      if (docInfo && docInfo.length > 0) {
        const doc = docInfo[0];
        prompt += `\nDOCUMENTO ACTUAL (${doc.numero_documento}):\n`;
        prompt += `Tipo: ${doc.tipo_documento}\n`;
        prompt += `Título: ${doc.titulo}\n`;
        prompt += `Resumen: ${doc.resumen}\n`;
        if (doc.motivo) prompt += `Motivo: ${doc.motivo}\n`;
        if (doc.decision_principal) prompt += `Decisión: ${doc.decision_principal}\n`;
        prompt += `\n`;
      }
    }
    
    prompt += `\nPREGUNTA DEL USUARIO:\n${pregunta}\n\n`;
    prompt += `INSTRUCCIONES:
- Responde en español de forma clara y profesional
- Si los datos de la BD son insuficientes, indícalo claramente
- Usa formato Markdown para mejor legibilidad
- Sé preciso con fechas, números y nombres
- Si haces inferencias, déjalas claras como tales
- Mantén un tono conversacional pero profesional
`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
    
  } catch (error: any) {
    console.error('❌ Error en Gemini:', error);
    return `Lo siento, no pude procesar tu pregunta con IA. Error: ${error.message}`;
  }
}

/**
 * Chatbot Híbrido Inteligente - BD + IA + Memoria
 * POST /api/resoluciones/chatbot
 * Body: { pregunta: string, resolucion_id?: number, session_id?: string, historial?: MensajeHistorial[] }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    let { pregunta, resolucion_id, session_id, historial } = body;

    if (!pregunta) {
      return NextResponse.json(
        { error: 'La pregunta es requerida' },
        { status: 400 }
      );
    }

    // FASE 1: GESTIÓN DE CONTEXTO Y MEMORIA
    session_id = session_id || `session-${Date.now()}`;
    
    let contexto: ContextoConversacion = contextosActivos.get(session_id) || {
      historial: historial || [],
      ultimasEntidades: {}
    };
    
    // Actualizar documento activo si se proporciona
    if (resolucion_id) {
      contexto.documentoActivo = resolucion_id;
    }
    
    // Agregar mensaje del usuario al historial
    contexto.historial.push({
      role: 'user',
      content: pregunta,
      timestamp: new Date(),
      resolucion_id: contexto.documentoActivo
    });
    
    // Mantener solo últimos 10 mensajes
    if (contexto.historial.length > 10) {
      contexto.historial = contexto.historial.slice(-10);
    }

    console.log(`💬 Pregunta: ${pregunta}`);
    console.log(`📄 ID Documento: ${resolucion_id || contexto.documentoActivo || 'Ninguno'}`);
    console.log(`🧠 Session ID: ${session_id}`);
    console.log(`📚 Historial: ${contexto.historial.length} mensajes`);

    // FASE 1: Resolver referencias contextuales
    const preguntaResuelta = resolverReferencias(pregunta, contexto);
    const preguntaFinal = preguntaResuelta !== pregunta ? preguntaResuelta : pregunta;

    const preguntaLower = preguntaFinal.toLowerCase();
    const preguntaNormalizada = normalizarTexto(preguntaFinal);
    let respuesta = '';
    let infoDocumento: any = null;
    let usedGemini = false;

    // FASE 3: Decidir enfoque (BD, Gemini o Híbrido)
    const enfoque = await decidirEnfoque(preguntaFinal, contexto);
    console.log(`🎯 Enfoque seleccionado: ${enfoque.toUpperCase()}`);

    // Si el enfoque es Gemini puro, delegar directamente
    if (enfoque === 'gemini') {
      respuesta = await consultarConGemini(preguntaFinal, contexto);
      usedGemini = true;
      
      // Agregar respuesta al historial
      contexto.historial.push({
        role: 'assistant',
        content: respuesta,
        timestamp: new Date()
      });
      
      contextosActivos.set(session_id, contexto);
      
      return NextResponse.json({
        success: true,
        pregunta,
        respuesta,
        enfoque: 'gemini',
        session_id,
        contexto: {
          documentoActivo: contexto.documentoActivo,
          historialSize: contexto.historial.length
        }
      });
    }

    // DETECCIÓN AUTOMÁTICA: Buscar número de documento en la pregunta
    const numeroDetectado = extraerNumeroDocumento(preguntaFinal);
    if (numeroDetectado && !contexto.documentoActivo) {
      console.log(`🔍 Número de documento detectado: ${numeroDetectado}`);
      const docDetectado: any = await query(
        `SELECT id_documento FROM documentos WHERE numero_documento LIKE ?`,
        [`%${numeroDetectado}%`]
      );
      if (docDetectado && docDetectado.length > 0) {
        contexto.documentoActivo = docDetectado[0].id_documento;
        console.log(`✅ Documento encontrado automáticamente: ID ${contexto.documentoActivo}`);
      }
    }

    // Obtener información del documento activo
    if (contexto.documentoActivo) {
      const docData: any = await query(
        `SELECT id_documento, numero_documento, tipo_documento, fecha_emision, 
                titulo, resumen, motivo, contexto, decision_principal, estado_documento,
                materia, nivel_documento
         FROM documentos 
         WHERE id_documento = ?`,
        [contexto.documentoActivo]
      );

      if (docData && docData.length > 0) {
        infoDocumento = docData[0];
        contexto.temaActual = infoDocumento.titulo;
      }
    }

    // ==================================================
    // SISTEMA DE DETECCIÓN DE INTENCIÓN MEJORADO
    // ==================================================

    // Extraer palabras clave de la pregunta (sin stopwords)
    const stopwords = ['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'al', 'en', 'es', 'por', 'para', 'con', 'que', 'se', 'este', 'esta', 'ese', 'esa', 'sobre', 'como', 'cual', 'cuales', 'hay', 'tiene', 'hacer', 'me', 'puede', 'puedes', 'podria', 'favor', 'quiero', 'quisiera', 'necesito'];
    const palabrasClave = preguntaNormalizada
      .split(' ')
      .filter((p: string) => p.length > 2 && !stopwords.includes(p));

    // 0. CONTEO Y MENCIONES (Preguntas como "cuántas veces se menciona X")
    if (preguntaLower.match(/cuant[ao]s?\s*(veces|menciones|apariciones)|cuent[ao]|frecuencia.*de|numero.*de.*menciones|veces.*aparece|veces.*menciona/)) {
      // Extraer qué está buscando contar
      const terminoBuscado = palabrasClave.find(p => !['cuantas', 'veces', 'menciona', 'menciones', 'aparece', 'apariciones', 'cuenta', 'cuento', 'frecuencia', 'numero', 'nombre'].includes(p));
      
      if (terminoBuscado) {
        console.log(`🔢 Buscando conteo de: ${terminoBuscado}`);
        
        // Buscar en personas
        const personasResult: any = await query(
          `SELECT COUNT(DISTINCT p.id_persona) as total_personas,
                  GROUP_CONCAT(DISTINCT p.nombre_completo SEPARATOR ', ') as nombres
           FROM personas p
           WHERE p.nombre_completo LIKE ?`,
          [`%${terminoBuscado}%`]
        );
        
        // Buscar en documentos que mencionen el término
        const documentosResult: any = await query(
          `SELECT COUNT(DISTINCT d.id_documento) as total_documentos
           FROM documentos d
           LEFT JOIN documento_personas dp ON d.id_documento = dp.id_documento
           LEFT JOIN personas p ON dp.id_persona = p.id_persona
           WHERE d.titulo LIKE ? 
              OR d.resumen LIKE ? 
              OR d.decision_principal LIKE ?
              OR p.nombre_completo LIKE ?`,
          [`%${terminoBuscado}%`, `%${terminoBuscado}%`, `%${terminoBuscado}%`, `%${terminoBuscado}%`]
        );
        
        const totalPersonas = personasResult[0].total_personas || 0;
        const nombres = personasResult[0].nombres;
        const totalDocumentos = documentosResult[0].total_documentos || 0;
        
        if (totalPersonas > 0 || totalDocumentos > 0) {
          respuesta = `🔍 **Resultados de búsqueda para "${terminoBuscado}":**\n\n`;
          
          if (totalPersonas > 0) {
            respuesta += `👥 **Personas encontradas:** ${totalPersonas}\n`;
            if (nombres) {
              const listaNombres = nombres.split(', ');
              listaNombres.forEach((nombre: string, idx: number) => {
                respuesta += `   ${idx + 1}. ${nombre}\n`;
              });
            }
            respuesta += `\n`;
          }
          
          if (totalDocumentos > 0) {
            respuesta += `📄 **Documentos donde aparece:** ${totalDocumentos}\n\n`;
            
            // Obtener lista de documentos
            const docsDetalle: any = await query(
              `SELECT DISTINCT d.numero_documento, d.tipo_documento, d.fecha_emision, d.titulo
               FROM documentos d
               LEFT JOIN documento_personas dp ON d.id_documento = dp.id_documento
               LEFT JOIN personas p ON dp.id_persona = p.id_persona
               WHERE d.titulo LIKE ? 
                  OR d.resumen LIKE ? 
                  OR d.decision_principal LIKE ?
                  OR p.nombre_completo LIKE ?
               ORDER BY d.fecha_emision DESC
               LIMIT 5`,
              [`%${terminoBuscado}%`, `%${terminoBuscado}%`, `%${terminoBuscado}%`, `%${terminoBuscado}%`]
            );
            
            if (docsDetalle.length > 0) {
              respuesta += `**Documentos recientes:**\n`;
              docsDetalle.forEach((doc: any, idx: number) => {
                respuesta += `${idx + 1}. **${doc.numero_documento}**`;
                if (doc.tipo_documento) respuesta += ` - ${doc.tipo_documento}`;
                respuesta += `\n   📅 ${new Date(doc.fecha_emision).toLocaleDateString('es-ES')}\n`;
                respuesta += `   📋 ${doc.titulo.substring(0, 100)}...\n\n`;
              });
            }
          }
          
          if (totalPersonas === 0 && totalDocumentos === 0) {
            respuesta = `No encontré menciones de "${terminoBuscado}" en la base de datos.\n\n`;
            respuesta += `💡 **Sugerencias:**\n`;
            respuesta += `• Verifica la ortografía\n`;
            respuesta += `• Intenta con solo el nombre o apellido\n`;
            respuesta += `• Busca en los documentos disponibles`;
          }
        } else {
          respuesta = `No encontré menciones de "${terminoBuscado}" en la base de datos.`;
        }
        
        // Guardar en contexto
        contexto.ultimasEntidades.personas = nombres ? nombres.split(', ') : [];
        
        return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
      }
    }

    // 1. INFORMACIÓN GENERAL DEL DOCUMENTO
    if (preguntaLower.match(/^(hola|buenos|buenas|hey|saludos)/)) {
      if (resolucion_id && infoDocumento) {
        respuesta = `¡Hola! Estoy aquí para ayudarte con el documento **${infoDocumento.numero_documento}**.\n\n`;
        respuesta += `Puedes preguntarme sobre:\n`;
        respuesta += `• Quién lo firmó o emitió\n`;
        respuesta += `• Qué facultades se delegaron\n`;
        respuesta += `• Qué acciones o decisiones se tomaron\n`;
        respuesta += `• La base legal o normas que lo sustentan\n`;
        respuesta += `• El contenido, resumen o tema principal\n`;
        respuesta += `• Fechas y vigencias\n`;
        respuesta += `• Personas involucradas\n\n`;
        respuesta += `¿Qué te gustaría saber?`;
      } else {
        respuesta = `¡Hola! Soy tu asistente para consultas sobre documentos administrativos.\n\n`;
        respuesta += `Puedo ayudarte a encontrar información sobre:\n`;
        respuesta += `• Facultades delegadas y atribuciones\n`;
        respuesta += `• Personas y sus responsabilidades\n`;
        respuesta += `• Documentos por tema o fecha\n`;
        respuesta += `• Base legal y normativa\n\n`;
        respuesta += `Selecciona un documento específico o hazme una pregunta general.`;
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 2. RESUMEN Y CONTENIDO
    if (preguntaLower.match(/resumen|trata|sobre|tema|contenido|dice|principal|asunto|materia|explica/)) {
      if (!contexto.documentoActivo) {
        // Búsqueda por tema
        const temasBuscados = palabrasClave.filter((p: string) => !['resumen', 'trata', 'sobre', 'tema', 'contenido', 'documento'].includes(p));
        
        if (temasBuscados.length > 0) {
          const searchConditions = temasBuscados.map(() => 
            '(d.titulo LIKE ? OR d.resumen LIKE ? OR d.decision_principal LIKE ? OR d.materia LIKE ?)'
          ).join(' OR ');
          const searchParams = temasBuscados.flatMap((term: string) => {
            const searchTerm = `%${term}%`;
            return [searchTerm, searchTerm, searchTerm, searchTerm];
          });

          const docs: any = await query(
            `SELECT id_documento, numero_documento, tipo_documento, fecha_emision, 
                    titulo, resumen, materia
             FROM documentos
             WHERE ${searchConditions}
             ORDER BY fecha_emision DESC
             LIMIT 5`,
            searchParams
          );

          if (docs.length > 0) {
            respuesta = `Encontré ${docs.length} documento(s) relacionado(s) con **"${temasBuscados.join(' ')}"**:\n\n`;
            docs.forEach((doc: any, idx: number) => {
              respuesta += `**${idx + 1}. ${doc.numero_documento}** (${new Date(doc.fecha_emision).toLocaleDateString('es-ES')})\n`;
              respuesta += `📋 ${doc.titulo}\n`;
              if (doc.materia) respuesta += `🏷️ Materia: ${doc.materia}\n`;
              respuesta += `📝 ${doc.resumen.substring(0, 200)}...\n\n`;
            });
          } else {
            respuesta = `No encontré documentos sobre "${temasBuscados.join(' ')}". Intenta con otras palabras clave.`;
          }
        } else {
          respuesta = 'Por favor, especifica sobre qué tema quieres buscar documentos.';
        }
      } else if (infoDocumento) {
        respuesta = `**${infoDocumento.numero_documento}** - ${infoDocumento.tipo_documento}\n\n`;
        respuesta += `📅 **Fecha:** ${new Date(infoDocumento.fecha_emision).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}\n`;
        respuesta += `📊 **Estado:** ${infoDocumento.estado_documento}\n`;
        if (infoDocumento.materia) respuesta += `🏷️ **Materia:** ${infoDocumento.materia}\n`;
        if (infoDocumento.nivel_documento) respuesta += `📍 **Nivel:** ${infoDocumento.nivel_documento}\n`;
        respuesta += `\n**📋 Título:**\n${infoDocumento.titulo}\n\n`;
        respuesta += `**📝 Resumen:**\n${infoDocumento.resumen}\n\n`;
        
        if (infoDocumento.motivo) {
          respuesta += `**🎯 Motivo:**\n${infoDocumento.motivo}\n\n`;
        }
        
        if (infoDocumento.decision_principal) {
          respuesta += `**⚖️ Decisión Principal:**\n${infoDocumento.decision_principal}`;
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 2.5 BÚSQUEDA DE PERSONA ESPECÍFICA (se menciona a X, está X, aparece X)
    if (preguntaLower.match(/se\s+mencion|aparece|está|figura|incluye|nombra/)) {
      // Extraer el nombre buscado
      let nombreBuscado = '';
      const matchMenciona = preguntaLower.match(/(?:se\s+mencion|aparece|está|figura|incluye|nombra)[a]?\s+(?:a\s+)?(.+?)(?:\s+en|$)/);
      if (matchMenciona && matchMenciona[1]) {
        nombreBuscado = matchMenciona[1].trim();
      }

      if (nombreBuscado && contexto.documentoActivo) {
        // Buscar en personas relacionadas al documento
        const personasEncontradas: any = await query(
          `SELECT p.nombre_completo, p.cargo, p.dependencia, dp.rol, dp.descripcion_rol
           FROM documento_personas dp
           INNER JOIN personas p ON dp.id_persona = p.id_persona
           WHERE dp.id_documento = ? 
           AND (p.nombre_completo LIKE ? OR p.cargo LIKE ?)
           ORDER BY 
             CASE dp.rol 
               WHEN 'Firmante' THEN 1
               WHEN 'Autoridad' THEN 2
               WHEN 'Beneficiario' THEN 3
               ELSE 4
             END`,
          [contexto.documentoActivo, `%${nombreBuscado}%`, `%${nombreBuscado}%`]
        );

        if (personasEncontradas.length > 0) {
          respuesta = `Sí, se menciona a personas relacionadas con "${nombreBuscado}" en ${infoDocumento.numero_documento}:\n\n`;
          personasEncontradas.forEach((p: any, idx: number) => {
            const emoji = p.rol === 'Firmante' ? '✍️' : 
                         p.rol === 'Autoridad' ? '👔' :
                         p.rol === 'Beneficiario' ? '🎯' : '👤';
            respuesta += `${idx + 1}. ${emoji} **${p.nombre_completo}**\n`;
            respuesta += `   └ ${p.cargo}`;
            if (p.dependencia) respuesta += ` - ${p.dependencia}`;
            respuesta += `\n   └ Rol: ${p.rol}`;
            if (p.descripcion_rol) respuesta += ` - ${p.descripcion_rol}`;
            respuesta += '\n\n';
          });
        } else {
          // Buscar en contenido de texto del documento
          const contenidoDoc: any = await query(
            `SELECT texto_completo, resumen, decision_principal 
             FROM documentos 
             WHERE id_documento = ?`,
            [contexto.documentoActivo]
          );

          let encontradoEnTexto = false;
          if (contenidoDoc.length > 0) {
            const doc = contenidoDoc[0];
            const textoCompleto = `${doc.resumen} ${doc.decision_principal} ${doc.texto_completo || ''}`;
            const regex = new RegExp(nombreBuscado, 'gi');
            const matches = textoCompleto.match(regex);
            
            if (matches && matches.length > 0) {
              encontradoEnTexto = true;
              respuesta = `Sí, encontré **${matches.length}** mención(es) de "${nombreBuscado}" en el contenido de ${infoDocumento.numero_documento}.\n\n`;
              respuesta += `⚠️ Sin embargo, esta persona no está registrada formalmente en la base de datos de personas del documento.\n\n`;
              respuesta += `💡 La mención podría ser:\n`;
              respuesta += `• Una referencia en el texto\n`;
              respuesta += `• Un antecedente o caso citado\n`;
              respuesta += `• Una mención informal`;
            }
          }

          if (!encontradoEnTexto) {
            respuesta = `No, no se menciona a "${nombreBuscado}" en ${infoDocumento.numero_documento}.\n\n`;
            respuesta += `💡 **Sugerencias:**\n`;
            respuesta += `• Verifica la ortografía del nombre\n`;
            respuesta += `• Intenta solo con el nombre o apellido\n`;
            respuesta += `• Usa "¿qué personas menciona el documento?" para ver todas las personas`;
          }
        }
      } else if (nombreBuscado && !contexto.documentoActivo) {
        // Buscar en todos los documentos
        const personasEncontradas: any = await query(
          `SELECT DISTINCT p.nombre_completo, p.cargo, d.numero_documento, d.titulo, dp.rol
           FROM documento_personas dp
           INNER JOIN personas p ON dp.id_persona = p.id_persona
           INNER JOIN documentos d ON dp.id_documento = d.id_documento
           WHERE p.nombre_completo LIKE ? OR p.cargo LIKE ?
           ORDER BY d.fecha_emision DESC
           LIMIT 5`,
          [`%${nombreBuscado}%`, `%${nombreBuscado}%`]
        );

        if (personasEncontradas.length > 0) {
          respuesta = `Sí, encontré a personas relacionadas con "${nombreBuscado}" en ${personasEncontradas.length} documento(s):\n\n`;
          personasEncontradas.forEach((p: any, idx: number) => {
            respuesta += `${idx + 1}. **${p.nombre_completo}** - ${p.cargo}\n`;
            respuesta += `   📄 ${p.numero_documento}: ${p.titulo.substring(0, 60)}...\n`;
            respuesta += `   └ Rol: ${p.rol}\n\n`;
          });
          respuesta += `\n💡 Selecciona un documento específico para más detalles.`;
        } else {
          respuesta = `No encontré menciones de "${nombreBuscado}" en la base de datos.\n\n`;
          respuesta += `💡 Intenta con:\n`;
          respuesta += `• Solo el nombre o apellido\n`;
          respuesta += `• Variaciones del nombre\n`;
          respuesta += `• Buscar por cargo o función`;
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 3. PERSONAS MENCIONADAS (más general que solo firmantes)
    if (preguntaLower.match(/personas?.*(mencion|aparec|nombr|involucr|particip|identific|indica|incluye|está|están|hay|figuran|muestr)|qu[eé].*(personas|gente|individuos|funcionarios).*(este|ese|el).*documento|identifica.*personas|muestra.*personas/)) {
      if (!contexto.documentoActivo) {
        respuesta = 'Por favor, selecciona un documento específico para ver qué personas se mencionan.';
      } else {
        const personas: any = await query(
          `SELECT p.nombre_completo, p.cargo, p.dependencia, dp.rol, dp.descripcion_rol, dp.orden
           FROM documento_personas dp
           INNER JOIN personas p ON dp.id_persona = p.id_persona
           WHERE dp.id_documento = ?
           ORDER BY 
             CASE dp.rol 
               WHEN 'Firmante' THEN 1
               WHEN 'Autoridad' THEN 2
               WHEN 'Beneficiario' THEN 3
               WHEN 'Referencia' THEN 4
               ELSE 5
             END,
             dp.orden,
             p.nombre_completo`,
          [contexto.documentoActivo]
        );

        if (personas.length > 0) {
          respuesta = `**👥 Personas mencionadas en ${infoDocumento.numero_documento}:**\n\n`;
          respuesta += `Encontré **${personas.length} persona(s)** en este documento:\n\n`;
          
          // Agrupar por rol
          const porRol: any = {};
          personas.forEach((p: any) => {
            if (!porRol[p.rol]) porRol[p.rol] = [];
            porRol[p.rol].push(p);
          });

          // Obtener todos los roles únicos y ordenarlos por prioridad
          const rolesEncontrados = Object.keys(porRol);
          const prioridadRoles: any = {
            'Firmante': 1,
            'Autoridad': 2,
            'Beneficiario': 3,
            'Referencia': 4,
            'Destinatario': 5,
            'Mencionado': 6
          };
          
          rolesEncontrados.sort((a, b) => {
            const prioA = prioridadRoles[a] || 99;
            const prioB = prioridadRoles[b] || 99;
            return prioA - prioB;
          });

          // Mostrar todos los roles encontrados
          rolesEncontrados.forEach(rol => {
            const emoji = rol === 'Firmante' ? '✍️' : 
                         rol === 'Autoridad' ? '👔' :
                         rol === 'Beneficiario' ? '🎯' :
                         rol === 'Referencia' ? '📌' :
                         rol === 'Destinatario' ? '📧' :
                         rol === 'Mencionado' ? '💬' : '👤';
            
            respuesta += `**${emoji} ${rol}${porRol[rol].length > 1 ? 's' : ''}:**\n`;
            porRol[rol].forEach((p: any) => {
              respuesta += `• **${p.nombre_completo}**\n`;
              respuesta += `  └ ${p.cargo}`;
              if (p.dependencia) respuesta += ` - ${p.dependencia}`;
              if (p.descripcion_rol) respuesta += `\n  └ ${p.descripcion_rol}`;
              respuesta += '\n';
            });
            respuesta += '\n';
          });

          // Buscar personas en otros lugares del documento (tabla facultades)
          const personasEnFacultades: any = await query(
            `SELECT DISTINCT persona_delegada, cargo_persona, materia
             FROM facultades_delegadas
             WHERE id_documento = ? AND activa = TRUE`,
            [contexto.documentoActivo]
          );

          if (personasEnFacultades.length > 0) {
            respuesta += `**🎯 Personas con facultades delegadas:**\n`;
            personasEnFacultades.forEach((p: any) => {
              respuesta += `• **${p.persona_delegada}** - ${p.cargo_persona}\n`;
              respuesta += `  └ Facultad en: ${p.materia}\n`;
            });
          }
        } else {
          respuesta = `No se encontraron personas registradas explícitamente en ${infoDocumento.numero_documento}.\n\n`;
          respuesta += `Esto puede deberse a que el documento no menciona personas específicas o la información aún no ha sido procesada.`;
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 4. FIRMANTES Y AUTORIDADES (más específico)
    if (preguntaLower.match(/qui[ée]n.*(firm|autoriz|emit|orden|aprob|suscrib|valid)/)) {
      if (!contexto.documentoActivo) {
        respuesta = 'Por favor, selecciona un documento específico para saber quién lo firmó.';
      } else {
        const personas: any = await query(
          `SELECT p.nombre_completo, p.cargo, p.dependencia, dp.rol, dp.descripcion_rol
           FROM documento_personas dp
           INNER JOIN personas p ON dp.id_persona = p.id_persona
           WHERE dp.id_documento = ?
           ORDER BY 
             CASE dp.rol 
               WHEN 'Firmante' THEN 1
               WHEN 'Autoridad' THEN 2
               ELSE 3
             END,
             dp.orden`,
          [contexto.documentoActivo]
        );

        if (personas.length > 0) {
          respuesta = `**👥 Personas involucradas en ${infoDocumento.numero_documento}:**\n\n`;
          
          const firmantes = personas.filter((p: any) => p.rol === 'Firmante');
          const otros = personas.filter((p: any) => p.rol !== 'Firmante');
          
          if (firmantes.length > 0) {
            respuesta += `**✍️ Firmante(s):**\n`;
            firmantes.forEach((p: any) => {
              respuesta += `• **${p.nombre_completo}**\n`;
              respuesta += `  └ ${p.cargo}\n`;
              if (p.dependencia) respuesta += `  └ ${p.dependencia}\n`;
            });
            respuesta += '\n';
          }
          
          if (otros.length > 0) {
            respuesta += `**👤 Otros involucrados:**\n`;
            otros.forEach((p: any) => {
              respuesta += `• **${p.nombre_completo}** (${p.rol})\n`;
              respuesta += `  └ ${p.cargo}\n`;
              if (p.descripcion_rol) respuesta += `  └ ${p.descripcion_rol}\n`;
            });
          }
        } else {
          respuesta = 'No encontré información sobre firmantes de este documento.';
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 5. FACULTADES Y DELEGACIONES
    if (preguntaLower.match(/facultad|deleg|atribuci[óo]n|poder|competencia|autoriza|funciones/)) {
      const buscarPresupuesto = preguntaLower.match(/presupuest|dinero|financ|gasto|recurso/);
      const buscarRRHH = preguntaLower.match(/rrhh|personal|recurso.*human|contrat|trabaja/);
      const buscarCompras = preguntaLower.match(/compra|adquisici[óo]n|contrataci[óo]n|proveedor/);

      if (resolucion_id) {
        const facultades: any = await query(
          `SELECT f.persona_delegada, f.cargo_persona, f.materia, f.descripcion, 
                  f.alcance, f.limitaciones, f.vigencia, f.fecha_inicio, f.fecha_fin
           FROM facultades_delegadas f
           WHERE f.id_documento = ? AND f.activa = TRUE
           ORDER BY f.materia`,
          [contexto.documentoActivo]
        );
        
        if (facultades.length > 0) {
          respuesta = `**🎯 Facultades delegadas en ${infoDocumento.numero_documento}:**\n\n`;
          facultades.forEach((f: any, idx: number) => {
            respuesta += `**${idx + 1}. ${f.persona_delegada}** - ${f.cargo_persona}\n`;
            respuesta += `   📌 **Materia:** ${f.materia}\n`;
            respuesta += `   📄 **Descripción:** ${f.descripcion}\n`;
            if (f.alcance) respuesta += `   📏 **Alcance:** ${f.alcance}\n`;
            if (f.limitaciones) respuesta += `   ⚠️ **Limitaciones:** ${f.limitaciones}\n`;
            respuesta += `   📅 **Vigencia:** ${f.vigencia || 'Indefinida'}\n`;
            if (f.fecha_inicio) respuesta += `   🗓️ Desde: ${new Date(f.fecha_inicio).toLocaleDateString('es-ES')}\n`;
            respuesta += '\n';
          });
        } else {
          respuesta = 'Este documento no registra facultades delegadas.';
        }
      } else {
        let whereClause = '';
        let titulo = '';
        
        if (buscarPresupuesto) {
          whereClause = "AND f.materia LIKE '%Presupuesto%'";
          titulo = '💰 Facultades en materia de Presupuesto';
        } else if (buscarRRHH) {
          whereClause = "AND f.materia LIKE '%RRHH%'";
          titulo = '👥 Facultades en materia de Recursos Humanos';
        } else if (buscarCompras) {
          whereClause = "AND (f.materia LIKE '%Compra%' OR f.materia LIKE '%Contrataci%')";
          titulo = '🛒 Facultades en materia de Contrataciones';
        } else {
          titulo = '📋 Últimas facultades delegadas activas';
        }

        const facultades: any = await query(
          `SELECT f.persona_delegada, f.cargo_persona, f.materia, f.descripcion,
                  d.numero_documento, d.fecha_emision
           FROM facultades_delegadas f
           INNER JOIN documentos d ON f.id_documento = d.id_documento
           WHERE f.activa = TRUE ${whereClause}
           ORDER BY d.fecha_emision DESC
           LIMIT 10`
        );

        if (facultades.length > 0) {
          respuesta = `**${titulo}:**\n\n`;
          facultades.forEach((f: any, idx: number) => {
            respuesta += `**${idx + 1}. ${f.persona_delegada}** - ${f.cargo_persona}\n`;
            respuesta += `   📌 ${f.materia}\n`;
            respuesta += `   📄 ${f.descripcion}\n`;
            respuesta += `   📑 Doc: ${f.numero_documento} (${new Date(f.fecha_emision).toLocaleDateString('es-ES')})\n\n`;
          });
        } else {
          respuesta = 'No se encontraron facultades delegadas con esos criterios.';
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 6. ACCIONES Y DECISIONES
    if (preguntaLower.match(/acci[óo]n|decisi[óo]n|resolv|dispus|dispon|orden|determin|establec|aprob[óo]/)) {
      if (!contexto.documentoActivo) {
        respuesta = 'Por favor, selecciona un documento específico para conocer sus acciones o decisiones.';
      } else {
        const acciones: any = await query(
          `SELECT tipo_accion, descripcion_accion, aplica_a, fecha_inicio, fecha_fin
           FROM acciones
           WHERE id_documento = ?
           ORDER BY orden`,
          [contexto.documentoActivo]
        );

        if (acciones.length > 0) {
          respuesta = `**⚖️ Acciones dispuestas en ${infoDocumento.numero_documento}:**\n\n`;
          acciones.forEach((a: any, idx: number) => {
            respuesta += `**${idx + 1}. ${a.tipo_accion}**\n`;
            respuesta += `   📝 ${a.descripcion_accion}\n`;
            if (a.aplica_a) respuesta += `   👤 Aplica a: ${a.aplica_a}\n`;
            if (a.fecha_inicio) respuesta += `   📅 Vigente desde: ${new Date(a.fecha_inicio).toLocaleDateString('es-ES')}\n`;
            if (a.fecha_fin) respuesta += `   📅 Hasta: ${new Date(a.fecha_fin).toLocaleDateString('es-ES')}\n`;
            respuesta += '\n';
          });
        } else {
          respuesta = 'No se encontraron acciones específicas registradas en este documento.';
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 7. BASE LEGAL Y NORMATIVA
    if (preguntaLower.match(/base legal|norma|ley|fundamento|sustento|art[ií]culo|legal|jurídic|legisla/)) {
      if (!contexto.documentoActivo) {
        respuesta = 'Por favor, selecciona un documento específico para ver su base legal.';
      } else {
        const baseLegal: any = await query(
          `SELECT norma, articulo, inciso, descripcion
           FROM base_legal
           WHERE id_documento = ?
           ORDER BY orden`,
          [contexto.documentoActivo]
        );

        if (baseLegal.length > 0) {
          respuesta = `**📚 Base legal del documento ${infoDocumento.numero_documento}:**\n\n`;
          baseLegal.forEach((bl: any, idx: number) => {
            respuesta += `**${idx + 1}. ${bl.norma}**`;
            if (bl.articulo || bl.inciso) {
              respuesta += '\n   ';
              if (bl.articulo) respuesta += `📖 Artículo ${bl.articulo}`;
              if (bl.inciso) respuesta += ` ${bl.inciso}`;
            }
            if (bl.descripcion) respuesta += `\n   📄 ${bl.descripcion}`;
            respuesta += '\n\n';
          });
        } else {
          respuesta = 'Este documento no tiene base legal registrada explícitamente.';
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 8. PERSONAS Y CARGOS
    if (preguntaLower.match(/qui[ée]n (es|tiene|puede|está|ocupa|desempe[ñn]a)/)) {
      const nombreBuscado = preguntaLower
        .replace(/qui[ée]n (es|tiene|puede|está|ocupa|desempe[ñn]a|el|la)/g, '')
        .replace(/[¿?]/g, '')
        .trim();

      if (nombreBuscado.length > 3) {
        const personas: any = await query(
          `SELECT DISTINCT p.nombre_completo, p.cargo, p.dependencia,
                  GROUP_CONCAT(DISTINCT f.materia ORDER BY f.materia SEPARATOR ', ') as facultades,
                  d.numero_documento
           FROM personas p
           LEFT JOIN facultades_delegadas f ON p.id_persona = f.id_persona_delegada AND f.activa = TRUE
           LEFT JOIN documentos d ON f.id_documento = d.id_documento
           WHERE p.nombre_completo LIKE ? OR p.cargo LIKE ?
           GROUP BY p.id_persona
           LIMIT 5`,
          [`%${nombreBuscado}%`, `%${nombreBuscado}%`]
        );

        if (personas.length > 0) {
          respuesta = `**👤 Información encontrada:**\n\n`;
          personas.forEach((p: any) => {
            respuesta += `**${p.nombre_completo}**\n`;
            respuesta += `💼 ${p.cargo}\n`;
            if (p.dependencia) respuesta += `🏢 ${p.dependencia}\n`;
            if (p.facultades) respuesta += `🎯 Facultades: ${p.facultades}\n`;
            if (p.numero_documento) respuesta += `📑 Doc: ${p.numero_documento}\n`;
            respuesta += '\n';
          });
        } else {
          respuesta = `No encontré información sobre "${nombreBuscado}".`;
        }
      } else {
        respuesta = 'Por favor, especifica el nombre o cargo que estás buscando.';
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 9. FECHAS Y VIGENCIA
    if (preguntaLower.match(/cu[áa]ndo|fecha|vigente|vigencia|d[íi]a|mes|a[ñn]o|desde|hasta|cuando/)) {
      if (!contexto.documentoActivo) {
        respuesta = 'Por favor, selecciona un documento específico para conocer sus fechas y vigencia.';
      } else if (infoDocumento) {
        respuesta = `**📅 Información de fechas - ${infoDocumento.numero_documento}:**\n\n`;
        respuesta += `🗓️ **Fecha de emisión:** ${new Date(infoDocumento.fecha_emision).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n`;
        respuesta += `📊 **Estado:** ${infoDocumento.estado_documento}\n\n`;

        // Buscar vigencias de acciones
        const acciones: any = await query(
          `SELECT tipo_accion, fecha_inicio, fecha_fin
           FROM acciones
           WHERE id_documento = ? AND (fecha_inicio IS NOT NULL OR fecha_fin IS NOT NULL)`,
          [contexto.documentoActivo]
        );

        if (acciones.length > 0) {
          respuesta += `**⏰ Vigencias de acciones:**\n`;
          acciones.forEach((a: any) => {
            respuesta += `• ${a.tipo_accion}: `;
            if (a.fecha_inicio) respuesta += `desde ${new Date(a.fecha_inicio).toLocaleDateString('es-ES')}`;
            if (a.fecha_fin) respuesta += ` hasta ${new Date(a.fecha_fin).toLocaleDateString('es-ES')}`;
            respuesta += '\n';
          });
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 9.5 FASE 2: ANÁLISIS COMPARATIVO Y MULTI-CRITERIO
    if (preguntaLower.match(/compar|diferencia|simil|versus|vs|relacion.*con|respecto.*a|ultim.*documento|document.*reciente/)) {
      // Análisis comparativo entre documentos
      if (preguntaLower.match(/ultim|reciente|mas.*nuevo/)) {
        const ultimos: any = await query(
          `SELECT id_documento, numero_documento, tipo_documento, fecha_emision, titulo, materia
           FROM documentos
           ORDER BY fecha_emision DESC
           LIMIT 5`
        );
        
        if (ultimos.length > 0) {
          respuesta = `**📊 Análisis de documentos recientes:**\n\n`;
          respuesta += `Últimos ${ultimos.length} documentos emitidos:\n\n`;
          
          ultimos.forEach((doc: any, idx: number) => {
            respuesta += `**${idx + 1}. ${doc.numero_documento}**\n`;
            respuesta += `   📅 ${new Date(doc.fecha_emision).toLocaleDateString('es-ES')}\n`;
            if (doc.materia) respuesta += `   🏷️ ${doc.materia}\n`;
            respuesta += `   📋 ${doc.titulo.substring(0, 100)}...\n\n`;
          });
          
          // Análisis de tendencias
          const porMateria: any = await query(
            `SELECT materia, COUNT(*) as total
             FROM documentos
             WHERE materia IS NOT NULL AND materia != ''
             GROUP BY materia
             ORDER BY total DESC
             LIMIT 5`
          );
          
          if (porMateria.length > 0) {
            respuesta += `\n**📈 Materias más frecuentes:**\n`;
            porMateria.forEach((m: any) => {
              respuesta += `• ${m.materia}: ${m.total} documento${m.total > 1 ? 's' : ''}\n`;
            });
          }
        }
      } else if (contexto.documentoActivo && preguntaLower.match(/compar|diferencia|simil/)) {
        // Comparar documento actual con similares
        const similares: any = await query(
          `SELECT d.id_documento, d.numero_documento, d.tipo_documento, d.fecha_emision, d.titulo, d.materia
           FROM documentos d
           WHERE d.id_documento != ? AND d.materia = (
             SELECT materia FROM documentos WHERE id_documento = ?
           )
           ORDER BY d.fecha_emision DESC
           LIMIT 3`,
          [contexto.documentoActivo, contexto.documentoActivo]
        );
        
        if (similares.length > 0) {
          respuesta = `**🔍 Documentos similares a ${infoDocumento.numero_documento}:**\n\n`;
          respuesta += `Encontré ${similares.length} documento(s) de la misma materia (${infoDocumento.materia}):\n\n`;
          
          similares.forEach((doc: any, idx: number) => {
            respuesta += `**${idx + 1}. ${doc.numero_documento}**\n`;
            respuesta += `   📅 ${new Date(doc.fecha_emision).toLocaleDateString('es-ES')}\n`;
            respuesta += `   📋 ${doc.titulo.substring(0, 100)}...\n\n`;
          });
          
          respuesta += `\n💡 **Tip:** Para comparación detallada, usa Gemini con "compara estos documentos en detalle"`;
        } else {
          respuesta = `No encontré documentos similares al actual para comparar. Este documento es único en su materia.`;
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 9.6 FASE 2: ESTADÍSTICAS Y AGGREGATIONS
    if (preguntaLower.match(/cuantos.*documento|total.*documento|cantidad|estadistica|resumen.*general|panorama/)) {
      const stats: any = await query(
        `SELECT 
          COUNT(*) as total_documentos,
          COUNT(DISTINCT tipo_documento) as tipos_diferentes,
          COUNT(DISTINCT materia) as materias_diferentes,
          MIN(fecha_emision) as documento_mas_antiguo,
          MAX(fecha_emision) as documento_mas_reciente
         FROM documentos`
      );
      
      const porTipo: any = await query(
        `SELECT tipo_documento, COUNT(*) as total
         FROM documentos
         WHERE tipo_documento IS NOT NULL
         GROUP BY tipo_documento
         ORDER BY total DESC
         LIMIT 5`
      );
      
      const stat = stats[0];
      respuesta = `**📊 Estadísticas de la Base de Datos:**\n\n`;
      respuesta += `📁 **Total de documentos:** ${stat.total_documentos}\n`;
      respuesta += `📑 **Tipos diferentes:** ${stat.tipos_diferentes}\n`;
      respuesta += `🏷️ **Materias diferentes:** ${stat.materias_diferentes}\n`;
      respuesta += `📅 **Rango de fechas:** ${new Date(stat.documento_mas_antiguo).toLocaleDateString('es-ES')} - ${new Date(stat.documento_mas_reciente).toLocaleDateString('es-ES')}\n\n`;
      
      if (porTipo.length > 0) {
        respuesta += `**📋 Distribución por tipo:**\n`;
        porTipo.forEach((t: any) => {
          const porcentaje = ((t.total / stat.total_documentos) * 100).toFixed(1);
          respuesta += `• ${t.tipo_documento}: ${t.total} (${porcentaje}%)\n`;
        });
      }
      
      // Actividad reciente
      const recientes: any = await query(
        `SELECT COUNT(*) as total, YEAR(fecha_emision) as anio
         FROM documentos
         GROUP BY YEAR(fecha_emision)
         ORDER BY anio DESC
         LIMIT 3`
      );
      
      if (recientes.length > 0) {
        respuesta += `\n**📈 Actividad por año:**\n`;
        recientes.forEach((r: any) => {
          respuesta += `• ${r.anio}: ${r.total} documento${r.total > 1 ? 's' : ''}\n`;
        });
      }
      
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 10. BÚSQUEDA INTELIGENTE CON SINÓNIMOS Y SCORING (modificada para enfoque híbrido)
    if (palabrasClave.length > 0) {
      // Expandir palabras clave con sinónimos
      const palabrasExpandidas: string[] = [];
      palabrasClave.forEach(palabra => {
        const sinonimosDepalabra = expandirConSinonimos(palabra);
        palabrasExpandidas.push(...sinonimosDepalabra);
      });
      
      // Eliminar duplicados
      const palabrasUnicas = Array.from(new Set(palabrasExpandidas));
      console.log(`🔍 Búsqueda expandida: ${palabrasUnicas.join(', ')}`);
      
      // Construir condiciones de búsqueda con scoring
      const searchConditions = palabrasUnicas.map(() => 
        `(
          CASE 
            WHEN d.numero_documento LIKE ? THEN 10
            WHEN d.titulo LIKE ? THEN 5
            WHEN d.resumen LIKE ? THEN 3
            WHEN d.decision_principal LIKE ? THEN 3
            WHEN d.materia LIKE ? THEN 2
            WHEN pk.palabra LIKE ? THEN 1
            ELSE 0
          END
        )`
      ).join(' + ');
      
      const searchParams = palabrasUnicas.flatMap((term: string) => {
        const searchTerm = `%${term}%`;
        return [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm];
      });
      
      const resultados: any = await query(
        `SELECT DISTINCT 
                d.id_documento, 
                d.numero_documento, 
                d.tipo_documento,
                d.fecha_emision, 
                d.titulo, 
                d.resumen, 
                d.materia,
                (${searchConditions}) as score
         FROM documentos d
         LEFT JOIN palabras_clave pk ON d.id_documento = pk.id_documento
         HAVING score > 0
         ORDER BY score DESC, d.fecha_emision DESC
         LIMIT 8`,
        searchParams
      );

      if (resultados.length > 0) {
        const esPlural = resultados.length > 1;
        respuesta = `🔍 Encontré **${resultados.length} documento${esPlural ? 's' : ''}** relacionado${esPlural ? 's' : ''}:\n\n`;
        
        resultados.forEach((doc: any, idx: number) => {
          const relevancia = doc.score >= 10 ? '🔥 Alta relevancia' : 
                            doc.score >= 5 ? '⭐ Relevante' : 
                            '📌 Relacionado';
          
          respuesta += `**${idx + 1}. ${doc.numero_documento}**`;
          if (doc.tipo_documento) respuesta += ` - ${doc.tipo_documento}`;
          respuesta += ` ${relevancia}\n`;
          respuesta += `📅 ${new Date(doc.fecha_emision).toLocaleDateString('es-ES')}\n`;
          if (doc.materia) respuesta += `🏷️ ${doc.materia}\n`;
          respuesta += `📋 ${doc.titulo}\n`;
          
          // Mostrar extracto del resumen con palabras clave resaltadas
          let extracto = doc.resumen.substring(0, 150);
          respuesta += `📝 ${extracto}...\n\n`;
        });
        
        respuesta += `\n💡 **Tip:** Haz clic en el 💬 de un documento para hacer preguntas específicas sobre él.`;
      } else {
        // Búsqueda alternativa más amplia si no hay resultados
        const busquedaAmplia: any = await query(
          `SELECT id_documento, numero_documento, tipo_documento, fecha_emision, titulo, materia
           FROM documentos
           ORDER BY fecha_emision DESC
           LIMIT 5`
        );
        
        if (busquedaAmplia.length > 0) {
          respuesta = `No encontré resultados específicos para tu búsqueda.\n\n`;
          respuesta += `📚 **Documentos recientes disponibles:**\n\n`;
          busquedaAmplia.forEach((doc: any, idx: number) => {
            respuesta += `${idx + 1}. **${doc.numero_documento}**`;
            if (doc.tipo_documento) respuesta += ` - ${doc.tipo_documento}`;
            respuesta += `\n   📅 ${new Date(doc.fecha_emision).toLocaleDateString('es-ES')}`;
            if (doc.materia) respuesta += ` | 🏷️ ${doc.materia}`;
            respuesta += `\n   📋 ${doc.titulo.substring(0, 100)}...\n\n`;
          });
        } else {
          respuesta = await generarRespuestaNoEncontrada(palabrasClave);
        }
      }
      return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);
    }

    // 11. RESPUESTA POR DEFECTO CON SUGERENCIAS
    respuesta = await generarRespuestaNoEncontrada(palabrasClave);
    return generarRespuesta(respuesta, pregunta, contexto, infoDocumento, session_id, usedGemini);

  } catch (error: any) {
    console.error('❌ Error en chatbot:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Error al procesar la consulta', 
        detalle: error.message 
      },
      { status: 500 }
    );
  }
}

// Función auxiliar para generar respuesta final con contexto
function generarRespuesta(
  respuesta: string, 
  pregunta: string, 
  contexto: ContextoConversacion, 
  infoDocumento: any,
  session_id: string,
  usedGemini: boolean = false
) {
  console.log(`✅ Respuesta: ${respuesta.substring(0, 100)}...`);

  // Agregar respuesta al historial
  contexto.historial.push({
    role: 'assistant',
    content: respuesta,
    timestamp: new Date()
  });
  
  // Guardar contexto actualizado
  contextosActivos.set(session_id, contexto);

  return NextResponse.json({
    success: true,
    pregunta,
    respuesta,
    enfoque: usedGemini ? 'gemini' : 'database',
    session_id,
    resolucion: infoDocumento ? {
      id: contexto.documentoActivo,
      numero: infoDocumento.numero_documento,
      sumilla: infoDocumento.resumen,
      tipo: infoDocumento.tipo_documento
    } : null,
    contexto: {
      documentoActivo: contexto.documentoActivo,
      historialSize: contexto.historial.length,
      temaActual: contexto.temaActual
    }
  });
}

// Función auxiliar para respuesta cuando no se encuentra información
async function generarRespuestaNoEncontrada(palabrasClave: string[]) {
  let respuesta = `No encontré información específica`;
  if (palabrasClave.length > 0) {
    respuesta += ` relacionada con: **"${palabrasClave.join(', ')}"**`;
  }
  respuesta += `.\n\n`;
  
  // Sugerir temas disponibles basados en la base de datos
  try {
    const temasSugeridos: any = await query(
      `SELECT DISTINCT materia 
       FROM documentos 
       WHERE materia IS NOT NULL AND materia != ''
       ORDER BY RAND()
       LIMIT 5`
    );
    
    if (temasSugeridos.length > 0) {
      respuesta += `🏷️ **Temas disponibles en la base de datos:**\n`;
      temasSugeridos.forEach((t: any) => {
        respuesta += `• ${t.materia}\n`;
      });
      respuesta += `\n`;
    }
  } catch (error) {
    console.error('Error al obtener temas sugeridos:', error);
  }
  
  respuesta += `**💡 Ejemplos de preguntas que puedes hacer:**\n\n`;
  respuesta += `📋 **Sobre documentos:**\n`;
  respuesta += `• "¿De qué trata este documento?"\n`;
  respuesta += `• "Resumen del RSG-038-2025"\n`;
  respuesta += `• "Buscar documentos sobre presupuesto"\n`;
  respuesta += `• "Documentos de recursos humanos"\n\n`;
  respuesta += `👥 **Sobre personas:**\n`;
  respuesta += `• "¿Quién firmó este documento?"\n`;
  respuesta += `• "Personas mencionadas en el documento"\n`;
  respuesta += `• "¿Quién es el secretario general?"\n`;
  respuesta += `• "Personas con facultades de presupuesto"\n\n`;
  respuesta += `🎯 **Sobre facultades y delegaciones:**\n`;
  respuesta += `• "¿Qué facultades se delegaron?"\n`;
  respuesta += `• "Facultades vigentes"\n`;
  respuesta += `• "Delegaciones de autoridad"\n\n`;
  respuesta += `⚖️ **Sobre decisiones y acciones:**\n`;
  respuesta += `• "¿Qué acciones se tomaron?"\n`;
  respuesta += `• "¿Qué se decidió en este documento?"\n\n`;
  respuesta += `📚 **Sobre normativa:**\n`;
  respuesta += `• "¿Cuál es la base legal?"\n`;
  respuesta += `• "Normas aplicables"\n`;
  respuesta += `• "Artículos citados"\n\n`;
  respuesta += `📅 **Sobre fechas:**\n`;
  respuesta += `• "¿Cuándo fue emitido?"\n`;
  respuesta += `• "¿Cuál es la vigencia?"\n`;
  respuesta += `• "Documentos del 2025"\n`;
  
  return respuesta;
}