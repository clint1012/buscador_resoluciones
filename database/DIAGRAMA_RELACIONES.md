# 🗂️ Diagrama de Relaciones - Base de Datos Chatbot

## 📊 Esquema Visual

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          USUARIOS (Existente)                           │
│  - id                                                                   │
│  - username                                                             │
│  - email                                                                │
│  - rol                                                                  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     │ FK: usuario_registro_id
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                         📄 DOCUMENTOS (Principal)                       │
│  • id_documento (PK)                                                    │
│  - tipo_documento                                                       │
│  - numero_documento (UNIQUE)                                            │
│  - anio                                                                 │
│  - fecha_emision                                                        │
│  - entidad                                                              │
│  - titulo                                                               │
│  - resumen                          ┌─> Responde: "¿De qué trata?"    │
│  - motivo                           ┌─> Responde: "¿Por qué?"          │
│  - contexto                         ┌─> Responde: "¿Antecedentes?"     │
│  - decision_principal               ┌─> Responde: "¿Qué se decidió?"   │
│  - estado_documento                                                     │
│  - vigencia_inicio / vigencia_fin                                       │
│  - materia                                                              │
│  - nivel_documento                                                      │
│  - analizado_por_ia                                                     │
│  - confianza_ia                                                         │
└───┬───────────┬────────────┬───────────┬──────────┬─────────┬──────────┘
    │           │            │           │          │         │
    │           │            │           │          │         │
    ├───────────┼────────────┼───────────┼──────────┼─────────┤
    │           │            │           │          │         │
    ▼           ▼            ▼           ▼          ▼         ▼
┌───────┐  ┌─────────┐  ┌────────┐  ┌────────┐ ┌────────┐ ┌────────┐
│ARCHIVO│  │PERSONAS │  │ACCIONES│  │BASE    │ │PALABRAS│ │EVENTOS │
│       │  │         │  │        │  │LEGAL   │ │CLAVE   │ │CHATBOT │
└───────┘  └────┬────┘  └────────┘  └────────┘ └────────┘ └────────┘
                │
                │
                ▼
        ┌──────────────┐
        │FACULTADES    │
        │DELEGADAS     │
        └──────────────┘
```

---

## 🔗 Relaciones Detalladas

### 1. DOCUMENTOS ↔ ARCHIVOS (1:N)
```
documentos.id_documento ──────> archivos.id_documento
```
- **Relación:** Un documento puede tener múltiples archivos (PDF original, versiones, anexos)
- **Cascade:** `ON DELETE CASCADE` (si se borra el documento, se borran los archivos)

### 2. DOCUMENTOS ↔ PERSONAS (N:M)
```
documentos.id_documento ──────> documento_personas.id_documento
personas.id_persona     ──────> documento_personas.id_persona
```
- **Relación:** Un documento puede involucrar a múltiples personas, y una persona puede estar en múltiples documentos
- **Tabla intermedia:** `documento_personas` con campo adicional `rol`
- **Cascade:** `ON DELETE CASCADE`

### 3. DOCUMENTOS ↔ ACCIONES (1:N)
```
documentos.id_documento ──────> acciones.id_documento
```
- **Relación:** Un documento puede tener múltiples acciones
- **Cascade:** `ON DELETE CASCADE`

### 4. DOCUMENTOS ↔ BASE_LEGAL (1:N)
```
documentos.id_documento ──────> base_legal.id_documento
```
- **Relación:** Un documento puede citar múltiples normas legales
- **Cascade:** `ON DELETE CASCADE`

### 5. DOCUMENTOS ↔ PALABRAS_CLAVE (1:N)
```
documentos.id_documento ──────> palabras_clave.id_documento
```
- **Relación:** Un documento puede tener múltiples palabras clave
- **Cascade:** `ON DELETE CASCADE`

### 6. DOCUMENTOS ↔ EVENTOS_CHATBOT (1:N)
```
documentos.id_documento ──────> eventos_chatbot.id_documento
```
- **Relación:** Un documento puede generar múltiples eventos narrativos
- **Cascade:** `ON DELETE CASCADE`

### 7. DOCUMENTOS + PERSONAS ↔ FACULTADES_DELEGADAS (1:N + N:1)
```
documentos.id_documento ──────> facultades_delegadas.id_documento
personas.id_persona     ──────> facultades_delegadas.id_persona_delegada
```
- **Relación:** Un documento puede delegar múltiples facultades, cada una a una persona
- **Cascade:** `ON DELETE CASCADE` (documento), `ON DELETE SET NULL` (persona)

### 8. DOCUMENTOS ↔ LOGS_PROCESAMIENTO_IA (1:N)
```
documentos.id_documento ──────> logs_procesamiento_ia.id_documento
```
- **Relación:** Un documento puede tener múltiples procesamiento (inicial, reprocesamiento)
- **Cascade:** `ON DELETE SET NULL`

### 9. DOCUMENTOS ↔ HISTORIAL_DOCUMENTOS (1:N)
```
documentos.id_documento ──────> historial_documentos.id_documento
```
- **Relación:** Un documento puede tener múltiples modificaciones
- **Cascade:** `ON DELETE CASCADE`

### 10. USUARIOS ↔ DOCUMENTOS (1:N)
```
usuarios.id ──────> documentos.usuario_registro_id
```
- **Relación:** Un usuario puede registrar múltiples documentos
- **Cascade:** `ON DELETE SET NULL`

---

## 📋 Cardinalidad

| Tabla Origen | Cardinalidad | Tabla Destino | Descripción |
|--------------|--------------|---------------|-------------|
| `documentos` | 1:N | `archivos` | Un documento → muchos archivos |
| `documentos` | N:M | `personas` | Muchos documentos ↔ muchas personas |
| `documentos` | 1:N | `acciones` | Un documento → muchas acciones |
| `documentos` | 1:N | `facultades_delegadas` | Un documento → muchas facultades |
| `documentos` | 1:N | `base_legal` | Un documento → muchas normas |
| `documentos` | 1:N | `palabras_clave` | Un documento → muchas palabras |
| `documentos` | 1:N | `eventos_chatbot` | Un documento → muchos eventos |
| `personas` | 1:N | `facultades_delegadas` | Una persona → muchas facultades |
| `usuarios` | 1:N | `documentos` | Un usuario → muchos documentos |

---

## 🎯 Flujo de Datos

### Cuando se procesa un documento:

```
1. PDF Subido
   ↓
