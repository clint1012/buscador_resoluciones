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
    
    // Probar diferentes modelos con fetch directo
    const modelsToTest = [
      'gemini-pro',
      'gemini-1.5-pro',
      'gemini-1.5-flash',
      'gemini-1.5-flash-latest'
    ];

    const results = [];

    for (const model of modelsToTest) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: 'Di hola'
                }]
              }]
            })
          }
        );

        const data = await response.json();
        
        results.push({
          model,
          status: response.status,
          success: response.ok,
          response: response.ok ? 'OK' : data
        });
      } catch (error: any) {
        results.push({
          model,
          success: false,
          error: error.message
        });
      }
    }

    return NextResponse.json({
      api_key_length: apiKey.length,
      api_key_preview: `${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 5)}`,
      results
    });

  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}
