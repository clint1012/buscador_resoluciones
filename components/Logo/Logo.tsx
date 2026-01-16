"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"

export function Logo() {
    const router = useRouter()
  return (
    <div className="min-h-24 h-24 flex items-center justify-center px-6 border-b cursor-pointer" 
    onClick={()=>router.push("/")}>
        <Image src="/logo_principal.png" alt="Logo Buscador de Resoluciones" width={160} height={80} priority className="object-contain" style={{ height: "auto" }} />
    </div>
  )
}