2. IA Analiza (Gemini)
   ↓
3. Extrae Información Estructurada
   ↓
4. INSERT → documentos (registro principal)
   ├─→ INSERT → archivos (PDF, hash, ruta)
   ├─→ INSERT → personas (si no existen)
   │   └─→ INSERT → documento_personas (relaciones)
   ├─→ INSERT → acciones (múltiples)
   ├─→ INSERT → facultades_delegadas (si aplica)
   ├─→ INSERT → base_legal (normas citadas)
   ├─→ INSERT → palabras_clave (para búsqueda)
   ├─→ INSERT → eventos_chatbot (narrativa)
   └─→ INSERT → logs_procesamiento_ia (auditoría)
```

---

## 🔍 Consultas Comunes del Chatbot

### 1. "¿Quién firmó la resolución RA-155-2025-P/TC?"

```sql
SELECT p.nombre_completo, p.cargo
FROM documentos d
JOIN documento_personas dp ON d.id_documento = dp.id_documento
JOIN personas p ON dp.id_persona = p.id_persona
WHERE d.numero_documento = 'RA-155-2025-P/TC'
  AND dp.rol = 'Firmante';
```

**Tablas involucradas:** `documentos` → `documento_personas` → `personas`

---

### 2. "¿Qué facultades tiene el Secretario General?"

```sql
SELECT f.materia, f.descripcion, f.alcance, d.numero_documento
FROM facultades_delegadas f
JOIN personas p ON f.id_persona_delegada = p.id_persona
JOIN documentos d ON f.id_documento = d.id_documento
WHERE p.cargo LIKE '%Secretario General%'
  AND f.activa = TRUE;
