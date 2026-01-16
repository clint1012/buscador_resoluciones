"use client"

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, FileText, Loader2, CheckCircle, XCircle, Sparkles, Link2, AlertCircle, Upload, Brain } from "lucide-react";

export default function BuscarResolucionesPage() {
    const [nombreResolucion, setNombreResolucion] = useState("");
    const [urlDirecta, setUrlDirecta] = useState("");
    const [loading, setLoading] = useState(false);
    const [resultado, setResultado] = useState<any>(null);
    const [error, setError] = useState("");
    const [metodo, setMetodo] = useState<"pdf" | "buscar">("pdf"); // pdf = subir archivo con IA, buscar = BD externa
    const [archivo, setArchivo] = useState<File | null>(null);

    // NUEVO: Procesar PDF con IA (llena todas las tablas del chatbot)
    const handleProcesarConIA = async () => {
        if (!archivo) {
            setError("Por favor selecciona un archivo PDF");
            return;
        }

        setLoading(true);
        setError("");
        setResultado(null);

        try {
            const formData = new FormData();
            formData.append("file", archivo);
            formData.append("usuarioId", "1");

            const response = await fetch('/api/documentos/procesar', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || 'Error al procesar el documento');
                setLoading(false);
                return;
            }

            setResultado({
                ...data,
                metodo: "ia",
                mensaje: "Documento analizado con IA y guardado en todas las tablas del chatbot"
            });
        } catch (error: any) {
            console.error('Error:', error);
            setError("Error de conexión. Por favor intente nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    // ANTIGUO: Buscar en BD externa (método rápido sin IA completa)
    const handleBuscarYProcesar = async () => {
        if (!nombreResolucion.trim()) {
            setError("Por favor ingresa el nombre de la resolución");
            return;
        }

        setLoading(true);
        setError("");
        setResultado(null);

        try {
            const response = await fetch('/api/resoluciones/procesar', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    nombreResolucion: nombreResolucion.trim(),
                    urlPDFDirecta: urlDirecta.trim() || null
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || 'Error al procesar la resolución');
                setLoading(false);
                return;
            }

            setResultado({
                ...data.data,
                metodo: "busqueda",
                mensaje: "Documento encontrado en BD externa (análisis básico)"
            });
        } catch (error: any) {
            console.error('Error:', error);
            setError("Error de conexión. Por favor intente nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header moderno */}
            <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-red-900 dark:from-red-950 dark:via-red-900 dark:to-red-950 rounded-2xl p-8 shadow-xl border border-red-700 dark:border-red-800">
                <div className="absolute inset-0 bg-black/5"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-3 bg-white/10 rounded-lg">
                            <Brain className="h-8 w-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold text-white">Registrar Resolución con IA</h1>
                            <p className="text-red-100 text-sm mt-1">
                                Análisis completo con inteligencia artificial para el chatbot
                            </p>
                        </div>
                    </div>
                </div>
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
            </div>

            {/* Selector de método */}
            <div className="flex gap-4 bg-white dark:bg-slate-800 p-2 rounded-xl border shadow-sm">
                <button
                    onClick={() => setMetodo("pdf")}
                    className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                        metodo === "pdf"
                            ? "bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg"
                            : "bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600"
                    }`}
                >
                    <Brain className="h-5 w-5" />
                    Subir PDF con IA (Recomendado)
                </button>
                <button
                    onClick={() => setMetodo("buscar")}
                    className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                        metodo === "buscar"
                            ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg"
                            : "bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600"
                    }`}
                >
                    <Search className="h-5 w-5" />
                    Buscar en BD Externa
                </button>
            </div>

            {/* Contenedor principal */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Formulario */}
                <div className="lg:col-span-2 space-y-6">
                    {metodo === "pdf" ? (
                        // MÉTODO 1: Subir PDF con análisis completo de IA
                        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border shadow-lg space-y-6">
                            <div className="flex items-start gap-3 p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
                                <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-purple-900 dark:text-purple-100">
                                        🚀 Análisis completo con IA
                                    </p>
                                    <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                                        La IA extraerá automáticamente: personas, acciones, facultades, base legal, palabras clave y eventos.
                                        Esto permite al chatbot responder preguntas sin necesitar IA en cada consulta.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                        <Upload className="h-4 w-4" />
                                        Seleccionar archivo PDF *
                                    </label>
                                    <input
                                        type="file"
                                        accept=".pdf"
                                        onChange={(e) => setArchivo(e.target.files?.[0] || null)}
                                        disabled={loading}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 file:cursor-pointer disabled:opacity-50"
                                    />
                                    {archivo && (
                                        <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                                            <CheckCircle className="h-3 w-3" />
                                            Archivo seleccionado: {archivo.name} ({(archivo.size / 1024 / 1024).toFixed(2)} MB)
                                        </p>
                                    )}
                                </div>

                                <Button 
                                    onClick={handleProcesarConIA} 
                                    disabled={loading || !archivo}
                                    className="w-full h-14 text-base font-semibold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all"
                                    size="lg"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Analizando con IA...
                                        </>
                                    ) : (
                                        <>
                                            <Brain className="mr-2 h-5 w-5" />
                                            Procesar con Inteligencia Artificial
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        // MÉTODO 2: Buscar en BD externa (antiguo)
                        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border shadow-lg space-y-6">
                            <div className="flex items-start gap-3 p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
                                <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5" />
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-purple-900 dark:text-purple-100">
                                        🔍 Buscar en BD Externa + 🤖 Análisis con IA
                                    </p>
                                    <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                                        Busca el documento en la BD externa, descarga el PDF y luego la IA lo analiza completamente para llenar todas las tablas del chatbot.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label htmlFor="nombre" className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                        <FileText className="h-4 w-4" />
                                        Nombre de la Resolución *
                                    </label>
                                    <Input
                                        id="nombre"
                                        type="text"
                                        placeholder="Ej: RA-157-2025-P-TC o 157-2025-P/TC"
                                        value={nombreResolucion}
                                        onChange={(e) => setNombreResolucion(e.target.value)}
                                        disabled={loading}
                                        className="h-12 text-base"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="url" className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                        <Link2 className="h-4 w-4" />
                                        URL Directa del PDF (Opcional)
                                    </label>
                                    <Input
                                        id="url"
                                        type="text"
                                        placeholder="https://tc.gob.pe/jurisprudencia/documento.pdf"
                                        value={urlDirecta}
                                        onChange={(e) => setUrlDirecta(e.target.value)}
                                        disabled={loading}
                                        className="h-12 text-base"
                                    />
                                </div>

                                <Button 
                                    onClick={handleBuscarYProcesar} 
                                    disabled={loading || !nombreResolucion.trim()}
                                    className="w-full h-14 text-base font-semibold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all"
                                    size="lg"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Buscando y analizando con IA...
                                        </>
                                    ) : (
                                        <>
                                            <Brain className="mr-2 h-5 w-5" />
                                            Buscar y Analizar con IA
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    )}

                {/* Mensajes de error */}
                {error && (
                    <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 p-4 rounded-xl flex items-start gap-3 shadow-md">
                        <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-lg">
                            <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                        </div>
                        <div className="flex-1">
                            <p className="font-semibold text-red-800 dark:text-red-200">Error al procesar</p>
                            <p className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</p>
                        </div>
                    </div>
                )}

                {/* Resultados exitosos */}
                {resultado && (
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-200 dark:border-green-800 p-6 rounded-xl shadow-lg space-y-4">
                        <div className="flex items-start gap-3">
                            <div className="p-2 bg-green-100 dark:bg-green-900/40 rounded-lg">
                                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                            </div>
                            <div className="flex-1">
                                <p className="font-bold text-green-800 dark:text-green-200 text-lg">
                                    ¡Documento registrado exitosamente!
                                </p>
                                <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                                    {resultado.mensaje || (resultado.metodo === "ia" 
                                        ? "Análisis completo con IA - Todas las tablas del chatbot fueron llenadas"
                                        : "Los datos se han obtenido desde la base de datos externa")}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4 mt-6">
                            {resultado.metodo === "ia" ? (
                                // Resultados del procesamiento con IA
                                <>
                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                                            ID del Documento
                                        </p>
                                        <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                                            #{resultado.idDocumento}
                                        </p>
                                    </div>

                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                                            Número de Documento
                                        </p>
                                        <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                                            {resultado.numeroDocumento}
                                        </p>
                                    </div>

                                    <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 p-4 rounded-lg">
                                        <p className="text-xs font-semibold text-purple-800 dark:text-purple-200 uppercase mb-2 flex items-center gap-1">
                                            <Brain className="h-3 w-3" />
                                            Datos extraídos por la IA
                                        </p>
                                        <div className="grid grid-cols-3 gap-4 text-sm">
                                            <div>
                                                <p className="text-slate-600 dark:text-slate-400">Personas</p>
                                                <p className="font-bold text-purple-700 dark:text-purple-300">
                                                    {resultado.estadisticas?.personas || 0}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-600 dark:text-slate-400">Acciones</p>
                                                <p className="font-bold text-purple-700 dark:text-purple-300">
                                                    {resultado.estadisticas?.acciones || 0}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-600 dark:text-slate-400">Facultades</p>
                                                <p className="font-bold text-purple-700 dark:text-purple-300">
                                                    {resultado.estadisticas?.facultades || 0}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-600 dark:text-slate-400">Base Legal</p>
                                                <p className="font-bold text-purple-700 dark:text-purple-300">
                                                    {resultado.estadisticas?.baseLegal || 0}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-600 dark:text-slate-400">Palabras Clave</p>
                                                <p className="font-bold text-purple-700 dark:text-purple-300">
                                                    {resultado.estadisticas?.palabrasClave || 0}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-600 dark:text-slate-400">Eventos</p>
                                                <p className="font-bold text-purple-700 dark:text-purple-300">
                                                    {resultado.estadisticas?.eventos || 0}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                                            Tiempo de Procesamiento
                                        </p>
                                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                            {resultado.tiempoProcesamiento}ms ({(resultado.tiempoProcesamiento / 1000).toFixed(1)}s)
                                        </p>
                                    </div>
                                </>
                            ) : (
                                // Resultados de búsqueda en BD externa
                                <>
                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                                            Número de Resolución
                                        </p>
                                        <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                                            {resultado.numero_resolucion}
                                        </p>
                                    </div>

                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2 flex items-center gap-1">
                                            <Sparkles className="h-3 w-3" />
                                            Sumilla
                                        </p>
                                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                            {resultado.sumilla}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                                                Fecha
                                            </p>
                                            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                                {resultado.fecha}
                                            </p>
                                        </div>

                                        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                                                Tipo
                                            </p>
                                            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                                {resultado.tipo || 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                                <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase mb-2">
                                    URL del Documento
                                </p>
                                <a 
                                    href={resultado.url_pdf} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline break-all flex items-center gap-2"
                                >
                                    <Link2 className="h-4 w-4 flex-shrink-0" />
                                    {resultado.url_pdf}
                                </a>
                            </div>

                            {resultado.texto_extraido_preview && (
                                <details className="bg-white dark:bg-slate-800 p-4 rounded-lg border shadow-sm">
                                    <summary className="cursor-pointer font-semibold text-slate-700 dark:text-slate-300 text-sm hover:text-blue-600 transition-colors">
                                        📄 Ver vista previa del texto extraído
                                    </summary>
                                    <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900 rounded text-xs font-mono text-slate-600 dark:text-slate-400 max-h-64 overflow-auto">
                                        {resultado.texto_extraido_preview}
                                    </div>
                                </details>
                            )}
                        </div>

                        <div className="pt-4 border-t">
                            <Button variant="default" size="lg" className="w-full" asChild>
                                <a href="/resoluciones">
                                    <FileText className="mr-2 h-5 w-5" />
                                    Ver todas las resoluciones
                                </a>
                            </Button>
                        </div>
                    </div>
                )}

                </div>

                {/* Panel de información */}
                <div className="lg:col-span-1">
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-xl border-2 border-blue-200 dark:border-blue-800 shadow-lg sticky top-6">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
                                <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <h3 className="font-bold text-blue-900 dark:text-blue-100">Proceso Automático</h3>
                        </div>
                        <ol className="space-y-3 text-sm text-blue-800 dark:text-blue-200">
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-blue-600 dark:bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">1</span>
                                <span>Busca el PDF en la base de datos externa del TC</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-blue-600 dark:bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">2</span>
                                <span>Descarga y extrae el contenido completo</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-blue-600 dark:bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</span>
                                <span>Obtiene sumilla y datos desde BD externa</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-blue-600 dark:bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">4</span>
                                <span>Segmenta el contenido en secciones</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-blue-600 dark:bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">5</span>
                                <span>Registra en tu base de datos para búsqueda</span>
                            </li>
                        </ol>
                        <div className="mt-6 p-3 bg-white/60 dark:bg-slate-900/40 rounded-lg">
                            <p className="text-xs text-blue-700 dark:text-blue-300 font-medium">
                                💡 Tip: El registro toma unos segundos. Los datos provienen de la base de datos oficial del TC.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
