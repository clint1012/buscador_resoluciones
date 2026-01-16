-- =====================================================
-- IDENTIFICAR DEPENDENCIAS DE LA TABLA resoluciones
-- =====================================================

USE buscador_resoluciones;

-- Ver qué tablas tienen claves foráneas hacia resoluciones
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM
    information_schema.KEY_COLUMN_USAGE
WHERE
    REFERENCED_TABLE_SCHEMA = 'buscador_resoluciones'
    AND REFERENCED_TABLE_NAME = 'resoluciones';
