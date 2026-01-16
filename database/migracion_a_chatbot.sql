-- =====================================================
-- SCRIPT DE MIGRACIÓN
-- De estructura antigua a nueva estructura de chatbot
-- =====================================================

USE buscador_resoluciones;

-- =====================================================
-- PASO 1: Verificar datos existentes
-- =====================================================
SELECT '📊 Verificando datos existentes...' AS status;

SELECT 
  COUNT(*) AS total_resoluciones,
  MIN(fecha_resolucion) AS fecha_mas_antigua,
  MAX(fecha_resolucion) AS fecha_mas_reciente
FROM resoluciones;

-- =====================================================
-- PASO 2: Migrar datos de resoluciones a documentos
-- =====================================================
SELECT '🔄 Migrando resoluciones a documentos...' AS status;

INSERT INTO documentos (
  tipo_documento,
  numero_documento,
  anio,
  fecha_emision,
  entidad,
  titulo,
  resumen,
  decision_principal,
  estado_documento,
  vigencia_inicio,
  materia,
  nivel_documento,
  analizado_por_ia,
  confianza_ia,
  usuario_registro_id,
  fecha_creacion,
  fecha_actualizacion
)
SELECT 
  COALESCE(r.tipo, 'Resolución Administrativa') AS tipo_documento,
  r.numero_resolucion AS numero_documento,
  YEAR(r.fecha_resolucion) AS anio,
  r.fecha_resolucion AS fecha_emision,
  'Institución' AS entidad, -- Ajustar según tu caso
  COALESCE(r.descripcion, r.sumilla, 'Sin título') AS titulo,
  r.sumilla AS resumen,
  r.sumilla AS decision_principal,
  CASE 
    WHEN r.estado = 'activa' THEN 'Vigente'
    WHEN r.estado = 'archivada' THEN 'Archivado'
    WHEN r.estado = 'anulada' THEN 'Anulado'
    ELSE 'Vigente'
  END AS estado_documento,
  r.fecha_resolucion AS vigencia_inicio,
  NULL AS materia, -- Será llenado por la IA
  'Institucional' AS nivel_documento,
  r.analizado_por_ia AS analizado_por_ia,
  r.confianza_ia AS confianza_ia,
  r.usuario_registro_id AS usuario_registro_id,
  r.fecha_creacion AS fecha_creacion,
  r.fecha_actualizacion AS fecha_actualizacion
FROM resoluciones r
WHERE NOT EXISTS (
  SELECT 1 FROM documentos d 
  WHERE d.numero_documento = r.numero_resolucion 
  AND d.anio = YEAR(r.fecha_resolucion)
);

SELECT CONCAT('✅ ', ROW_COUNT(), ' registros migrados a documentos') AS resultado;

-- =====================================================
-- PASO 3: Migrar archivos
-- =====================================================
SELECT '📁 Migrando información de archivos...' AS status;

INSERT INTO archivos (
  id_documento,
  nombre_archivo,
  ruta_archivo,
  tipo_archivo,
  hash_archivo,
  url_externa,
  fecha_subida
)
SELECT 
  d.id_documento,
  r.nombre_archivo,
  COALESCE(r.archivo_url, CONCAT('/documentos/', r.nombre_archivo)) AS ruta_archivo,
  'PDF' AS tipo_archivo,
  COALESCE(r.hash_archivo, MD5(r.nombre_archivo)) AS hash_archivo,
  r.url_pdf_externo AS url_externa,
  r.fecha_creacion AS fecha_subida
FROM resoluciones r
INNER JOIN documentos d ON d.numero_documento = r.numero_resolucion 
  AND d.anio = YEAR(r.fecha_resolucion)
WHERE r.nombre_archivo IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM archivos a 
    WHERE a.id_documento = d.id_documento
  );

SELECT CONCAT('✅ ', ROW_COUNT(), ' archivos migrados') AS resultado;

-- =====================================================
-- PASO 4: Migrar logs de IA
-- =====================================================
SELECT '🤖 Migrando logs de procesamiento IA...' AS status;

-- Actualizar referencias en logs_procesamiento_ia
UPDATE logs_procesamiento_ia lp
INNER JOIN resoluciones r ON lp.resolucion_id = r.id
INNER JOIN documentos d ON d.numero_documento = r.numero_resolucion 
  AND d.anio = YEAR(r.fecha_resolucion)
SET lp.id_documento = d.id_documento
WHERE lp.id_documento IS NULL;

SELECT '✅ Logs de IA actualizados' AS resultado;

