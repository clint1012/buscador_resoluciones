-- =====================================================
-- EJEMPLOS DE CONSULTAS SQL PARA EL CHATBOT
-- Sistema de Resoluciones Administrativas
-- =====================================================

-- Este archivo contiene ejemplos de consultas SQL que el chatbot
-- puede usar para responder preguntas sin necesitar IA

-- =====================================================
-- 1. CONSULTAS SOBRE EL DOCUMENTO
-- =====================================================

-- Pregunta: "¿De qué trata la resolución RA-155-2025-P/TC?"
SELECT 
  numero_documento,
  titulo,
  resumen,
  decision_principal
FROM documentos
WHERE numero_documento = 'RA-155-2025-P/TC';

-- Pregunta: "¿Por qué se emitió este documento?"
SELECT 
  numero_documento,
  motivo,
  contexto
FROM documentos
WHERE numero_documento = 'RA-155-2025-P/TC';

-- Pregunta: "¿Cuándo fue emitida la resolución X?"
SELECT 
  numero_documento,
  fecha_emision,
  vigencia_inicio,
  vigencia_fin
FROM documentos
WHERE numero_documento = 'RA-155-2025-P/TC';

-- Pregunta: "¿Está vigente esta resolución?"
SELECT 
  numero_documento,
  estado_documento,
  vigencia_inicio,
  vigencia_fin,
  CASE 
    WHEN estado_documento = 'Vigente' AND (vigencia_fin IS NULL OR vigencia_fin >= CURDATE()) 
    THEN 'Sí, está vigente'
    ELSE 'No está vigente'
  END AS vigencia_actual
FROM documentos
WHERE numero_documento = 'RA-155-2025-P/TC';

-- =====================================================
-- 2. CONSULTAS SOBRE PERSONAS
-- =====================================================

-- Pregunta: "¿Quién firmó la resolución RA-155-2025-P/TC?"
SELECT 
  p.nombre_completo,
  p.cargo,
  p.dependencia
FROM documento_personas dp
JOIN personas p ON dp.id_persona = p.id_persona
JOIN documentos d ON dp.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND dp.rol = 'Firmante';

-- Pregunta: "¿A quién se delegaron las funciones?"
SELECT 
  p.nombre_completo,
  p.cargo,
  dp.descripcion_rol
FROM documento_personas dp
JOIN personas p ON dp.id_persona = p.id_persona
JOIN documentos d ON dp.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND dp.rol = 'Delegado';

-- Pregunta: "¿Qué personas están involucradas en este documento?"
SELECT 
  p.nombre_completo,
  p.cargo,
  dp.rol,
  dp.descripcion_rol
FROM documento_personas dp
JOIN personas p ON dp.id_persona = p.id_persona
JOIN documentos d ON dp.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
ORDER BY dp.orden;

-- Pregunta: "¿Qué documentos firmó Juan Pérez?"
SELECT 
  d.numero_documento,
  d.tipo_documento,
  d.fecha_emision,
  d.titulo
FROM documento_personas dp
JOIN personas p ON dp.id_persona = p.id_persona
JOIN documentos d ON dp.id_documento = d.id_documento
WHERE p.nombre_completo LIKE '%Juan Pérez%'
  AND dp.rol = 'Firmante'
ORDER BY d.fecha_emision DESC;

-- =====================================================
-- 3. CONSULTAS SOBRE ACCIONES
-- =====================================================

-- Pregunta: "¿Qué acciones se tomaron en esta resolución?"
SELECT 
  a.tipo_accion,
  a.descripcion_accion,
  a.aplica_a,
  a.fecha_inicio,
  a.fecha_fin
FROM acciones a
JOIN documentos d ON a.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
ORDER BY a.orden;

-- Pregunta: "¿Qué se aprobó?"
SELECT 
  d.numero_documento,
  a.descripcion_accion,
  a.aplica_a
FROM acciones a
JOIN documentos d ON a.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND a.tipo_accion = 'Aprobar';

-- Pregunta: "¿Qué se dejó sin efecto?"
SELECT 
  d.numero_documento,
  a.descripcion_accion,
  a.aplica_a
