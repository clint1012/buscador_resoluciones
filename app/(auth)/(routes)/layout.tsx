import React from 'react'

export default function LayoutAuth({children}:{children:React.ReactNode}){
    return (
        <div className="flex flex-col justify-center h-full items-center" >
            <h1 className="text-3xl my-2 mb-6 font-bold">
                Buscador de Resoluciones Administrativas
            </h1>
            <p className="text-muted-foreground mb-8 text-center max-w-md">
                Sistema de gestión y búsqueda de resoluciones
            </p>
            {children}
        </div>
    )
}

