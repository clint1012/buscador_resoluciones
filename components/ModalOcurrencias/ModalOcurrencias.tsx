import { X, FileText, Hash } from "lucide-react";

interface Ocurrencia {
  texto: string;
  palabra: string;
  posicion: number;
  seccion?: string;
  numero_seccion?: number | null;
  orden?: number;
}

interface ModalOcurrenciasProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    resolucion: {
      numero_resolucion: string;
      nombre_archivo: string;
    };
    busqueda: {
      palabra_buscada: string;
      ocurrencias_exactas: number;
      ocurrencias_totales: number;
      variaciones_encontradas: string[];
      contextos?: Ocurrencia[];
    };
    estadisticas?: {
      total_secciones?: number;
    };
  } | null;
}

export function ModalOcurrencias({ isOpen, onClose, data }: ModalOcurrenciasProps) {
  if (!isOpen || !data) return null;

  const resaltarTexto = (texto: string, palabraBuscada: string) => {
    const palabras = texto.split(/(\s+)/);
    return palabras.map((palabra, idx) => {
      const palabraLimpia = palabra.toLowerCase().replace(/[.,;:!?()]/g, '');
      const palabraBuscadaLimpia = palabraBuscada.toLowerCase();
      
      if (palabraLimpia === palabraBuscadaLimpia || 
          palabraLimpia.startsWith(palabraBuscadaLimpia)) {
        return (
          <mark 
            key={idx} 
            className="bg-yellow-300 dark:bg-yellow-600 font-semibold px-1 rounded"
          >
            {palabra}
          </mark>
        );
      }
      return <span key={idx}>{palabra}</span>;
    });
  };

  const obtenerNombreSeccion = (seccion: string) => {
    const nombres: Record<string, string> = {
      'encabezado': 'Encabezado',
      'antecedentes': 'Antecedentes',
      'considerando': 'Considerando',
      'resolutivo': 'Resolutivo',
      'firma': 'Firma',
      'otro': 'Otro'
    };
    return nombres[seccion] || seccion;
  };

  const obtenerColorSeccion = (seccion: string) => {
    const colores: Record<string, string> = {
      'encabezado': 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
      'antecedentes': 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
      'considerando': 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
      'resolutivo': 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
      'firma': 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
      'otro': 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
    };
    return colores[seccion] || colores['otro'];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Resultados de búsqueda
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {data.resolucion.numero_resolucion} - {data.resolucion.nombre_archivo}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Stats */}
        <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {data.busqueda.ocurrencias_exactas}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Ocurrencias exactas
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                {data.busqueda.ocurrencias_totales}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Con variaciones
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {data.busqueda.variaciones_encontradas.length}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Variaciones
              </div>
            </div>
            {data.estadisticas?.total_secciones && (
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                  {data.estadisticas.total_secciones}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Secciones totales
                </div>
              </div>
            )}
          </div>

          {/* Variaciones */}
          <div className="mt-4">
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Variaciones encontradas:
            </div>
            <div className="flex flex-wrap gap-2">
              {data.busqueda.variaciones_encontradas.map((variacion, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium"
                >
                  {variacion}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Contextos */}
        <div className="flex-1 overflow-y-auto p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            Contexto de apariciones ({data.busqueda.contextos?.length || 0} primeras)
          </h3>
          
          {data.busqueda.contextos && data.busqueda.contextos.length > 0 ? (
            <div className="space-y-4">
              {data.busqueda.contextos.map((contexto, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-slate-50 dark:bg-slate-900/30 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    {/* Badge de sección */}
                    {contexto.seccion && (
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1 ${obtenerColorSeccion(contexto.seccion)}`}>
                        <FileText className="w-3 h-3" />
                        {obtenerNombreSeccion(contexto.seccion)}
                        {contexto.numero_seccion && ` ${contexto.numero_seccion}`}
                      </span>
                    )}
                    
                    {/* Badge de posición */}
                    <span className="text-xs font-mono bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 px-2 py-1 rounded flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      Pos. {contexto.posicion}
                    </span>
                    
                    {/* Badge de orden */}
                    {contexto.orden && (
                      <span className="text-xs font-mono bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 px-2 py-1 rounded">
                        Párrafo {contexto.orden}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    ...{resaltarTexto(contexto.texto, data.busqueda.palabra_buscada)}...
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              No se encontraron contextos para mostrar
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
