# 🚀 Instalación Manual - Base de Datos Chatbot

## ⚠️ El script automático tiene problemas de codificación

Sigue estos pasos para instalar manualmente:

---

## 📋 OPCIÓN 1: Usando phpMyAdmin (Recomendado)

### Paso 1: Abrir phpMyAdmin
1. Abre tu navegador
2. Ve a: `http://localhost/phpmyadmin`
3. Inicia sesión con tus credenciales de MySQL

### Paso 2: Crear/Verificar la base de datos
1. Click en la pestaña **"SQL"** (arriba)
2. Ejecuta este comando:
```sql
CREATE DATABASE IF NOT EXISTS buscador_resoluciones
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE buscador_resoluciones;
```
3. Click en **"Ejecutar"**

### Paso 3: Instalar la estructura del chatbot
1. Abre el archivo: **`database/schema_chatbot.sql`**
2. Copia TODO el contenido del archivo
3. En phpMyAdmin, pega el contenido en el área de SQL
4. Click en **"Ejecutar"**
5. Deberías ver: ✅ "Base de datos para chatbot creada exitosamente"

### Paso 4: Migrar datos existentes (OPCIONAL)
Si ya tienes datos en la tabla `resoluciones`:
1. Abre el archivo: **`database/migracion_a_chatbot.sql`**
2. Copia TODO el contenido
3. Pega en phpMyAdmin y ejecuta
4. Verás mensajes de cuántos registros se migraron

---

## 📋 OPCIÓN 2: Usando la línea de comandos

### Si tienes MySQL en el PATH o usas XAMPP:

#### Windows con XAMPP:
```cmd
cd C:\xampp\mysql\bin
mysql -u root -p
```

#### Una vez dentro de MySQL:
```sql
SOURCE C:/Users/cgutierrez/Desktop/buscador_resoluciones/database/schema_chatbot.sql;
```

#### Para migrar datos (opcional):
```sql
SOURCE C:/Users/cgutierrez/Desktop/buscador_resoluciones/database/migracion_a_chatbot.sql;
```

---

## ✅ Verificar la instalación

### En phpMyAdmin:
1. Selecciona la base de datos `buscador_resoluciones`
2. Click en **"Estructura"**
3. Deberías ver estas tablas:

#### ✓ Tablas principales (9):
- `documentos`
- `personas`
- `documento_personas`
- `acciones`
- `facultades_delegadas`
- `base_legal`
- `palabras_clave`
- `eventos_chatbot`
- `archivos`

#### ✓ Tablas auxiliares (3):
- `usuarios`
- `logs_procesamiento_ia`
- `historial_documentos`

#### ✓ Vistas (4):
- `vista_documentos_firmantes`
- `vista_facultades_vigentes`
- `vista_estadisticas_chatbot`
- `vista_eventos_recientes`

### Consulta de verificación:
En la pestaña SQL, ejecuta:
```sql
SELECT * FROM vista_estadisticas_chatbot;
```

Deberías ver estadísticas de tu base de datos.

---

## 🔧 Configurar variables de entorno

### Paso 1: Editar .env.local
1. Abre el archivo `.env.local` en la raíz del proyecto
2. Agrega o actualiza estas líneas:

```env
# Base de datos
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_aqui
DB_NAME=buscador_resoluciones

# Gemini AI (para procesar documentos)
GEMINI_API_KEY=tu_api_key_de_gemini

# Otros
JWT_SECRET=cambia_esto_por_algo_super_seguro
NODE_ENV=development
```

### Paso 2: Reiniciar el servidor
```bash
npm run dev
```

---

## 🤖 Procesar un documento de prueba

Una vez instalada la base de datos:

### 1. Asegúrate de tener tu GEMINI_API_KEY configurada

### 2. Ejecuta el procesador:
```bash
npm install @google/generative-ai mysql2
node lib/procesador-documentos.ts ruta/al/documento.pdf
```

### 3. El script:
- ✅ Leerá el PDF
- ✅ Analizará con Gemini
- ✅ Extraerá toda la información
- ✅ Llenará las 9 tablas automáticamente

---

## 📊 Ver los resultados

### En phpMyAdmin, ejecuta:

#### Ver documentos procesados:
```sql
SELECT id_documento, numero_documento, titulo, fecha_emision 
FROM documentos 
ORDER BY fecha_creacion DESC 
LIMIT 10;
```

#### Ver personas extraídas:
```sql
SELECT nombre_completo, cargo, tipo_persona 
FROM personas 
ORDER BY id_persona DESC 
LIMIT 10;
```

#### Ver facultades delegadas:
```sql
SELECT * FROM vista_facultades_vigentes;
```

#### Ver estadísticas:
```sql
SELECT * FROM vista_estadisticas_chatbot;
```

---

## 🐛 Solución de Problemas

### Error: "Table already exists"
- La tabla ya existe. Puedes:
  1. Eliminarla antes: `DROP TABLE nombre_tabla;`
  2. O continuar si ya está instalada

### Error: "Cannot add foreign key constraint"
- Verifica que la tabla referenciada exista primero
- El script `schema_chatbot.sql` crea las tablas en el orden correcto

### Error: "Unknown database"
- Asegúrate de crear primero la base de datos:
```sql
CREATE DATABASE buscador_resoluciones;
USE buscador_resoluciones;
```

### No veo las tablas en phpMyAdmin
- Refresca la página (F5)
- Verifica que seleccionaste la base de datos correcta

---

## ✅ Checklist de Instalación

- [ ] Abrir phpMyAdmin
- [ ] Ejecutar schema_chatbot.sql
- [ ] (Opcional) Ejecutar migracion_a_chatbot.sql
- [ ] Verificar que se crearon 12 tablas
- [ ] Configurar .env.local con credenciales de BD
- [ ] Configurar GEMINI_API_KEY
- [ ] Instalar dependencias: `npm install`
- [ ] Reiniciar servidor: `npm run dev`
- [ ] Procesar un documento de prueba

---

## 📚 Documentación Adicional

- **[README_CHATBOT.md](README_CHATBOT.md)** - Guía completa
- **[DIAGRAMA_RELACIONES.md](DIAGRAMA_RELACIONES.md)** - Esquemas
- **[CONSULTAS_CHATBOT.sql](CONSULTAS_CHATBOT.sql)** - Ejemplos de SQL
- **[RESUMEN_EJECUTIVO.md](RESUMEN_EJECUTIVO.md)** - Visión general

---

## 💡 Siguiente Paso

Una vez instalada la base de datos, el siguiente paso es:

1. **Procesar documentos con IA** usando `procesador-documentos.ts`
2. **Crear la API del chatbot** para responder preguntas
3. **Integrar con el frontend** la interfaz de chat

---

**¿Problemas?** Revisa la documentación completa en los archivos MD de la carpeta database.
