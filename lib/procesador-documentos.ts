/**
 * Procesador de Documentos con IA para Chatbot
 * Este script muestra cómo usar Gemini para analizar un PDF
 * y llenar automáticamente la base de datos del chatbot
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import mysql from "mysql2/promise";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

// =====================================================
// CONFIGURACIÓN
// =====================================================

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

// Configuración de BD
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "buscador_resoluciones",
};

// =====================================================
// TIPOS
// =====================================================

interface DocumentoAnalizado {
  // Información básica
  tipo_documento: string;
  numero_documento: string;
  anio: number;
  fecha_emision: string;
  entidad: string;

  // Contenido semántico
  titulo: string;
  resumen: string;
  motivo: string;
  contexto: string;
  decision_principal: string;

  // Clasificación
  estado_documento: string;
  vigencia_inicio: string;
  vigencia_fin: string | null;
  materia: string;
  nivel_documento: string;

  // Personas involucradas
  personas: Persona[];

  // Acciones
  acciones: Accion[];

  // Facultades delegadas
  facultades: FacultadDelegada[];

  // Base legal
  base_legal: BaseLegal[];

  // Palabras clave
  palabras_clave: string[];

  // Eventos
  eventos: EventoChatbot[];

  // Metadata
  confianza_ia: number;
}

interface Persona {
  nombre_completo: string;
  cargo: string;
  dependencia: string;
  tipo_persona: string; // Autoridad, Funcionario, Servidor
  rol_en_documento: string; // Firmante, Delegado, Responsable
}

interface Accion {
  tipo_accion: string;
  descripcion_accion: string;
  aplica_a: string;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  orden: number;
}

interface FacultadDelegada {
  persona_delegada: string;
  cargo_persona: string;
  materia: string;
  descripcion: string;
  alcance: string;
  limitaciones: string | null;
  vigencia: string;
  fecha_inicio: string | null;
  fecha_fin: string | null;
}

interface BaseLegal {
  norma: string;
  articulo: string | null;
  inciso: string | null;
  descripcion: string | null;
  orden: number;
}

interface EventoChatbot {
  tipo_evento: string;
  quien: string;
  a_quien: string;
  que: string;
  cuando: string;
  por_que: string | null;
  donde: string | null;
  orden: number;
}

// =====================================================
// PROMPT PARA GEMINI
// =====================================================

const PROMPT_ANALISIS = `
Analiza este documento administrativo (resolución, oficio o informe) y extrae TODA la información en formato JSON.

Debes extraer:

1. INFORMACIÓN BÁSICA:
   - tipo_documento: "Resolución Administrativa", "Oficio", "Informe", etc.
   - numero_documento: Número oficial completo (ej: "RA-155-2025-P/TC")
   - anio: Año del documento
   - fecha_emision: Fecha en formato YYYY-MM-DD
   - entidad: Institución emisora

2. CONTENIDO SEMÁNTICO (Lo más importante para el chatbot):
   - titulo: Título resumido del documento
   - resumen: Resumen completo de qué trata el documento
   - motivo: ¿POR QUÉ se emitió este documento? (razones, fundamentos)
   - contexto: Antecedentes, situación previa que motiva el documento
   - decision_principal: ¿QUÉ se decidió finalmente? (lo más importante)

3. CLASIFICACIÓN:
   - estado_documento: "Vigente", "Derogado", "Anulado"
   - vigencia_inicio: Fecha de inicio de vigencia (YYYY-MM-DD)
   - vigencia_fin: Fecha de fin (null si es indefinida)
   - materia: "Presupuesto", "Recursos Humanos", "Gestión", "Legal", etc.
   - nivel_documento: "Nacional", "Institucional", "Sectorial"

4. PERSONAS (Array de personas involucradas):
   Para cada persona extraer:
   - nombre_completo: Nombre completo
   - cargo: Cargo que ocupa
   - dependencia: Área, dirección u oficina
   - tipo_persona: "Autoridad", "Funcionario", "Servidor", "Externo"
   - rol_en_documento: "Firmante", "Delegado", "Responsable", "Afectado"

5. ACCIONES (Array de acciones tomadas):
   - tipo_accion: "Delegar", "Aprobar", "Autorizar", "Dejar sin efecto", "Designar"
   - descripcion_accion: Descripción completa de la acción
   - aplica_a: ¿A quién o qué se aplica?
   - fecha_inicio: Si aplica (YYYY-MM-DD)
   - fecha_fin: Si aplica (YYYY-MM-DD)
   - orden: Orden de aparición (1, 2, 3...)

6. FACULTADES DELEGADAS (Array, solo si el documento delega funciones):
   - persona_delegada: Nombre completo
   - cargo_persona: Cargo
   - materia: "Presupuesto", "RRHH", "Contrataciones", etc.
   - descripcion: Descripción de la facultad
   - alcance: Límites (ej: "hasta S/ 50,000")
   - limitaciones: Restricciones específicas
   - vigencia: "Temporal", "Indefinida", "Por periodo"
   - fecha_inicio: Si aplica
   - fecha_fin: Si aplica

7. BASE LEGAL (Array de normas citadas):
   - norma: Nombre de la ley o norma (ej: "Ley N° 27444")
   - articulo: Artículo citado
   - inciso: Inciso o literal
   - descripcion: Resumen de qué establece
   - orden: Orden de citación

8. PALABRAS CLAVE (Array de strings):
   - Lista de 5-15 palabras clave importantes del documento
   - Usar minúsculas
   - Ejemplos: "delegación", "presupuesto", "facultades"

9. EVENTOS (Array de eventos narrativos):
   Para respuestas tipo: "El día X, la persona Y hizo Z porque W"
   - tipo_evento: "Delegación", "Derogación", "Autorización", "Nombramiento"
   - quien: ¿Quién realizó la acción?
   - a_quien: ¿A quién se dirige o afecta?
   - que: ¿Qué se hizo?
   - cuando: Fecha del evento (YYYY-MM-DD)
   - por_que: ¿Por qué se hizo?
   - donde: ¿Dónde aplica? (opcional)
   - orden: Orden cronológico

10. CONFIANZA:
    - confianza_ia: Número entre 0.00 y 1.00 indicando tu confianza en el análisis

IMPORTANTE:
- Devuelve SOLO el JSON, sin texto adicional
- Usa formato de fecha YYYY-MM-DD
- Si un campo no aplica, usa null
- Si un array está vacío, devuelve []
- Sé exhaustivo y preciso

Estructura JSON esperada:
{
  "tipo_documento": "...",
  "numero_documento": "...",
  "anio": 2025,
  "fecha_emision": "2025-12-23",
  "entidad": "...",
  "titulo": "...",
  "resumen": "...",
  "motivo": "...",
  "contexto": "...",
  "decision_principal": "...",
  "estado_documento": "...",
  "vigencia_inicio": "...",
  "vigencia_fin": null,
  "materia": "...",
  "nivel_documento": "...",
  "personas": [...],
  "acciones": [...],
  "facultades": [...],
  "base_legal": [...],
  "palabras_clave": [...],
  "eventos": [...],
  "confianza_ia": 0.95
}
`;

// =====================================================
// FUNCIONES PRINCIPALES
// =====================================================

/**
 * Procesa un documento PDF con Gemini
 */
