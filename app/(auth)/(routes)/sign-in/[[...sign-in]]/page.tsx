"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignInPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            // Llamar a la API de login
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || 'Error al iniciar sesión');
                setLoading(false);
                return;
            }

            // Guardar información del usuario en localStorage
            localStorage.setItem("isAuthenticated", "true");
            localStorage.setItem("username", data.user.username);
            localStorage.setItem("user", JSON.stringify(data.user));

            // Redirigir al dashboard
            router.push("/");
        } catch (error) {
            console.error('Error:', error);
            setError("Error de conexión. Por favor intente nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md space-y-6 p-8 bg-card rounded-lg shadow-lg border">
            <div className="space-y-2 text-center">
                <h2 className="text-2xl font-bold">Iniciar Sesión</h2>
                <p className="text-muted-foreground">
                    Ingrese sus credenciales para acceder
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <label htmlFor="username" className="text-sm font-medium">
                        Usuario
                    </label>
                    <Input
                        id="username"
                        type="text"
                        placeholder="Ingrese su usuario"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium">
                        Contraseña
                    </label>
                    <Input
                        id="password"
                        type="password"
                        placeholder="Ingrese su contraseña"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>

                {error && (
                    <div className="text-sm text-destructive text-center">
                        {error}
                    </div>
                )}

                <Button 
                    type="submit" 
                    className="w-full"
                    disabled={loading}
                >
                    {loading ? "Iniciando sesión..." : "Iniciar Sesión"}
                </Button>
            </form>

            <div className="text-center text-sm text-muted-foreground">
                ¿No tiene una cuenta?{" "}
                <a 
                    href="/sign-up" 
                    className="text-primary hover:underline font-medium"
                >
                    Registrarse
                </a>
            </div>
        </div>
    );
}