FROM acciones a
JOIN documentos d ON a.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND a.tipo_accion = 'Dejar sin efecto';

-- Pregunta: "¿Qué documentos tienen acciones de tipo 'Delegar'?"
SELECT 
  d.numero_documento,
  d.fecha_emision,
  d.titulo,
  a.descripcion_accion
FROM acciones a
JOIN documentos d ON a.id_documento = d.id_documento
WHERE a.tipo_accion = 'Delegar'
ORDER BY d.fecha_emision DESC;

-- =====================================================
-- 4. CONSULTAS SOBRE FACULTADES DELEGADAS
-- =====================================================

-- Pregunta: "¿Qué facultades tiene el Secretario General?"
SELECT 
  f.materia,
  f.descripcion,
  f.alcance,
  f.limitaciones,
  f.vigencia,
  f.fecha_inicio,
  f.fecha_fin,
  d.numero_documento,
  d.fecha_emision
FROM facultades_delegadas f
JOIN personas p ON f.id_persona_delegada = p.id_persona
JOIN documentos d ON f.id_documento = d.id_documento
WHERE p.cargo LIKE '%Secretario General%'
  AND f.activa = TRUE
ORDER BY f.fecha_inicio DESC;

-- Pregunta: "¿Quién puede aprobar modificaciones presupuestarias?"
SELECT 
  p.nombre_completo,
  p.cargo,
  f.descripcion,
  f.alcance,
  d.numero_documento
FROM facultades_delegadas f
JOIN personas p ON f.id_persona_delegada = p.id_persona
JOIN documentos d ON f.id_documento = d.id_documento
WHERE f.materia LIKE '%Presupuesto%'
  AND f.descripcion LIKE '%modificacion%'
  AND f.activa = TRUE;

-- Pregunta: "¿Hasta qué monto puede autorizar X?"
SELECT 
  p.nombre_completo,
  f.materia,
  f.alcance,
  f.descripcion
FROM facultades_delegadas f
JOIN personas p ON f.id_persona_delegada = p.id_persona
WHERE p.nombre_completo LIKE '%nombre%'
  AND f.activa = TRUE
  AND f.alcance IS NOT NULL;

-- Pregunta: "¿Qué facultades están vigentes?"
SELECT * FROM vista_facultades_vigentes
ORDER BY fecha_inicio DESC;

-- Pregunta: "¿Qué facultades se delegaron en diciembre 2025?"
SELECT 
  p.nombre_completo,
  p.cargo,
  f.materia,
  f.descripcion,
  d.numero_documento,
  d.fecha_emision
FROM facultades_delegadas f
JOIN personas p ON f.id_persona_delegada = p.id_persona
JOIN documentos d ON f.id_documento = d.id_documento
WHERE d.fecha_emision BETWEEN '2025-12-01' AND '2025-12-31'
ORDER BY d.fecha_emision DESC;

-- =====================================================
-- 5. CONSULTAS SOBRE BASE LEGAL
-- =====================================================

-- Pregunta: "¿En qué ley se basa esta resolución?"
SELECT 
  bl.norma,
  bl.articulo,
  bl.inciso,
  bl.descripcion
FROM base_legal bl
JOIN documentos d ON bl.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
ORDER BY bl.orden;

-- Pregunta: "¿Qué artículo sustenta la delegación?"
SELECT 
  bl.norma,
  bl.articulo,
  bl.descripcion
FROM base_legal bl
JOIN documentos d ON bl.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND bl.descripcion LIKE '%delegaci%';

-- Pregunta: "¿Qué documentos citan la Ley 27444?"
SELECT 
  d.numero_documento,
  d.tipo_documento,
  d.fecha_emision,
  d.titulo,
  bl.articulo
FROM base_legal bl
JOIN documentos d ON bl.id_documento = d.id_documento
WHERE bl.norma LIKE '%27444%'
ORDER BY d.fecha_emision DESC;

-- =====================================================
-- 6. BÚSQUEDAS POR PALABRAS CLAVE
-- =====================================================

