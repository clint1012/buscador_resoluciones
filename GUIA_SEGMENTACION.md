# 📋 Guía de Implementación: Segmentación de Texto

## 🎯 Objetivo
Optimizar el rendimiento de búsqueda de texto dividiendo los PDFs en secciones estructuradas, permitiendo búsquedas más rápidas y resultados más precisos con información de contexto (sección y párrafo).

---

## 📝 Pasos de Implementación

### **PASO 1: Ejecutar el Script SQL** ✅

1. Abre phpMyAdmin en tu navegador
2. Selecciona la base de datos `buscador_resoluciones`
3. Ve a la pestaña **SQL**
4. Copia y pega el contenido del archivo: `database/create_segmentacion_texto.sql`
5. Haz clic en **Continuar/Execute**

**Resultado esperado:**
- Se creará la tabla `resolucion_contenido` con campos:
  - `id` (PK)
  - `resolucion_id` (FK → resoluciones)
  - `seccion` (ENUM: encabezado, antecedentes, considerando, resolutivo, firma, otro)
  - `numero_seccion` (INT NULL)
  - `contenido` (MEDIUMTEXT con FULLTEXT index)
  - `orden` (INT)
  - `fecha_creacion` (TIMESTAMP)

---

### **PASO 2: Reprocesar las Resoluciones Existentes** ✅

Una vez ejecutado el SQL, reprocesa los 2 PDFs existentes (157-2025-P/TC y 153-2025-P/TC):

**Opción 1: Desde el navegador**
```
http://localhost:3000/api/resoluciones/reprocesar-existentes
```

**Resultado esperado en JSON:**
```json
{
  "success": true,
  "procesadas": 2,
  "exitosos": 2,
  "fallidos": 0,
  "resultados": [
    {
      "id": 1,
      "numero_resolucion": "157-2025-P/TC",
      "success": true,
      "secciones_guardadas": 45,
      "resumen": {
        "total_parrafos": 45,
        "encabezados": 2,
        "antecedentes": 5,
        "considerandos": 30,
        "resolutivos": 6,
        "firmas": 2,
        "otros": 0
      }
    },
    ...
  ]
}
```

---

### **PASO 3: Probar el Nuevo Sistema de Búsqueda** 🔍

#### **Prueba 1: Búsqueda en todos los documentos**

```
http://localhost:3000/api/resoluciones/buscar-texto-nuevo?palabra=constitucional
```

**Resultado esperado:**
- Lista de resoluciones que contienen la palabra
- Número de ocurrencias por documento
- Búsqueda más rápida (consulta en secciones vs texto completo)

#### **Prueba 2: Búsqueda en un documento específico con secciones**

```
http://localhost:3000/api/resoluciones/buscar-texto-nuevo?palabra=tribunal&resolucionId=1
```

**Resultado esperado:**
```json
{
  "success": true,
  "resolucion": {
    "id": 1,
    "numero_resolucion": "157-2025-P/TC",
    ...
  },
  "busqueda": {
    "palabra_buscada": "tribunal",
    "ocurrencias_exactas": 25,
    "ocurrencias_totales": 30,
    "variaciones_encontradas": ["tribunal", "tribunales"],
    "contextos": [
      {
        "texto": "...El Tribunal Constitucional en sesión...",
        "posicion": 1250,
        "palabra": "Tribunal",
        "seccion": "considerando",       ← NUEVO: Información de sección
        "numero_seccion": 3,              ← NUEVO: Número de considerando
        "orden": 15                       ← NUEVO: Número de párrafo
      }
    ]
  },
  "estadisticas": {
    "total_secciones": 45                ← NUEVO: Total de secciones
  }
}
```

---

### **PASO 4: Actualizar la Interfaz de Usuario** 🎨

#### Actualizar `app/(routes)/resoluciones/page.tsx`

Cambia la ruta del endpoint de búsqueda de:
```typescript
const response = await fetch(`/api/resoluciones/buscar-texto?palabra=${...}`);
```

A:
```typescript
const response = await fetch(`/api/resoluciones/buscar-texto-nuevo?palabra=${...}`);
```

#### El Modal ya está actualizado ✅

El componente `ModalOcurrencias` ya fue actualizado para mostrar:
- **Badges de sección con colores:**
  - 🔵 Encabezado (azul)
  - 🟢 Antecedentes (verde)
  - 🟣 Considerando (morado)
  - 🔴 Resolutivo (rojo)
  - 🟠 Firma (naranja)
  - ⚪ Otro (gris)
