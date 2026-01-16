# =====================================================
# Script de Instalación - Base de Datos Chatbot
# Sistema de Resoluciones Administrativas (Windows)
# =====================================================

Write-Host "🚀 INSTALACIÓN DE BASE DE DATOS PARA CHATBOT" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Variables
$DB_NAME = "buscador_resoluciones"
$DB_USER = "root"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path

# =====================================================
# Funciones auxiliares
# =====================================================
function Print-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Print-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Print-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

# =====================================================
# Verificar que MySQL esté instalado
# =====================================================
Write-Host "1. Verificando MySQL..." -ForegroundColor White
$mysqlPath = Get-Command mysql -ErrorAction SilentlyContinue
if (-not $mysqlPath) {
    Print-Error "MySQL no está instalado o no está en PATH"
    Write-Host "Por favor instala MySQL primero: https://dev.mysql.com/downloads/"
    exit 1
}
Print-Success "MySQL encontrado: $($mysqlPath.Source)"
Write-Host ""

# =====================================================
# Solicitar credenciales
# =====================================================
Write-Host "2. Configuración de credenciales" -ForegroundColor White
$inputUser = Read-Host "Usuario de MySQL [root]"
if ([string]::IsNullOrWhiteSpace($inputUser)) {
    $DB_USER = "root"
} else {
    $DB_USER = $inputUser
}

$securePassword = Read-Host "Contraseña de MySQL" -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$DB_PASSWORD = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
Write-Host ""

# =====================================================
# Verificar conexión
# =====================================================
Write-Host "3. Verificando conexión a MySQL..." -ForegroundColor White
$testConnection = "SELECT 1"
$result = & mysql -u $DB_USER -p"$DB_PASSWORD" -e $testConnection 2>&1
if ($LASTEXITCODE -ne 0) {
    Print-Error "No se pudo conectar a MySQL"
    Print-Warning "Verifica tus credenciales"
    exit 1
}
Print-Success "Conexión exitosa"
Write-Host ""

# =====================================================
# Preguntar si migrar datos existentes
# =====================================================
Write-Host "4. Opciones de instalación" -ForegroundColor White
Write-Host ""
Write-Host "¿Tienes datos existentes en la tabla 'resoluciones' que quieres migrar?"
Write-Host "  1) Sí - Instalar y migrar datos existentes"
Write-Host "  2) No - Solo instalar la estructura nueva"
Write-Host "  3) Cancelar"
Write-Host ""
$opcion = Read-Host "Selecciona una opción [1-3]"

switch ($opcion) {
    "1" {
        $MIGRAR = $true
        Print-Success "Se instalará y migrará datos"
    }
    "2" {
        $MIGRAR = $false
        Print-Success "Solo se instalará la estructura"
    }
    "3" {
        Print-Warning "Instalación cancelada"
        exit 0
    }
    default {
        Print-Error "Opción inválida"
        exit 1
    }
}
Write-Host ""

# =====================================================
# Backup de seguridad (si existe la BD)
# =====================================================
Write-Host "5. Creando backup de seguridad..." -ForegroundColor White
$checkDB = & mysql -u $DB_USER -p"$DB_PASSWORD" -e "USE $DB_NAME" 2>&1
if ($LASTEXITCODE -eq 0) {
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $BACKUP_FILE = "backup_${DB_NAME}_${timestamp}.sql"
    & mysqldump -u $DB_USER -p"$DB_PASSWORD" $DB_NAME > $BACKUP_FILE 2>$null
    if ($LASTEXITCODE -eq 0) {
        Print-Success "Backup creado: $BACKUP_FILE"
    } else {
        Print-Warning "No se pudo crear backup (la BD puede no existir)"
    }
} else {
    Print-Warning "Base de datos no existe, no se requiere backup"
}
Write-Host ""

# =====================================================
# Instalar schema principal
# =====================================================
Write-Host "6. Instalando estructura de base de datos..." -ForegroundColor White
$schemaFile = Join-Path $SCRIPT_DIR "schema_chatbot.sql"
& mysql -u $DB_USER -p"$DB_PASSWORD" < $schemaFile 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Print-Success "Estructura instalada correctamente"
} else {
    Print-Error "Error al instalar la estructura"
    exit 1
}
Write-Host ""

# =====================================================
# Migrar datos (si se solicitó)
# =====================================================
if ($MIGRAR) {
    Write-Host "7. Migrando datos existentes..." -ForegroundColor White
    $migracionFile = Join-Path $SCRIPT_DIR "migracion_a_chatbot.sql"
    & mysql -u $DB_USER -p"$DB_PASSWORD" $DB_NAME < $migracionFile 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Print-Success "Datos migrados correctamente"
    } else {
        Print-Error "Error en la migración"
        Print-Warning "Puedes revisar el backup: $BACKUP_FILE"
        exit 1
    }
    Write-Host ""
}

