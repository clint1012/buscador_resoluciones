import {
    BarChart4,
    FilePlus,
    PanelsTopLeft,
    Settings,
    ShieldCheck,
    CircleHelpIcon,
    FileText,
    FolderOpen
} from "lucide-react"

export const dataGeneralSidebar = [
    {
        icon:PanelsTopLeft,
        label:"Dashboard",
        href:"/"
    },
    {
        icon:FilePlus,
        label:"Registrar Resoluciones",
        href:"/buscar"
    },
    {
        icon:FileText,
        label:"Resoluciones",
        href:"/resoluciones"
    },
    {
        icon:FolderOpen,
        label:"Expedientes",
        href:"/expedientes"
    },
]

export const dataToolsSidebar=[
    {
        icon:BarChart4,
        label:"Estadísticas",
        href:"/estadisticas"
    },
    {
        icon:CircleHelpIcon,
        label:"Ayuda",
        href:"/ayuda"
    },
]

export const dataSupportSidebar = [
    {
        icon:Settings,
        label:"Configuración",
        href:"/configuracion"
    },
    {
        icon:ShieldCheck,
        label:"Seguridad",
        href:"/seguridad"
    },
]
