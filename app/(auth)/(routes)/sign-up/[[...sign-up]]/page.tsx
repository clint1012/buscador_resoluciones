"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignUpPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        confirmPassword: ""
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        // Validaciones básicas
        if (!formData.username || !formData.email || !formData.password || !formData.confirmPassword) {
            setError("Todos los campos son obligatorios");
            setLoading(false);
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Las contraseñas no coinciden");
            setLoading(false);
            return;
        }

        if (formData.password.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres");
            setLoading(false);
            return;
        }

        try {
            // Llamar a la API de registro
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: formData.username,
                    email: formData.email,
                    password: formData.password,
                    nombre_completo: ""
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || 'Error al registrar usuario');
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
                <h2 className="text-2xl font-bold">Crear Cuenta</h2>
                <p className="text-muted-foreground">
                    Complete el formulario para registrarse
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <label htmlFor="username" className="text-sm font-medium">
                        Usuario
                    </label>
                    <Input
                        id="username"
                        name="username"
                        type="text"
                        placeholder="Elija un nombre de usuario"
                        value={formData.username}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium">
                        Correo Electrónico
                    </label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="correo@ejemplo.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium">
                        Contraseña
                    </label>
                    <Input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-sm font-medium">
                        Confirmar Contraseña
                    </label>
                    <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        placeholder="Repita su contraseña"
                        value={formData.confirmPassword}
                        onChange={handleChange}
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
                    {loading ? "Creando cuenta..." : "Crear Cuenta"}
                </Button>
            </form>

            <div className="text-center text-sm text-muted-foreground">
                ¿Ya tiene una cuenta?{" "}
                <a 
                    href="/sign-in" 
                    className="text-primary hover:underline font-medium"
                >
                    Iniciar Sesión
                </a>
            </div>
        </div>
    );
}