# =====================================================
# Verificar instalación
# =====================================================
Write-Host "8. Verificando instalación..." -ForegroundColor White

# Contar tablas
$query = "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$DB_NAME'"
$result = & mysql -u $DB_USER -p"$DB_PASSWORD" $DB_NAME -e $query -s -N 2>&1
$TABLA_COUNT = [int]$result

if ($TABLA_COUNT -ge 12) {
    Print-Success "Tablas instaladas: $TABLA_COUNT"
} else {
    Print-Error "Número de tablas insuficiente: $TABLA_COUNT (esperado: 12+)"
}

# Verificar tabla documentos
$docCheck = & mysql -u $DB_USER -p"$DB_PASSWORD" $DB_NAME -e "SELECT COUNT(*) FROM documentos" 2>&1
if ($LASTEXITCODE -eq 0) {
    $DOC_COUNT = & mysql -u $DB_USER -p"$DB_PASSWORD" $DB_NAME -e "SELECT COUNT(*) FROM documentos" -s -N 2>&1
    Print-Success "Tabla documentos: $DOC_COUNT registros"
}

Write-Host ""

# =====================================================
# Mostrar estadísticas
# =====================================================
Write-Host "9. Estadísticas de la instalación" -ForegroundColor White
Write-Host "==================================" -ForegroundColor White
& mysql -u $DB_USER -p"$DB_PASSWORD" $DB_NAME -e "SELECT * FROM vista_estadisticas_chatbot" 2>&1
Write-Host ""

# =====================================================
# Configurar .env
# =====================================================
Write-Host "10. Configuración de variables de entorno" -ForegroundColor White
$ENV_FILE = Join-Path (Split-Path -Parent $SCRIPT_DIR) ".env.local"

if (Test-Path $ENV_FILE) {
    Print-Warning "Archivo .env.local ya existe"
    $actualizarEnv = Read-Host "¿Deseas actualizarlo? [s/N]"
    $ACTUALIZAR_ENV = $actualizarEnv -match "^[Ss]$"
} else {
    $ACTUALIZAR_ENV = $true
}

if ($ACTUALIZAR_ENV) {
    # Buscar GEMINI_API_KEY existente
    $GEMINI_KEY = ""
    if (Test-Path $ENV_FILE) {
        $content = Get-Content $ENV_FILE
        $keyLine = $content | Where-Object { $_ -match "^GEMINI_API_KEY=" }
        if ($keyLine) {
            $GEMINI_KEY = ($keyLine -split "=", 2)[1]
        }
    }
    
    if ([string]::IsNullOrWhiteSpace($GEMINI_KEY)) {
        $GEMINI_KEY = Read-Host "GEMINI_API_KEY (opcional)"
    }
    
    # Crear o actualizar .env.local
    $envContent = @"
# Base de datos
DB_HOST=localhost
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME

# Gemini AI
GEMINI_API_KEY=$GEMINI_KEY

# Sistema
NODE_ENV=development
"@
    
    Set-Content -Path $ENV_FILE -Value $envContent
    Print-Success "Archivo .env.local configurado"
} else {
    Print-Warning "Archivo .env.local no modificado"
}
Write-Host ""

# =====================================================
# Resumen final
# =====================================================
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "✅ INSTALACIÓN COMPLETADA EXITOSAMENTE" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Write-Host "📊 Resumen:" -ForegroundColor White
Write-Host "  • Base de datos: $DB_NAME"
Write-Host "  • Tablas instaladas: $TABLA_COUNT"
if ($MIGRAR) {
    Write-Host "  • Datos migrados: Sí"
}
if ($BACKUP_FILE) {
    Write-Host "  • Backup: $BACKUP_FILE"
}
Write-Host ""
Write-Host "📚 Documentación:" -ForegroundColor White
Write-Host "  • README: database\README_CHATBOT.md"
Write-Host "  • Diagrama: database\DIAGRAMA_RELACIONES.md"
Write-Host "  • Resumen: database\RESUMEN_EJECUTIVO.md"
Write-Host ""
Write-Host "🚀 Próximos pasos:" -ForegroundColor White
Write-Host "  1. Configura tu GEMINI_API_KEY en .env.local"
Write-Host "  2. Instala dependencias: npm install"
Write-Host "  3. Procesa documentos: node lib/procesador-documentos.ts <archivo.pdf>"
Write-Host "  4. Integra el chatbot en tu aplicación"
Write-Host ""
Write-Host "💡 Para procesar un documento de prueba:" -ForegroundColor Yellow
Write-Host "   node lib/procesador-documentos.ts C:\ruta\documento.pdf"
Write-Host ""
Print-Success "¡Listo para usar! 🎉"
Write-Host ""
Write-Host "Presiona cualquier tecla para salir..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