- **Número de sección** (ej: "Considerando 5")
- **Número de párrafo** (orden en el documento)
- **Estadística de secciones totales** en el header

---

## 🔥 Nuevas Funcionalidades Implementadas

### 1. **Segmentador Inteligente** (`lib/segmentador.ts`)
```typescript
segmentarTextoResolucion(textoCompleto: string): Seccion[]
```
- Detecta automáticamente las secciones del documento
- Identifica números de considerandos y artículos
- Clasifica cada párrafo según su contenido

### 2. **Procesamiento Automático** (`api/resoluciones/procesar/route.ts`)
- Al registrar un nuevo PDF:
  1. Descarga el PDF
  2. Extrae el texto
  3. **Segmenta automáticamente** en secciones
  4. Guarda en `resolucion_contenido`
  5. Ya NO guarda en `texto_completo_pdf`

### 3. **Endpoint de Reprocesamiento** (`api/resoluciones/reprocesar-existentes/route.ts`)
- Procesa documentos existentes que no tienen contenido segmentado
- Útil para migrar PDFs antiguos

### 4. **Búsqueda Optimizada** (`api/resoluciones/buscar-texto-nuevo/route.ts`)
- Búsqueda en tabla segmentada (más rápida)
- Contextos con información de sección y número
- Estadísticas por tipo de sección

---

## 📊 Ventajas del Nuevo Sistema

| Aspecto | Sistema Anterior | Sistema Nuevo |
|---------|-----------------|---------------|
| **Performance** | Lento (busca en LONGTEXT) | Rápido (busca en párrafos) |
| **Contexto** | Solo posición en caracteres | Sección + Número + Párrafo |
| **Escalabilidad** | Problemas con >100 docs | Optimizado para miles |
| **UX Legal** | Difícil citar secciones | "Encontrado en Considerando 5" |
| **Búsqueda** | Todo el documento | Por tipo de sección |

---

## 🧪 Verificación del Sistema

### Consultas SQL útiles:

**Ver todas las secciones de una resolución:**
```sql
SELECT seccion, numero_seccion, orden, SUBSTRING(contenido, 1, 100) as preview
FROM resolucion_contenido
WHERE resolucion_id = 1
ORDER BY orden;
```

**Contar secciones por tipo:**
```sql
SELECT seccion, COUNT(*) as cantidad
FROM resolucion_contenido
WHERE resolucion_id = 1
GROUP BY seccion;
```

**Buscar en secciones específicas:**
```sql
SELECT rc.seccion, rc.numero_seccion, rc.contenido
FROM resolucion_contenido rc
WHERE rc.resolucion_id = 1
AND rc.seccion = 'considerando'
AND MATCH(rc.contenido) AGAINST('constitucional' IN NATURAL LANGUAGE MODE);
```

---

## ⚠️ Notas Importantes

1. **Backward Compatibility**: 
   - El endpoint antiguo `/api/resoluciones/buscar-texto` sigue funcionando
   - Usa el nuevo `/api/resoluciones/buscar-texto-nuevo` para aprovechar las mejoras

2. **Próximos Pasos (Opcional)**:
   - Eliminar la columna `texto_completo_pdf` después de validar el sistema
   - Agregar filtros por tipo de sección en la UI
   - Implementar búsqueda avanzada "solo en considerandos" o "solo en resolutivos"

3. **Performance**:
   - El sistema sigue funcionando con 2 PDFs
   - El beneficio real se verá con 50+ documentos
   - La indexación FULLTEXT es esencial (ya configurada)

---

## 🎉 Resultado Final Esperado

Después de completar estos pasos:

✅ Base de datos optimizada con segmentación por secciones  
✅ Búsquedas más rápidas y precisas  
✅ Contextos enriquecidos ("Encontrado en Considerando 3")  
✅ UI modernizada con badges de colores por sección  
✅ Sistema escalable para cientos de documentos  

---

## 🆘 Troubleshooting

**Problema**: "Este documento no tiene contenido segmentado"  
**Solución**: Ejecuta `GET /api/resoluciones/reprocesar-existentes`

**Problema**: Error en SQL al crear tabla  
**Solución**: Verifica que estás en la base de datos correcta y que no existe ya la tabla

**Problema**: No aparecen badges de secciones en modal  
**Solución**: Verifica que estés usando `/buscar-texto-nuevo` (no el antiguo)

---

**Última actualización**: Enero 2025  
**Sistema**: Buscador de Resoluciones - Tribunal Constitucional
