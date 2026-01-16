import { NextRequest, NextResponse } from 'next/server';
import { analizarResolucionConGemini } from '@/lib/gemini';

export async function GET(request: NextRequest) {
  try {
    // Verificar que la API key esté configurada
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        success: false,
        error: 'GEMINI_API_KEY no está configurada en .env.local'
      }, { status: 500 });
    }

    // Texto de prueba simple
    const textoPrueba = `
      RESOLUCIÓN ADMINISTRATIVA N° 2026-TEST-001
      
      Lima, 5 de enero de 2026
      
      CONSIDERANDO:
      
      Que es necesario aprobar el presupuesto del ejercicio fiscal 2026.
      
      SE RESUELVE:
      
      Artículo 1.- Aprobar el presupuesto anual del ejercicio fiscal 2026 por la suma de S/ 1,000,000.00
      
      Artículo 2.- Disponer la publicación de la presente resolución.
    `;

    // Intentar analizar el texto con Gemini
    const resultado = await analizarResolucionConGemini(textoPrueba, 'TEST-001.pdf');

    return NextResponse.json({
      success: true,
      message: '✅ Conexión con Gemini exitosa',
      api_key_configurada: true,
      resultado_analisis: resultado,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Error al conectar con Gemini:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message || 'Error desconocido',
      api_key_configurada: !!process.env.GEMINI_API_KEY,
      detalles: error.toString()
    }, { status: 500 });
  }
}
