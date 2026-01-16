-- =====================================================
-- REPARAR TABLA logs_procesamiento_ia
-- Agregar columnas faltantes
-- =====================================================

USE buscador_resoluciones;

-- Verificar estructura actual
DESCRIBE logs_procesamiento_ia;

-- Agregar columnas faltantes si no existen
ALTER TABLE logs_procesamiento_ia 
ADD COLUMN IF NOT EXISTS id_documento INT AFTER id,
ADD COLUMN IF NOT EXISTS accion VARCHAR(50) COMMENT 'analisis_inicial, re_analisis, extraccion_campos' AFTER id_documento,
ADD COLUMN IF NOT EXISTS modelo_ia VARCHAR(50) DEFAULT 'gemini-1.5-pro' AFTER accion,
ADD COLUMN IF NOT EXISTS tiempo_procesamiento INT COMMENT 'Milisegundos' AFTER respuesta_ia,
ADD COLUMN IF NOT EXISTS tokens_usados INT AFTER tiempo_procesamiento,
ADD COLUMN IF NOT EXISTS costo_estimado DECIMAL(10,4) AFTER tokens_usados,
ADD COLUMN IF NOT EXISTS exitoso BOOLEAN DEFAULT TRUE AFTER costo_estimado,
ADD COLUMN IF NOT EXISTS error_mensaje TEXT AFTER exitoso,
ADD COLUMN IF NOT EXISTS fecha_procesamiento TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER error_mensaje;

-- Agregar clave foránea si no existe
SET @fk_exists = (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
                  WHERE CONSTRAINT_SCHEMA = 'buscador_resoluciones' 
                  AND TABLE_NAME = 'logs_procesamiento_ia' 
                  AND CONSTRAINT_NAME = 'logs_procesamiento_ia_ibfk_1');

SET @sql = IF(@fk_exists = 0, 
  'ALTER TABLE logs_procesamiento_ia ADD FOREIGN KEY (id_documento) REFERENCES documentos(id_documento) ON DELETE SET NULL',
  'SELECT "La clave foránea ya existe"');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Verificar estructura final
DESCRIBE logs_procesamiento_ia;

SELECT '✅ Tabla logs_procesamiento_ia actualizada correctamente' AS mensaje;
