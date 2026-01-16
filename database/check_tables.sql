-- =====================================================
-- CONSULTAR TODAS LAS TABLAS DE LA BASE DE DATOS
-- =====================================================

USE buscador_resoluciones;

-- Listar todas las tablas con información de tamaño y filas
SELECT 
    TABLE_NAME as 'Tabla',
    TABLE_ROWS as 'Filas',
    ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) as 'Tamaño (MB)',
    TABLE_COMMENT as 'Comentario'
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'buscador_resoluciones'
ORDER BY TABLE_NAME;

-- Ver estructura de logs_procesamiento_ia
DESCRIBE logs_procesamiento_ia;
