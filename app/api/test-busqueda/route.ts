import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    // Verificar estructura de la tabla
    const estructura: any = await query('DESCRIBE resoluciones');
    
    // Verificar si existe la columna texto_completo_pdf
    const tieneColumnaTexto = estructura.some((col: any) => col.Field === 'texto_completo_pdf');
    
    // Verificar índices FULLTEXT
    const indices: any = await query(`
      SHOW INDEX FROM resoluciones 
      WHERE Index_type = 'FULLTEXT'
    `);
    
    // Contar resoluciones con texto
    const conteoTexto: any = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(texto_completo_pdf) as con_texto,
        SUM(CASE WHEN texto_completo_pdf IS NOT NULL AND LENGTH(texto_completo_pdf) > 100 THEN 1 ELSE 0 END) as con_texto_valido
      FROM resoluciones
    `);
    
    // Muestra de datos
    const muestra: any = await query(`
      SELECT 
        id,
        numero_resolucion,
        nombre_archivo,
        LENGTH(texto_completo_pdf) as longitud_texto,
        SUBSTRING(texto_completo_pdf, 1, 200) as muestra_texto
      FROM resoluciones
      LIMIT 3
    `);
    
    return NextResponse.json({
      success: true,
      tiene_columna_texto: tieneColumnaTexto,
      indices_fulltext: indices.map((idx: any) => idx.Column_name),
      estadisticas: conteoTexto[0],
      muestra_datos: muestra,
      estructura_tabla: estructura.map((col: any) => ({
        campo: col.Field,
        tipo: col.Type
      }))
    });
    
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
      detalle: error.toString()
    }, { status: 500 });
  }
}
