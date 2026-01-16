-- =====================================================
-- ESTRUCTURA: Segmentación de texto por secciones
-- =====================================================

USE buscador_resoluciones;

-- Crear tabla para almacenar el contenido segmentado
CREATE TABLE IF NOT EXISTS resolucion_contenido (
  id INT PRIMARY KEY AUTO_INCREMENT,
  resolucion_id INT NOT NULL,
  seccion ENUM('encabezado', 'antecedentes', 'considerando', 'resolutivo', 'firma', 'otro') DEFAULT 'otro',
  numero_seccion INT DEFAULT NULL COMMENT 'Número de considerando o resolutivo',
  contenido MEDIUMTEXT NOT NULL,
  orden INT NOT NULL COMMENT 'Orden de aparición en el documento',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Índices
  INDEX idx_resolucion (resolucion_id),
  INDEX idx_seccion (seccion),
  INDEX idx_orden (resolucion_id, orden),
  FULLTEXT INDEX idx_fulltext_contenido (contenido),
  
  -- Relación con tabla principal
  FOREIGN KEY (resolucion_id) REFERENCES resoluciones(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Crear índice compuesto para búsquedas por sección
CREATE INDEX idx_resolucion_seccion ON resolucion_contenido(resolucion_id, seccion);

SELECT 'Tabla resolucion_contenido creada exitosamente' AS mensaje;
