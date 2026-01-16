"use client"

import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTrigger} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {Menu, Search, User, LogOut} from "lucide-react"
import { SidebarRoutes } from "../SidebarRoutes"
import { ToggleTheme } from "@/components/ToggleTheme/ToggleTheme"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

export function Navbar() {
  const router = useRouter();
  const [username, setUsername] = useState("");

  useEffect(() => {
    const storedUsername = localStorage.getItem("username");
    if (storedUsername) {
      setUsername(storedUsername);
    }
  }, []);

  const handleLogout = async () => {
    try {
      // Llamar a la API de logout
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
      
      // Limpiar localStorage
      localStorage.removeItem("isAuthenticated");
      localStorage.removeItem("username");
      localStorage.removeItem("user");
      
      // Redirigir al login
      router.push("/sign-in");
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      // Aún así limpiar y redirigir
      localStorage.clear();
      router.push("/sign-in");
    }
  };

  return (
    <nav className="flex items-center px-2 gap-x-4 md:px-6 justify-between w-full bg-background border-b h-20">
        <div className="block md:hidden">
            <Sheet >
                <SheetTrigger className="flex items-center">
                    <Menu />
                </SheetTrigger>
                <SheetContent side="left">
                    <SidebarRoutes/>
                </SheetContent>
            </Sheet>
        </div>
        <div className="relative w-[300px]">
            <Input placeholder="Buscar resoluciones..." className="rounded-lg" />
            <Search strokeWidth={1} className="absolute top-2 right-2" />
        </div>
        <div className="flex gap-x-2 items-center">
            <ToggleTheme/>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  {username || "Usuario"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
    </nav>
  )
}
