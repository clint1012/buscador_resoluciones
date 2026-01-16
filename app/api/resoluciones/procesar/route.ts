import { NextRequest, NextResponse } from 'next/server';
import { buscarPDFEnBDExterna, descargarPDFDesdeBDExterna } from '@/lib/bd-externa';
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
    const body = await request.json();
    const { nombreResolucion, urlPDFDirecta } = body;

    if (!nombreResolucion) {
      return NextResponse.json(
        { error: 'El nombre de la resolución es requerido' },
        { status: 400 }
      );
    }

    console.log(`🔍 Buscando resolución: ${nombreResolucion}`);

    // 1. Buscar el PDF en la BD externa
    let urlPDF = urlPDFDirecta;
    let sumillaExterna = null;
    let numeroExacto = null;
    
    if (!urlPDF) {
      const resultadoBusqueda = await buscarPDFEnBDExterna(nombreResolucion);
      
      if (!resultadoBusqueda.success) {
        return NextResponse.json(
          { error: 'No se encontró el documento en la BD externa', detalle: resultadoBusqueda.error },
          { status: 404 }
        );
      }

      urlPDF = resultadoBusqueda.documento?.url || resultadoBusqueda.documento?.file_url;
      sumillaExterna = resultadoBusqueda.documento?.sumilla;
      numeroExacto = resultadoBusqueda.documento?.numero;
    }

    console.log(`📄 PDF encontrado: ${urlPDF}`);

    // 2. Descargar el PDF
    const resultadoDescarga = await descargarPDFDesdeBDExterna(urlPDF);
    
    if (!resultadoDescarga.success || !resultadoDescarga.buffer) {
      return NextResponse.json(
        { error: 'Error al descargar el PDF', detalle: resultadoDescarga.error },
        { status: 500 }
      );
    }

    console.log(`📥 PDF descargado, tamaño: ${resultadoDescarga.buffer.length} bytes`);

    // 3. Calcular hash del PDF
    const hashArchivo = crypto.createHash("sha256").update(resultadoDescarga.buffer).digest("hex");
    const pdfBase64 = resultadoDescarga.buffer.toString("base64");

    console.log(`🔐 Hash: ${hashArchivo}`);
    console.log("🤖 Analizando con Gemini IA...");

    // 4. Analizar con Gemini IA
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
    console.log("✅ Análisis con IA completado");

    // 5. Parsear respuesta JSON
    let jsonText = response.trim();
    
    // Limpiar marcadores de código si existen
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    }
    
    const documentoAnalizado = JSON.parse(jsonText);
    console.log(`📋 Documento analizado: ${documentoAnalizado.numero_documento}`);

    // 6. Conectar a la base de datos y llenar TODAS las tablas del chatbot
    connection = await mysql.createConnection(dbConfig);
    await connection.beginTransaction();

    // 7. Insertar documento principal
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
        documentoAnalizado.motivo || null,
        documentoAnalizado.contexto || null,
        documentoAnalizado.decision_principal || null,
        documentoAnalizado.estado_documento || 'Vigente',
        documentoAnalizado.vigencia_inicio || null,
        documentoAnalizado.vigencia_fin || null,
        documentoAnalizado.materia || null,
        documentoAnalizado.nivel_documento || null,
        documentoAnalizado.confianza_ia || 0.90,
        1, // usuarioId
      ]
    );

    const idDocumento = (resultDoc as any).insertId;
    console.log(`✅ Documento insertado: ID ${idDocumento}`);

    // 8. Insertar archivo (con URL externa)
    await connection.execute(
      `INSERT INTO archivos (
        id_documento, nombre_archivo, ruta_archivo, tipo_archivo, 
        tamano_bytes, hash_archivo, url_externa
      ) VALUES (?, ?, ?, 'PDF', ?, ?, ?)`,
      [idDocumento, nombreResolucion, urlPDF, resultadoDescarga.buffer.length, hashArchivo, urlPDF]
    );

    // 9. Insertar personas y relaciones
    let contadorPersonas = 0;
    for (const persona of documentoAnalizado.personas || []) {
      try {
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
              persona.dependencia || null,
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
        contadorPersonas++;
      } catch (e) {
        console.error(`Error insertando persona: ${persona.nombre_completo}`, e);
      }
    }

    // 10. Insertar acciones
    let contadorAcciones = 0;
    for (const accion of documentoAnalizado.acciones || []) {
      try {
        await connection.execute(
          `INSERT INTO acciones (
            id_documento, tipo_accion, descripcion_accion, aplica_a,
            fecha_inicio, fecha_fin, orden
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            idDocumento,
            accion.tipo_accion,
            accion.descripcion_accion,
            accion.aplica_a || null,
            accion.fecha_inicio || null,
            accion.fecha_fin || null,
            accion.orden || 0,
          ]
        );
        contadorAcciones++;
      } catch (e) {
        console.error(`Error insertando acción`, e);
      }
    }

    // 11. Insertar facultades delegadas
    let contadorFacultades = 0;
    for (const facultad of documentoAnalizado.facultades || []) {
      try {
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
            facultad.alcance || null,
            facultad.limitaciones || null,
            facultad.vigencia || null,
            facultad.fecha_inicio || null,
            facultad.fecha_fin || null,
          ]
        );
        contadorFacultades++;
      } catch (e) {
        console.error(`Error insertando facultad`, e);
      }
    }

    // 12. Insertar base legal
    let contadorBaseLegal = 0;
    for (const baseLegal of documentoAnalizado.base_legal || []) {
      try {
        await connection.execute(
          `INSERT INTO base_legal (
            id_documento, norma, articulo, inciso, descripcion, orden
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            idDocumento,
            baseLegal.norma,
            baseLegal.articulo || null,
            baseLegal.inciso || null,
            baseLegal.descripcion || null,
            baseLegal.orden || 0,
          ]
        );
        contadorBaseLegal++;
      } catch (e) {
        console.error(`Error insertando base legal`, e);
      }
    }

    // 13. Insertar palabras clave
    let contadorPalabras = 0;
    for (const palabra of documentoAnalizado.palabras_clave || []) {
      try {
        await connection.execute(
          `INSERT INTO palabras_clave (id_documento, palabra, relevancia)
           VALUES (?, ?, 1.00)`,
          [idDocumento, palabra.toLowerCase()]
        );
        contadorPalabras++;
      } catch (e) {
        console.error(`Error insertando palabra clave: ${palabra}`, e);
      }
    }

    // 14. Insertar eventos
    let contadorEventos = 0;
    for (const evento of documentoAnalizado.eventos || []) {
      try {
        await connection.execute(
          `INSERT INTO eventos_chatbot (
            id_documento, tipo_evento, quien, a_quien, que, cuando, por_que, donde, orden
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            idDocumento,
            evento.tipo_evento,
            evento.quien || null,
            evento.a_quien || null,
            evento.que,
            evento.cuando,
            evento.por_que || null,
            evento.donde || null,
            evento.orden || 0,
          ]
        );
        contadorEventos++;
      } catch (e) {
        console.error(`Error insertando evento`, e);
      }
    }

    // 15. Registrar log de procesamiento
    const tiempoTotal = Date.now() - inicioTiempo;
    await connection.execute(
      `INSERT INTO logs_procesamiento_ia (
        id_documento, accion, modelo_ia, prompt_usado, respuesta_ia,
        tiempo_procesamiento, exitoso
      ) VALUES (?, 'analisis_completo_bd_externa', 'gemini-2.5-flash', ?, ?, ?, TRUE)`,
      [idDocumento, PROMPT_ANALISIS, response, tiempoTotal]
    );

    await connection.commit();

    console.log(`✅ COMPLETADO en ${tiempoTotal}ms (ID: ${idDocumento})`);
    console.log(`📊 Estadísticas: ${contadorPersonas} personas, ${contadorAcciones} acciones, ${contadorFacultades} facultades, ${contadorBaseLegal} base legal, ${contadorPalabras} palabras clave, ${contadorEventos} eventos`);

    return NextResponse.json({
      success: true,
      data: {
        mensaje: "Documento analizado con IA y guardado en todas las tablas del chatbot",
        metodo: "ia",
        idDocumento,
        numero_resolucion: documentoAnalizado.numero_documento,
        sumilla: sumillaExterna || documentoAnalizado.resumen,
        fecha: documentoAnalizado.fecha_emision,
        tipo: documentoAnalizado.tipo_documento,
        urlPDF: urlPDF,
        tiempoProcesamiento: tiempoTotal,
        estadisticas: {
          personas: contadorPersonas,
          acciones: contadorAcciones,
          facultades: contadorFacultades,
          baseLegal: contadorBaseLegal,
          palabrasClave: contadorPalabras,
          eventos: contadorEventos,
        },
      }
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
    
