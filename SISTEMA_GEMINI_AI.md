# 🤖 SISTEMA DE ANÁLISIS DE RESOLUCIONES CON GEMINI AI

## ✅ TODO IMPLEMENTADO

### 📦 Lo que se ha creado:

#### 1. **Servicios de IA**
- `lib/gemini.ts` - Cliente de Gemini AI para analizar PDFs
- `lib/bd-externa.ts` - Cliente para conectar con BD externa (listo para configurar)

#### 2. **Base de Datos Actualizada**
- Nueva tabla `resoluciones` con campos optimizados
- Tabla `logs_procesamiento_ia` para auditoría
- Tabla `historial_resoluciones` para tracking de cambios
- Vista `vista_estadisticas_resoluciones`

#### 3. **APIs Creadas**
- `POST /api/resoluciones/procesar` - Busca, descarga, analiza y registra
- `GET /api/resoluciones` - Lista todas las resoluciones
- `POST /api/resoluciones` - Crear manualmente
- `GET /api/resoluciones/[id]` - Ver una resolución
- `PUT /api/resoluciones/[id]` - Actualizar resolución
- `DELETE /api/resoluciones/[id]` - Eliminar resolución

#### 4. **Interfaces de Usuario**
- `/buscar` - Buscar y procesar resoluciones con IA
- `/resoluciones` - Ver, editar y eliminar resoluciones

---

## 🚀 PASOS PARA ACTIVAR EL SISTEMA:

### PASO 1: Actualizar la Base de Datos

En **phpMyAdmin**, ejecuta el script:
```
database/update_resoluciones.sql
```

Esto creará las nuevas tablas optimizadas para resoluciones.

### PASO 2: Obtener API Key de Gemini

1. Ve a: https://ai.google.dev/
2. Haz clic en "Get API Key"
3. Crea un proyecto en Google AI Studio
4. Copia tu API Key

### PASO 3: Configurar Variables de Entorno

Edita `.env.local` y agrega:

```env
# Gemini AI
GEMINI_API_KEY=tu_api_key_de_gemini_aqui

# BD Externa (cuando tengas las credenciales)
BD_EXTERNA_URL=https://url-de-tu-bd-externa.com
BD_EXTERNA_API_KEY=tu_api_key_aqui
BD_EXTERNA_USER=usuario (si usa Basic Auth)
BD_EXTERNA_PASSWORD=password (si usa Basic Auth)
```

### PASO 4: Reiniciar el Servidor

```bash
npm run dev
```

---

## 🎯 CÓMO FUNCIONA:

### **Flujo Completo:**

```
1. Usuario va a /buscar
   ↓
2. Ingresa nombre de resolución (ej: "RES-2026-001.pdf")
   ↓
3. Sistema busca en BD externa
   ↓
4. Descarga el PDF
   ↓
5. Extrae texto con OCR (pdf-parse)
   ↓
6. Envía texto a Gemini AI
   ↓
7. Gemini analiza y extrae:
   - Sumilla (ej: "Aprobar el presupuesto...")
   - Fecha (ej: "15/01/2026")
   - Número oficial
   ↓
8. Guarda en tu base de datos MySQL
   ↓
9. Muestra resultado al usuario
```

### **Ver y Editar:**

```
1. Usuario va a /resoluciones
   ↓
2. Ve lista de todas las resoluciones
   ↓
3. Puede buscar, editar o eliminar
   ↓
4. Click en "Editar" permite modificar:
   - Sumilla
   - Fecha
   - Tipo
   - Estado
```

---

## 📝 CUANDO TENGAS LA BD EXTERNA:

### Opción A: API REST

Si la BD externa tiene una API REST, edita `lib/bd-externa.ts`:

```typescript
// Ejemplo de configuración
const response = await axios.get(`${config.baseURL}/api/documentos/buscar`, {
  params: { nombre: nombreResolucion },
  headers: { 'Authorization': `Bearer ${config.apiKey}` }
});
```

