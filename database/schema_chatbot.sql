-- =====================================================
-- ESQUEMA DE BASE DE DATOS PARA CHATBOT
-- Sistema: Buscador de Resoluciones Administrativas
-- Optimizado para respuestas sin IA en cada consulta
-- =====================================================

USE buscador_resoluciones;

-- =====================================================
-- LIMPIEZA: Eliminar tablas antiguas no utilizadas
-- =====================================================

-- Tablas que ya no se usan
DROP TABLE IF EXISTS expediente_resoluciones;
DROP TABLE IF EXISTS expedientes;
DROP TABLE IF EXISTS historial_busquedas;

-- =====================================================
-- 1️⃣ TABLA PRINCIPAL: documentos
-- Cerebro del chatbot
-- =====================================================
CREATE TABLE IF NOT EXISTS documentos (
  id_documento INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Identificación del documento
  tipo_documento VARCHAR(50) NOT NULL COMMENT 'Resolución, Oficio, Informe, Memorándum',
  numero_documento VARCHAR(100) NOT NULL COMMENT 'Ej: RA-155-2025-P/TC',
  anio INT NOT NULL,
  fecha_emision DATE NOT NULL,
  
  -- Entidad emisora
  entidad VARCHAR(150) NOT NULL COMMENT 'Ej: Tribunal Constitucional',
  
  -- Contenido semántico (núcleo para el chatbot)
  titulo VARCHAR(255) NOT NULL,
  resumen TEXT NOT NULL COMMENT 'Resumen semántico del documento',
  motivo TEXT COMMENT '¿Por qué se emitió este documento?',
  contexto TEXT COMMENT 'Antecedentes y contexto',
  decision_principal TEXT COMMENT '¿Qué se decidió?',
  
  -- Estado y vigencia
  estado_documento VARCHAR(50) DEFAULT 'Vigente' COMMENT 'Vigente, Derogado, Anulado',
  vigencia_inicio DATE,
  vigencia_fin DATE,
  
  -- Clasificación
  materia VARCHAR(100) COMMENT 'Presupuesto, RRHH, Gestión, Legal',
  nivel_documento VARCHAR(50) COMMENT 'Nacional, Institucional, Sectorial',
  
  -- Metadata de procesamiento
  analizado_por_ia BOOLEAN DEFAULT FALSE,
  confianza_ia DECIMAL(3,2) DEFAULT 0.00,
  fecha_analisis TIMESTAMP NULL,
  
  -- Auditoría
  usuario_registro_id INT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Índices para búsqueda rápida
  INDEX idx_tipo (tipo_documento),
  INDEX idx_numero (numero_documento),
  INDEX idx_anio (anio),
  INDEX idx_fecha_emision (fecha_emision),
  INDEX idx_entidad (entidad),
  INDEX idx_estado (estado_documento),
  INDEX idx_materia (materia),
  INDEX idx_vigencia (vigencia_inicio, vigencia_fin),
  
  -- Búsqueda de texto completo
  FULLTEXT INDEX idx_fulltext_titulo (titulo),
  FULLTEXT INDEX idx_fulltext_resumen (resumen),
  FULLTEXT INDEX idx_fulltext_motivo (motivo),
  FULLTEXT INDEX idx_fulltext_decision (decision_principal),
  
  -- Restricciones
  UNIQUE KEY unique_numero_anio (numero_documento, anio),
  FOREIGN KEY (usuario_registro_id) REFERENCES usuarios(id) ON DELETE SET NULL
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Tabla principal de documentos administrativos para el chatbot';

-- =====================================================
-- 2️⃣ TABLA: personas
-- Para identificar quién es quién
-- =====================================================
CREATE TABLE IF NOT EXISTS personas (
  id_persona INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Información personal
  nombre_completo VARCHAR(200) NOT NULL,
  cargo VARCHAR(150) NOT NULL,
  dependencia VARCHAR(150) COMMENT 'Área, dirección, oficina',
  
  -- Clasificación
  tipo_persona VARCHAR(50) NOT NULL COMMENT 'Autoridad, Funcionario, Servidor, Externo',
  
  -- Metadata
  activo BOOLEAN DEFAULT TRUE,
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_nombre (nombre_completo),
  INDEX idx_cargo (cargo),
  INDEX idx_dependencia (dependencia),
  INDEX idx_tipo (tipo_persona),
  INDEX idx_activo (activo),
  
  -- Búsqueda de texto completo
  FULLTEXT INDEX idx_fulltext_nombre (nombre_completo, cargo)
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Catálogo de personas mencionadas en documentos';

-- =====================================================
-- 3️⃣ TABLA: documento_personas
-- Relación muchos a muchos (clave para chatbots)
-- =====================================================
CREATE TABLE IF NOT EXISTS documento_personas (
  id_doc_persona INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relaciones
  id_documento INT NOT NULL,
  id_persona INT NOT NULL,
  
  -- Rol de la persona en el documento
  rol VARCHAR(100) NOT NULL COMMENT 'Firmante, Delegado, Responsable, Afectado, Autoridad',
  
  -- Detalles adicionales
  descripcion_rol TEXT COMMENT 'Descripción específica del rol',
  orden INT DEFAULT 0 COMMENT 'Orden de aparición (útil para firmas múltiples)',
  
  -- Metadata
  fecha_asignacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_persona (id_persona),
  INDEX idx_rol (rol),
  INDEX idx_documento_rol (id_documento, rol),
  
  -- Restricciones
  UNIQUE KEY unique_doc_persona_rol (id_documento, id_persona, rol),
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE,
  FOREIGN KEY (id_persona) REFERENCES personas(id_persona) ON DELETE CASCADE
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Relación entre documentos y personas involucradas';

-- =====================================================
-- 4️⃣ TABLA: acciones
-- Lo más importante para razonamiento del chatbot
-- =====================================================
CREATE TABLE IF NOT EXISTS acciones (
  id_accion INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relación con documento
  id_documento INT NOT NULL,
  
  -- Tipo de acción
  tipo_accion VARCHAR(100) NOT NULL COMMENT 'Delegar, Aprobar, Autorizar, Dejar sin efecto, Designar',
  
  -- Descripción detallada
  descripcion_accion TEXT NOT NULL,
  
  -- Información adicional
  aplica_a VARCHAR(200) COMMENT '¿A quién o qué aplica la acción?',
  fecha_inicio DATE COMMENT 'Inicio de vigencia de la acción',
  fecha_fin DATE COMMENT 'Fin de vigencia de la acción',
  
  -- Metadata
  orden INT DEFAULT 0 COMMENT 'Orden de la acción en el documento',
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_tipo_accion (tipo_accion),
  INDEX idx_fecha_inicio (fecha_inicio),
  INDEX idx_fecha_fin (fecha_fin),
  
  -- Búsqueda de texto completo
  FULLTEXT INDEX idx_fulltext_descripcion (descripcion_accion),
  
  -- Restricciones
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Acciones tomadas en cada documento';

-- =====================================================
-- 5️⃣ TABLA: facultades_delegadas
-- Especializada para delegación de funciones
-- =====================================================
CREATE TABLE IF NOT EXISTS facultades_delegadas (
  id_facultad INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relación con documento
  id_documento INT NOT NULL,
  
  -- Persona que recibe la delegación
  id_persona_delegada INT COMMENT 'Referencia a tabla personas',
  persona_delegada VARCHAR(200) NOT NULL COMMENT 'Nombre de quien recibe la facultad',
  cargo_persona VARCHAR(150) NOT NULL,
  
  -- Facultad delegada
  materia VARCHAR(150) NOT NULL COMMENT 'Presupuesto, RRHH, Inversión, Contrataciones',
  descripcion TEXT NOT NULL COMMENT 'Descripción detallada de la facultad',
  
  -- Alcance
  alcance VARCHAR(200) COMMENT 'Monto, tipo de actividad, etc.',
  limitaciones TEXT COMMENT 'Restricciones o límites de la facultad',
  
  -- Vigencia
  vigencia VARCHAR(100) COMMENT 'Temporal, Indefinida, Por periodo',
  fecha_inicio DATE,
  fecha_fin DATE,
  
  -- Metadata
  activa BOOLEAN DEFAULT TRUE,
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_persona (id_persona_delegada),
  INDEX idx_materia (materia),
  INDEX idx_activa (activa),
  INDEX idx_vigencia (fecha_inicio, fecha_fin),
  
  -- Búsqueda de texto completo
  FULLTEXT INDEX idx_fulltext_descripcion (descripcion),
  
  -- Restricciones
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE,
  FOREIGN KEY (id_persona_delegada) REFERENCES personas(id_persona) ON DELETE SET NULL
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Facultades y funciones delegadas';

-- =====================================================
-- 6️⃣ TABLA: base_legal
-- Fundamentos normativos
-- =====================================================
CREATE TABLE IF NOT EXISTS base_legal (
  id_base_legal INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relación con documento
  id_documento INT NOT NULL,
  
  -- Norma citada
  norma VARCHAR(200) NOT NULL COMMENT 'Ley N° 27444, Constitución Política, etc.',
  articulo VARCHAR(50) COMMENT 'Artículo específico citado',
  inciso VARCHAR(50) COMMENT 'Inciso o literal',
  
  -- Descripción
  descripcion TEXT COMMENT 'Resumen de lo que establece la norma',
  
  -- Metadata
  orden INT DEFAULT 0 COMMENT 'Orden de citación',
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_norma (norma),
  
  -- Búsqueda de texto completo
  FULLTEXT INDEX idx_fulltext_norma (norma, descripcion),
  
  -- Restricciones
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Base legal y normativa citada en documentos';

-- =====================================================
-- 7️⃣ TABLA: palabras_clave
-- Optimizada para NLP y embeddings
-- =====================================================
CREATE TABLE IF NOT EXISTS palabras_clave (
  id_palabra INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relación con documento
  id_documento INT NOT NULL,
  
  -- Palabra clave
  palabra VARCHAR(100) NOT NULL,
  
  -- Peso o relevancia (opcional)
  relevancia DECIMAL(3,2) DEFAULT 1.00 COMMENT 'Peso de la palabra (0-1)',
  
  -- Metadata
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_palabra (palabra),
  INDEX idx_relevancia (relevancia),
  
  -- Restricciones
  UNIQUE KEY unique_doc_palabra (id_documento, palabra),
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Palabras clave extraídas de documentos';

-- =====================================================
-- 8️⃣ TABLA: eventos_chatbot
-- Convierte documentos en eventos entendibles
-- =====================================================
CREATE TABLE IF NOT EXISTS eventos_chatbot (
  id_evento INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relación con documento
  id_documento INT NOT NULL,
  
  -- Tipo de evento
  tipo_evento VARCHAR(100) NOT NULL COMMENT 'Delegación, Derogación, Autorización, Nombramiento',
  
  -- Preguntas clave: Quién, A quién, Qué, Cuándo, Por qué
  quien VARCHAR(200) COMMENT '¿Quién realizó la acción?',
  a_quien VARCHAR(200) COMMENT '¿A quién se dirige o afecta?',
  que TEXT NOT NULL COMMENT '¿Qué se hizo?',
  cuando DATE NOT NULL COMMENT '¿Cuándo ocurrió?',
  por_que TEXT COMMENT '¿Por qué se hizo?',
  
  -- Ubicación o contexto
  donde VARCHAR(200) COMMENT '¿Dónde aplica?',
  
  -- Metadata
  orden INT DEFAULT 0 COMMENT 'Orden del evento en el documento',
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_tipo_evento (tipo_evento),
  INDEX idx_cuando (cuando),
  INDEX idx_quien (quien),
  
  -- Búsqueda de texto completo
  FULLTEXT INDEX idx_fulltext_que (que, por_que),
  
  -- Restricciones
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Eventos extraídos de documentos para el chatbot';

-- =====================================================
-- 9️⃣ TABLA: archivos
-- Gestión de archivos físicos
-- =====================================================
CREATE TABLE IF NOT EXISTS archivos (
  id_archivo INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Relación con documento
  id_documento INT NOT NULL,
  
  -- Información del archivo
  nombre_archivo VARCHAR(200) NOT NULL,
  ruta_archivo VARCHAR(300) NOT NULL COMMENT 'Ruta en el servidor o URL',
  tipo_archivo VARCHAR(50) DEFAULT 'PDF' COMMENT 'PDF, DOCX, etc.',
  tamano_bytes BIGINT COMMENT 'Tamaño del archivo en bytes',
  
  -- Verificación
  hash_archivo VARCHAR(200) NOT NULL COMMENT 'Hash MD5/SHA256 para verificación de integridad',
  
  -- URLs externas
  url_externa VARCHAR(500) COMMENT 'URL en sistema externo',
  
  -- Metadata
  fecha_subida TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_hash (hash_archivo),
  INDEX idx_nombre (nombre_archivo),
  
  -- Restricciones
  UNIQUE KEY unique_hash (hash_archivo),
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Archivos físicos asociados a documentos';

-- =====================================================
-- TABLA AUXILIAR: logs_procesamiento_ia
-- (Mantenida para auditoría)
-- =====================================================
CREATE TABLE IF NOT EXISTS logs_procesamiento_ia (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Referencia al documento procesado
  id_documento INT,
  
  -- Información del procesamiento
  accion VARCHAR(50) COMMENT 'analisis_inicial, re_analisis, extraccion_campos',
  modelo_ia VARCHAR(50) DEFAULT 'gemini-1.5-pro',
  
  -- Detalles técnicos
  prompt_usado TEXT,
  respuesta_ia TEXT,
  tiempo_procesamiento INT COMMENT 'Milisegundos',
  tokens_usados INT,
  costo_estimado DECIMAL(10,4),
  
  -- Resultado
  exitoso BOOLEAN DEFAULT TRUE,
  error_mensaje TEXT,
  
  -- Metadata
  fecha_procesamiento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_fecha (fecha_procesamiento),
  INDEX idx_exitoso (exitoso),
  
  -- Restricciones
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE SET NULL
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Logs de procesamiento con inteligencia artificial';

-- =====================================================
-- TABLA AUXILIAR: historial_documentos
-- Auditoría de cambios
-- =====================================================
CREATE TABLE IF NOT EXISTS historial_documentos (
  id_historial INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Documento modificado
  id_documento INT NOT NULL,
  
  -- Cambio realizado
  campo_modificado VARCHAR(50) NOT NULL,
  valor_anterior TEXT,
  valor_nuevo TEXT,
  
  -- Usuario responsable
  usuario_id INT,
  motivo VARCHAR(255),
  
  -- Metadata
  fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_documento (id_documento),
  INDEX idx_usuario (usuario_id),
  INDEX idx_fecha (fecha_modificacion),
  
  -- Restricciones
  FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Historial de modificaciones en documentos';

-- =====================================================
-- VISTAS: Para consultas rápidas del chatbot
-- =====================================================

-- Vista: Documentos con sus firmantes
CREATE OR REPLACE VIEW vista_documentos_firmantes AS
SELECT 
  d.id_documento,
  d.numero_documento,
  d.tipo_documento,
  d.fecha_emision,
  d.titulo,
  p.nombre_completo AS firmante,
  p.cargo AS cargo_firmante
FROM documentos d
INNER JOIN documento_personas dp ON d.id_documento = dp.id_documento
INNER JOIN personas p ON dp.id_persona = p.id_persona
WHERE dp.rol = 'Firmante'
ORDER BY d.fecha_emision DESC;

-- Vista: Facultades vigentes por persona
CREATE OR REPLACE VIEW vista_facultades_vigentes AS
SELECT 
  p.nombre_completo,
  p.cargo,
  f.materia,
  f.descripcion,
  f.vigencia,
  f.fecha_inicio,
  f.fecha_fin,
  d.numero_documento,
  d.fecha_emision
FROM facultades_delegadas f
INNER JOIN personas p ON f.id_persona_delegada = p.id_persona
INNER JOIN documentos d ON f.id_documento = d.id_documento
WHERE f.activa = TRUE
  AND (f.fecha_fin IS NULL OR f.fecha_fin >= CURDATE())
ORDER BY p.nombre_completo, f.materia;

-- Vista: Estadísticas generales
CREATE OR REPLACE VIEW vista_estadisticas_chatbot AS
SELECT 
  (SELECT COUNT(*) FROM documentos) AS total_documentos,
  (SELECT COUNT(*) FROM documentos WHERE estado_documento = 'Vigente') AS documentos_vigentes,
  (SELECT COUNT(*) FROM personas) AS total_personas,
  (SELECT COUNT(*) FROM acciones) AS total_acciones,
  (SELECT COUNT(*) FROM facultades_delegadas WHERE activa = TRUE) AS facultades_activas,
  (SELECT COUNT(*) FROM eventos_chatbot) AS total_eventos,
  (SELECT COUNT(*) FROM documentos WHERE analizado_por_ia = TRUE) AS documentos_analizados;

-- Vista: Últimos eventos cronológicos
CREATE OR REPLACE VIEW vista_eventos_recientes AS
SELECT 
  e.tipo_evento,
  e.quien,
  e.a_quien,
  e.que,
  e.cuando,
  e.por_que,
  d.numero_documento,
  d.tipo_documento
FROM eventos_chatbot e
INNER JOIN documentos d ON e.id_documento = d.id_documento
ORDER BY e.cuando DESC
LIMIT 100;

-- =====================================================
-- PROCEDIMIENTOS ALMACENADOS
-- =====================================================

DELIMITER //

-- Procedimiento: Buscar documentos por palabras clave
CREATE PROCEDURE IF NOT EXISTS sp_buscar_por_palabras_clave(
  IN palabras VARCHAR(255)
)
BEGIN
  SELECT DISTINCT
    d.id_documento,
    d.numero_documento,
    d.tipo_documento,
    d.titulo,
    d.resumen,
    d.fecha_emision,
    COUNT(pk.id_palabra) AS coincidencias
  FROM documentos d
  INNER JOIN palabras_clave pk ON d.id_documento = pk.id_documento
  WHERE pk.palabra IN (
    SELECT TRIM(SUBSTRING_INDEX(SUBSTRING_INDEX(palabras, ',', n.n), ',', -1))
    FROM (SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) n
    WHERE LENGTH(palabras) - LENGTH(REPLACE(palabras, ',', '')) >= n.n - 1
  )
  GROUP BY d.id_documento
  ORDER BY coincidencias DESC, d.fecha_emision DESC
  LIMIT 50;
END //

-- Procedimiento: Obtener facultades de una persona
CREATE PROCEDURE IF NOT EXISTS sp_facultades_persona(
  IN nombre_persona VARCHAR(200)
)
BEGIN
  SELECT 
    f.materia,
    f.descripcion,
    f.alcance,
    f.vigencia,
    f.fecha_inicio,
    f.fecha_fin,
    d.numero_documento,
    d.fecha_emision
  FROM facultades_delegadas f
  INNER JOIN personas p ON f.id_persona_delegada = p.id_persona
  INNER JOIN documentos d ON f.id_documento = d.id_documento
  WHERE p.nombre_completo LIKE CONCAT('%', nombre_persona, '%')
    AND f.activa = TRUE
  ORDER BY f.fecha_inicio DESC;
END //

-- Procedimiento: Obtener base legal de un documento
CREATE PROCEDURE IF NOT EXISTS sp_base_legal_documento(
  IN numero_doc VARCHAR(100)
)
BEGIN
  SELECT 
    bl.norma,
    bl.articulo,
    bl.inciso,
    bl.descripcion,
    bl.orden
  FROM base_legal bl
  INNER JOIN documentos d ON bl.id_documento = d.id_documento
  WHERE d.numero_documento = numero_doc
  ORDER BY bl.orden;
END //

DELIMITER ;

-- =====================================================
-- DATOS DE EJEMPLO (Opcional para testing)
-- =====================================================
/*
-- Insertar documento de ejemplo
INSERT INTO documentos (
  tipo_documento, numero_documento, anio, fecha_emision, entidad,
  titulo, resumen, motivo, decision_principal,
  estado_documento, vigencia_inicio, materia, nivel_documento,
  analizado_por_ia, confianza_ia, usuario_registro_id
) VALUES (
  'Resolución Administrativa',
  'RA-155-2025-P/TC',
  2025,
  '2025-12-23',
  'Tribunal Constitucional',
  'Delegación de Facultades Administrativas',
  'Resolución que delega facultades administrativas y presupuestales al Secretario General',
  'Optimizar la gestión administrativa institucional',
  'Delegar facultades en materia de presupuesto y RRHH al Secretario General',
  'Vigente',
  '2025-12-24',
  'Administración',
  'Institucional',
  TRUE,
  0.95,
  1
);

-- Insertar personas
INSERT INTO personas (nombre_completo, cargo, dependencia, tipo_persona) VALUES
('Luz Pacheco Zerga', 'Presidenta', 'Presidencia', 'Autoridad'),
('Juan Carlos Ruiz Molleda', 'Secretario General', 'Secretaría General', 'Funcionario');

-- Insertar relación documento-personas
INSERT INTO documento_personas (id_documento, id_persona, rol) VALUES
(1, 1, 'Firmante'),
(1, 2, 'Delegado');

-- Insertar facultad delegada
INSERT INTO facultades_delegadas (
  id_documento, id_persona_delegada, persona_delegada, cargo_persona,
  materia, descripcion, vigencia, activa
) VALUES (
  1, 2, 'Juan Carlos Ruiz Molleda', 'Secretario General',
  'Presupuesto',
  'Aprobar modificaciones presupuestarias hasta S/ 50,000',
  'Indefinida',
  TRUE
);

-- Insertar palabras clave
INSERT INTO palabras_clave (id_documento, palabra, relevancia) VALUES
(1, 'delegación', 1.00),
(1, 'presupuesto', 0.90),
(1, 'facultades', 0.95),
(1, 'administrativo', 0.80);
*/

-- =====================================================
-- ÍNDICES ADICIONALES PARA PERFORMANCE
-- =====================================================

-- Índices compuestos para consultas comunes del chatbot
-- Se ignoran los errores si ya existen
SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0;

ALTER TABLE documentos ADD INDEX IF NOT EXISTS idx_doc_tipo_fecha (tipo_documento, fecha_emision);
ALTER TABLE documentos ADD INDEX IF NOT EXISTS idx_doc_estado_vigencia (estado_documento, vigencia_inicio, vigencia_fin);
ALTER TABLE eventos_chatbot ADD INDEX IF NOT EXISTS idx_evento_tipo_fecha (tipo_evento, cuando);
ALTER TABLE acciones ADD INDEX IF NOT EXISTS idx_accion_tipo_doc (tipo_accion, id_documento);

SET SQL_NOTES=@OLD_SQL_NOTES;

-- =====================================================
-- FIN DEL SCHEMA
-- =====================================================

SELECT '✅ Base de datos para chatbot creada exitosamente' AS mensaje;
SELECT '📊 Total de tablas principales: 9' AS info;
SELECT '🔗 Total de relaciones: Múltiples claves foráneas configuradas' AS info;
SELECT '🚀 Sistema listo para procesamiento con IA' AS info;
