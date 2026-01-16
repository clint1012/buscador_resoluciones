import { NextRequest, NextResponse } from "next/server";
import mysql from "mysql2/promise";

// Configuración de BD
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "buscador_resoluciones",
};

// Función para detectar el tipo de pregunta y generar la consulta SQL
function generarConsultaSQL(pregunta: string): { sql: string; params: any[] } {
  const preguntaLower = pregunta.toLowerCase();

  // 1. Preguntas sobre firmantes
  if (
    preguntaLower.includes("quién firmó") ||
    preguntaLower.includes("quien firmo") ||
    preguntaLower.includes("firmante")
  ) {
    const numeroDoc = extraerNumeroDocumento(pregunta);
    if (numeroDoc) {
      return {
        sql: `
          SELECT p.nombre_completo, p.cargo, p.dependencia
          FROM documento_personas dp
          JOIN personas p ON dp.id_persona = p.id_persona
          JOIN documentos d ON dp.id_documento = d.id_documento
          WHERE d.numero_documento = ? AND dp.rol = 'Firmante'
        `,
        params: [numeroDoc],
      };
    }
  }

  // 2. Preguntas sobre facultades de una persona
  if (
    preguntaLower.includes("qué facultades") ||
    preguntaLower.includes("que facultades") ||
    preguntaLower.includes("facultades tiene")
  ) {
    const nombrePersona = extraerNombrePersona(pregunta);
    return {
      sql: `
        SELECT f.materia, f.descripcion, f.alcance, f.vigencia, 
               d.numero_documento, d.fecha_emision
        FROM facultades_delegadas f
        JOIN personas p ON f.id_persona_delegada = p.id_persona
        JOIN documentos d ON f.id_documento = d.id_documento
        WHERE p.nombre_completo LIKE ? AND f.activa = TRUE
        ORDER BY f.fecha_inicio DESC
      `,
      params: [`%${nombrePersona}%`],
    };
  }

  // 3. Preguntas sobre el contenido del documento
  if (
    preguntaLower.includes("de qué trata") ||
    preguntaLower.includes("de que trata") ||
    preguntaLower.includes("resumen")
  ) {
    const numeroDoc = extraerNumeroDocumento(pregunta);
    if (numeroDoc) {
      return {
        sql: `
          SELECT numero_documento, titulo, resumen, decision_principal, motivo
          FROM documentos
          WHERE numero_documento = ?
        `,
        params: [numeroDoc],
      };
    }
  }

  // 4. Preguntas sobre acciones
  if (
    preguntaLower.includes("qué acciones") ||
    preguntaLower.includes("que acciones") ||
    preguntaLower.includes("qué se aprobó") ||
    preguntaLower.includes("que se aprobo")
  ) {
    const numeroDoc = extraerNumeroDocumento(pregunta);
    if (numeroDoc) {
      return {
        sql: `
          SELECT a.tipo_accion, a.descripcion_accion, a.aplica_a
          FROM acciones a
          JOIN documentos d ON a.id_documento = d.id_documento
          WHERE d.numero_documento = ?
          ORDER BY a.orden
        `,
        params: [numeroDoc],
      };
    }
  }

  // 5. Preguntas sobre base legal
  if (
    preguntaLower.includes("base legal") ||
    preguntaLower.includes("qué ley") ||
    preguntaLower.includes("que ley") ||
    preguntaLower.includes("artículo")
  ) {
    const numeroDoc = extraerNumeroDocumento(pregunta);
    if (numeroDoc) {
      return {
        sql: `
          SELECT bl.norma, bl.articulo, bl.inciso, bl.descripcion
          FROM base_legal bl
          JOIN documentos d ON bl.id_documento = d.id_documento
          WHERE d.numero_documento = ?
          ORDER BY bl.orden
        `,
        params: [numeroDoc],
      };
    }
  }

  // 6. Búsqueda por palabras clave
  if (
    preguntaLower.includes("buscar") ||
    preguntaLower.includes("documentos sobre")
  ) {
    const palabras = extraerPalabrasClave(pregunta);
    return {
      sql: `
        SELECT DISTINCT d.id_documento, d.numero_documento, d.tipo_documento,
               d.titulo, d.fecha_emision, COUNT(pk.id_palabra) as coincidencias
        FROM documentos d
        JOIN palabras_clave pk ON d.id_documento = pk.id_documento
        WHERE pk.palabra IN (?)
        GROUP BY d.id_documento
        ORDER BY coincidencias DESC, d.fecha_emision DESC
        LIMIT 10
      `,
      params: [palabras],
    };
  }

  // 7. Documentos recientes
  if (
    preguntaLower.includes("últimos") ||
    preguntaLower.includes("ultimos") ||
    preguntaLower.includes("recientes")
  ) {
    return {
      sql: `
        SELECT numero_documento, tipo_documento, titulo, fecha_emision
        FROM documentos
        ORDER BY fecha_emision DESC
        LIMIT 10
      `,
      params: [],
    };
  }

  // 8. Estadísticas generales
  if (
    preguntaLower.includes("cuántos") ||
    preguntaLower.includes("cuantos") ||
    preguntaLower.includes("estadísticas") ||
    preguntaLower.includes("estadisticas")
  ) {
    return {
      sql: `SELECT * FROM vista_estadisticas_chatbot`,
      params: [],
    };
  }

  // Búsqueda de texto completo por defecto
  return {
    sql: `
      SELECT numero_documento, tipo_documento, titulo, resumen, fecha_emision,
             MATCH(resumen, titulo) AGAINST(? IN NATURAL LANGUAGE MODE) AS relevancia
      FROM documentos
      WHERE MATCH(resumen, titulo) AGAINST(? IN NATURAL LANGUAGE MODE)
      ORDER BY relevancia DESC, fecha_emision DESC
      LIMIT 10
    `,
    params: [pregunta, pregunta],
  };
}

