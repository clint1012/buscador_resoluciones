-- =====================================================
-- ELIMINAR TABLAS OBSOLETAS DEL SISTEMA ANTERIOR
-- =====================================================

USE buscador_resoluciones;

-- Mostrar advertencia
SELECT '⚠️ ATENCIÓN: Este script eliminará tablas del sistema ANTERIOR' AS advertencia;
SELECT 'Si tienes datos importantes en resoluciones/historial_resoluciones, haz backup primero' AS nota;

-- =====================================================
-- ELIMINAR VISTAS OBSOLETAS
-- =====================================================

DROP VIEW IF EXISTS vista_estadisticas_resoluciones;
DROP VIEW IF EXISTS vista_estadisticas_usuarios;

SELECT '✅ Vistas obsoletas eliminadas' AS paso_1;

-- =====================================================
-- ELIMINAR TABLAS OBSOLETAS
-- =====================================================

-- PASO 1: Eliminar la clave foránea vieja de logs_procesamiento_ia
ALTER TABLE logs_procesamiento_ia 
DROP FOREIGN KEY IF EXISTS logs_procesamiento_ia_ibfk_1;

SELECT '✅ Clave foránea vieja eliminada de logs_procesamiento_ia' AS paso_2a;

-- PASO 2: Eliminar columna vieja resolucion_id si existe
ALTER TABLE logs_procesamiento_ia 
DROP COLUMN IF EXISTS resolucion_id;

SELECT '✅ Columna resolucion_id eliminada' AS paso_2b;

-- PASO 3: Ahora sí podemos eliminar las tablas viejas
DROP TABLE IF EXISTS historial_resoluciones;
DROP TABLE IF EXISTS resolucion_contenido;
DROP TABLE IF EXISTS resoluciones;

SELECT '✅ Tablas obsoletas eliminadas' AS paso_2;

-- =====================================================
-- VERIFICAR TABLAS RESTANTES
-- =====================================================

SELECT 'Tablas actuales después de la limpieza:' AS resultado;
SHOW TABLES;

-- =====================================================
-- RESUMEN
-- =====================================================

SELECT '✅ LIMPIEZA COMPLETADA' AS mensaje;
SELECT 'Tablas ACTIVAS del chatbot:' AS info;
SELECT '✓ documentos, personas, documento_personas' AS tablas_1;
SELECT '✓ acciones, facultades_delegadas, base_legal' AS tablas_2;
SELECT '✓ palabras_clave, eventos_chatbot, archivos' AS tablas_3;
SELECT '✓ logs_procesamiento_ia, historial_documentos, usuarios' AS tablas_4;
