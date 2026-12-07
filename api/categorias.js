import { neon } from '@neondatabase/serverless';

const DEFAULT_DATABASE_URL = 'postgresql://neondb_owner:npg_r6XklViWbA7z@ep-billowing-resonance-axkinkbe-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require';

const DEFAULT_CATEGORY_COVERS = {
  'frutos-secos': '/assets/categorias/frutos-secos.jpg',
  'frutas-desecadas': '/assets/categorias/frutos-secos.jpg',
  mixes: '/assets/categorias/mixes.jpg',
  'mix-snacks': '/assets/categorias/mixes.jpg',
  snacks: '/assets/categorias/snacks.jpg',
  legumbres: '/assets/categorias/legumbres.jpg',
  semillas: '/assets/categorias/semillas.jpg',
  cereales: '/assets/categorias/cereales.jpg',
  harinas: '/assets/categorias/harinas.jpg',
  condimentos: '/assets/categorias/condimentos.jpg',
  reposteria: '/assets/categorias/reposteria.jpg',
  'reposteria-sin-tilde': '/assets/categorias/reposteria-sin-tilde.jpg',
  'chocolates-sin-tacc': '/assets/categorias/chocolates-sin-tacc.jpg',
  azucares: '/assets/categorias/azucares.jpg',
  'azucares-sin-tilde': '/assets/categorias/azucares.jpg',
  aceites: '/assets/categorias/aceites.jpg',
  herboristeria: '/assets/categorias/herboristeria.jpg',
  suplementos: '/assets/categorias/suplementos.jpg',
  otros: '/assets/categorias/otros.jpg',
  varios: '/assets/categorias/varios.jpg',
};

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getIncludeEmptyParam(req) {
  if (req?.query?.includeEmpty === 'true') return true;
  const rawUrl = String(req?.url || '');
  const qIndex = rawUrl.indexOf('?');
  if (qIndex === -1) return false;
  const params = new URLSearchParams(rawUrl.slice(qIndex + 1));
  return params.get('includeEmpty') === 'true';
}

function hasAccents(str) {
  return /[^\u0000-\u007f]/.test(String(str || ''));
}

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
    const includeEmpty = getIncludeEmptyParam(req);

    const [rows, nullRows] = await Promise.all([
      sql.query(`
        SELECT
          c.id,
          c.nombre,
          c.slug,
          c.imagen_portada,
          COALESCE(c.orden, 0) AS orden,
          COUNT(p.id)::int AS total_productos
        FROM categorias_producto c
        LEFT JOIN productos p ON p.categoria_id = c.id AND p.activo = true
        GROUP BY c.id, c.nombre, c.slug, c.imagen_portada, c.orden
        ORDER BY CASE WHEN COALESCE(c.orden, 0) > 0 THEN 0 ELSE 1 END, COALESCE(c.orden, 0) ASC, c.nombre ASC
      `),
      sql.query(`
        SELECT COUNT(*)::int AS total
        FROM productos
        WHERE activo = true AND categoria_id IS NULL
      `)
    ]);

    const mergedBySlug = new Map();

    for (const row of rows) {
      const slug = (row.slug && String(row.slug).trim()) || slugify(row.nombre);
      if (!slug) continue;

      const rawImagenPortada = row.imagen_portada && String(row.imagen_portada).trim()
        ? String(row.imagen_portada).trim()
        : null;
      const imagenPortada = rawImagenPortada || DEFAULT_CATEGORY_COVERS[slug] || null;
      const orden = Number(row.orden) || 0;
      const total = Number(row.total_productos) || 0;

      const candidate = {
        id: Number(row.id),
        nombre: String(row.nombre).trim(),
        slug,
        imagen_portada: imagenPortada,
        orden,
        total_productos: total,
      };

      const existing = mergedBySlug.get(slug);
      if (!existing) {
        mergedBySlug.set(slug, candidate);
        continue;
      }

      const preferCandidate =
        (!existing.imagen_portada && Boolean(candidate.imagen_portada)) ||
        (existing.orden === 0 && candidate.orden > 0) ||
        (!hasAccents(existing.nombre) && hasAccents(candidate.nombre)) ||
        candidate.total_productos > existing.total_productos;

      const primary = preferCandidate ? candidate : existing;
      const secondary = preferCandidate ? existing : candidate;

      mergedBySlug.set(slug, {
        id: primary.id,
        nombre: primary.nombre,
        slug,
        imagen_portada: primary.imagen_portada || secondary.imagen_portada,
        orden: primary.orden > 0 ? primary.orden : secondary.orden,
        total_productos: existing.total_productos + candidate.total_productos,
      });
    }

    let categorias = Array.from(mergedBySlug.values());

    if (!includeEmpty) {
      categorias = categorias.filter((c) => c.total_productos > 0);
    }

    const nullTotal = Number(nullRows?.[0]?.total) || 0;
    if (nullTotal > 0) {
      const existingVarios = categorias.find((c) => c.slug === 'varios');
      if (existingVarios) {
        existingVarios.total_productos += nullTotal;
      } else {
        categorias.push({
          id: 0,
          nombre: 'Varios',
          slug: 'varios',
          imagen_portada: DEFAULT_CATEGORY_COVERS.varios,
          orden: 999,
          total_productos: nullTotal,
        });
      }
    }

    categorias.sort((a, b) => {
      const aHasOrder = a.orden > 0;
      const bHasOrder = b.orden > 0;
      if (aHasOrder !== bHasOrder) return aHasOrder ? -1 : 1;
      if (aHasOrder && bHasOrder && a.orden !== b.orden) return a.orden - b.orden;
      return a.nombre.localeCompare(b.nombre, 'es');
    });

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(categorias);
  } catch (error) {
    console.error('Error al consultar categorías en Neon DB:', error);
    return res.status(500).json({
      success: false,
      error: 'Error al consultar categorías del catálogo',
      detalles: error.message
    });
  }
}