// Funciones auxiliares
function extraerNumeroDocumento(pregunta: string): string | null {
  const matches = pregunta.match(/[A-Z]{1,3}-\d+-\d{4}-[A-Z\/]+/i);
  return matches ? matches[0].toUpperCase() : null;
}

function extraerNombrePersona(pregunta: string): string {
  // Extraer nombres propios (palabras con mayúscula inicial)
  const palabras = pregunta.split(" ");
  const nombres = palabras
    .filter((p) => p.length > 3 && p[0] === p[0].toUpperCase())
    .join(" ");
  return nombres || pregunta;
}

function extraerPalabrasClave(pregunta: string): string[] {
  const stopWords = [
    "el",
    "la",
    "los",
    "las",
    "un",
    "una",
    "sobre",
    "buscar",
    "documentos",
    "de",
    "del",
  ];
  return pregunta
    .toLowerCase()
    .split(" ")
    .filter((p) => p.length > 3 && !stopWords.includes(p))
    .slice(0, 5);
}

// Función para formatear la respuesta
function formatearRespuesta(datos: any[], pregunta: string): string {
  if (!datos || datos.length === 0) {
    return "No encontré información relacionada con tu pregunta. ¿Podrías reformularla o proporcionar más detalles?";
  }

  const preguntaLower = pregunta.toLowerCase();

  // Respuesta para firmantes
  if (preguntaLower.includes("quién firmó") || preguntaLower.includes("firmante")) {
    return datos
      .map(
        (d) =>
          `**${d.nombre_completo}**\n- Cargo: ${d.cargo}\n- Dependencia: ${d.dependencia || "N/A"}`
      )
      .join("\n\n");
  }

  // Respuesta para facultades
  if (preguntaLower.includes("facultades")) {
    return datos
      .map(
        (f) =>
          `**Materia:** ${f.materia}\n**Descripción:** ${f.descripcion}\n**Alcance:** ${f.alcance || "No especificado"}\n**Vigencia:** ${f.vigencia}\n**Documento:** ${f.numero_documento}`
      )
      .join("\n\n---\n\n");
  }

  // Respuesta para contenido del documento
  if (preguntaLower.includes("de qué trata")) {
    const d = datos[0];
    return `**${d.numero_documento}**\n\n**Título:** ${d.titulo}\n\n**Resumen:** ${d.resumen}\n\n**Decisión principal:** ${d.decision_principal || "No especificada"}\n\n**Motivo:** ${d.motivo || "No especificado"}`;
  }

  // Respuesta para acciones
  if (preguntaLower.includes("acciones")) {
    return datos
      .map(
        (a) =>
          `**${a.tipo_accion}**\n${a.descripcion_accion}${a.aplica_a ? `\nAplica a: ${a.aplica_a}` : ""}`
      )
      .join("\n\n");
  }

  // Respuesta para base legal
  if (preguntaLower.includes("base legal") || preguntaLower.includes("ley")) {
    return datos
      .map(
        (bl) =>
          `**${bl.norma}**${bl.articulo ? `\nArtículo: ${bl.articulo}` : ""}${bl.inciso ? `\nInciso: ${bl.inciso}` : ""}${bl.descripcion ? `\n${bl.descripcion}` : ""}`
      )
      .join("\n\n");
  }

  // Respuesta para estadísticas
  if (preguntaLower.includes("estadísticas") || preguntaLower.includes("cuántos")) {
    const e = datos[0];
    return `**📊 Estadísticas del Sistema:**\n\n- Total de documentos: **${e.total_documentos}**\n- Documentos vigentes: **${e.documentos_vigentes}**\n- Total de personas: **${e.total_personas}**\n- Total de acciones: **${e.total_acciones}**\n- Facultades activas: **${e.facultades_activas}**\n- Total de eventos: **${e.total_eventos}**\n- Documentos analizados por IA: **${e.documentos_analizados}**`;
  }

  // Respuesta genérica para búsquedas
  return datos
    .map(
      (d) =>
        `**${d.numero_documento}** (${d.fecha_emision})\n${d.tipo_documento}: ${d.titulo}${d.resumen ? `\n${d.resumen.substring(0, 150)}...` : ""}`
    )
    .join("\n\n---\n\n");
}

export async function POST(request: NextRequest) {
  let connection: mysql.Connection | null = null;

  try {
    const { pregunta } = await request.json();

    if (!pregunta || typeof pregunta !== "string") {
      return NextResponse.json(
        { error: "Se requiere una pregunta válida" },
        { status: 400 }
      );
    }

    console.log(`💬 Pregunta: ${pregunta}`);

    // Generar consulta SQL basada en la pregunta
    const { sql, params } = generarConsultaSQL(pregunta);
    console.log(`🔍 SQL: ${sql.substring(0, 100)}...`);

    // Conectar a la base de datos
    connection = await mysql.createConnection(dbConfig);

    // Ejecutar consulta
    const [resultados]: any = await connection.execute(sql, params);

    console.log(`✅ Resultados: ${resultados.length}`);

    // Formatear respuesta
    const respuesta = formatearRespuesta(resultados, pregunta);

    return NextResponse.json({
      success: true,
      pregunta,
      respuesta,
      resultados: resultados.length,
      datos: resultados,
    });
  } catch (error: any) {
    console.error("❌ Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Error al procesar la pregunta",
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
