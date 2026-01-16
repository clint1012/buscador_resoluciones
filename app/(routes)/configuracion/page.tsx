"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  UserPlus, 
  Edit, 
  Trash2, 
  Key, 
  Shield,
  Search,
  CheckCircle,
  XCircle 
} from 'lucide-react'

interface Usuario {
  id: number
  username: string
  email: string
  nombre_completo: string
  rol: string
  activo: boolean
  fecha_creacion: string
}

export default function ConfiguracionPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showNuevoUsuario, setShowNuevoUsuario] = useState(false)
  const [editandoUsuario, setEditandoUsuario] = useState<Usuario | null>(null)
  
  // Formulario nuevo usuario
  const [nuevoUsuario, setNuevoUsuario] = useState({
    username: '',
    password: '',
    email: '',
    nombre_completo: '',
    rol: 'usuario'
  })

  // Formulario editar usuario
  const [datosEdicion, setDatosEdicion] = useState({
    email: '',
    nombre_completo: '',
    rol: '',
    activo: true,
    password: '' // Solo si se quiere cambiar
  })

  useEffect(() => {
    cargarUsuarios()
  }, [])

  const cargarUsuarios = async () => {
    try {
      const response = await fetch('/api/usuarios')
      const data = await response.json()
      if (data.success) {
        setUsuarios(data.usuarios)
      }
    } catch (error) {
      console.error('Error al cargar usuarios:', error)
    } finally {
      setLoading(false)
    }
  }

  const crearUsuario = async () => {
    try {
      const response = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoUsuario)
      })

      const data = await response.json()

      if (data.success) {
        alert('Usuario creado exitosamente')
        setShowNuevoUsuario(false)
        setNuevoUsuario({
          username: '',
          password: '',
          email: '',
          nombre_completo: '',
          rol: 'usuario'
        })
        cargarUsuarios()
      } else {
        alert(data.error || 'Error al crear usuario')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al crear usuario')
    }
  }

  const actualizarUsuario = async (id: number) => {
    try {
      const response = await fetch(`/api/usuarios/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosEdicion)
      })

      const data = await response.json()

      if (data.success) {
        alert('Usuario actualizado exitosamente')
        setEditandoUsuario(null)
        cargarUsuarios()
      } else {
        alert(data.error || 'Error al actualizar usuario')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al actualizar usuario')
    }
  }

  const eliminarUsuario = async (id: number, username: string) => {
    if (!confirm(`¿Estás seguro de eliminar al usuario "${username}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/usuarios/${id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        alert('Usuario eliminado exitosamente')
        cargarUsuarios()
      } else {
        alert(data.error || 'Error al eliminar usuario')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al eliminar usuario')
    }
  }

  const usuariosFiltrados = usuarios.filter(u => 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.nombre_completo.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getRolBadge = (rol: string) => {
    const colors = {
      admin: 'bg-red-100 text-red-800',
      usuario: 'bg-blue-100 text-blue-800',
      consultor: 'bg-green-100 text-green-800'
    }
    return colors[rol as keyof typeof colors] || 'bg-gray-100 text-gray-800'
  }

  if (loading) {
    return <div className="p-6">Cargando usuarios...</div>
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Gestión de Usuarios
          </h1>
          <p className="text-gray-500 mt-1">
            Administra usuarios, roles y permisos del sistema
          </p>
        </div>
        <Button 
          onClick={() => setShowNuevoUsuario(!showNuevoUsuario)}
          className="flex items-center gap-2"
        >
          <UserPlus className="h-4 w-4" />
          Nuevo Usuario
        </Button>
      </div>

      {/* Formulario Nuevo Usuario */}
      {showNuevoUsuario && (
        <div className="bg-white p-6 rounded-lg shadow mb-6 border border-gray-200">
          <h3 className="text-xl font-semibold mb-4">Crear Nuevo Usuario</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              placeholder="Username"
              value={nuevoUsuario.username}
              onChange={(e) => setNuevoUsuario({...nuevoUsuario, username: e.target.value})}
            />
            <Input
              type="password"
              placeholder="Contraseña"
              value={nuevoUsuario.password}
              onChange={(e) => setNuevoUsuario({...nuevoUsuario, password: e.target.value})}
            />
            <Input
              type="email"
              placeholder="Email"
              value={nuevoUsuario.email}
              onChange={(e) => setNuevoUsuario({...nuevoUsuario, email: e.target.value})}
            />
            <Input
              placeholder="Nombre Completo"
              value={nuevoUsuario.nombre_completo}
              onChange={(e) => setNuevoUsuario({...nuevoUsuario, nombre_completo: e.target.value})}
            />
            <select
              className="border rounded-md px-3 py-2"
              value={nuevoUsuario.rol}
              onChange={(e) => setNuevoUsuario({...nuevoUsuario, rol: e.target.value})}
            >
              <option value="usuario">Usuario</option>
              <option value="admin">Administrador</option>
              <option value="consultor">Consultor</option>
            </select>
          </div>
          <div className="flex gap-2 mt-4">
            <Button onClick={crearUsuario}>Crear Usuario</Button>
            <Button variant="outline" onClick={() => setShowNuevoUsuario(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Buscador */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Buscar usuarios por nombre, email o username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Lista de Usuarios */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Usuario
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rol
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {usuariosFiltrados.map((usuario) => (
              <tr key={usuario.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <div className="text-sm font-medium text-gray-900">
                      {usuario.username}
                    </div>
                    <div className="text-sm text-gray-500">
                      {usuario.nombre_completo}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{usuario.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRolBadge(usuario.rol)}`}>
                    {usuario.rol}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {usuario.activo ? (
                    <span className="flex items-center text-green-600">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Activo
                    </span>
                  ) : (
                    <span className="flex items-center text-red-600">
                      <XCircle className="h-4 w-4 mr-1" />
                      Inactivo
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditandoUsuario(usuario)
                        setDatosEdicion({
                          email: usuario.email,
                          nombre_completo: usuario.nombre_completo,
                          rol: usuario.rol,
                          activo: usuario.activo,
                          password: ''
                        })
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => eliminarUsuario(usuario.id, usuario.username)}
                      disabled={usuario.id === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Editar Usuario */}
      {editandoUsuario && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold mb-4">
              Editar Usuario: {editandoUsuario.username}
            </h3>
            <div className="space-y-4">
              <Input
                type="email"
                placeholder="Email"
                value={datosEdicion.email}
                onChange={(e) => setDatosEdicion({...datosEdicion, email: e.target.value})}
              />
              <Input
                placeholder="Nombre Completo"
                value={datosEdicion.nombre_completo}
                onChange={(e) => setDatosEdicion({...datosEdicion, nombre_completo: e.target.value})}
              />
              <select
                className="border rounded-md px-3 py-2 w-full"
                value={datosEdicion.rol}
                onChange={(e) => setDatosEdicion({...datosEdicion, rol: e.target.value})}
              >
                <option value="usuario">Usuario</option>
                <option value="admin">Administrador</option>
                <option value="consultor">Consultor</option>
              </select>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={datosEdicion.activo}
                  onChange={(e) => setDatosEdicion({...datosEdicion, activo: e.target.checked})}
                />
                <label>Usuario activo</label>
              </div>
              <Input
                type="password"
                placeholder="Nueva contraseña (opcional)"
                value={datosEdicion.password}
                onChange={(e) => setDatosEdicion({...datosEdicion, password: e.target.value})}
              />
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={() => actualizarUsuario(editandoUsuario.id)}>
                Guardar Cambios
              </Button>
              <Button variant="outline" onClick={() => setEditandoUsuario(null)}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">{usuarios.length}</div>
          <div className="text-sm text-blue-800">Total Usuarios</div>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-green-600">
            {usuarios.filter(u => u.activo).length}
          </div>
          <div className="text-sm text-green-800">Usuarios Activos</div>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-red-600">
            {usuarios.filter(u => u.rol === 'admin').length}
          </div>
          <div className="text-sm text-red-800">Administradores</div>
        </div>
      </div>
    </div>
  )
}
