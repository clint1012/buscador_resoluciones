"use client";

import { useState } from "react";

export default function TestChatbotPage() {
  const [pregunta, setPregunta] = useState("");
  const [respuesta, setRespuesta] = useState("");
  const [cargando, setCargando] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<any>(null);

  const handleConsultar = async () => {
    if (!pregunta.trim()) return;

    setCargando(true);
    setRespuesta("");

    try {
      const response = await fetch("/api/chatbot/consultar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pregunta }),
      });

      const data = await response.json();

      if (data.success) {
        setRespuesta(data.respuesta);
      } else {
        setRespuesta(`Error: ${data.error}`);
      }
    } catch (error: any) {
      setRespuesta(`Error al consultar: ${error.message}`);
    } finally {
      setCargando(false);
    }
  };

  const handleProcesarDocumento = async () => {
    if (!archivo) return;

    setProcesando(true);
    setResultado(null);

    try {
      const formData = new FormData();
      formData.append("file", archivo);
      formData.append("usuarioId", "1");

      const response = await fetch("/api/documentos/procesar", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      setResultado(data);
    } catch (error: any) {
      setResultado({ success: false, error: error.message });
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">
          🤖 Sistema de Chatbot - Pruebas
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sección: Procesar Documento */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center">
              📄 1. Procesar Documento con IA
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seleccionar PDF
                </label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setArchivo(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <button
                onClick={handleProcesarDocumento}
                disabled={!archivo || procesando}
                className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {procesando ? "Procesando con IA..." : "Procesar Documento"}
              </button>

              {resultado && (
                <div
                  className={`mt-4 p-4 rounded-lg ${
                    resultado.success
                      ? "bg-green-50 border border-green-200"
                      : "bg-red-50 border border-red-200"
                  }`}
                >
                  {resultado.success ? (
                    <div className="text-sm">
                      <p className="font-bold text-green-800 mb-2">
                        ✅ Documento procesado exitosamente
                      </p>
                      <div className="space-y-1 text-gray-700">
                        <p>
                          <strong>ID:</strong> {resultado.idDocumento}
                        </p>
                        <p>
                          <strong>Número:</strong> {resultado.numeroDocumento}
                        </p>
                        <p>
                          <strong>Tiempo:</strong> {resultado.tiempoProcesamiento}ms
                        </p>
                        <p className="font-semibold mt-2">Estadísticas:</p>
                        <ul className="list-disc list-inside ml-4">
                          <li>Personas: {resultado.estadisticas.personas}</li>
                          <li>Acciones: {resultado.estadisticas.acciones}</li>
                          <li>Facultades: {resultado.estadisticas.facultades}</li>
                          <li>Base Legal: {resultado.estadisticas.baseLegal}</li>
                          <li>
                            Palabras Clave: {resultado.estadisticas.palabrasClave}
                          </li>
                          <li>Eventos: {resultado.estadisticas.eventos}</li>
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm">
                      <p className="font-bold text-red-800 mb-2">
                        ❌ Error al procesar
                      </p>
                      <p className="text-gray-700">{resultado.error}</p>
                      {resultado.detalles && (
                        <p className="text-xs text-gray-600 mt-2">
                          {resultado.detalles}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-700">
                  <strong>ℹ️ Nota:</strong> Al procesar, la IA extraerá:
                </p>
                <ul className="text-xs text-gray-600 mt-2 space-y-1 list-disc list-inside">
                  <li>Información del documento (número, fecha, tipo)</li>
                  <li>Personas involucradas y sus roles</li>
                  <li>Acciones tomadas</li>
                  <li>Facultades delegadas</li>
                  <li>Base legal citada</li>
                  <li>Palabras clave y eventos</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Sección: Chatbot */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center">
              💬 2. Consultar Chatbot
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Haz una pregunta
                </label>
                <textarea
                  value={pregunta}
                  onChange={(e) => setPregunta(e.target.value)}
                  placeholder="Ejemplo: ¿Cuántos documentos hay en total?"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={4}
                />
              </div>

              <button
                onClick={handleConsultar}
                disabled={!pregunta.trim() || cargando}
                className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {cargando ? "Consultando..." : "Preguntar"}
              </button>

              {respuesta && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="font-bold text-gray-800 mb-2">Respuesta:</p>
                  <div
                    className="text-sm text-gray-700 whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{
                      __html: respuesta.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>"),
                    }}
                  />
                </div>
              )}

              <div className="mt-4 p-4 bg-indigo-50 rounded-lg">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  💡 Preguntas de ejemplo:
                </p>
                <div className="space-y-1">
                  {[
                    "¿Cuántos documentos hay en total?",
                    "Buscar documentos sobre presupuesto",
                    "¿Qué documentos son los más recientes?",
                    "Mostrar estadísticas del sistema",
                  ].map((ejemplo, i) => (
                    <button
                      key={i}
                      onClick={() => setPregunta(ejemplo)}
                      className="block w-full text-left text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-100 px-2 py-1 rounded"
                    >
                      → {ejemplo}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Información adicional */}
        <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">
            📚 Flujo de Trabajo
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl mb-2">1️⃣</div>
              <h4 className="font-bold text-gray-800 mb-1">Procesar PDF</h4>
              <p className="text-sm text-gray-600">
                La IA analiza el documento y extrae toda la información estructurada
              </p>
            </div>
            <div className="p-4 bg-indigo-50 rounded-lg">
              <div className="text-2xl mb-2">2️⃣</div>
              <h4 className="font-bold text-gray-800 mb-1">Llenar BD</h4>
              <p className="text-sm text-gray-600">
                Los datos se guardan en 9 tablas relacionadas automáticamente
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl mb-2">3️⃣</div>
              <h4 className="font-bold text-gray-800 mb-1">Consultar</h4>
              <p className="text-sm text-gray-600">
                El chatbot responde instantáneamente sin necesitar IA
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
