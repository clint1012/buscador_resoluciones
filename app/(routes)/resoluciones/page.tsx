"use client"

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, FileText, Edit, Trash2, ExternalLink, Loader2, Plus, Hash, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown, ArrowUp, ArrowDown, Bot } from "lucide-react";
import { ModalOcurrencias } from "@/components/ModalOcurrencias";
import { ChatBot } from "../components/ChatBot";

interface Resolucion {
  id: number;
  numero_resolucion: string;
  nombre_archivo: string;
  sumilla: string;
  fecha_resolucion: string;
  tipo: string;
  estado: string;
  url_pdf_externo: string;
  analizado_por_ia: boolean;
  usuario_registro: string;
  fecha_creacion: string;
  ocurrencias_aproximadas?: number;
  relevancia?: number;
}

export default function ResolacionesPage() {
    const [resoluciones, setResoluciones] = useState<Resolucion[]>([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState("");
    const [busquedaTexto, setBusquedaTexto] = useState("");
    const [editando, setEditando] = useState<number | null>(null);
    const [formEdit, setFormEdit] = useState<any>({});
    const [modoBusqueda, setModoBusqueda] = useState<'normal' | 'texto'>('normal');
    const [conteoDetalle, setConteoDetalle] = useState<any>(null);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [paginaActual, setPaginaActual] = useState(1);
    const [itemsPorPagina] = useState(10);
    const [ordenFecha, setOrdenFecha] = useState<'asc' | 'desc' | null>('desc');
    const [chatBotAbierto, setChatBotAbierto] = useState(false);
    const [resolucionSeleccionada, setResolucionSeleccionada] = useState<{id: number, numero: string} | null>(null);
    const [fechaDesde, setFechaDesde] = useState("");
    const [fechaHasta, setFechaHasta] = useState("");
    const [importando, setImportando] = useState(false);
    const [resultadoImportacion, setResultadoImportacion] = useState<any>(null);

    useEffect(() => {
        cargarResoluciones();
    }, []);

    const cargarResoluciones = async (search = "", desde = "", hasta = "") => {
        setLoading(true);
        try {
            let url = `/api/resoluciones?busqueda=${encodeURIComponent(search)}&limite=100`;
            if (desde) url += `&fechaDesde=${desde}`;
            if (hasta) url += `&fechaHasta=${hasta}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.success) {
                setResoluciones(data.data);
            }
        } catch (error) {
            console.error('Error cargando resoluciones:', error);
        } finally {
            setLoading(false);
        }
    };

    const buscarEnTextoCompleto = async () => {
        if (!busquedaTexto.trim()) {
            alert('Ingresa una palabra o frase para buscar');
            return;
        }
        
        setLoading(true);
        try {
            const response = await fetch(`/api/resoluciones/buscar-texto-nuevo?palabra=${encodeURIComponent(busquedaTexto)}`);
            const data = await response.json();
            
            if (data.success) {
                if (data.resultados && data.resultados.length > 0) {
                    setResoluciones(data.resultados);
                    setPaginaActual(1);
                } else {
                    alert(`❌ No se encontraron resultados para: "${busquedaTexto}"\n\n💡 Intenta con:\n- Palabras individuales ("plan", "estrategico")\n- Frases exactas del documento\n- Revisa la ortografía`);
                    // Recargar todas las resoluciones
                    cargarResoluciones();
                }
            } else {
                alert(`Error en la búsqueda: ${data.error || 'Error desconocido'}`);
                cargarResoluciones();
            }
        } catch (error) {
            console.error('Error en búsqueda:', error);
            alert('Error al realizar la búsqueda');
            cargarResoluciones();
        } finally {
            setLoading(false);
        }
    };

    const contarOcurrencias = async (resolucionId: number) => {
        if (!busquedaTexto.trim()) {
            alert('Ingresa una palabra para buscar');
            return;
        }
        
        try {
            const response = await fetch(`/api/resoluciones/buscar-texto-nuevo?palabra=${encodeURIComponent(busquedaTexto)}&resolucionId=${resolucionId}`);
            const data = await response.json();
            
            if (data.success) {
                setConteoDetalle(data);
                setModalAbierto(true);
            } else if (data.error) {
                alert(`⚠️ ${data.error}\n\n${data.mensaje || ''}\n\nDocumento: ${data.resolucion?.numero_resolucion || resolucionId}`);
            }
        } catch (error) {
            console.error('Error contando ocurrencias:', error);
            alert('Error al buscar en el documento');
        }
    };

    const handleBuscar = () => {
        cargarResoluciones(busqueda, fechaDesde, fechaHasta);
        setPaginaActual(1);
    };

    const limpiarFiltros = () => {
        setBusqueda("");
        setFechaDesde("");
        setFechaHasta("");
        cargarResoluciones("", "", "");
        setPaginaActual(1);
    };

    const importarDesdeExterna = async () => {
        if (!confirm('¿Deseas importar todos los documentos disponibles de la base de datos externa? Esto puede tomar varios minutos.')) {
            return;
        }

        setImportando(true);
        setResultadoImportacion(null);

        try {
            const response = await fetch('/api/resoluciones/importar-masivo', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ limite: 100, offset: 0 })
            });

            const data = await response.json();

            if (data.success) {
                setResultadoImportacion(data.resultados);
                alert(`✅ Importación completada:\n\n` +
                    `✔ Exitosos: ${data.resultados.exitosos}\n` +
                    `⚠ Ya existentes: ${data.resultados.yaExistentes}\n` +
                    `❌ Fallidos: ${data.resultados.fallidos}\n\n` +
                    `Total procesados: ${data.resultados.total}`
                );
                // Recargar la lista
                cargarResoluciones();
            } else {
                alert(`❌ Error en la importación: ${data.error}\n${data.detalle || ''}`);
            }
        } catch (error: any) {
            console.error('Error importando:', error);
            alert(`❌ Error al importar documentos: ${error.message}`);
        } finally {
            setImportando(false);
        }
    };

    const toggleOrdenFecha = () => {
        if (ordenFecha === 'desc') {
            setOrdenFecha('asc');
        } else if (ordenFecha === 'asc') {
            setOrdenFecha(null);
        } else {
            setOrdenFecha('desc');
        }
        setPaginaActual(1);
    };

    // Ordenar resoluciones
    const resolucionesOrdenadas = [...resoluciones].sort((a, b) => {
        if (!ordenFecha) return 0;
        
        const fechaA = new Date(a.fecha_resolucion).getTime();
        const fechaB = new Date(b.fecha_resolucion).getTime();
        
        return ordenFecha === 'desc' ? fechaB - fechaA : fechaA - fechaB;
    });

    // Calcular paginación
    const totalPaginas = Math.ceil(resolucionesOrdenadas.length / itemsPorPagina);
    const indiceInicio = (paginaActual - 1) * itemsPorPagina;
    const indiceFin = indiceInicio + itemsPorPagina;
    const resolucionesPaginadas = resolucionesOrdenadas.slice(indiceInicio, indiceFin);

    const irAPagina = (pagina: number) => {
        setPaginaActual(Math.max(1, Math.min(pagina, totalPaginas)));
    };

    const handleEditar = (resolucion: Resolucion) => {
        setEditando(resolucion.id);
        setFormEdit({
            sumilla: resolucion.sumilla,
            fecha_resolucion: resolucion.fecha_resolucion,
            tipo: resolucion.tipo,
            estado: resolucion.estado
        });
    };

    const handleGuardarEdicion = async (id: number) => {
        try {
            const response = await fetch(`/api/resoluciones/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formEdit)
            });

            if (response.ok) {
                setEditando(null);
                cargarResoluciones(busqueda);
            }
        } catch (error) {
            console.error('Error actualizando:', error);
        }
    };

    const handleEliminar = async (id: number) => {
        if (!confirm('¿Estás seguro de eliminar esta resolución?')) return;

        try {
            const response = await fetch(`/api/resoluciones/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                cargarResoluciones(busqueda);
            }
        } catch (error) {
            console.error('Error eliminando:', error);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header moderno */}
            <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-red-900 dark:from-red-950 dark:via-red-900 dark:to-red-950 rounded-2xl p-8 shadow-xl border border-red-700 dark:border-red-800">
                <div className="absolute inset-0 bg-black/5"></div>
                <div className="relative z-10">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-4xl font-bold text-white mb-2">Resoluciones Registradas</h1>
                            <p className="text-red-100 text-sm">
                                Total: <span className="font-semibold">{resoluciones.length}</span> resoluciones en el sistema
                            </p>
                        </div>
                        <Button 
                            size="lg" 
                            className="bg-white text-slate-900 hover:bg-slate-100 shadow-lg hover:shadow-xl transition-all"
                            asChild
                        >
                            <a href="/buscar">
                                <Plus className="mr-2 h-5 w-5" />
                                Nueva Resolución
                            </a>
                        </Button>
                    </div>
                </div>
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
            </div>

            {/* Panel de búsqueda */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border shadow-lg p-6 space-y-4">
                {/* Selector de modo de búsqueda */}
                <div className="flex flex-wrap gap-2">
                    <Button 
                        variant={modoBusqueda === 'normal' ? 'default' : 'outline'}
                        onClick={() => setModoBusqueda('normal')}
                        className={modoBusqueda === 'normal' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                    >
                        <Search className="mr-2 h-4 w-4" />
                        Búsqueda Normal
                    </Button>
                    <Button 
                        variant={modoBusqueda === 'texto' ? 'default' : 'outline'}
                        onClick={() => setModoBusqueda('texto')}
                        className={modoBusqueda === 'texto' ? 'bg-purple-600 hover:bg-purple-700' : ''}
                    >
                        <FileText className="mr-2 h-4 w-4" />
                        Búsqueda en Texto Completo
                    </Button>
                </div>

                {modoBusqueda === 'normal' ? (
                    <div className="space-y-3">
                        <div className="flex gap-2">
                            <Input
                                placeholder="Buscar por número, nombre o sumilla..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleBuscar()}
                                className="h-12 text-base"
                            />
                            <Button onClick={handleBuscar} size="lg" className="px-6">
                                <Search className="h-5 w-5" />
                            </Button>
                        </div>
                        
                        {/* Filtros de fecha */}
                        <div className="flex gap-2 items-center">
                            <div className="flex items-center gap-2">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    Desde:
                                </label>
                                <Input
                                    type="date"
                                    value={fechaDesde}
                                    onChange={(e) => setFechaDesde(e.target.value)}
                                    className="h-10"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                    Hasta:
                                </label>
                                <Input
                                    type="date"
                                    value={fechaHasta}
                                    onChange={(e) => setFechaHasta(e.target.value)}
                                    className="h-10"
                                />
                            </div>
                            <Button 
                                onClick={limpiarFiltros} 
                                variant="outline" 
                                size="sm"
                                className="ml-auto"
                            >
                                Limpiar filtros
                            </Button>
                            <Button 
                                onClick={importarDesdeExterna}
                                disabled={importando}
                                variant="outline"
                                size="sm"
                                className="border-green-600 text-green-700 hover:bg-green-50 dark:border-green-500 dark:text-green-400"
                            >
                                {importando ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Importando...
                                    </>
                                ) : (
                                    <>
                                        <ExternalLink className="mr-2 h-4 w-4" />
                                        Importar BD Externa
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <div className="flex gap-2">
                            <Input
                                placeholder='Buscar palabra en documentos (ej: "aprobar", "autorizar")...'
                                value={busquedaTexto}
                                onChange={(e) => setBusquedaTexto(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && buscarEnTextoCompleto()}
                                className="h-12 text-base"
                            />
                            <Button onClick={buscarEnTextoCompleto} size="lg" className="px-6 bg-purple-600 hover:bg-purple-700">
                                <Search className="h-5 w-5" />
                            </Button>
                        </div>
                        <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 p-3 rounded-lg">
                            <p className="text-xs text-purple-700 dark:text-purple-300 flex items-start gap-2">
                                <FileText className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                <span>La búsqueda encuentra variaciones automáticamente: "aprobar" encontrará "aprobado", "aprobación", "aprobando", etc.</span>
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Resultado de importación detallado */}
            {resultadoImportacion && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border shadow-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">Resultado de la Importación</h3>
                        <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setResultadoImportacion(null)}
                        >
                            Cerrar
                        </Button>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 mb-4">
                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                            <p className="text-sm text-green-700 dark:text-green-300 font-medium">Exitosos</p>
                            <p className="text-3xl font-bold text-green-600 dark:text-green-400">{resultadoImportacion.exitosos}</p>
                        </div>
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                            <p className="text-sm text-yellow-700 dark:text-yellow-300 font-medium">Ya Existentes</p>
                            <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">{resultadoImportacion.yaExistentes}</p>
                        </div>
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                            <p className="text-sm text-red-700 dark:text-red-300 font-medium">Fallidos</p>
                            <p className="text-3xl font-bold text-red-600 dark:text-red-400">{resultadoImportacion.fallidos}</p>
                        </div>
                    </div>

                    {resultadoImportacion.detalles.length > 0 && (
                        <div className="max-h-96 overflow-y-auto">
                            <h4 className="font-medium mb-2">Detalles:</h4>
                            <div className="space-y-1 text-sm">
                                {resultadoImportacion.detalles.map((detalle: any, idx: number) => (
                                    <div 
                                        key={idx}
                                        className={`p-2 rounded ${
                                            detalle.estado === 'exitoso' 
                                                ? 'bg-green-50 dark:bg-green-900/10 text-green-700 dark:text-green-300' 
                                                : detalle.estado === 'ya_existe'
                                                ? 'bg-yellow-50 dark:bg-yellow-900/10 text-yellow-700 dark:text-yellow-300'
                                                : 'bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-300'
                                        }`}
                                    >
                                        <span className="font-medium">{detalle.numero}</span> - {detalle.mensaje}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Tabla de resoluciones */}
            {loading ? (
                <div className="flex flex-col justify-center items-center py-16 bg-white dark:bg-slate-800 rounded-xl border shadow-lg">
                    <Loader2 className="h-12 w-12 animate-spin text-blue-600 mb-4" />
                    <p className="text-slate-600 dark:text-slate-400">Cargando resoluciones...</p>
                </div>
            ) : resoluciones.length === 0 ? (
                <div className="text-center py-16 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700">
                    <div className="inline-block p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
                        <FileText className="h-12 w-12 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">No hay resoluciones registradas</h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-6">Comienza registrando tu primera resolución</p>
                    <Button size="lg" className="bg-blue-600 hover:bg-blue-700" asChild>
                        <a href="/buscar">
                            <Plus className="mr-2 h-5 w-5" />
                            Registrar primera resolución
                        </a>
                    </Button>
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg overflow-hidden border">
                    <div className="overflow-x-auto">
                        <table className="w-full divide-y divide-gray-200 dark:divide-slate-700">
                            <thead className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                        Número
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider min-w-[300px]">
                                        Sumilla
                                    </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                    <button 
                                        onClick={toggleOrdenFecha}
                                        className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-bold"
                                    >
                                        Fecha
                                        {ordenFecha === 'desc' && <ArrowDown className="h-4 w-4" />}
                                        {ordenFecha === 'asc' && <ArrowUp className="h-4 w-4" />}
                                        {ordenFecha === null && <ArrowUpDown className="h-4 w-4" />}
                                    </button>
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                    Estado
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                    Acciones
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
                            {resolucionesPaginadas.map((res) => (
                                editando === res.id ? (
                                    // Modo edición
                                    <tr key={res.id} className="bg-blue-50 dark:bg-blue-900/20">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">
                                            {res.numero_resolucion}
                                        </td>
                                        <td className="px-6 py-4">
                                            <Input
                                                value={formEdit.sumilla}
                                                onChange={(e) => setFormEdit({...formEdit, sumilla: e.target.value})}
                                                className="text-sm"
                                            />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <Input
                                                type="date"
                                                value={formEdit.fecha_resolucion}
                                                onChange={(e) => setFormEdit({...formEdit, fecha_resolucion: e.target.value})}
                                                className="text-sm"
                                            />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={formEdit.tipo}
                                                onChange={(e) => setFormEdit({...formEdit, tipo: e.target.value})}
                                                className="border rounded px-2 py-1 text-sm w-full dark:bg-slate-700 dark:text-white"
                                            >
                                                <option value="Administrativa">Administrativa</option>
                                                <option value="Judicial">Judicial</option>
                                                <option value="Ejecutiva">Ejecutiva</option>
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={formEdit.estado}
                                                onChange={(e) => setFormEdit({...formEdit, estado: e.target.value})}
                                                className="border rounded px-2 py-1 text-sm w-full dark:bg-slate-700 dark:text-white"
                                            >
                                                <option value="activa">Activa</option>
                                                <option value="archivada">Archivada</option>
                                                <option value="anulada">Anulada</option>
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <div className="flex gap-2">
                                                <Button size="sm" onClick={() => handleGuardarEdicion(res.id)}>
                                                    Guardar
                                                </Button>
                                                <Button size="sm" variant="outline" onClick={() => setEditando(null)}>
                                                    Cancelar
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    // Modo vista
                                    <tr key={res.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="text-sm font-semibold text-gray-900 dark:text-white">
                                                {res.numero_resolucion}
                                            </div>
                                            {res.analizado_por_ia && (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 mt-1">
                                                    <Bot className="h-3 w-3 mr-1" />
                                                    IA
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2" title={res.sumilla}>
                                                {res.sumilla}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                {new Date(res.fecha_resolucion).toLocaleDateString('es-ES')}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                res.estado === 'Vigente' ? 'bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300' :
                                                res.estado === 'archivada' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300' :
                                                'bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300'
                                            }`}>
                                                {res.estado}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-right">
                                            <div className="flex gap-1 justify-end">
                                                {res.url_pdf_externo && (
                                                    <Button 
                                                        size="sm" 
                                                        variant="outline"
                                                        onClick={() => window.open(res.url_pdf_externo, '_blank')}
                                                        title="Ver PDF"
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <ExternalLink className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                <Button 
                                                    size="sm" 
                                                    variant="outline"
                                                    onClick={() => {
                                                        setResolucionSeleccionada({
                                                            id: res.id,
                                                            numero: res.numero_resolucion
                                                        });
                                                        setChatBotAbierto(true);
                                                    }}
                                                    title="Consultar con IA"
                                                    className="h-8 w-8 p-0 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                                >
                                                    <Bot className="h-4 w-4" />
                                                </Button>
                                                <Button 
                                                    size="sm" 
                                                    variant="outline"
                                                    onClick={() => handleEliminar(res.id)}
                                                    title="Eliminar"
                                                    className="h-8 w-8 p-0 hover:bg-red-50 dark:hover:bg-red-900/20"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            ))}
                        </tbody>
                    </table>
                    </div>

                    {/* Controles de paginación modernos */}
                    {totalPaginas > 1 && (
                        <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 border-t border-gray-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                Mostrando <span className="font-bold text-slate-900 dark:text-white">{indiceInicio + 1}</span> - <span className="font-bold text-slate-900 dark:text-white">{Math.min(indiceFin, resolucionesOrdenadas.length)}</span> de <span className="font-bold text-slate-900 dark:text-white">{resolucionesOrdenadas.length}</span> resoluciones
                            </div>
                            
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => irAPagina(1)}
                                    disabled={paginaActual === 1}
                                    className="hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                >
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => irAPagina(paginaActual - 1)}
                                    disabled={paginaActual === 1}
                                    className="hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, totalPaginas) }, (_, i) => {
                                        let pageNum;
                                        if (totalPaginas <= 5) {
                                            pageNum = i + 1;
                                        } else if (paginaActual <= 3) {
                                            pageNum = i + 1;
                                        } else if (paginaActual >= totalPaginas - 2) {
                                            pageNum = totalPaginas - 4 + i;
                                        } else {
                                            pageNum = paginaActual - 2 + i;
                                        }
                                        
                                        return (
                                            <Button
                                                key={pageNum}
                                                size="sm"
                                                variant={paginaActual === pageNum ? "default" : "outline"}
                                                onClick={() => irAPagina(pageNum)}
                                                className={`min-w-[40px] ${paginaActual === pageNum ? 'bg-blue-600 hover:bg-blue-700' : 'hover:bg-blue-50 dark:hover:bg-blue-900/20'}`}
                                            >
                                                {pageNum}
                                            </Button>
                                        );
                                    })}
                                </div>
                                
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => irAPagina(paginaActual + 1)}
                                    disabled={paginaActual === totalPaginas}
                                    className="hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => irAPagina(totalPaginas)}
                                    disabled={paginaActual === totalPaginas}
                                    className="hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                >
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <ModalOcurrencias 
                isOpen={modalAbierto}
                onClose={() => setModalAbierto(false)}
                data={conteoDetalle}
            />

            <ChatBot
                isOpen={chatBotAbierto}
                onClose={() => {
                    setChatBotAbierto(false);
                    setResolucionSeleccionada(null);
                }}
                resolucionId={resolucionSeleccionada?.id}
                resolucionNumero={resolucionSeleccionada?.numero}
            />
        </div>
    );
}