export async function procesarDocumentoConIA(
  rutaPDF: string,
  usuarioId: number = 1
): Promise<number> {
  console.log(`📄 Procesando documento: ${rutaPDF}`);

  const inicioTiempo = Date.now();
  let connection: mysql.Connection | null = null;

  try {
    // 1. Leer el archivo PDF
    const contenidoPDF = await fs.readFile(rutaPDF);
    const nombreArchivo = path.basename(rutaPDF);
    const hashArchivo = crypto
      .createHash("sha256")
      .update(contenidoPDF)
      .digest("hex");

    console.log(`📊 Archivo: ${nombreArchivo} (${contenidoPDF.length} bytes)`);
    console.log(`🔐 Hash: ${hashArchivo}`);

    // 2. Convertir PDF a base64 para Gemini
    const pdfBase64 = contenidoPDF.toString("base64");

    // 3. Analizar con Gemini
    console.log("🤖 Analizando con Gemini...");

    const result = await model.generateContent([
      PROMPT_ANALISIS,
      {
        inlineData: {
          mimeType: "application/pdf",
          data: pdfBase64,
        },
      },
    ]);

    const response = result.response.text();
    console.log("✅ Análisis completado");

    // 4. Parsear respuesta JSON
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No se pudo extraer JSON de la respuesta de Gemini");
    }

    const documentoAnalizado: DocumentoAnalizado = JSON.parse(jsonMatch[0]);
    console.log(`📋 Documento: ${documentoAnalizado.numero_documento}`);

    // 5. Conectar a la base de datos
    connection = await mysql.createConnection(dbConfig);
    await connection.beginTransaction();

    // 6. Insertar documento principal
    const [resultDoc] = await connection.execute(
      `INSERT INTO documentos (
        tipo_documento, numero_documento, anio, fecha_emision, entidad,
        titulo, resumen, motivo, contexto, decision_principal,
        estado_documento, vigencia_inicio, vigencia_fin, materia, nivel_documento,
        analizado_por_ia, confianza_ia, fecha_analisis, usuario_registro_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, NOW(), ?)`,
      [
        documentoAnalizado.tipo_documento,
        documentoAnalizado.numero_documento,
        documentoAnalizado.anio,
        documentoAnalizado.fecha_emision,
        documentoAnalizado.entidad,
        documentoAnalizado.titulo,
        documentoAnalizado.resumen,
        documentoAnalizado.motivo,
        documentoAnalizado.contexto,
        documentoAnalizado.decision_principal,
        documentoAnalizado.estado_documento,
        documentoAnalizado.vigencia_inicio,
        documentoAnalizado.vigencia_fin,
        documentoAnalizado.materia,
        documentoAnalizado.nivel_documento,
        documentoAnalizado.confianza_ia,
        usuarioId,
      ]
    );

    const idDocumento = (resultDoc as any).insertId;
    console.log(`✅ Documento insertado: ID ${idDocumento}`);

    // 7. Insertar archivo
    await connection.execute(
      `INSERT INTO archivos (
        id_documento, nombre_archivo, ruta_archivo, tipo_archivo, 
        tamano_bytes, hash_archivo
      ) VALUES (?, ?, ?, 'PDF', ?, ?)`,
      [
        idDocumento,
        nombreArchivo,
        rutaPDF,
        contenidoPDF.length,
        hashArchivo,
      ]
    );
    console.log("📁 Archivo registrado");

    // 8. Insertar personas y relaciones
    for (const persona of documentoAnalizado.personas) {
      // Buscar o crear persona
      const [personas]: any = await connection.execute(
        `SELECT id_persona FROM personas 
         WHERE nombre_completo = ? AND cargo = ?`,
        [persona.nombre_completo, persona.cargo]
      );

      let idPersona: number;
      if (personas.length > 0) {
        idPersona = personas[0].id_persona;
      } else {
        const [resultPersona] = await connection.execute(
          `INSERT INTO personas (nombre_completo, cargo, dependencia, tipo_persona)
           VALUES (?, ?, ?, ?)`,
          [
            persona.nombre_completo,
            persona.cargo,
            persona.dependencia,
            persona.tipo_persona,
          ]
        );
        idPersona = (resultPersona as any).insertId;
      }

      // Relacionar con documento
      await connection.execute(
        `INSERT INTO documento_personas (id_documento, id_persona, rol)
         VALUES (?, ?, ?)`,
        [idDocumento, idPersona, persona.rol_en_documento]
      );
    }
    console.log(`👥 ${documentoAnalizado.personas.length} personas procesadas`);

    // 9. Insertar acciones
    for (const accion of documentoAnalizado.acciones) {
      await connection.execute(
        `INSERT INTO acciones (
          id_documento, tipo_accion, descripcion_accion, aplica_a,
          fecha_inicio, fecha_fin, orden
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          idDocumento,
          accion.tipo_accion,
          accion.descripcion_accion,
          accion.aplica_a,
          accion.fecha_inicio,
          accion.fecha_fin,
          accion.orden,
        ]
      );
    }
    console.log(`⚡ ${documentoAnalizado.acciones.length} acciones insertadas`);

    // 10. Insertar facultades delegadas
    for (const facultad of documentoAnalizado.facultades) {
      // Buscar persona delegada
      const [personas]: any = await connection.execute(
        `SELECT id_persona FROM personas WHERE nombre_completo = ?`,
        [facultad.persona_delegada]
      );

      const idPersona = personas.length > 0 ? personas[0].id_persona : null;

      await connection.execute(
        `INSERT INTO facultades_delegadas (
          id_documento, id_persona_delegada, persona_delegada, cargo_persona,
          materia, descripcion, alcance, limitaciones, vigencia,
          fecha_inicio, fecha_fin
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          idDocumento,
          idPersona,
          facultad.persona_delegada,
          facultad.cargo_persona,
          facultad.materia,
          facultad.descripcion,
          facultad.alcance,
          facultad.limitaciones,
          facultad.vigencia,
          facultad.fecha_inicio,
          facultad.fecha_fin,
        ]
      );
    }
    console.log(
      `🎯 ${documentoAnalizado.facultades.length} facultades insertadas`
    );

    // 11. Insertar base legal
    for (const baseLegal of documentoAnalizado.base_legal) {
      await connection.execute(
        `INSERT INTO base_legal (
          id_documento, norma, articulo, inciso, descripcion, orden
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          idDocumento,
          baseLegal.norma,
          baseLegal.articulo,
          baseLegal.inciso,
          baseLegal.descripcion,
          baseLegal.orden,
        ]
      );
    }
    console.log(
      `📚 ${documentoAnalizado.base_legal.length} normas legales insertadas`
    );

    // 12. Insertar palabras clave
    for (const palabra of documentoAnalizado.palabras_clave) {
      await connection.execute(
        `INSERT INTO palabras_clave (id_documento, palabra, relevancia)
         VALUES (?, ?, 1.00)`,
        [idDocumento, palabra.toLowerCase()]
      );
    }
    console.log(
      `🏷️  ${documentoAnalizado.palabras_clave.length} palabras clave insertadas`
    );

    // 13. Insertar eventos
    for (const evento of documentoAnalizado.eventos) {
      await connection.execute(
        `INSERT INTO eventos_chatbot (
          id_documento, tipo_evento, quien, a_quien, que, cuando, por_que, donde, orden
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          idDocumento,
          evento.tipo_evento,
          evento.quien,
          evento.a_quien,
          evento.que,
          evento.cuando,
          evento.por_que,
          evento.donde,
          evento.orden,
        ]
      );
    }
    console.log(`📅 ${documentoAnalizado.eventos.length} eventos insertados`);

    // 14. Registrar log de procesamiento
    const tiempoTotal = Date.now() - inicioTiempo;
    await connection.execute(
      `INSERT INTO logs_procesamiento_ia (
        id_documento, accion, modelo_ia, prompt_usado, respuesta_ia,
        tiempo_procesamiento, exitoso
      ) VALUES (?, 'analisis_completo', 'gemini-1.5-pro', ?, ?, ?, TRUE)`,
      [idDocumento, PROMPT_ANALISIS, response, tiempoTotal]
    );

    // 15. Commit
    await connection.commit();
    console.log(
      `✅ PROCESAMIENTO COMPLETADO en ${tiempoTotal}ms (ID: ${idDocumento})`
    );

    return idDocumento;
  } catch (error) {
    console.error("❌ Error en el procesamiento:", error);
    if (connection) {
      await connection.rollback();
    }
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

/**
 * Reprocesar un documento existente
 */
export async function reprocesarDocumento(
  idDocumento: number
): Promise<void> {
  console.log(`🔄 Reprocesando documento ID: ${idDocumento}`);

  const connection = await mysql.createConnection(dbConfig);

  try {
    // Obtener ruta del archivo
    const [archivos]: any = await connection.execute(
      `SELECT ruta_archivo FROM archivos WHERE id_documento = ?`,
      [idDocumento]
    );

    if (archivos.length === 0) {
      throw new Error("No se encontró el archivo para este documento");
    }

    const rutaPDF = archivos[0].ruta_archivo;

    // Eliminar datos antiguos (excepto el documento base)
    await connection.beginTransaction();

    await connection.execute(
      `DELETE FROM documento_personas WHERE id_documento = ?`,
      [idDocumento]
    );
    await connection.execute(`DELETE FROM acciones WHERE id_documento = ?`, [
      idDocumento,
    ]);
    await connection.execute(
      `DELETE FROM facultades_delegadas WHERE id_documento = ?`,
      [idDocumento]
    );
    await connection.execute(`DELETE FROM base_legal WHERE id_documento = ?`, [
      idDocumento,
    ]);
    await connection.execute(
      `DELETE FROM palabras_clave WHERE id_documento = ?`,
      [idDocumento]
    );
    await connection.execute(
      `DELETE FROM eventos_chatbot WHERE id_documento = ?`,
      [idDocumento]
    );

    await connection.commit();
    await connection.end();

    console.log("🗑️  Datos antiguos eliminados");

    // Procesar nuevamente
    await procesarDocumentoConIA(rutaPDF);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// =====================================================
// EJEMPLO DE USO
// =====================================================

if (require.main === module) {
  const rutaPDF = process.argv[2];

  if (!rutaPDF) {
    console.error("❌ Uso: node procesador-documentos.ts <ruta_pdf>");
    process.exit(1);
  }

  procesarDocumentoConIA(rutaPDF)
    .then((idDocumento) => {
      console.log(`\n🎉 Documento procesado exitosamente!`);
      console.log(`📋 ID del documento: ${idDocumento}`);
      console.log(
        `\n💡 Ahora el chatbot puede responder preguntas sobre este documento sin necesitar IA.`
      );
    })
    .catch((error) => {
      console.error("\n❌ Error:", error.message);
      process.exit(1);
    });
}
