# 🗄️ Configuración de Base de Datos

## 🎯 NUEVO: Base de Datos para Chatbot

### ⚡ Instalación Rápida

**Windows (PowerShell):**
```powershell
cd database
.\instalar.ps1
```

**Linux/Mac:**
```bash
cd database
chmod +x instalar.sh
./instalar.sh
```

El script instalará automáticamente:
- ✅ 9 tablas principales para el chatbot
- ✅ 3 tablas auxiliares de auditoría
- ✅ 4 vistas optimizadas
- ✅ 3 procedimientos almacenados
- ✅ Migración de datos existentes (opcional)

### 📚 Documentación Completa

| Archivo | Descripción |
|---------|-------------|
| **[RESUMEN_EJECUTIVO.md](RESUMEN_EJECUTIVO.md)** | 📊 Resumen completo del proyecto |
| **[README_CHATBOT.md](README_CHATBOT.md)** | 📖 Guía completa de uso |
| **[DIAGRAMA_RELACIONES.md](DIAGRAMA_RELACIONES.md)** | 🗂️ Diagramas y relaciones de BD |
| **[schema_chatbot.sql](schema_chatbot.sql)** | 💾 Estructura de base de datos |
| **[migracion_a_chatbot.sql](migracion_a_chatbot.sql)** | 🔄 Script de migración |

---

## 📋 Instalación Manual (Método Antiguo)

### Paso 1: Crear la base de datos en phpMyAdmin

1. Abre **phpMyAdmin** en tu navegador (generalmente `http://localhost/phpmyadmin`)
2. Haz clic en la pestaña **"SQL"**
3. Copia y pega el contenido del archivo `schema_chatbot.sql` (NUEVO) o `schema.sql` (antiguo)
4. Haz clic en **"Ejecutar"**

### Paso 2: Generar el hash de la contraseña admin

Ejecuta en la terminal:

```bash
node database/generate-password.js
```

Este script te dará el hash de la contraseña "admin". Copia ese hash y actualiza el INSERT en el archivo `schema.sql`.

### Paso 3: Configurar las variables de entorno

Edita el archivo `.env.local` con tus credenciales de MySQL:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_de_mysql
DB_NAME=buscador_resoluciones

# Nuevo: API de Gemini para procesamiento con IA
GEMINI_API_KEY=tu_api_key_de_gemini

JWT_SECRET=cambia_esto_por_algo_super_seguro
```

### Paso 4: Verificar la conexión

Reinicia el servidor de desarrollo:

```bash
npm run dev
```

---

## 🗂️ Estructura de la Nueva Base de Datos (Chatbot)

### 📄 Tablas Principales (9)

1. **`documentos`** - Tabla principal del chatbot
2. **`personas`** - Catálogo de personas
3. **`documento_personas`** - Relación N:M
4. **`acciones`** - Acciones tomadas
5. **`facultades_delegadas`** - Funciones delegadas
6. **`base_legal`** - Normas citadas
7. **`palabras_clave`** - Keywords para búsqueda
8. **`eventos_chatbot`** - Eventos narrativos
9. **`archivos`** - Gestión de PDFs

Ver **[README_CHATBOT.md](README_CHATBOT.md)** para detalles completos.

---

## 🗄️ Estructura Antigua (Referencia)

### Tabla: `usuarios`
- `id` (PK)
- `username` - Nombre de usuario único
- `password` - Contraseña hasheada con bcrypt
- `email` - Correo electrónico único
- `nombre_completo` - Nombre completo del usuario
- `rol` - Rol del usuario (admin, usuario, consultor)
- `activo` - Estado del usuario
- `fecha_creacion` - Fecha de registro
- `fecha_actualizacion` - Última actualización

### Tabla: `resoluciones`
- Almacena las resoluciones administrativas
- Incluye número, fecha, tipo, asunto, descripción, etc.

### Tabla: `expedientes`
- Gestiona expedientes relacionados
- Incluye número, título, descripción, fechas, estado

### Tabla: `expediente_resoluciones`
- Tabla de relación entre expedientes y resoluciones

### Tabla: `historial_busquedas`
- Registra las búsquedas realizadas por los usuarios

## Credenciales por defecto

**Usuario:** admin  
**Contraseña:** admin

⚠️ **IMPORTANTE:** Cambia la contraseña del administrador después del primer login en producción.

## API Endpoints creados

- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar nuevo usuario
- `POST /api/auth/logout` - Cerrar sesión

## Próximos pasos

1. Crear endpoints para gestión de resoluciones
2. Implementar búsqueda avanzada
3. Sistema de permisos por roles
4. Exportación de reportes