```

**Tablas involucradas:** `facultades_delegadas` → `personas` → `documentos`

---

### 3. "¿De qué trata el documento RA-155-2025-P/TC?"

```sql
SELECT titulo, resumen, decision_principal
FROM documentos
WHERE numero_documento = 'RA-155-2025-P/TC';
```

**Tablas involucradas:** `documentos` únicamente

---

### 4. "¿Qué acciones se tomaron en diciembre 2025?"

```sql
SELECT d.numero_documento, a.tipo_accion, a.descripcion_accion
FROM acciones a
JOIN documentos d ON a.id_documento = d.id_documento
WHERE d.fecha_emision BETWEEN '2025-12-01' AND '2025-12-31'
ORDER BY d.fecha_emision DESC;
```

**Tablas involucradas:** `acciones` → `documentos`

---

### 5. "¿En qué ley se basa la resolución RA-155-2025-P/TC?"

```sql
SELECT bl.norma, bl.articulo, bl.descripcion
FROM base_legal bl
JOIN documentos d ON bl.id_documento = d.id_documento
WHERE d.numero_documento = 'RA-155-2025-P/TC'
ORDER BY bl.orden;
```

**Tablas involucradas:** `base_legal` → `documentos`

---

### 6. "Buscar documentos sobre 'presupuesto'"

```sql
SELECT DISTINCT d.numero_documento, d.titulo, d.fecha_emision
FROM documentos d
JOIN palabras_clave pk ON d.id_documento = pk.id_documento
WHERE pk.palabra = 'presupuesto'
ORDER BY d.fecha_emision DESC;
```

**Tablas involucradas:** `documentos` → `palabras_clave`

---

## 📊 Índices por Tipo de Consulta

### Búsquedas por texto completo
- `documentos.resumen` → FULLTEXT INDEX
- `documentos.titulo` → FULLTEXT INDEX
- `documentos.motivo` → FULLTEXT INDEX

### Búsquedas exactas
- `documentos.numero_documento` → INDEX (UNIQUE)
- `documentos.fecha_emision` → INDEX
- `documentos.tipo_documento` → INDEX

### Búsquedas relacionales
- `documento_personas.id_documento + rol` → INDEX compuesto
- `facultades_delegadas.id_persona_delegada` → INDEX
- `palabras_clave.palabra` → INDEX

---

## 🔐 Restricciones de Integridad

### PRIMARY KEYS
Todas las tablas tienen `id_*` como clave primaria auto-incremental.

### UNIQUE KEYS
- `documentos`: `(numero_documento, anio)`
- `palabras_clave`: `(id_documento, palabra)`
- `documento_personas`: `(id_documento, id_persona, rol)`

### FOREIGN KEYS
Todas las relaciones tienen constraints de clave foránea con:
- `ON DELETE CASCADE` para dependencias fuertes
- `ON DELETE SET NULL` para dependencias opcionales

---

## 🚀 Optimizaciones

### Índices compuestos para queries frecuentes
```sql
CREATE INDEX idx_doc_tipo_fecha ON documentos(tipo_documento, fecha_emision);
CREATE INDEX idx_doc_estado_vigencia ON documentos(estado_documento, vigencia_inicio);
CREATE INDEX idx_evento_tipo_fecha ON eventos_chatbot(tipo_evento, cuando);
```

### Búsqueda de texto completo
```sql
-- Buscar en múltiples campos
SELECT * FROM documentos
WHERE MATCH(resumen, titulo, motivo) 
AGAINST('presupuesto delegación' IN NATURAL LANGUAGE MODE);
```

---

## 📈 Estadísticas de Uso

### Vista de estadísticas generales
```sql
SELECT * FROM vista_estadisticas_chatbot;
```

Devuelve:
- Total de documentos
- Documentos vigentes
- Total de personas
- Total de acciones
- Facultades activas
- Total de eventos
- Documentos analizados por IA

---

## 🎨 Diagrama Mermaid (Para documentación)

```mermaid
erDiagram
    USUARIOS ||--o{ DOCUMENTOS : registra
    DOCUMENTOS ||--o{ ARCHIVOS : tiene
    DOCUMENTOS ||--o{ DOCUMENTO_PERSONAS : involucra
    PERSONAS ||--o{ DOCUMENTO_PERSONAS : participa
    DOCUMENTOS ||--o{ ACCIONES : contiene
    DOCUMENTOS ||--o{ FACULTADES_DELEGADAS : delega
    PERSONAS ||--o{ FACULTADES_DELEGADAS : recibe
    DOCUMENTOS ||--o{ BASE_LEGAL : cita
    DOCUMENTOS ||--o{ PALABRAS_CLAVE : etiqueta
    DOCUMENTOS ||--o{ EVENTOS_CHATBOT : genera
    DOCUMENTOS ||--o{ LOGS_PROCESAMIENTO_IA : registra
    DOCUMENTOS ||--o{ HISTORIAL_DOCUMENTOS : modifica
    
    DOCUMENTOS {
        int id_documento PK
        string numero_documento UK
        int anio
        date fecha_emision
        string tipo_documento
        text resumen
        text motivo
        text decision_principal
    }
    
    PERSONAS {
        int id_persona PK
        string nombre_completo
        string cargo
        string tipo_persona
    }
    
    DOCUMENTO_PERSONAS {
        int id_doc_persona PK
        int id_documento FK
        int id_persona FK
        string rol
    }
    
    FACULTADES_DELEGADAS {
        int id_facultad PK
        int id_documento FK
        int id_persona_delegada FK
        string materia
        text descripcion
    }
```

---

**Versión:** 1.0  
**Última actualización:** Enero 2026
