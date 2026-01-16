# 🤖 Base de Datos para Chatbot - Sistema de Resoluciones

## 📋 Descripción General

Esta es una estructura de base de datos optimizada para que un **chatbot responda preguntas sobre documentos administrativos** (resoluciones, oficios, informes) **sin necesidad de consultar a la IA en cada pregunta**.

La IA se usa **una sola vez** para:
1. Leer el documento PDF
2. Extraer y estructurar toda la información
3. Llenar las tablas de la base de datos

Después, el chatbot puede responder preguntas directamente consultando la BD.

---

## 🏗️ Estructura de Tablas

### 1️⃣ Tabla Principal: `documentos`
**El cerebro del chatbot**

Almacena toda la información semántica del documento:
- ¿De qué trata? → `resumen`, `titulo`
- ¿Por qué se emitió? → `motivo`
- ¿Qué antecedentes tiene? → `contexto`
- ¿Qué se decidió? → `decision_principal`

**Campos clave:**
```sql
- numero_documento: "RA-155-2025-P/TC"
- tipo_documento: "Resolución", "Oficio", "Informe"
- fecha_emision: Fecha de emisión
- entidad: "Tribunal Constitucional"
- resumen: Resumen semántico del documento
- motivo: ¿Por qué se emitió?
- contexto: Antecedentes
- decision_principal: ¿Qué se decidió?
- estado_documento: "Vigente", "Derogado", "Anulado"
- materia: "Presupuesto", "RRHH", "Gestión"
```

---

### 2️⃣ Tabla: `personas`
**Catálogo de personas mencionadas**

```sql
- nombre_completo: "Juan Carlos Ruiz Molleda"
- cargo: "Secretario General"
- dependencia: "Secretaría General"
- tipo_persona: "Autoridad", "Funcionario", "Servidor"
```

---

### 3️⃣ Tabla: `documento_personas`
**Relación muchos a muchos**

Conecta documentos con personas y define su rol:

```sql
- id_documento: 1
- id_persona: 5
- rol: "Firmante", "Delegado", "Responsable", "Afectado"
```

**Preguntas que responde:**
- ¿Quién firmó la resolución?
- ¿A quién se delegaron las funciones?
- ¿Quién es el responsable?

---

### 4️⃣ Tabla: `acciones`
**Las acciones tomadas en el documento**

```sql
- tipo_accion: "Delegar", "Aprobar", "Autorizar", "Dejar sin efecto"
- descripcion_accion: Descripción detallada
- aplica_a: ¿A quién o qué aplica?
```

**Preguntas que responde:**
- ¿Qué acciones se tomaron?
- ¿Qué se dejó sin efecto?
- ¿Qué se aprobó?

---

### 5️⃣ Tabla: `facultades_delegadas`
**Especializada para delegación de funciones**

```sql
- persona_delegada: Nombre de quien recibe la facultad
- cargo_persona: Cargo
- materia: "Presupuesto", "RRHH", "Contrataciones"
- descripcion: Descripción de la facultad
- alcance: Monto, tipo de actividad
- vigencia: "Temporal", "Indefinida"
```

**Preguntas que responde:**
- ¿Qué facultades tiene el Secretario General?
- ¿Quién puede aprobar modificaciones presupuestarias?
- ¿Hasta qué monto puede autorizar el Director?

---

### 6️⃣ Tabla: `base_legal`
**Fundamentos normativos**

```sql
- norma: "Ley N° 27444", "Constitución Política"
- articulo: Artículo citado
- inciso: Inciso o literal
- descripcion: Resumen de lo que establece
```

**Preguntas que responde:**
- ¿En qué ley se basa esta resolución?
- ¿Qué artículo sustenta la delegación?

---

### 7️⃣ Tabla: `palabras_clave`
**Optimizada para búsquedas NLP**

```sql
- palabra: "delegación", "presupuesto", "facultades"
- relevancia: Peso de la palabra (0-1)
```

Permite búsquedas semánticas rápidas.

---

### 8️⃣ Tabla: `eventos_chatbot`
**Convierte documentos en eventos entendibles**

```sql
- tipo_evento: "Delegación", "Derogación", "Autorización"
- quien: ¿Quién realizó la acción?
- a_quien: ¿A quién se dirige?
- que: ¿Qué se hizo?
- cuando: ¿Cuándo ocurrió?
- por_que: ¿Por qué se hizo?
```

**Ejemplo de respuesta del chatbot:**
> "El 23 de diciembre de 2025 la Presidenta del TC delegó facultades administrativas al Secretario General por razones de gestión interna."

---

### 9️⃣ Tabla: `archivos`
**Gestión de archivos físicos**

```sql
- nombre_archivo: "resolucion_2025_001.pdf"
- ruta_archivo: Ruta en servidor o URL
- hash_archivo: MD5/SHA256 para verificación
- url_externa: URL en sistema externo
```

---

## 🚀 Instalación

### Paso 1: Crear la estructura
```bash
mysql -u root -p < schema_chatbot.sql
```

### Paso 2: Migrar datos existentes (si los tienes)
```bash
mysql -u root -p < migracion_a_chatbot.sql
```

---

## 🤖 Flujo de Trabajo con IA

### 1. Subir documento PDF
```
Usuario sube: "RA-155-2025-P-TC.pdf"
```

### 2. IA procesa el documento
La IA lee el PDF y extrae:
- Información básica (número, fecha, entidad)
- Resumen semántico
- Motivo y contexto
- Decisión principal
- Personas involucradas y sus roles
- Acciones tomadas
- Facultades delegadas
- Base legal
- Palabras clave
- Eventos

