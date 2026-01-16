import { NextRequest, NextResponse } from 'next/server';
import { probarConexionBDExterna, listarCategoriasBDExterna, listarDocumentosBDExterna, queryBDExterna } from '@/lib/bd-externa';

/**
 * Endpoint para probar la conexión a la BD externa
 * GET: /api/test-bd-externa
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const accion = searchParams.get('accion') || 'probar';

    if (accion === 'probar') {
      // Probar conexión básica
      const resultado = await probarConexionBDExterna();
      
      return NextResponse.json({
        ...resultado,
        servidor: '192.145.233.73',
        database: 'jorget6_sisgrh',
        tablas: ['res_Resoluciones', 'res_Categoria'],
        modo: 'SOLO LECTURA (SELECT)'
      });
    }

    if (accion === 'estructura') {
      // Ver todas las columnas de un registro
      const registros: any = await queryBDExterna(
        `SELECT * FROM res_Resoluciones LIMIT 1`
      );
      
      if (registros && registros.length > 0) {
        return NextResponse.json({
          success: true,
          tabla: 'res_Resoluciones',
          columnas: Object.keys(registros[0]),
          ejemplo: registros[0]
        });
      } else {
        return NextResponse.json({
          success: false,
          error: 'No hay registros en la tabla'
        });
      }
    }

    if (accion === 'categorias') {
      // Listar categorías
      const resultado = await listarCategoriasBDExterna();
      return NextResponse.json(resultado);
    }

    if (accion === 'listar') {
      // Listar resoluciones (últimas 10)
      const resultado = await listarDocumentosBDExterna({ limite: 10 });
      return NextResponse.json(resultado);
    }

    return NextResponse.json({
      success: false,
      error: 'Acción no válida. Usa: ?accion=probar, ?accion=estructura, ?accion=categorias, o ?accion=listar'
    }, { status: 400 });

  } catch (error: any) {
    console.error('❌ Error en test BD externa:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Error en el servidor', 
        detalle: error.message 
      },
      { status: 500 }
    );
  }
}
