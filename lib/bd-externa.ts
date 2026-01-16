import mysql from 'mysql2/promise';

/**
 * CONEXIÓN A BASE DE DATOS EXTERNA (SOLO LECTURA)
 * ⚠️ IMPORTANTE: Esta BD es de SOLO CONSULTA, NO modificar datos
 * 
 * Servidor: 192.145.233.73
 * Base de datos: jorget6_sisgrh
 * Usuario: jorget6_sisgrh
 * Tablas: res_Resoluciones, res_Categoria
 */

// Pool de conexiones para la BD externa (solo lectura)
const poolBDExterna = mysql.createPool({
  host: '192.145.233.73',
  user: 'jorget6_sisgrh',
  password: 'o[s-Gm}FDtmm',
  database: 'jorget6_sisgrh',
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  connectTimeout: 30000
});

/**
 * Ejecuta una consulta SELECT en la BD externa
 * ⚠️ Solo permite SELECT, rechaza INSERT/UPDATE/DELETE
 */
export async function queryBDExterna(sql: string, params?: any[]) {
  // Validación de seguridad: solo permitir SELECT
  const sqlLower = sql.trim().toLowerCase();
  if (!sqlLower.startsWith('select')) {
    throw new Error('SEGURIDAD: Solo se permiten consultas SELECT en la BD externa');
  }

  const connection = await poolBDExterna.getConnection();
  try {
    const [rows] = await connection.execute(sql, params);
    return rows;
  } finally {
    connection.release();
  }
}

/**
 * Busca una resolución en la BD externa por número, o retorna todos si no se especifica
 * @param numeroResolucion - Número de la resolución (ej: "157-2025-P/TC" o "RA-157-2025-P-TC.pdf"), vacío para todos
 * @param limite - Número máximo de resultados (default: 50)
 * @param offset - Punto de inicio para paginación (default: 0)
 * @returns Información de la resolución y URL del PDF, o array de documentos
 */