### 3. IA llena la base de datos
```javascript
// Ejemplo de lo que hace la IA
const resultado = await gemini.analizarDocumento(pdf);

// Insertar documento
await db.insert('documentos', {
  numero_documento: resultado.numero,
  titulo: resultado.titulo,
  resumen: resultado.resumen,
  motivo: resultado.motivo,
  decision_principal: resultado.decision,
  // ...
});

// Insertar personas
for (const persona of resultado.personas) {
  const id_persona = await db.insert('personas', persona);
  
  // Relacionar con documento
  await db.insert('documento_personas', {
    id_documento: id_doc,
    id_persona: id_persona,
    rol: persona.rol
  });
}

// Insertar acciones
for (const accion of resultado.acciones) {
  await db.insert('acciones', accion);
}

// ... y así con todas las tablas
```

### 4. Chatbot responde sin IA
Una vez llenada la BD, el chatbot puede responder:

**Pregunta:** "¿Quién firmó la resolución RA-155-2025-P/TC?"

**Consulta SQL:**
```sql
SELECT p.nombre_completo, p.cargo
FROM documento_personas dp
JOIN personas p ON dp.id_persona = p.id_persona
JOIN documentos d ON dp.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND dp.rol = 'Firmante';
```

**Respuesta:** "Luz Pacheco Zerga, Presidenta del Tribunal Constitucional"

---

## 📊 Vistas Útiles

### Vista: Documentos con firmantes
```sql
SELECT * FROM vista_documentos_firmantes;
```

### Vista: Facultades vigentes
```sql
SELECT * FROM vista_facultades_vigentes
WHERE nombre_completo LIKE '%Secretario General%';
```

### Vista: Estadísticas generales
```sql
SELECT * FROM vista_estadisticas_chatbot;
```

---

## 🔍 Procedimientos Almacenados

### Buscar por palabras clave
```sql
CALL sp_buscar_por_palabras_clave('delegación,presupuesto,facultades');
```

### Obtener facultades de una persona
```sql
CALL sp_facultades_persona('Juan Carlos Ruiz');
```

### Obtener base legal de un documento
```sql
CALL sp_base_legal_documento('RA-155-2025-P/TC');
```

---

## 🎯 Preguntas que el Chatbot Puede Responder

### Sobre el documento
- ¿De qué trata la resolución RA-155-2025-P/TC?
- ¿Por qué se emitió?
- ¿Cuál fue la decisión principal?
- ¿Qué antecedentes tiene?

### Sobre personas
- ¿Quién firmó el documento?
- ¿A quién se delegaron las funciones?
- ¿Quién es el responsable?

### Sobre acciones
- ¿Qué acciones se tomaron?
- ¿Qué se aprobó?
- ¿Qué se dejó sin efecto?

### Sobre facultades
- ¿Qué facultades tiene el Secretario General?
- ¿Quién puede aprobar modificaciones presupuestarias?
- ¿Hasta qué monto puede autorizar?

### Sobre base legal
- ¿En qué ley se basa esta resolución?
- ¿Qué artículo sustenta la delegación?

### Búsquedas temporales
- ¿Qué resoluciones se emitieron en diciembre de 2025?
- ¿Cuáles están vigentes?
- ¿Qué documentos están derogados?

---

## 🔧 Mantenimiento

### Eliminar tablas antiguas no utilizadas
Las siguientes tablas fueron eliminadas porque no se usan:
- ❌ `expedientes`
- ❌ `expediente_resoluciones`
- ❌ `historial_busquedas`

### Tablas mantenidas
- ✅ `usuarios` (gestión de acceso)
- ✅ `logs_procesamiento_ia` (auditoría)
- ✅ `historial_documentos` (auditoría de cambios)

---

## 📈 Performance

### Índices optimizados
- Búsqueda por número de documento
- Búsqueda por fecha
- Búsqueda por tipo y estado
- Búsqueda de texto completo (FULLTEXT)
- Índices compuestos para consultas comunes

### Búsqueda de texto completo
```sql
SELECT * FROM documentos
WHERE MATCH(resumen) AGAINST('delegación presupuesto' IN NATURAL LANGUAGE MODE);
```

---

## 🎨 Próximos Pasos

1. **Desarrollar el procesador con IA**
   - Crear script que use Gemini para analizar PDFs
   - Extraer toda la información
   - Llenar automáticamente las tablas

2. **Crear el chatbot**
   - Interfaz de consulta en lenguaje natural
   - Traducir preguntas a consultas SQL
   - Formatear respuestas de forma amigable

3. **Dashboard de estadísticas**
   - Mostrar documentos procesados
   - Visualizar tendencias
   - Reportes de facultades y delegaciones

---

## 💡 Ventajas de esta Estructura

✅ **Respuestas instantáneas** - No requiere IA en cada consulta
✅ **Búsquedas precisas** - Índices optimizados
✅ **Relaciones claras** - Fácil de entender qué documento relaciona a quién
✅ **Escalable** - Soporta miles de documentos
✅ **Auditable** - Logs completos de procesamiento
✅ **Flexible** - Fácil de extender con nuevos campos

---

## 📞 Soporte

Para más información, revisa:
- `schema_chatbot.sql` - Estructura completa
- `migracion_a_chatbot.sql` - Script de migración
- Documentación de Gemini AI para procesamiento

---

**Versión:** 1.0  
**Fecha:** Enero 2026  
**Compatible con:** MySQL 8.0+
