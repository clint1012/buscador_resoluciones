#!/bin/bash

# =====================================================
# Script de Instalación - Base de Datos Chatbot
# Sistema de Resoluciones Administrativas
# =====================================================

echo "🚀 INSTALACIÓN DE BASE DE DATOS PARA CHATBOT"
echo "=============================================="
echo ""

# Colores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Variables
DB_NAME="buscador_resoluciones"
DB_USER="root"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# =====================================================
# Función para mostrar mensajes
# =====================================================
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# =====================================================
# Verificar que MySQL esté instalado
# =====================================================
echo "1. Verificando MySQL..."
if ! command -v mysql &> /dev/null; then
    print_error "MySQL no está instalado"
    echo "Por favor instala MySQL primero: https://dev.mysql.com/downloads/"
    exit 1
fi
print_success "MySQL encontrado"
echo ""

# =====================================================
# Solicitar credenciales
# =====================================================
echo "2. Configuración de credenciales"
read -p "Usuario de MySQL [root]: " input_user
DB_USER=${input_user:-root}

read -sp "Contraseña de MySQL: " DB_PASSWORD
echo ""
echo ""

# =====================================================
# Verificar conexión
# =====================================================
echo "3. Verificando conexión a MySQL..."
mysql -u "$DB_USER" -p"$DB_PASSWORD" -e "SELECT 1" &> /dev/null
if [ $? -ne 0 ]; then
    print_error "No se pudo conectar a MySQL"
    print_warning "Verifica tus credenciales"
    exit 1
fi
print_success "Conexión exitosa"
echo ""

# =====================================================
# Preguntar si migrar datos existentes
# =====================================================
echo "4. Opciones de instalación"
echo ""
echo "¿Tienes datos existentes en la tabla 'resoluciones' que quieres migrar?"
echo "  1) Sí - Instalar y migrar datos existentes"
echo "  2) No - Solo instalar la estructura nueva"
echo "  3) Cancelar"
echo ""
read -p "Selecciona una opción [1-3]: " opcion

case $opcion in
    1)
        MIGRAR=true
        print_success "Se instalará y migrará datos"
        ;;
    2)
        MIGRAR=false
        print_success "Solo se instalará la estructura"
        ;;
    3)
        print_warning "Instalación cancelada"
        exit 0
        ;;
    *)
        print_error "Opción inválida"
        exit 1
        ;;
esac
echo ""

# =====================================================
# Backup de seguridad (si existe la BD)
# =====================================================
echo "5. Creando backup de seguridad..."
mysql -u "$DB_USER" -p"$DB_PASSWORD" -e "USE $DB_NAME" &> /dev/null
if [ $? -eq 0 ]; then
    BACKUP_FILE="backup_${DB_NAME}_$(date +%Y%m%d_%H%M%S).sql"
    mysqldump -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" > "$BACKUP_FILE" 2>/dev/null
    if [ $? -eq 0 ]; then
        print_success "Backup creado: $BACKUP_FILE"
    else
        print_warning "No se pudo crear backup (la BD puede no existir)"
    fi
else
    print_warning "Base de datos no existe, no se requiere backup"
fi
echo ""

# =====================================================
# Instalar schema principal
# =====================================================
echo "6. Instalando estructura de base de datos..."
mysql -u "$DB_USER" -p"$DB_PASSWORD" < "$SCRIPT_DIR/schema_chatbot.sql"
if [ $? -eq 0 ]; then
    print_success "Estructura instalada correctamente"
else
    print_error "Error al instalar la estructura"
    exit 1
fi
echo ""

# =====================================================
# Migrar datos (si se solicitó)
# =====================================================
if [ "$MIGRAR" = true ]; then
    echo "7. Migrando datos existentes..."
    mysql -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" < "$SCRIPT_DIR/migracion_a_chatbot.sql"
    if [ $? -eq 0 ]; then
        print_success "Datos migrados correctamente"
    else
        print_error "Error en la migración"
        print_warning "Puedes revisar el backup: $BACKUP_FILE"
        exit 1
    fi
    echo ""
