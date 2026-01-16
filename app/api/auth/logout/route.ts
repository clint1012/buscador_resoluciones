import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Crear respuesta
    const response = NextResponse.json(
      { 
        success: true,
        message: 'Logout exitoso'
      },
      { status: 200 }
    );

    // Eliminar cookies
    response.cookies.delete('token');
    response.cookies.delete('isAuthenticated');

    return response;

  } catch (error) {
    console.error('Error en logout:', error);
    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    );
  }
}
