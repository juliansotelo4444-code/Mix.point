import { neon } from '@neondatabase/serverless';

const DEFAULT_DATABASE_URL = 'postgresql://neondb_owner:npg_r6XklViWbA7z@ep-billowing-resonance-axkinkbe-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require';

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function numVal(v) {
  const n = Number(v);
  return (!isNaN(n) && n > 0) ? n : undefined;
}

function resolveSuggestedScale(tipoVenta, precios) {
  if (tipoVenta === 'unidad' && (precios.unidad ?? 0) > 0) {
    return 'unidad';
  }
  if ((precios.kg ?? 0) > 0) {
    return 'kg';
  }
  const order = ['cincoKg', 'diezKg', 'veinticincoKg', 'treintaKg', 'unidad'];
  for (const key of order) {
    if ((precios[key] ?? 0) > 0) return key;
  }
  return tipoVenta === 'unidad' ? 'unidad' : 'kg';
}

function resolveMotivo(row) {
  if (Number(row.co_compras) >= 3) {
    return '🔥 Muy pedido junto a tu selección';
  }
  if (Number(row.veces_cliente) > 0) {
    return '🔁 Lo pediste antes · Alta rotación';
  }
  if (row.misma_categoria) {
    return '⭐ Alta rotación en tu categoría';
  }
  return '🔥 Producto de alta rotación';
}