### Opción B: Base de Datos MySQL/PostgreSQL

Si es otra base de datos SQL, crea un cliente separado:

```typescript
// lib/bd-externa-sql.ts
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.BD_EXTERNA_HOST,
  user: process.env.BD_EXTERNA_USER,
  password: process.env.BD_EXTERNA_PASSWORD,
  database: process.env.BD_EXTERNA_DB
});
```

### Opción C: Servidor de Archivos

Si los PDFs están en un servidor de archivos:

```typescript
// Directamente usar axios para descargar
const response = await axios.get(`${baseURL}/files/${nombreResolucion}.pdf`, {
  responseType: 'arraybuffer'
});
```

---

## 🧪 PROBAR SIN BD EXTERNA (TEMPORAL):

Mientras no tengas las credenciales, puedes probar con URL directa:

1. Ve a `/buscar`
2. En "Nombre de la Resolución" pon: `test-resolucion`
3. En "URL Directa del PDF" pega una URL de prueba de algún PDF público
4. Click en "Buscar y Analizar con IA"

El sistema omitirá la búsqueda en BD externa y usará la URL directa.

---

## 💡 CARACTERÍSTICAS IMPLEMENTADAS:

✅ **Análisis con IA (Gemini)**
- Extracción automática de sumilla
- Identificación de acción principal
- Extracción de fecha
- Soporte para OCR

✅ **Gestión de Resoluciones**
- Crear, leer, actualizar, eliminar (CRUD completo)
- Búsqueda por número, nombre o sumilla
- Filtros por estado (activa, archivada, anulada)
- Historial de cambios

✅ **Auditoría**
- Log de procesamiento IA
- Tracking de usuarios que modifican
- Registro de cambios manuales
- Nivel de confianza de IA

✅ **Interfaz Amigable**
- Búsqueda simple
- Resultados en tiempo real
- Edición inline
- Vista previa de texto extraído

---

## 🔧 ARCHIVOS CLAVE:

### Servicios:
- `lib/gemini.ts` - Cliente Gemini AI
- `lib/bd-externa.ts` - Cliente BD externa
- `lib/db.ts` - Conexión MySQL local

### APIs:
- `app/api/resoluciones/procesar/route.ts` - Procesar con IA
- `app/api/resoluciones/route.ts` - CRUD resoluciones
- `app/api/resoluciones/[id]/route.ts` - Operaciones individuales

### Páginas:
- `app/(routes)/buscar/page.tsx` - Buscar y registrar
- `app/(routes)/resoluciones/page.tsx` - Lista y edición

### Base de Datos:
- `database/update_resoluciones.sql` - Schema actualizado

---

## 📊 PRÓXIMAS MEJORAS SUGERIDAS:

1. ✅ Procesamiento batch (múltiples PDFs a la vez)
2. ✅ Exportar resoluciones a Excel/PDF
3. ✅ Notificaciones por email cuando se registra una resolución
4. ✅ Dashboard con estadísticas (gráficos)
5. ✅ Sistema de permisos (solo admin puede eliminar)
6. ✅ Versionado de resoluciones
7. ✅ Búsqueda avanzada con filtros múltiples
8. ✅ Integración con servicios de almacenamiento (S3, Google Drive)

---

## ⚠️ IMPORTANTE:

1. **Gemini API Key es obligatoria** para el análisis de PDFs
2. **BD Externa** se puede configurar después (sistema soporta URL directa mientras tanto)
3. **Ejecutar el SQL** de actualización antes de usar el sistema
4. **Reiniciar servidor** después de configurar variables de entorno

---

## 🎉 ¡LISTO PARA USAR!

El sistema está completamente funcional. Solo necesitas:
1. ✅ Ejecutar el SQL de actualización
2. ✅ Configurar Gemini API Key
3. ✅ (Opcional) Configurar BD externa cuando tengas credenciales

**Todo el código está preparado y listo para conectarse.**
