-- =====================================================
-- Script de creación de base de datos
-- Sistema: Buscador de Resoluciones Administrativas
-- =====================================================

-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS buscador_resoluciones
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE buscador_resoluciones;

-- =====================================================
-- Tabla: usuarios
-- =====================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  nombre_completo VARCHAR(100),
  rol VARCHAR(20) DEFAULT 'usuario' COMMENT 'admin, usuario, consultor',
  activo BOOLEAN DEFAULT TRUE,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (username),
  INDEX idx_email (email),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Insertar usuario administrador
-- Username: admin
-- Password: admin
-- =====================================================
INSERT INTO usuarios (username, password, email, nombre_completo, rol) 
VALUES (
  'admin', 
  '$2b$10$09KQxMWpSj.NJWLo7G8.EOhQs.t4cnfoNxXCSYBapQoP/Z2tnPfRO',
  'admin@resoluciones.com',
  'Administrador del Sistema',
  'admin'
);

-- Usuario de ejemplo para pruebas
-- Username: usuario1
-- Password: admin
INSERT INTO usuarios (username, password, email, nombre_completo, rol) 
VALUES (
  'usuario1', 
  '$2b$10$09KQxMWpSj.NJWLo7G8.EOhQs.t4cnfoNxXCSYBapQoP/Z2tnPfRO',
  'usuario1@resoluciones.com',
  'Usuario de Prueba',
  'usuario'
);

-- =====================================================
-- Tabla: resoluciones (para futuras funcionalidades)
-- =====================================================
CREATE TABLE IF NOT EXISTS resoluciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero_resolucion VARCHAR(50) UNIQUE NOT NULL,
  fecha_resolucion DATE NOT NULL,
  tipo VARCHAR(50),
  asunto TEXT,
  descripcion TEXT,
  archivo_url VARCHAR(255),
  estado VARCHAR(20) DEFAULT 'activa' COMMENT 'activa, archivada, anulada',
  usuario_registro_id INT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_numero (numero_resolucion),
  INDEX idx_fecha (fecha_resolucion),
  INDEX idx_estado (estado),
  FOREIGN KEY (usuario_registro_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla: expedientes (para futuras funcionalidades)
-- =====================================================
CREATE TABLE IF NOT EXISTS expedientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero_expediente VARCHAR(50) UNIQUE NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  descripcion TEXT,
  fecha_apertura DATE NOT NULL,
  fecha_cierre DATE,
  estado VARCHAR(20) DEFAULT 'abierto' COMMENT 'abierto, cerrado, archivado',
  usuario_responsable_id INT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_numero_expediente (numero_expediente),
  INDEX idx_estado (estado),
  FOREIGN KEY (usuario_responsable_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla: relacion expediente-resolucion
-- =====================================================
CREATE TABLE IF NOT EXISTS expediente_resoluciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expediente_id INT NOT NULL,
  resolucion_id INT NOT NULL,
  fecha_vinculacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (expediente_id) REFERENCES expedientes(id) ON DELETE CASCADE,
  FOREIGN KEY (resolucion_id) REFERENCES resoluciones(id) ON DELETE CASCADE,
  UNIQUE KEY unique_vinculacion (expediente_id, resolucion_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabla: historial de búsquedas (para analytics)
-- =====================================================
CREATE TABLE IF NOT EXISTS historial_busquedas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT,
  termino_busqueda VARCHAR(255),
  resultados_encontrados INT DEFAULT 0,
  fecha_busqueda TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
  INDEX idx_usuario (usuario_id),
  INDEX idx_fecha (fecha_busqueda)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Vista: Estadísticas de usuarios
-- =====================================================
CREATE OR REPLACE VIEW vista_estadisticas_usuarios AS
SELECT 
  COUNT(*) as total_usuarios,
  SUM(CASE WHEN activo = 1 THEN 1 ELSE 0 END) as usuarios_activos,
  SUM(CASE WHEN rol = 'admin' THEN 1 ELSE 0 END) as administradores,
  SUM(CASE WHEN rol = 'usuario' THEN 1 ELSE 0 END) as usuarios_normales
FROM usuarios;

-- =====================================================
-- Datos de ejemplo para testing (opcional)
-- =====================================================
-- Descomentar si deseas datos de prueba

/*
INSERT INTO resoluciones (numero_resolucion, fecha_resolucion, tipo, asunto, descripcion, usuario_registro_id) VALUES
('RES-2026-001', '2026-01-02', 'Administrativa', 'Aprobación de presupuesto', 'Resolución que aprueba el presupuesto anual', 1),
('RES-2026-002', '2026-01-03', 'Técnica', 'Modificación de normativa', 'Actualización de procedimientos técnicos', 1),
('RES-2026-003', '2026-01-04', 'Administrativa', 'Designación de personal', 'Nombramiento de nuevo coordinador', 1);

INSERT INTO expedientes (numero_expediente, titulo, descripcion, fecha_apertura, usuario_responsable_id) VALUES
('EXP-2026-001', 'Expediente de Presupuesto 2026', 'Gestión y seguimiento del presupuesto anual', '2026-01-02', 1),
('EXP-2026-002', 'Expediente Técnico - Actualización', 'Revisión de normativas técnicas', '2026-01-03', 1);
*/

-- =====================================================
-- Fin del script
-- =====================================================

SELECT 'Base de datos creada exitosamente' AS mensaje;
