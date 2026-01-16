"use client"

import { SidebarItem } from '../SidebarItem'
import { Separator } from '@/components/ui/separator'
import {dataGeneralSidebar,dataSupportSidebar,dataToolsSidebar} from './SidebarRoutes.data'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'

export function SidebarRoutes() {
  const [esAdmin, setEsAdmin] = useState(false)

  useEffect(() => {
    // Verificar si el usuario es admin
    const rol = document.cookie
      .split('; ')
      .find(row => row.startsWith('rol='))
      ?.split('=')[1]
    
    setEsAdmin(rol === 'admin')
  }, [])

  return (
    <div className='flex flex-col justify-between h-full'>
        <div>
            <div className='p-2 md:p-6'>
                <p className='text-slate-500 mb-2'>GENERAL</p>
                {dataGeneralSidebar.map((item)=>(
                    <SidebarItem key={item.label} item={item}/>
                ))}
            </div>
            <Separator />

            <div className='p-2 md:p-6'>
                <p className='text-slate-500 mb-2'>SUPPORT</p>
                {dataSupportSidebar.filter(item => {
                  // Solo mostrar Configuración si es admin
                  if (item.href === '/configuracion') {
                    return esAdmin
                  }
                  return true
                }).map((item)=>(
                    <SidebarItem key={item.label} item={item}/>
                ))}
            </div>

        </div>
        <div>
            <Separator/>

            <footer className='mt-3 p-3 text-center'>
                2026. Todos los derechos reservados 
            </footer>
        </div>
    </div>
  )
}