function pickWithCategoryDiversity(rows, limit) {
  const selected = [];
  const selectedIds = new Set();
  const catCounts = new Map();

  for (const row of rows) {
    if (selected.length >= limit) break;
    const catKey = String(row.categoria || 'Varios').toLowerCase();
    const count = catCounts.get(catKey) || 0;
    if (count < 2) {
      selected.push(row);
      selectedIds.add(row.id);
      catCounts.set(catKey, count + 1);
    }
  }

  if (selected.length < limit) {
    for (const row of rows) {
      if (selected.length >= limit) break;
      if (!selectedIds.has(row.id)) {
        selected.push(row);
        selectedIds.add(row.id);
      }
    }
  }

  return selected;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Método no permitido. Solo POST.' });
  }

  res.setHeader('Cache-Control', 'no-store');

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }
    body = body || {};

    const telefono = String(body.telefono || '').trim();
    const digits = telefono.replace(/\D/g, '');
    if (digits.length < 8) {
      return res.status(200).json({
        ok: true,
        esClienteRecurrente: false,
        pedidosPrevios: 0,
        sugerencias: [],
      });
    }

    const phone8 = digits.slice(-8);
    const rawLimit = parseInt(String(body.limit ?? '4'), 10);
    const limit = Math.min(6, Math.max(1, isNaN(rawLimit) ? 4 : rawLimit));

    const cartIds = Array.isArray(body.cartProductIds)
      ? [...new Set(
          body.cartProductIds
            .map((id) => parseInt(String(id), 10))
            .filter((n) => Number.isInteger(n) && n > 0)
        )]
      : [];
    const safeCartIds = cartIds.length > 0 ? cartIds : [-1];

    const dbUrl = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
    const sql = neon(dbUrl);

    // 1. Contar pedidos previos reales del cliente (remitos + pedidos web pendientes sin remito)
    const countRows = await sql.query(
      `WITH matched_remitos AS (
        SELECT DISTINCT r.id
        FROM remitos r
        JOIN clientes c ON c.id = r.cliente_id
        WHERE COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
          AND LENGTH(regexp_replace(COALESCE(c.telefono, ''), '[^0-9]', '', 'g')) >= 8
          AND RIGHT(regexp_replace(COALESCE(c.telefono, ''), '[^0-9]', '', 'g'), 8) = $1
        UNION
        SELECT DISTINCT pw.remito_id AS id
        FROM pedidos_web pw
        JOIN remitos r ON r.id = pw.remito_id
        WHERE pw.remito_id IS NOT NULL
          AND COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
          AND LENGTH(regexp_replace(COALESCE(pw.telefono, ''), '[^0-9]', '', 'g')) >= 8
          AND RIGHT(regexp_replace(COALESCE(pw.telefono, ''), '[^0-9]', '', 'g'), 8) = $1
      ),
      pending_web AS (
        SELECT COUNT(DISTINCT pw.id)::int AS cnt
        FROM pedidos_web pw
        WHERE pw.remito_id IS NULL
          AND COALESCE(LOWER(pw.estado), '') NOT IN ('cancelado', 'anulado', 'rechazado')
          AND LENGTH(regexp_replace(COALESCE(pw.telefono, ''), '[^0-9]', '', 'g')) >= 8
          AND RIGHT(regexp_replace(COALESCE(pw.telefono, ''), '[^0-9]', '', 'g'), 8) = $1
      )
      SELECT
        (SELECT COUNT(*)::int FROM matched_remitos) AS remitos_cnt,
        (SELECT cnt FROM pending_web) AS pending_web_cnt`,
      [phone8]
    );

    const pedidosPrevios =
      (Number(countRows[0]?.remitos_cnt) || 0) + (Number(countRows[0]?.pending_web_cnt) || 0);

    if (pedidosPrevios < 2) {
      return res.status(200).json({
        ok: true,
        esClienteRecurrente: false,
        pedidosPrevios,
        sugerencias: [],
      });
    }

    // 2. Calcular candidatos de alta rotación, buen margen y afinidad con lo cargado en el carrito
    const candidateRows = await sql.query(
      `WITH matched_remitos AS (
        SELECT DISTINCT r.id
        FROM remitos r
        JOIN clientes c ON c.id = r.cliente_id
        WHERE COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
          AND LENGTH(regexp_replace(COALESCE(c.telefono, ''), '[^0-9]', '', 'g')) >= 8
          AND RIGHT(regexp_replace(COALESCE(c.telefono, ''), '[^0-9]', '', 'g'), 8) = $1
        UNION
        SELECT DISTINCT pw.remito_id AS id
        FROM pedidos_web pw
        JOIN remitos r ON r.id = pw.remito_id
        WHERE pw.remito_id IS NOT NULL
          AND COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
          AND LENGTH(regexp_replace(COALESCE(pw.telefono, ''), '[^0-9]', '', 'g')) >= 8
          AND RIGHT(regexp_replace(COALESCE(pw.telefono, ''), '[^0-9]', '', 'g'), 8) = $1
      ),
      rotacion AS (
        SELECT ri.producto_id, COUNT(DISTINCT ri.remito_id)::int AS total_pedidos
        FROM remito_items ri
        JOIN remitos r ON r.id = ri.remito_id
        WHERE ri.producto_id IS NOT NULL
          AND COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
        GROUP BY ri.producto_id
      ),
      co_compras AS (
        SELECT ri2.producto_id, COUNT(DISTINCT ri2.remito_id)::int AS juntos
        FROM remito_items ri1
        JOIN remito_items ri2 ON ri1.remito_id = ri2.remito_id AND ri1.producto_id <> ri2.producto_id
        JOIN remitos r ON r.id = ri1.remito_id
        WHERE ri1.producto_id = ANY($2::int[])
          AND NOT (ri2.producto_id = ANY($2::int[]))
          AND COALESCE(LOWER(r.estado), '') NOT IN ('cancelado', 'anulado')
        GROUP BY ri2.producto_id
      ),
      cart_cats AS (
        SELECT DISTINCT categoria_id
        FROM productos
        WHERE id = ANY($2::int[]) AND categoria_id IS NOT NULL
      ),
      cliente_hist AS (
        SELECT ri.producto_id, COUNT(DISTINCT ri.remito_id)::int AS veces_cliente
        FROM remito_items ri
        JOIN matched_remitos mr ON mr.id = ri.remito_id
        WHERE ri.producto_id IS NOT NULL
        GROUP BY ri.producto_id
      ),
      scored AS (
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
          COALESCE(p.stock_actual, 0)::float AS stock_actual,
          COALESCE(cat.nombre, 'Varios') AS categoria,
          cat.slug AS categoria_slug,
          COALESCE(rot.total_pedidos, 0)::int AS rotacion,
          COALESCE(cc.juntos, 0)::int AS co_compras,
          COALESCE(ch.veces_cliente, 0)::int AS veces_cliente,
          (p.categoria_id IN (SELECT categoria_id FROM cart_cats)) AS misma_categoria,
          CASE
            WHEN COALESCE(p.precio_compra, 0) > 0 AND p.precio_venta > p.precio_compra
            THEN ((p.precio_venta - p.precio_compra) / p.precio_venta) * 100
            ELSE 0
          END AS margen_pct
        FROM productos p
        LEFT JOIN categorias_producto cat ON cat.id = p.categoria_id
        LEFT JOIN rotacion rot ON rot.producto_id = p.id
        LEFT JOIN co_compras cc ON cc.producto_id = p.id
        LEFT JOIN cliente_hist ch ON ch.producto_id = p.id
        WHERE p.activo = true
          AND COALESCE(p.precio_venta, 0) > 0
          AND NOT (p.id = ANY($2::int[]))
      )
      SELECT
        id,
        codigo,
        nombre,
        descripcion,
        imagen,
        unidad_medida,
        precio_venta,
        precio_5kg,
        precio_10kg,
        precio_25kg,
        precio_30kg,
        stock_actual,
        categoria,
        categoria_slug,
        rotacion,
        co_compras,
        veces_cliente,
        misma_categoria,
        CASE
          WHEN margen_pct >= 28 AND rotacion >= 5 THEN 1
          WHEN margen_pct >= 20 AND rotacion >= 2 THEN 2
          ELSE 3
        END AS tier,
        (
          (LEAST(margen_pct, 55) * 1.4) +
          (LN(rotacion + 1) * 14) +
          (LEAST(co_compras, 25) * 2.2) +
          (CASE WHEN misma_categoria THEN 10 ELSE 0 END) +
          (CASE WHEN veces_cliente > 0 THEN 6 ELSE 0 END) +
          (CASE WHEN stock_actual > 0 THEN 12 ELSE 0 END)
        ) AS calc_score
      FROM scored
      WHERE margen_pct > 0 OR rotacion >= 1
      ORDER BY tier ASC, calc_score DESC, rotacion DESC
      LIMIT 12`,
      [phone8, safeCartIds]
    );

    const chosenRows = pickWithCategoryDiversity(candidateRows, limit);

    // Respuesta pública segura: nunca exponer precio_compra, margen_pct ni puntajes internos
    const sugerencias = chosenRows.map((p) => {
      const tipoVenta = p.unidad_medida === 'unidad' ? 'unidad' : 'peso';
      const precioBase = Number(p.precio_venta) || 0;
      const categoriaNombre = p.categoria || 'Varios';
      const categoriaSlug = (p.categoria_slug && String(p.categoria_slug).trim()) || slugify(categoriaNombre);

      const precios = tipoVenta === 'unidad'
        ? {
            kg: 0,
            unidad: precioBase,
            cincoKg: numVal(p.precio_5kg),
            diezKg: numVal(p.precio_10kg),
            veinticincoKg: numVal(p.precio_25kg),
            treintaKg: numVal(p.precio_30kg),
          }
        : {
            kg: precioBase,
            cincoKg: numVal(p.precio_5kg),
            diezKg: numVal(p.precio_10kg),
            veinticincoKg: numVal(p.precio_25kg),
            treintaKg: numVal(p.precio_30kg),
          };

      return {
        id: Number(p.id),
        codigo: p.codigo || '',
        nombre: p.nombre,
        categoria: categoriaNombre,
        categoriaSlug,
        descripcion: p.descripcion || undefined,
        imagen: p.imagen ? String(p.imagen).trim() : '',
        tipoVenta,
        stock: Number(p.stock_actual) || 0,
        precios,
        escalaSugerida: resolveSuggestedScale(tipoVenta, precios),
        motivo: resolveMotivo(p),
      };
    });

    return res.status(200).json({
      ok: true,
      esClienteRecurrente: true,
      pedidosPrevios,
      sugerencias,
    });
  } catch (error) {
    console.error('Error al calcular sugerencias en Neon DB:', error);
    return res.status(500).json({
      ok: false,
      error: 'Error al calcular sugerencias',
    });
  }
}
