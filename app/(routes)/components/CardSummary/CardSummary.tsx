import { Customicon } from "@/components/ui/Customicon"
import { CardSummaryProps } from "./CardSummary.types"
import { CustomToolTip } from "@/components/ui/CustomToolTip"
import { cn } from "@/lib/utils"
import { MoveDownRight, MoveUpRight, TrendingUp } from "lucide-react"

export function CardSummary(props: CardSummaryProps){
    const {average, icon: Icon, title, tooltiptext, total} = props
    
    // Colores basados en el tipo de métrica
    const getGradient = () => {
        if (title.includes("Total")) return "from-blue-500 to-blue-600";
        if (title.includes("mes")) return "from-purple-500 to-purple-600";
        if (title.includes("hoy")) return "from-green-500 to-green-600";
        if (title.includes("Usuarios")) return "from-orange-500 to-orange-600";
        if (title.includes("IA")) return "from-pink-500 to-pink-600";
        if (title.includes("texto")) return "from-cyan-500 to-cyan-600";
        if (title.includes("Administrativa")) return "from-indigo-500 to-indigo-600";
        if (title.includes("Sala")) return "from-violet-500 to-violet-600";
        return "from-gray-500 to-gray-600";
    };

    return(
        <div className="group relative bg-gradient-to-br from-white to-gray-50 dark:from-slate-800 dark:to-slate-900 rounded-xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-200 dark:border-slate-700 hover:scale-105">
            {/* Icono decorativo de fondo */}
            <div className="absolute top-0 right-0 w-32 h-32 opacity-5 overflow-hidden">
                <Icon className="w-full h-full transform rotate-12 translate-x-8 -translate-y-4" />
            </div>

            {/* Header */}
            <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex gap-3 items-center">
                    <div className={cn("p-3 rounded-lg bg-gradient-to-br shadow-md", getGradient())}>
                        <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
                    </div>
                </div>  
                <CustomToolTip content={tooltiptext} />
            </div>

            {/* Stats */}
            <div className="flex items-end justify-between relative z-10">
                <div>
                    <p className="text-4xl font-bold text-gray-900 dark:text-white mb-1">{total}</p>
                    {average > 0 && (
                        <div className="flex items-center gap-2">
                            <div className={cn(
                                'flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white rounded-full shadow-md',
                                average < 20 && 'bg-gradient-to-r from-red-500 to-red-600',
                                average >= 20 && average < 70 && 'bg-gradient-to-r from-yellow-500 to-yellow-600',
                                average >= 70 && 'bg-gradient-to-r from-green-500 to-green-600'
                            )}>
                                {average}%
                                {average < 20 && <MoveDownRight strokeWidth={2} className="h-3 w-3"/>}
                                {average >= 20 && average < 70 && <MoveUpRight strokeWidth={2} className="h-3 w-3"/>}
                                {average >= 70 && <TrendingUp strokeWidth={2} className="h-3 w-3"/>}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Barra de progreso decorativa */}
            {average > 0 && (
                <div className="mt-4 relative z-10">
                    <div className="w-full h-2 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div 
                            className={cn(
                                "h-full rounded-full transition-all duration-500",
                                average < 20 && 'bg-gradient-to-r from-red-400 to-red-600',
                                average >= 20 && average < 70 && 'bg-gradient-to-r from-yellow-400 to-yellow-600',
                                average >= 70 && 'bg-gradient-to-r from-green-400 to-green-600'
                            )}
                            style={{ width: `${Math.min(average, 100)}%` }}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}