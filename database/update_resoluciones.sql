-- =====================================================
-- ACTUALIZACIÓN DE SCHEMA PARA RESOLUCIONES
-- Ejecutar después del schema inicial
-- =====================================================

USE buscador_resoluciones;

-- Eliminar tablas relacionadas primero si existen
DROP TABLE IF EXISTS historial_resoluciones;
DROP TABLE IF EXISTS logs_procesamiento_ia;
DROP TABLE IF EXISTS expediente_resoluciones;
DROP TABLE IF EXISTS resoluciones;

-- Recrear tabla resoluciones con campos actualizados
CREATE TABLE resoluciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Información básica
  numero_resolucion VARCHAR(100) UNIQUE NOT NULL COMMENT 'Número oficial de la resolución',
  nombre_archivo VARCHAR(255) NOT NULL COMMENT 'Nombre del archivo PDF original',
  
  -- Análisis extraído con Gemini
  sumilla TEXT NOT NULL COMMENT 'Resumen de la acción principal extraído por IA',
  fecha_resolucion DATE NOT NULL COMMENT 'Fecha de la resolución extraída del PDF',
  
  -- Información adicional
  tipo VARCHAR(50) DEFAULT 'Administrativa' COMMENT 'Tipo de resolución',
  descripcion TEXT COMMENT 'Descripción adicional opcional',
  
  -- Referencias externas
  url_pdf_externo VARCHAR(500) COMMENT 'URL del PDF en la BD externa',
  hash_archivo VARCHAR(64) COMMENT 'Hash MD5/SHA256 del archivo para verificación',
  
  -- Metadata
  estado VARCHAR(20) DEFAULT 'activa' COMMENT 'activa, archivada, anulada',
  analizado_por_ia BOOLEAN DEFAULT TRUE COMMENT 'Si fue procesado por Gemini',
  confianza_ia DECIMAL(3,2) DEFAULT 0.00 COMMENT 'Nivel de confianza del análisis IA (0-1)',
  
  -- Control de versiones
  version INT DEFAULT 1 COMMENT 'Versión del registro',
  modificado_manualmente BOOLEAN DEFAULT FALSE COMMENT 'Si se editó manualmente',
  
  -- Auditoría
  usuario_registro_id INT COMMENT 'Usuario que registró la resolución',
  usuario_modificacion_id INT COMMENT 'Último usuario que modificó',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Índices para búsqueda rápida
  INDEX idx_numero (numero_resolucion),
  INDEX idx_fecha (fecha_resolucion),
  INDEX idx_estado (estado),
  INDEX idx_sumilla (sumilla(255)),
  FULLTEXT INDEX idx_fulltext_sumilla (sumilla),
  
  -- Relaciones
  FOREIGN KEY (usuario_registro_id) REFERENCES usuarios(id) ON DELETE SET NULL,
  FOREIGN KEY (usuario_modificacion_id) REFERENCES usuarios(id) ON DELETE SET NULL
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla: logs de procesamiento IA
-- =====================================================
CREATE TABLE logs_procesamiento_ia (
  id INT AUTO_INCREMENT PRIMARY KEY,
  resolucion_id INT,
  accion VARCHAR(50) COMMENT 'analisis_inicial, re_analisis, correccion',
  modelo_ia VARCHAR(50) DEFAULT 'gemini-pro',
  prompt_usado TEXT,
  respuesta_ia TEXT,
  tiempo_procesamiento INT COMMENT 'Milisegundos',
  tokens_usados INT,
  costo_estimado DECIMAL(10,4),
  exitoso BOOLEAN DEFAULT TRUE,
  error_mensaje TEXT,
  fecha_procesamiento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (resolucion_id) REFERENCES resoluciones(id) ON DELETE CASCADE,
  INDEX idx_resolucion (resolucion_id),
  INDEX idx_fecha (fecha_procesamiento)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla: historial de cambios en resoluciones
-- =====================================================
CREATE TABLE historial_resoluciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  resolucion_id INT NOT NULL,
  campo_modificado VARCHAR(50) COMMENT 'sumilla, fecha_resolucion, etc',
  valor_anterior TEXT,
  valor_nuevo TEXT,
  usuario_id INT,
  motivo VARCHAR(255),
  fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (resolucion_id) REFERENCES resoluciones(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
  INDEX idx_resolucion (resolucion_id),
  INDEX idx_fecha (fecha_modificacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Vista: Estadísticas de resoluciones
-- =====================================================
CREATE OR REPLACE VIEW vista_estadisticas_resoluciones AS
SELECT 
  COUNT(*) as total_resoluciones,
  SUM(CASE WHEN estado = 'activa' THEN 1 ELSE 0 END) as activas,
  SUM(CASE WHEN estado = 'archivada' THEN 1 ELSE 0 END) as archivadas,
  SUM(CASE WHEN analizado_por_ia = TRUE THEN 1 ELSE 0 END) as analizadas_ia,
  AVG(confianza_ia) as confianza_promedio,
  YEAR(fecha_resolucion) as año,
  MONTH(fecha_resolucion) as mes
FROM resoluciones
GROUP BY YEAR(fecha_resolucion), MONTH(fecha_resolucion)
ORDER BY año DESC, mes DESC;

-- =====================================================
-- Datos de ejemplo (opcional)
-- =====================================================
/*
INSERT INTO resoluciones (
  numero_resolucion, 
  nombre_archivo, 
  sumilla, 
  fecha_resolucion, 
  tipo,
  url_pdf_externo,
  usuario_registro_id
) VALUES 
(
  'RES-2026-001', 
  'resolucion_2026_001.pdf',
  'Aprobar el presupuesto anual del ejercicio fiscal 2026',
  '2026-01-02',
  'Administrativa',
  'http://bd-externa/docs/resolucion_2026_001.pdf',
  1
),
(
  'RES-2026-002',
  'resolucion_2026_002.pdf', 
  'Dejar sin efecto la Resolución N° 2025-500 sobre procedimientos administrativos',
  '2026-01-03',
  'Administrativa',
  'http://bd-externa/docs/resolucion_2026_002.pdf',
  1
);
*/

SELECT 'Schema de resoluciones actualizado exitosamente' AS mensaje;
