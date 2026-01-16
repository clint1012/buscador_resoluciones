"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Shield, 
  Key, 
  User, 
  Camera,
  Lock,
  Smartphone,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'

export default function SeguridadPage() {
  const [usuarioActual, setUsuarioActual] = useState({
    id: 0,
    username: '',
    email: '',
    nombre_completo: '',
    foto_perfil: ''
  })

  const [cambioPassword, setCambioPassword] = useState({
    passwordActual: '',
    passwordNueva: '',
    passwordConfirmar: ''
  })

  const [datosPersonales, setDatosPersonales] = useState({
    email: '',
    nombre_completo: ''
  })

  const [verificacion2Pasos, setVerificacion2Pasos] = useState(false)
  const [fotoPerfil, setFotoPerfil] = useState<File | null>(null)

  useEffect(() => {
    // Cargar datos del usuario actual desde las cookies o sesión
    const username = document.cookie
      .split('; ')
      .find(row => row.startsWith('username='))
      ?.split('=')[1] || 'admin'

    setUsuarioActual({
      id: 1,
      username: username,
      email: `${username}@resoluciones.com`,
      nombre_completo: 'Usuario del Sistema',
      foto_perfil: ''
    })

    setDatosPersonales({
      email: `${username}@resoluciones.com`,
      nombre_completo: 'Usuario del Sistema'
    })
  }, [])

  const cambiarPassword = async () => {
    if (cambioPassword.passwordNueva !== cambioPassword.passwordConfirmar) {
      alert('Las contraseñas no coinciden')
      return
    }

    if (cambioPassword.passwordNueva.length < 4) {
      alert('La contraseña debe tener al menos 4 caracteres')
      return
    }

    try {
      const response = await fetch(`/api/usuarios/${usuarioActual.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: cambioPassword.passwordNueva })
      })

      const data = await response.json()

      if (data.success) {
        alert('Contraseña cambiada exitosamente')
        setCambioPassword({
          passwordActual: '',
          passwordNueva: '',
          passwordConfirmar: ''
        })
      } else {
        alert(data.error || 'Error al cambiar contraseña')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al cambiar contraseña')
    }
  }

  const actualizarDatosPersonales = async () => {
    try {
      const response = await fetch(`/api/usuarios/${usuarioActual.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosPersonales)
      })

      const data = await response.json()

      if (data.success) {
        alert('Datos personales actualizados exitosamente')
        setUsuarioActual({
          ...usuarioActual,
          email: datosPersonales.email,
          nombre_completo: datosPersonales.nombre_completo
        })
      } else {
        alert(data.error || 'Error al actualizar datos')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al actualizar datos')
    }
  }

  const subirFotoPerfil = async () => {
    if (!fotoPerfil) {
      alert('Selecciona una foto primero')
      return
    }

    // Aquí implementarías la lógica de subida
    alert('Función de subida de foto en desarrollo')
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Shield className="h-8 w-8" />
          Seguridad y Perfil
        </h1>
        <p className="text-gray-500 mt-1">
          Configura tu seguridad y actualiza tu información personal
        </p>
      </div>

      {/* Foto de Perfil */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Foto de Perfil
        </h2>
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center">
            {usuarioActual.foto_perfil ? (
              <img 
                src={usuarioActual.foto_perfil} 
                alt="Perfil" 
                className="w-24 h-24 rounded-full object-cover"
              />
            ) : (
              <User className="h-12 w-12 text-gray-400" />
            )}
          </div>
          <div className="flex-1">
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setFotoPerfil(e.target.files?.[0] || null)}
              className="mb-2"
            />
            <Button onClick={subirFotoPerfil} size="sm">
              Subir Foto
            </Button>
            <p className="text-xs text-gray-500 mt-2">
              JPG, PNG o GIF. Máximo 2MB.
            </p>
          </div>
        </div>
      </div>

      {/* Datos Personales */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <User className="h-5 w-5" />
          Datos Personales
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Username</label>
            <Input 
              value={usuarioActual.username} 
              disabled 
              className="bg-gray-100"
            />
            <p className="text-xs text-gray-500 mt-1">
              El username no se puede cambiar
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <Input 
              type="email"
              value={datosPersonales.email}
              onChange={(e) => setDatosPersonales({...datosPersonales, email: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Nombre Completo</label>
            <Input 
              value={datosPersonales.nombre_completo}
              onChange={(e) => setDatosPersonales({...datosPersonales, nombre_completo: e.target.value})}
            />
          </div>
          <Button onClick={actualizarDatosPersonales}>
            Guardar Cambios
          </Button>
        </div>
      </div>

      {/* Cambiar Contraseña */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Key className="h-5 w-5" />
          Cambiar Contraseña
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Contraseña Actual</label>
            <Input 
              type="password"
              value={cambioPassword.passwordActual}
              onChange={(e) => setCambioPassword({...cambioPassword, passwordActual: e.target.value})}
              placeholder="Ingresa tu contraseña actual"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Nueva Contraseña</label>
            <Input 
              type="password"
              value={cambioPassword.passwordNueva}
              onChange={(e) => setCambioPassword({...cambioPassword, passwordNueva: e.target.value})}
              placeholder="Ingresa tu nueva contraseña"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Confirmar Nueva Contraseña</label>
            <Input 
              type="password"
              value={cambioPassword.passwordConfirmar}
              onChange={(e) => setCambioPassword({...cambioPassword, passwordConfirmar: e.target.value})}
              placeholder="Confirma tu nueva contraseña"
            />
          </div>
          {cambioPassword.passwordNueva && cambioPassword.passwordNueva === cambioPassword.passwordConfirmar && (
            <div className="flex items-center gap-2 text-green-600 text-sm">
              <CheckCircle2 className="h-4 w-4" />
              Las contraseñas coinciden
            </div>
          )}
          {cambioPassword.passwordNueva && cambioPassword.passwordNueva !== cambioPassword.passwordConfirmar && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4" />
              Las contraseñas no coinciden
            </div>
          )}
          <Button onClick={cambiarPassword}>
            Cambiar Contraseña
          </Button>
        </div>
      </div>

      {/* Verificación en 2 Pasos */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          Verificación en 2 Pasos (Opcional)
        </h2>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-gray-700 mb-2">
              Agrega una capa extra de seguridad a tu cuenta
            </p>
            <p className="text-sm text-gray-500">
              Cuando esté activada, necesitarás un código adicional para iniciar sesión
            </p>
          </div>
          <div className="flex items-center gap-4">
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={verificacion2Pasos}
                onChange={(e) => setVerificacion2Pasos(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
            <span className="text-sm font-medium">
              {verificacion2Pasos ? 'Activada' : 'Desactivada'}
            </span>
          </div>
        </div>
        {verificacion2Pasos && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800 mb-2">
              <strong>Configuración pendiente:</strong>
            </p>
            <p className="text-sm text-blue-700">
              Escanea el código QR con tu aplicación de autenticación (Google Authenticator, Authy, etc.)
            </p>
            <Button variant="outline" className="mt-3" size="sm">
              Generar Código QR
            </Button>
          </div>
        )}
      </div>

      {/* Información de Seguridad */}
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex gap-3">
          <Lock className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-yellow-800">Consejos de Seguridad</h3>
            <ul className="text-sm text-yellow-700 mt-2 space-y-1 list-disc list-inside">
              <li>Usa contraseñas únicas y seguras</li>
              <li>Activa la verificación en 2 pasos para mayor seguridad</li>
              <li>No compartas tu contraseña con nadie</li>
              <li>Cierra sesión en dispositivos compartidos</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
