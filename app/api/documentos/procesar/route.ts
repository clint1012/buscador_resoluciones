import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import mysql from "mysql2/promise";
import crypto from "crypto";

// Configuración
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// Configuración de BD
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "buscador_resoluciones",
};

// Prompt para Gemini
const PROMPT_ANALISIS = `
Analiza este documento administrativo y extrae TODA la información en formato JSON.

IMPORTANTE: Devuelve SOLO el JSON, sin texto adicional, sin \`\`\`json ni \`\`\`.

Estructura JSON requerida:
{
  "tipo_documento": "Resolución Administrativa / Oficio / Informe",
  "numero_documento": "Número oficial completo",
  "anio": 2025,
  "fecha_emision": "YYYY-MM-DD",
  "entidad": "Institución emisora",
  "titulo": "Título resumido",
  "resumen": "Resumen completo",
  "motivo": "¿Por qué se emitió?",
  "contexto": "Antecedentes",
  "decision_principal": "¿Qué se decidió?",
  "estado_documento": "Vigente/Derogado/Anulado",
  "vigencia_inicio": "YYYY-MM-DD",
  "vigencia_fin": "YYYY-MM-DD o null",
  "materia": "Presupuesto/RRHH/Gestión/Legal",
  "nivel_documento": "Nacional/Institucional/Sectorial",
  "personas": [
    {
      "nombre_completo": "Nombre",
      "cargo": "Cargo",
      "dependencia": "Área",
      "tipo_persona": "Autoridad/Funcionario/Servidor",
      "rol_en_documento": "Firmante/Delegado/Responsable"
    }
  ],
  "acciones": [
    {
      "tipo_accion": "Delegar/Aprobar/Autorizar/Dejar sin efecto",
      "descripcion_accion": "Descripción completa",
      "aplica_a": "¿A quién o qué?",
      "fecha_inicio": "YYYY-MM-DD o null",
      "fecha_fin": "YYYY-MM-DD o null",
      "orden": 1
    }
  ],
  "facultades": [
    {
      "persona_delegada": "Nombre",
      "cargo_persona": "Cargo",
      "materia": "Presupuesto/RRHH/Inversión",
      "descripcion": "Descripción de la facultad",
      "alcance": "Límites (ej: hasta S/ 50,000)",
      "limitaciones": "Restricciones",
      "vigencia": "Temporal/Indefinida/Por periodo",
      "fecha_inicio": "YYYY-MM-DD o null",
      "fecha_fin": "YYYY-MM-DD o null"
    }
  ],
  "base_legal": [
    {
      "norma": "Ley N° X, Constitución, etc.",
      "articulo": "Artículo citado o null",
      "inciso": "Inciso o null",
      "descripcion": "Resumen de qué establece",
      "orden": 1
    }
  ],
  "palabras_clave": ["palabra1", "palabra2", "palabra3"],
  "eventos": [
    {
      "tipo_evento": "Delegación/Derogación/Autorización",
      "quien": "¿Quién?",
      "a_quien": "¿A quién?",
      "que": "¿Qué se hizo?",
      "cuando": "YYYY-MM-DD",
      "por_que": "¿Por qué?",
      "donde": "¿Dónde? o null",
      "orden": 1
    }
  ],
  "confianza_ia": 0.95
}
`;

export async function POST(request: NextRequest) {
  const inicioTiempo = Date.now();
  let connection: mysql.Connection | null = null;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const usuarioId = formData.get("usuarioId") as string || "1";

    if (!file) {
      return NextResponse.json(
        { error: "No se proporcionó ningún archivo" },
        { status: 400 }
      );
    }

    console.log(`📄 Procesando: ${file.name} (${file.size} bytes)`);

    // Convertir archivo a buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const hashArchivo = crypto.createHash("sha256").update(buffer).digest("hex");
    const pdfBase64 = buffer.toString("base64");

    console.log(`🔐 Hash: ${hashArchivo}`);
    console.log("🤖 Analizando con Gemini...");

    // Analizar con Gemini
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

    // Parsear respuesta JSON
    let jsonText = response.trim();
    
    // Limpiar marcadores de código si existen
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    }
    
    const documentoAnalizado = JSON.parse(jsonText);
    console.log(`📋 Documento: ${documentoAnalizado.numero_documento}`);

    // Conectar a la base de datos
    connection = await mysql.createConnection(dbConfig);
    await connection.beginTransaction();

    // Insertar documento principal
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

    // Insertar archivo
    await connection.execute(
      `INSERT INTO archivos (
        id_documento, nombre_archivo, ruta_archivo, tipo_archivo, 
        tamano_bytes, hash_archivo
      ) VALUES (?, ?, ?, 'PDF', ?, ?)`,
      [idDocumento, file.name, `/uploads/${file.name}`, file.size, hashArchivo]
    );

    // Insertar personas y relaciones
    for (const persona of documentoAnalizado.personas || []) {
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

      await connection.execute(
        `INSERT INTO documento_personas (id_documento, id_persona, rol)
         VALUES (?, ?, ?)`,
        [idDocumento, idPersona, persona.rol_en_documento]
      );
    }

    // Insertar acciones
    for (const accion of documentoAnalizado.acciones || []) {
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

    // Insertar facultades delegadas
    for (const facultad of documentoAnalizado.facultades || []) {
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

    // Insertar base legal
    for (const baseLegal of documentoAnalizado.base_legal || []) {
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

    // Insertar palabras clave
    for (const palabra of documentoAnalizado.palabras_clave || []) {
      await connection.execute(
        `INSERT INTO palabras_clave (id_documento, palabra, relevancia)
         VALUES (?, ?, 1.00)`,
        [idDocumento, palabra.toLowerCase()]
      );
    }

    // Insertar eventos
    for (const evento of documentoAnalizado.eventos || []) {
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

    // Registrar log de procesamiento
    const tiempoTotal = Date.now() - inicioTiempo;
    await connection.execute(
      `INSERT INTO logs_procesamiento_ia (
        id_documento, accion, modelo_ia, prompt_usado, respuesta_ia,
        tiempo_procesamiento, exitoso
      ) VALUES (?, 'analisis_completo', 'gemini-2.5-flash', ?, ?, ?, TRUE)`,
      [idDocumento, PROMPT_ANALISIS, response, tiempoTotal]
    );

    await connection.commit();

    console.log(`✅ COMPLETADO en ${tiempoTotal}ms (ID: ${idDocumento})`);

    return NextResponse.json({
      success: true,
      mensaje: "Documento procesado exitosamente",
      idDocumento,
      numeroDocumento: documentoAnalizado.numero_documento,
      tiempoProcesamiento: tiempoTotal,
      estadisticas: {
        personas: documentoAnalizado.personas?.length || 0,
        acciones: documentoAnalizado.acciones?.length || 0,
        facultades: documentoAnalizado.facultades?.length || 0,
        baseLegal: documentoAnalizado.base_legal?.length || 0,
        palabrasClave: documentoAnalizado.palabras_clave?.length || 0,
        eventos: documentoAnalizado.eventos?.length || 0,
      },
    });
  } catch (error: any) {
    console.error("❌ Error:", error);
    if (connection) {
      await connection.rollback();
    }

    return NextResponse.json(
      {
        success: false,
        error: "Error al procesar el documento",
        detalles: error.message,
      },
      { status: 500 }
    );
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}
