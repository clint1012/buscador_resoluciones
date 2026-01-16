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
    
    // Probar con la API v1 (no beta)
    const modelsToTest = [
      { version: 'v1', model: 'gemini-1.5-flash' },
      { version: 'v1', model: 'gemini-1.5-pro' },
      { version: 'v1beta', model: 'gemini-1.5-flash' },
      { version: 'v1beta', model: 'gemini-pro' }
    ];

    const results = [];

    for (const { version, model } of modelsToTest) {
      try {
        const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${apiKey}`;
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: 'Di solo "OK"'
              }]
            }]
          })
        });

        const data = await response.json();
        
        results.push({
          version,
          model,
          url: url.replace(apiKey, 'KEY_HIDDEN'),
          status: response.status,
          success: response.ok,
          message: response.ok ? data.candidates?.[0]?.content?.parts?.[0]?.text : data.error?.message
        });
      } catch (error: any) {
        results.push({
          version,
          model,
          success: false,
          error: error.message
        });
      }
    }

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      results
    });

  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}
