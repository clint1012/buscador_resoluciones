import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    // Rutas públicas que no requieren autenticación
    const publicPaths = ['/sign-in', '/sign-up', '/api/test-db', '/api/test-gemini', '/api/list-models', '/api/test-gemini-models', '/api/verify-gemini-key', '/api/test-api-versions', '/api/test-busqueda', '/api/resoluciones/reprocesar', '/api/auth/login', '/api/auth/register', '/api/auth/logout'];
    const { pathname } = request.nextUrl;

    // Si está en una ruta pública, permitir acceso
    if (publicPaths.some(path => pathname.startsWith(path))) {
        return NextResponse.next();
    }

    // Verificar autenticación en rutas protegidas
    const isAuthenticated = request.cookies.get('isAuthenticated')?.value === 'true';

    if (!isAuthenticated && !publicPaths.some(path => pathname.startsWith(path))) {
        return NextResponse.redirect(new URL('/sign-in', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Always run for API routes
        '/(api|trpc)(.*)',
    ],
};