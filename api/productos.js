import { neon } from '@neondatabase/serverless';

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DEFAULT_DATABASE_URL = 'postgresql://neondb_owner:npg_r6XklViWbA7z@ep-billowing-resonance-axkinkbe-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Método no permitido. Solo se acepta GET.' });
  }

  try {
    const dbUrl = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
    const sql = neon(dbUrl);

    const rows = await sql.query(`
      WITH remito_stats AS (
        SELECT
          ri.producto_id,
          COUNT(DISTINCT ri.remito_id)::int AS pedidos_remito,
          COALESCE(SUM(ri.cantidad), 0)::numeric AS cantidad_remito
        FROM remito_items ri
        JOIN remitos r ON r.id = ri.remito_id
        WHERE ri.producto_id IS NOT NULL
          AND COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
        GROUP BY ri.producto_id
      ),
      web_pending_stats AS (
        SELECT
          p2.id AS producto_id,
          COUNT(DISTINCT pw.id)::int AS pedidos_web,
          COALESCE(SUM(
            CASE
              WHEN COALESCE(item->>'kilos_totales', '') ~ '^[0-9]+(\\.[0-9]+)?$' THEN (item->>'kilos_totales')::numeric
              WHEN COALESCE(item->>'cantidad', '') ~ '^[0-9]+(\\.[0-9]+)?$' THEN (item->>'cantidad')::numeric
              ELSE 1
            END
          ), 0)::numeric AS cantidad_web
        FROM pedidos_web pw
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE WHEN jsonb_typeof(pw.items) = 'array' THEN pw.items ELSE '[]'::jsonb END
        ) AS item
        JOIN productos p2
          ON p2.id = (
            CASE
              WHEN COALESCE(item->>'producto_id', '') ~ '^[0-9]+$' THEN (item->>'producto_id')::int
              WHEN COALESCE(item->>'id', '') ~ '^[0-9]+$' THEN (item->>'id')::int
              ELSE NULL
            END
          )
          AND LOWER(TRIM(p2.nombre)) = LOWER(TRIM(COALESCE(item->>'nombre', '')))
        WHERE pw.remito_id IS NULL
          AND COALESCE(LOWER(pw.estado), '') NOT IN ('cancelado', 'anulado', 'rechazado')
        GROUP BY p2.id
      )
      SELECT 
        p.id,
        p.codigo,
        p.nombre,
        p.descripcion,
        p.imagen,
        p.unidad_medida,
        p.precio_venta,
        p.precio_5kg,
        p.precio_10kg,
        p.precio_25kg,
        p.precio_30kg,
        p.precio_oferta,
        p.destacado_carrusel,
        p.badge_carrusel,
        p.orden_carrusel,
        p.stock_actual,
        p.activo,
        COALESCE(c.nombre, 'Varios') as categoria,
        c.slug as categoria_slug,
        (COALESCE(rs.pedidos_remito, 0) + COALESCE(ws.pedidos_web, 0))::int AS total_pedidos,
        ROUND((COALESCE(rs.cantidad_remito, 0) + COALESCE(ws.cantidad_web, 0))::numeric, 2)::float AS total_cantidad_pedida
      FROM productos p
      LEFT JOIN categorias_producto c ON c.id = p.categoria_id
      LEFT JOIN remito_stats rs ON rs.producto_id = p.id
      LEFT JOIN web_pending_stats ws ON ws.producto_id = p.id
      WHERE p.activo = true
      ORDER BY c.nombre ASC, p.nombre ASC
    `);

    const num = (v) => {
      const n = Number(v);
      return (!isNaN(n) && n > 0) ? n : undefined;
    };

    const productos = rows.map((p, rowIndex) => {
      const tipoVenta = p.unidad_medida === 'unidad' ? 'unidad' : 'peso';
      const precioBase = Number(p.precio_venta) || 0;
      const categoriaNombre = p.categoria || 'Varios';
      const categoriaSlug = (p.categoria_slug && String(p.categoria_slug).trim()) || slugify(categoriaNombre);

      return {
        id: Number(p.id) || (8000 + rowIndex),
        codigo: p.codigo || '',
        nombre: p.nombre,
        descripcion: p.descripcion || undefined,
        categoria: categoriaNombre,
        categoriaSlug,
        imagen: p.imagen ? String(p.imagen).trim() : '',
        tipoVenta,
        stock: Number(p.stock_actual) || 0,
        destacado_carrusel: Boolean(p.destacado_carrusel),
        badge_carrusel: p.badge_carrusel || '🔥 OFERTA',
        orden_carrusel: Number(p.orden_carrusel) || 0,
        precio_oferta: num(p.precio_oferta),
        total_pedidos: Number(p.total_pedidos) || 0,
        total_cantidad_pedida: Number(p.total_cantidad_pedida) || 0,
        precios: tipoVenta === 'unidad'
          ? {
              kg: 0,
              unidad: precioBase,
              cincoKg: num(p.precio_5kg),
              diezKg: num(p.precio_10kg),
              veinticincoKg: num(p.precio_25kg),
              treintaKg: num(p.precio_30kg),
            }
          : {
              kg: precioBase,
              cincoKg: num(p.precio_5kg),
              diezKg: num(p.precio_10kg),
              veinticincoKg: num(p.precio_25kg),
              treintaKg: num(p.precio_30kg),
            }
      };
    });

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.status(200).json(productos);
  } catch (error) {
    console.error('Error al consultar catálogo de productos en Neon DB:', error);
    return res.status(500).json({
      success: false,
      error: 'Error al consultar catálogo de productos',
      detalles: error.message
    });
  }
}
