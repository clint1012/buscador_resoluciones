# 🚀 Sistema de Autenticación con MySQL - Instalación Completa

## ✅ Todo lo que se ha implementado:

### 📦 Dependencias instaladas:
- `mysql2` - Cliente MySQL para Node.js
- `bcryptjs` - Hash seguro de contraseñas
- `jsonwebtoken` - Autenticación JWT
- `@types/bcryptjs` y `@types/jsonwebtoken` - Tipos TypeScript

### 🗄️ Base de datos:
- Script SQL completo en `database/schema.sql`
- Tablas: usuarios, resoluciones, expedientes, expediente_resoluciones, historial_busquedas
- Usuario admin con contraseña hasheada

### 🔧 Archivos creados:

#### Conexión a BD:
- `lib/db.ts` - Pool de conexiones MySQL

#### API Routes:
- `app/api/auth/login/route.ts` - Login con validación
- `app/api/auth/register/route.ts` - Registro de usuarios
- `app/api/auth/logout/route.ts` - Cerrar sesión

#### Frontend actualizado:
- `app/(auth)/(routes)/sign-in/[[...sign-in]]/page.tsx` - Login conectado a API
- `app/(auth)/(routes)/sign-up/[[...sign-up]]/page.tsx` - Registro conectado a API
- `components/Navbar/Navbar.tsx` - Logout con API

#### Configuración:
- `.env.local` - Variables de entorno
- `database/generate-password.js` - Script para generar hashes
- `database/README.md` - Documentación de BD

---

## 📋 PASOS PARA CONFIGURAR (IMPORTANTE):

### 1. Configurar phpMyAdmin

Abre phpMyAdmin en: `http://localhost/phpmyadmin`

### 2. Crear la base de datos

1. En phpMyAdmin, ve a la pestaña **SQL**
2. Abre el archivo `database/schema.sql` 
3. Copia TODO el contenido
4. Pégalo en el área de SQL de phpMyAdmin
5. Haz clic en **"Ejecutar"**

Esto creará:
- Base de datos `buscador_resoluciones`
- Todas las tablas necesarias
- Usuario admin (username: `admin`, password: `admin`)

### 3. Configurar el archivo .env.local

Edita el archivo `.env.local` con tus datos:

```env
# Si tu MySQL tiene contraseña, agrégala aquí:
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=          # <- Pon aquí tu contraseña de MySQL si tienes
DB_NAME=buscador_resoluciones

# Este es el secreto para JWT (déjalo así por ahora)
JWT_SECRET=tu_secreto_super_seguro_cambialo_en_produccion_12345
```

### 4. Reiniciar el servidor

```bash
npm run dev
```

### 5. Probar el login

Ve a: `http://localhost:3000/sign-in`

**Credenciales:**
- Usuario: `admin`
- Contraseña: `admin`

---

## 🎯 Cómo funciona ahora:

### Login:
1. Usuario ingresa credenciales en `/sign-in`
2. Frontend hace POST a `/api/auth/login`
3. Backend valida contra MySQL
4. Si es correcto, genera JWT y establece cookies
5. Redirige al dashboard

### Registro:
1. Usuario completa formulario en `/sign-up`
2. Frontend hace POST a `/api/auth/register`
3. Backend hashea contraseña con bcrypt
4. Guarda en MySQL
5. Genera JWT y redirige

### Logout:
1. Usuario hace clic en "Cerrar Sesión"
2. Frontend hace POST a `/api/auth/logout`
3. Backend elimina cookies
4. Redirige a login

---

## 🔐 Seguridad implementada:

✅ Contraseñas hasheadas con bcrypt (10 rounds)
✅ JWT para sesiones
✅ Cookies httpOnly para tokens
✅ Validación de campos en frontend y backend
✅ SQL parameterizado (previene SQL injection)
✅ Middleware de autenticación

---

## 📊 Estructura de la tabla usuarios:

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INT | ID único |
| username | VARCHAR(50) | Usuario único |
| password | VARCHAR(255) | Hash bcrypt |
| email | VARCHAR(100) | Email único |
| nombre_completo | VARCHAR(100) | Nombre completo |
| rol | VARCHAR(20) | admin, usuario, consultor |
| activo | BOOLEAN | Estado del usuario |
| fecha_creacion | TIMESTAMP | Fecha de registro |

---

## 🐛 Solución de problemas:

### Error: "Cannot connect to MySQL"
- Verifica que XAMPP/WAMP esté ejecutándose
- Verifica las credenciales en `.env.local`
- Verifica que la base de datos exista

### Error: "Usuario o contraseña incorrectos"
- Verifica que ejecutaste el script SQL
- Verifica que el usuario existe en la tabla usuarios
- Usuario: `admin`, Contraseña: `admin`

### Error: "Cannot find module bcryptjs"
- Ejecuta: `npm install`

---

## 🎨 Próximas mejoras sugeridas:

1. ✅ Sistema de roles y permisos
2. ✅ Recuperación de contraseña
3. ✅ Perfil de usuario editable
4. ✅ Registro de actividad/logs
5. ✅ API para gestión de resoluciones
6. ✅ Búsqueda avanzada con filtros
7. ✅ Exportación de datos

---

## 📞 Notas importantes:

⚠️ **PRODUCCIÓN:** Cambia el `JWT_SECRET` a algo más seguro
⚠️ **PRODUCCIÓN:** Cambia la contraseña del admin después del primer login
⚠️ **PRODUCCIÓN:** Habilita HTTPS y cookies secure

---

¡Todo listo! 🎉