-- Pregunta: "Buscar documentos sobre 'presupuesto'"
SELECT DISTINCT
  d.numero_documento,
  d.tipo_documento,
  d.titulo,
  d.fecha_emision,
  COUNT(pk.id_palabra) as coincidencias
FROM documentos d
JOIN palabras_clave pk ON d.id_documento = pk.id_documento
WHERE pk.palabra = 'presupuesto'
GROUP BY d.id_documento
ORDER BY coincidencias DESC, d.fecha_emision DESC;

-- Pregunta: "Buscar documentos con múltiples palabras clave"
SELECT DISTINCT
  d.numero_documento,
  d.titulo,
  d.fecha_emision,
  GROUP_CONCAT(pk.palabra SEPARATOR ', ') as palabras_encontradas
FROM documentos d
JOIN palabras_clave pk ON d.id_documento = pk.id_documento
WHERE pk.palabra IN ('delegación', 'presupuesto', 'facultades')
GROUP BY d.id_documento
HAVING COUNT(DISTINCT pk.palabra) >= 2
ORDER BY d.fecha_emision DESC;

-- Pregunta: "¿Qué temas trata este documento?" (mostrar palabras clave)
SELECT 
  pk.palabra,
  pk.relevancia
FROM palabras_clave pk
JOIN documentos d ON pk.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
ORDER BY pk.relevancia DESC;

-- =====================================================
-- 7. CONSULTAS SOBRE EVENTOS
-- =====================================================

-- Pregunta: "Resume los eventos principales del documento"
SELECT 
  e.tipo_evento,
  e.quien,
  e.a_quien,
  e.que,
  e.cuando,
  e.por_que
FROM eventos_chatbot e
JOIN documentos d ON e.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
ORDER BY e.orden;

-- Pregunta: "¿Qué eventos ocurrieron en diciembre 2025?"
SELECT 
  d.numero_documento,
  e.tipo_evento,
  e.quien,
  e.que,
  e.cuando
FROM eventos_chatbot e
JOIN documentos d ON e.id_documento = d.id_documento
WHERE e.cuando BETWEEN '2025-12-01' AND '2025-12-31'
ORDER BY e.cuando DESC;

-- Pregunta: "¿Qué delegaciones se realizaron?"
SELECT 
  e.quien AS quien_delega,
  e.a_quien AS quien_recibe,
  e.que AS que_se_delego,
  e.cuando AS fecha,
  d.numero_documento
FROM eventos_chatbot e
JOIN documentos d ON e.id_documento = d.id_documento
WHERE e.tipo_evento = 'Delegación'
ORDER BY e.cuando DESC;

-- =====================================================
-- 8. BÚSQUEDAS TEMPORALES
-- =====================================================

-- Pregunta: "¿Qué resoluciones se emitieron en diciembre 2025?"
SELECT 
  numero_documento,
  tipo_documento,
  titulo,
  fecha_emision
FROM documentos
WHERE fecha_emision BETWEEN '2025-12-01' AND '2025-12-31'
ORDER BY fecha_emision DESC;

-- Pregunta: "¿Cuáles son los documentos más recientes?"
SELECT 
  numero_documento,
  tipo_documento,
  titulo,
  fecha_emision
FROM documentos
ORDER BY fecha_emision DESC
LIMIT 10;

-- Pregunta: "¿Qué documentos están vigentes actualmente?"
SELECT 
  numero_documento,
  tipo_documento,
  titulo,
  fecha_emision,
  vigencia_inicio
FROM documentos
WHERE estado_documento = 'Vigente'
  AND (vigencia_fin IS NULL OR vigencia_fin >= CURDATE())
ORDER BY fecha_emision DESC;

-- =====================================================
-- 9. BÚSQUEDAS DE TEXTO COMPLETO
-- =====================================================

-- Pregunta: "Buscar en todo el contenido: 'delegación presupuesto'"
SELECT 
  numero_documento,
  tipo_documento,
  titulo,
  fecha_emision,
  MATCH(resumen, titulo, motivo) AGAINST('delegación presupuesto' IN NATURAL LANGUAGE MODE) AS relevancia