export async function buscarPDFEnBDExterna(numeroResolucion: string, limite: number = 50, offset: number = 0) {
  try {
    // Si no se especifica número, devolver todos los documentos
    if (!numeroResolucion || numeroResolucion.trim() === '') {
      console.log(`📋 Obteniendo todos los documentos (límite: ${limite}, offset: ${offset})`);
      
      const resultados: any = await queryBDExterna(
        `SELECT * FROM res_Resoluciones 
         ORDER BY fecha DESC
         LIMIT ? OFFSET ?`,
        [limite, offset]
      );

      if (!Array.isArray(resultados)) {
        return {
          success: false,
          error: 'Error al obtener documentos'
        };
      }

      const documentos = resultados.map(doc => {
        let urlPDF = doc.ctxt_linkExterno;
        if (urlPDF && urlPDF.startsWith('chrome-extension://')) {
          urlPDF = urlPDF.replace(/chrome-extension:\/\/[^/]+\//, '');
        }
        
        let sumillaLimpia = doc.cnom_resolucion || '';
        sumillaLimpia = sumillaLimpia.replace(/^(R\.A\.|RSG|RG|ASP|DIRECTIVA)\s*N°?\s*\d{1,4}-\d{4}[^\s]*\s*/i, '').trim();
        
        return {
          id: doc.nid,
          numero: doc.cnum_resolucion,
          numero_resolucion: doc.cnum_resolucion,
          nombre_archivo: doc.cnom_resolucion,
          sumilla: sumillaLimpia,
          urlPDF: urlPDF,
          fecha: doc.fecha,
          categoria_id: doc.categoria
        };
      });

      console.log(`✅ Encontrados ${documentos.length} documentos`);
      
      return {
        success: true,
        documentos: documentos
      };
    }

    // Búsqueda por número específico (código original)
    console.log(`🔍 Buscando en BD externa: ${numeroResolucion}`);
    
    // Extraer solo el número principal (ej: 154-2025)
    // RA-154-2025-P-TC.pdf → 154-2025
    // RA 154-2025-P/TC → 154-2025
    const match = numeroResolucion.match(/(\d{1,4})-(\d{4})/);
    
    if (!match) {
      console.log(`❌ No se pudo extraer número de: ${numeroResolucion}`);
      return {
        success: false,
        error: 'Formato de número de resolución no válido'
      };
    }
    
    const numeroBase = `${match[1]}-${match[2]}`; // Ej: "154-2025"
    console.log(`📝 Número base extraído: ${numeroBase}`);
    
    // Buscar con el número base
    const resultados: any = await queryBDExterna(
      `SELECT * FROM res_Resoluciones 
       WHERE cnum_resolucion LIKE ?
       ORDER BY fecha DESC
       LIMIT 1`,
      [`%${numeroBase}%`]
    );

    if (!Array.isArray(resultados) || resultados.length === 0) {
      console.log(`❌ No se encontró: ${numeroBase}`);
      return {
        success: false,
        error: 'No se encontró la resolución en la BD externa'
      };
    }

    const doc = resultados[0];
    console.log(`✅ Encontrado: ${doc.cnum_resolucion}`);
    
    // Limpiar URL si tiene el prefijo de extensión de Chrome
    let urlPDF = doc.ctxt_linkExterno;
    if (urlPDF && urlPDF.startsWith('chrome-extension://')) {
      urlPDF = urlPDF.replace(/chrome-extension:\/\/[^/]+\//, '');
    }
    
    // Extraer sumilla limpia (quitar el número de resolución inicial si existe)
    let sumillaLimpia = doc.cnom_resolucion || '';
    // Remover patrones como "R.A. N° 001-2023-P " del inicio
    sumillaLimpia = sumillaLimpia.replace(/^(R\.A\.|RSG|RG|ASP|DIRECTIVA)\s*N°?\s*\d{1,4}-\d{4}[^\s]*\s*/i, '').trim();
    
    return {
      success: true,
      documento: {
        id: doc.nid,
        numero: doc.cnum_resolucion,
        numero_resolucion: doc.cnum_resolucion,
        nombre_archivo: doc.cnom_resolucion,
        sumilla: sumillaLimpia,
        url: urlPDF,
        file_url: urlPDF,
        fecha: doc.fecha,
        categoria_id: doc.categoria
      }
    };
  } catch (error: any) {
    console.error('❌ Error buscando en BD externa:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Descarga el contenido del PDF desde una URL
 * @param urlPDF - URL del PDF (puede ser remota o local)
 * @returns Buffer del PDF
 */
export async function descargarPDFDesdeBDExterna(urlPDF: string) {
  try {
    console.log(`📥 Descargando PDF desde: ${urlPDF}`);
    
    // Si la URL es un archivo local en el servidor externo, puede necesitar ajustes
    // Por ahora asumimos que es una URL completa accesible por HTTP/HTTPS
    const axios = require('axios');
    
    const response = await axios.get(urlPDF, {
      responseType: 'arraybuffer',
      timeout: 60000, // 60 segundos
      maxRedirects: 5
    });

    return {
      success: true,
      buffer: Buffer.from(response.data),
      contentType: response.headers['content-type']
    };
  } catch (error: any) {
    console.error('❌ Error descargando PDF:', error.message);
    return {
      success: false,
      error: error.message,
      buffer: null
    };
  }
}

/**
 * Lista resoluciones disponibles en la BD externa
 * @param filtros - Filtros opcionales (fecha, tipo, categoría, límite)
 */
export async function listarDocumentosBDExterna(filtros?: {
  fecha_inicio?: string;
  fecha_fin?: string;
  tipo?: string;
  categoria_id?: number;
  limite?: number;
}) {
  try {
    let sql = `SELECT * FROM res_Resoluciones WHERE 1=1`;
    const params: any[] = [];

    if (filtros?.fecha_inicio) {
      sql += ` AND fecha >= ?`;
      params.push(filtros.fecha_inicio);
    }

    if (filtros?.fecha_fin) {
      sql += ` AND fecha <= ?`;
      params.push(filtros.fecha_fin);
    }

    if (filtros?.categoria_id) {
      sql += ` AND categoria = ?`;
      params.push(filtros.categoria_id);
    }

    sql += ` ORDER BY fecha DESC LIMIT ?`;
    params.push(filtros?.limite || 50);

    const resultados: any = await queryBDExterna(sql, params);

    return {
      success: true,
      documentos: resultados.map((doc: any) => ({
        id: doc.nid,
        numero_resolucion: doc.cnum_resolucion,
        nombre: doc.cnom_resolucion,
        fecha: doc.fecha,
        url_pdf: doc.ctxt_linkExterno,
        categoria_id: doc.categoria
      })),
      total: resultados.length
    };
  } catch (error: any) {
    console.error('❌ Error listando documentos:', error);
    return {
      success: false,
      error: error.message,
      documentos: []
    };
  }
}

/**
 * Lista las categorías disponibles
 */
export async function listarCategoriasBDExterna() {
  try {
    const categorias: any = await queryBDExterna(
      `SELECT * FROM res_Categoria ORDER BY nombre LIMIT 20`
    );

    return {
      success: true,
      categorias
    };
  } catch (error: any) {
    console.error('❌ Error listando categorías:', error);
    return {
      success: false,
      error: error.message,
      categorias: []
    };
  }
}

/**
 * Prueba la conexión a la BD externa
 */
export async function probarConexionBDExterna() {
  try {
    const resultado: any = await queryBDExterna(
      `SELECT COUNT(*) as total FROM res_Resoluciones`
    );

    return {
      success: true,
      mensaje: 'Conexión exitosa',
      total_resoluciones: resultado[0]?.total || 0
    };
  } catch (error: any) {
    console.error('❌ Error probando conexión:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Verifica si la conexión con la BD externa está configurada
 */
export function verificarConfiguracionBDExterna() {
  return {
    configurada: true,
    servidor: '192.145.233.73',
    database: 'jorget6_sisgrh',
    usuario: 'jorget6_sisgrh',
    modo: 'SOLO LECTURA',
    tablas: ['res_Resoluciones', 'res_Categoria']
  };
}