fi

# =====================================================
# Verificar instalación
# =====================================================
echo "8. Verificando instalación..."

# Contar tablas
TABLA_COUNT=$(mysql -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$DB_NAME'" -s -N)

if [ "$TABLA_COUNT" -ge 12 ]; then
    print_success "Tablas instaladas: $TABLA_COUNT"
else
    print_error "Número de tablas insuficiente: $TABLA_COUNT (esperado: 12+)"
fi

# Verificar tabla documentos
mysql -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM documentos" &> /dev/null
if [ $? -eq 0 ]; then
    DOC_COUNT=$(mysql -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM documentos" -s -N)
    print_success "Tabla documentos: $DOC_COUNT registros"
fi

echo ""

# =====================================================
# Mostrar estadísticas
# =====================================================
echo "9. Estadísticas de la instalación"
echo "=================================="
mysql -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT * FROM vista_estadisticas_chatbot" 2>/dev/null
echo ""

# =====================================================
# Configurar .env
# =====================================================
echo "10. Configuración de variables de entorno"
ENV_FILE="$SCRIPT_DIR/../.env.local"

if [ -f "$ENV_FILE" ]; then
    print_warning "Archivo .env.local ya existe"
    read -p "¿Deseas actualizarlo? [s/N]: " actualizar_env
    if [[ $actualizar_env =~ ^[Ss]$ ]]; then
        ACTUALIZAR_ENV=true
    else
        ACTUALIZAR_ENV=false
    fi
else
    ACTUALIZAR_ENV=true
fi

if [ "$ACTUALIZAR_ENV" = true ]; then
    # Buscar GEMINI_API_KEY existente
    GEMINI_KEY=""
    if [ -f "$ENV_FILE" ]; then
        GEMINI_KEY=$(grep "GEMINI_API_KEY=" "$ENV_FILE" | cut -d'=' -f2)
    fi
    
    if [ -z "$GEMINI_KEY" ]; then
        read -p "GEMINI_API_KEY (opcional): " GEMINI_KEY
    fi
    
    # Crear o actualizar .env.local
    cat > "$ENV_FILE" << EOF
# Base de datos
DB_HOST=localhost
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME

# Gemini AI
GEMINI_API_KEY=${GEMINI_KEY}

# Sistema
NODE_ENV=development
EOF
    
    print_success "Archivo .env.local configurado"
else
    print_warning "Archivo .env.local no modificado"
fi
echo ""

# =====================================================
# Resumen final
# =====================================================
echo "═══════════════════════════════════════════════════"
echo "✅ INSTALACIÓN COMPLETADA EXITOSAMENTE"
echo "═══════════════════════════════════════════════════"
echo ""
echo "📊 Resumen:"
echo "  • Base de datos: $DB_NAME"
echo "  • Tablas instaladas: $TABLA_COUNT"
if [ "$MIGRAR" = true ]; then
    echo "  • Datos migrados: Sí"
fi
if [ -n "$BACKUP_FILE" ]; then
    echo "  • Backup: $BACKUP_FILE"
fi
echo ""
echo "📚 Documentación:"
echo "  • README: database/README_CHATBOT.md"
echo "  • Diagrama: database/DIAGRAMA_RELACIONES.md"
echo "  • Resumen: database/RESUMEN_EJECUTIVO.md"
echo ""
echo "🚀 Próximos pasos:"
echo "  1. Configura tu GEMINI_API_KEY en .env.local"
echo "  2. Instala dependencias: npm install"
echo "  3. Procesa documentos: node lib/procesador-documentos.ts <archivo.pdf>"
echo "  4. Integra el chatbot en tu aplicación"
echo ""
echo "💡 Para procesar un documento de prueba:"
echo "   node lib/procesador-documentos.ts /ruta/documento.pdf"
echo ""
print_success "¡Listo para usar! 🎉"
