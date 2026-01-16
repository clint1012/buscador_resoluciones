"use client"

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button"
import { CardSummary } from "./components/CardSummary";
import { BookOpenCheck, Users, FileText, TrendingUp, Calendar, CheckCircle, Clock, AlertCircle, BarChart3, Search } from "lucide-react";

export default function Home() {
  const [stats, setStats] = useState({
    totalResoluciones: 0,
    resolucionesEsteMes: 0,
    resolucionesHoy: 0,
    usuariosActivos: 0,
    resolucionesAnalizadas: 0,
    resolucionesConTexto: 0,
    promedioMensual: 0,
    ultimaActualizacion: "",
    porTipo: {
      resoluciones_administrativas: 0,
      acuerdos_sala_plena: 0,
      otros: 0
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarEstadisticas();
  }, []);

  const cargarEstadisticas = async () => {
    try {
      const response = await fetch('/api/dashboard/estadisticas');
      const data = await response.json();
      
      if (data.success) {
        setStats(data.estadisticas);
      }
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  const dataCardsSummary = [
    {
      icon: BookOpenCheck,
      total: loading ? "..." : stats.totalResoluciones.toString(),
      average: loading ? 0 : Math.round((stats.totalResoluciones / 12) * 100) / 100,
      title: "Total de Resoluciones",
      tooltiptext: "Total de resoluciones registradas en el sistema"
    },
    {
      icon: Calendar,
      total: loading ? "..." : stats.resolucionesEsteMes.toString(),
      average: loading ? 0 : stats.promedioMensual,
      title: "Resoluciones este mes",
      tooltiptext: "Resoluciones registradas en el mes actual"
    },
    {
      icon: TrendingUp,
      total: loading ? "..." : stats.resolucionesHoy.toString(),
      average: loading ? 0 : Math.round((stats.resolucionesHoy / stats.resolucionesEsteMes) * 100),
      title: "Registradas hoy",
      tooltiptext: "Resoluciones procesadas el día de hoy"
    },
    {
      icon: Users,
      total: loading ? "..." : stats.usuariosActivos.toString(),
      average: 0,
      title: "Usuarios activos",
      tooltiptext: "Usuarios con acceso al sistema"
    },
    {
      icon: CheckCircle,
      total: loading ? "..." : stats.resolucionesAnalizadas.toString(),
      average: loading ? 0 : Math.round((stats.resolucionesAnalizadas / stats.totalResoluciones) * 100),
      title: "Analizadas por IA",
      tooltiptext: "Resoluciones procesadas con inteligencia artificial"
    },
    {
      icon: Search,
      total: loading ? "..." : stats.resolucionesConTexto.toString(),
      average: loading ? 0 : Math.round((stats.resolucionesConTexto / stats.totalResoluciones) * 100),
      title: "Con texto extraído",
      tooltiptext: "Resoluciones con contenido disponible para búsqueda"
    },
    {
      icon: FileText,
      total: loading ? "..." : stats.porTipo.resoluciones_administrativas.toString(),
      average: 0,
      title: "Res. Administrativas",
      tooltiptext: "Resoluciones de tipo administrativo"
    },
    {
      icon: BarChart3,
      total: loading ? "..." : stats.porTipo.acuerdos_sala_plena.toString(),
      average: 0,
      title: "Acuerdos Sala Plena",
      tooltiptext: "Acuerdos de sala plena registrados"
    },
    {
      icon: AlertCircle,
      total: loading ? "..." : stats.porTipo.otros.toString(),
      average: 0,
      title: "Otros documentos",
      tooltiptext: "Otros tipos de documentos registrados"
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header profesional */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-red-900 dark:from-red-950 dark:via-red-900 dark:to-red-950 rounded-2xl p-8 shadow-xl border border-red-700 dark:border-red-800">
        <div className="absolute inset-0 bg-black/5"></div>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Panel de Control</h1>
              <p className="text-red-100 text-sm">
                {stats.ultimaActualizacion && `Última actualización: ${new Date(stats.ultimaActualizacion).toLocaleString('es-PE')}`}
              </p>
            </div>
            <Button 
              onClick={cargarEstadisticas} 
              variant="secondary" 
              size="lg"
              className="shadow-lg hover:shadow-xl transition-all bg-white hover:bg-slate-100"
            >
              Actualizar
            </Button>
          </div>
        </div>
        {/* Decoración sutil de fondo */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
      </div>
      
      {/* Grid de tarjetas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dataCardsSummary.map(({ icon, total, average, title, tooltiptext }) => (
          <CardSummary
            key={title}
            icon={icon}
            total={total}
            average={average}
            title={title}
            tooltiptext={tooltiptext}
          />
        ))}
      </div>
    </div>
  );
}