-- =====================================================
-- PASO 5: Migrar contenido segmentado
-- =====================================================
SELECT '📝 Verificando contenido segmentado...' AS status;

-- Nota: La tabla resolucion_contenido se mantiene por ahora
-- pero podría usarse para extraer información a las nuevas tablas

SELECT COUNT(*) AS secciones_disponibles
FROM resolucion_contenido;

-- =====================================================
-- PASO 6: Crear palabras clave básicas
-- =====================================================
SELECT '🏷️ Generando palabras clave iniciales...' AS status;

-- Extraer palabras clave del resumen (palabras más frecuentes)
-- Este es un ejemplo básico, la IA puede mejorar esto después

INSERT INTO palabras_clave (id_documento, palabra, relevancia)
SELECT DISTINCT
  d.id_documento,
  LOWER(palabra) AS palabra,
  1.00 AS relevancia
FROM documentos d
CROSS JOIN (
  -- Palabras comunes en resoluciones administrativas
  SELECT 'resolución' AS palabra UNION ALL
  SELECT 'aprobar' UNION ALL
  SELECT 'autorizar' UNION ALL
  SELECT 'designar' UNION ALL
  SELECT 'delegar' UNION ALL
  SELECT 'presupuesto' UNION ALL
  SELECT 'recursos humanos' UNION ALL
  SELECT 'administrativo' UNION ALL
  SELECT 'gestión' UNION ALL
  SELECT 'institucional'
) palabras_base
WHERE d.resumen LIKE CONCAT('%', palabras_base.palabra, '%')
  AND NOT EXISTS (
    SELECT 1 FROM palabras_clave pk
    WHERE pk.id_documento = d.id_documento 
    AND pk.palabra = LOWER(palabras_base.palabra)
  )
LIMIT 1000;

SELECT CONCAT('✅ ', ROW_COUNT(), ' palabras clave generadas') AS resultado;

-- =====================================================
-- PASO 7: Estadísticas finales
-- =====================================================
SELECT '📊 ESTADÍSTICAS FINALES DE MIGRACIÓN' AS titulo;

SELECT * FROM vista_estadisticas_chatbot;

-- Documentos por tipo
SELECT 
  tipo_documento,
  COUNT(*) AS cantidad,
  MIN(fecha_emision) AS desde,
  MAX(fecha_emision) AS hasta
FROM documentos
GROUP BY tipo_documento;

-- Documentos por estado
SELECT 
  estado_documento,
  COUNT(*) AS cantidad
FROM documentos
GROUP BY estado_documento;

-- Archivos migrados
SELECT 
  COUNT(*) AS total_archivos,
  COUNT(DISTINCT id_documento) AS documentos_con_archivo
FROM archivos;

-- =====================================================
-- PASO 8: Verificación de integridad
-- =====================================================
SELECT '🔍 Verificando integridad de datos...' AS status;

-- Documentos sin archivo
SELECT 
  'Documentos sin archivo' AS verificacion,
  COUNT(*) AS cantidad
FROM documentos d
LEFT JOIN archivos a ON d.id_documento = a.id_documento
WHERE a.id_archivo IS NULL;

-- Documentos no analizados por IA
SELECT 
  'Documentos pendientes de análisis IA' AS verificacion,
  COUNT(*) AS cantidad
FROM documentos
WHERE analizado_por_ia = FALSE OR analizado_por_ia IS NULL;

-- =====================================================
-- NOTAS IMPORTANTES
-- =====================================================
SELECT '📌 NOTAS IMPORTANTES:' AS titulo;
SELECT '1. La tabla "resoluciones" antigua se mantiene por seguridad' AS nota
UNION ALL
SELECT '2. Los siguientes campos deben ser llenados por la IA:'
UNION ALL
SELECT '   - motivo (¿Por qué se emitió?)'
UNION ALL
SELECT '   - contexto (Antecedentes)'
UNION ALL
SELECT '   - decision_principal (¿Qué se decidió?)'
UNION ALL
SELECT '   - materia (Presupuesto, RRHH, etc.)'
UNION ALL
SELECT '3. Las tablas personas, acciones, eventos_chatbot deben poblarse con IA'
UNION ALL
SELECT '4. Las facultades_delegadas y base_legal requieren análisis detallado'
UNION ALL
SELECT '5. Revisar y completar las palabras clave automáticas';

-- =====================================================
-- FIN DE LA MIGRACIÓN
-- =====================================================
SELECT '✅ MIGRACIÓN COMPLETADA EXITOSAMENTE' AS resultado;
SELECT 'Proceder con el análisis de documentos con IA' AS siguiente_paso;