FROM documentos
WHERE MATCH(resumen, titulo, motivo) AGAINST('delegación presupuesto' IN NATURAL LANGUAGE MODE)
ORDER BY relevancia DESC, fecha_emision DESC
LIMIT 20;

-- Pregunta: "Buscar frase exacta"
SELECT 
  numero_documento,
  titulo,
  resumen
FROM documentos
WHERE resumen LIKE '%modificaciones presupuestarias%'
   OR titulo LIKE '%modificaciones presupuestarias%'
ORDER BY fecha_emision DESC;

-- =====================================================
-- 10. CONSULTAS ESTADÍSTICAS
-- =====================================================

-- Pregunta: "¿Cuántos documentos hay en total?"
SELECT COUNT(*) as total_documentos
FROM documentos;

-- Pregunta: "¿Cuántos documentos por tipo?"
SELECT 
  tipo_documento,
  COUNT(*) as cantidad,
  MIN(fecha_emision) as desde,
  MAX(fecha_emision) as hasta
FROM documentos
GROUP BY tipo_documento
ORDER BY cantidad DESC;

-- Pregunta: "¿Cuántas facultades están activas?"
SELECT COUNT(*) as facultades_activas
FROM facultades_delegadas
WHERE activa = TRUE
  AND (fecha_fin IS NULL OR fecha_fin >= CURDATE());

-- Pregunta: "Estadísticas generales"
SELECT * FROM vista_estadisticas_chatbot;

-- Pregunta: "¿Cuántos documentos se procesaron este mes?"
SELECT 
  COUNT(*) as documentos_mes,
  MONTH(fecha_creacion) as mes,
  YEAR(fecha_creacion) as año
FROM documentos
WHERE YEAR(fecha_creacion) = YEAR(CURDATE())
  AND MONTH(fecha_creacion) = MONTH(CURDATE())
GROUP BY YEAR(fecha_creacion), MONTH(fecha_creacion);

-- =====================================================
-- 11. CONSULTAS COMBINADAS (COMPLEJAS)
-- =====================================================

-- Pregunta: "¿Qué facultades en materia de presupuesto se delegaron en diciembre 2025?"
SELECT 
  d.numero_documento,
  d.fecha_emision,
  p.nombre_completo AS delegado,
  p.cargo,
  f.descripcion AS facultad,
  f.alcance
FROM facultades_delegadas f
JOIN documentos d ON f.id_documento = d.id_documento
JOIN personas p ON f.id_persona_delegada = p.id_persona
WHERE f.materia LIKE '%Presupuesto%'
  AND d.fecha_emision BETWEEN '2025-12-01' AND '2025-12-31'
ORDER BY d.fecha_emision DESC;

-- Pregunta: "Documentos firmados por X que deleguen funciones"
SELECT DISTINCT
  d.numero_documento,
  d.titulo,
  d.fecha_emision,
  firmante.nombre_completo AS firmante,
  delegado.nombre_completo AS delegado,
  a.descripcion_accion
FROM documentos d
JOIN documento_personas dp1 ON d.id_documento = dp1.id_documento AND dp1.rol = 'Firmante'
JOIN personas firmante ON dp1.id_persona = firmante.id_persona
JOIN acciones a ON d.id_documento = a.id_documento AND a.tipo_accion = 'Delegar'
JOIN documento_personas dp2 ON d.id_documento = dp2.id_documento AND dp2.rol = 'Delegado'
JOIN personas delegado ON dp2.id_persona = delegado.id_persona
WHERE firmante.nombre_completo LIKE '%Luz Pacheco%'
ORDER BY d.fecha_emision DESC;

-- Pregunta: "Línea de tiempo de eventos de una persona"
SELECT 
  e.cuando,
  e.tipo_evento,
  e.que,
  d.numero_documento
FROM eventos_chatbot e
JOIN documentos d ON e.id_documento = d.id_documento
WHERE e.quien LIKE '%Juan Carlos%' OR e.a_quien LIKE '%Juan Carlos%'
ORDER BY e.cuando DESC;

-- =====================================================
-- FIN DE EJEMPLOS
-- =====================================================

-- Nota: Estas consultas son ejemplos base.
-- El chatbot debe adaptarlas según la pregunta específica del usuario.
