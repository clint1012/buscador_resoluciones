# Buscador de Resoluciones Administrativas

Sistema web desarrollado con Next.js para la gestión y búsqueda de resoluciones administrativas.

## 🚀 Características

- ✅ Sistema de autenticación con usuario y contraseña
- 📊 Dashboard con estadísticas
- 🔍 Búsqueda avanzada de resoluciones
- 📁 Gestión de expedientes
- 🎨 Tema claro/oscuro
- 📱 Diseño responsive

## 🛠️ Tecnologías

- **Framework:** Next.js 14.1.4
- **UI:** React 18, TailwindCSS
- **Componentes:** Radix UI, shadcn/ui
- **Iconos:** Lucide React
- **Tipado:** TypeScript
- **Estilos:** Tailwind CSS

## 📋 Requisitos

- Node.js 18.17 o superior
- npm 10.x o superior

## 🔧 Instalación

1. Clonar el repositorio
2. Instalar dependencias:

```bash
npm install
```

3. Configurar variables de entorno (opcional):
```bash
cp .env.example .env.local
```

4. Ejecutar el servidor de desarrollo:

```bash
npm run dev
```

5. Abrir [http://localhost:3000](http://localhost:3000) en el navegador

## 📂 Estructura del Proyecto

```
├── app/
│   ├── (auth)/          # Rutas de autenticación
│   ├── (routes)/        # Rutas protegidas
│   ├── layout.tsx       # Layout principal
│   └── globals.css      # Estilos globales
├── components/          # Componentes reutilizables
│   ├── ui/             # Componentes de UI
│   ├── Navbar/         # Barra de navegación
│   ├── Sidebar/        # Barra lateral
│   └── Logo/           # Logo del sistema
├── lib/                # Utilidades
└── public/             # Archivos estáticos
```

## 🔐 Autenticación

El sistema utiliza autenticación basada en usuario y contraseña. Por ahora es una implementación de demostración que usa localStorage y cookies.

**Para producción:** Se recomienda implementar un backend con:
- Autenticación JWT
- Base de datos para usuarios
- Bcrypt para hash de contraseñas
- Validación de sesiones

## 🎨 Personalización

El sistema usa shadcn/ui y TailwindCSS. Para personalizar:

1. Editar `tailwind.config.ts` para cambiar colores y temas
2. Modificar componentes en `components/ui/`
3. Actualizar el logo en `public/logo.svg`

## 📝 Scripts Disponibles

```bash
npm run dev      # Servidor de desarrollo
npm run build    # Compilar para producción
npm run start    # Iniciar servidor de producción
npm run lint     # Ejecutar linter
```

## 🚧 Próximas Funcionalidades

- [ ] Integración con backend/API
- [ ] Búsqueda avanzada con filtros
- [ ] Exportación de reportes
- [ ] Sistema de permisos y roles
- [ ] Historial de búsquedas
- [ ] Notificaciones en tiempo real

## 📄 Licencia

Este proyecto es privado y confidencial.
