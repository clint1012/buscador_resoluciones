import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        success: false,
        error: 'GEMINI_API_KEY no está configurada'
      }, { status: 500 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    
    // Intentar listar modelos disponibles con la API v1
    const url = `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        status: response.status,
        error: data,
        instrucciones: [
          '1. Ve a https://aistudio.google.com/app/apikey',
          '2. Crea una NUEVA API key (no uses la anterior)',
          '3. Asegúrate de que el proyecto tenga "Generative Language API" habilitada',
          '4. Copia la nueva key y actualiza el .env.local',
          '5. Reinicia el servidor'
        ]
      });
    }

    return NextResponse.json({
      success: true,
      modelos_disponibles: data.models?.map((m: any) => ({
        name: m.name,
        displayName: m.displayName,
        supportedGenerationMethods: m.supportedGenerationMethods
      })) || [],
      total: data.models?.length || 0
    });

  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}
