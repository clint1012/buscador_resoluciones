-- =====================================================
-- ACTUALIZACIÓN: Búsqueda avanzada de texto completo
-- =====================================================

USE buscador_resoluciones;

-- Agregar columna para texto completo del PDF
ALTER TABLE resoluciones 
ADD COLUMN IF NOT EXISTS texto_completo_pdf LONGTEXT COMMENT 'Texto extraído completo del PDF';

-- Crear índice FULLTEXT para búsqueda avanzada
ALTER TABLE resoluciones 
ADD FULLTEXT INDEX idx_fulltext_texto_completo (texto_completo_pdf);

-- Actualizar el índice FULLTEXT de sumilla si no existe
ALTER TABLE resoluciones 
DROP INDEX IF EXISTS idx_fulltext_sumilla;

ALTER TABLE resoluciones 
ADD FULLTEXT INDEX idx_fulltext_sumilla (sumilla);

-- Índice compuesto para búsqueda en múltiples campos
ALTER TABLE resoluciones 
ADD FULLTEXT INDEX idx_fulltext_busqueda (numero_resolucion, sumilla, texto_completo_pdf);

SELECT 'Índices de búsqueda de texto completo creados exitosamente' AS mensaje;
