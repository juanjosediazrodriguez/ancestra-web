import { createClient } from '@sanity/client';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { CATEGORIAS, type Categoria, type Foto, type Mochila, type TipoMochila } from './tipos';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';

export const sanityConfigurado = Boolean(projectId);

/**
 * Cliente de solo lectura. El dataset es público, así que no hace falta token.
 * `published` excluye los borradores que las dueñas todavía no han publicado.
 */
const cliente = sanityConfigurado
  ? createClient({ projectId, dataset, apiVersion: '2026-10-01', useCdn: false, perspective: 'published' })
  : null;

const imagenes = cliente ? createImageUrlBuilder(cliente) : null;

const CONSULTA = /* groq */ `
*[_type == "mochila" && defined(slug.current)] | order(coalesce(disponible, true) desc, coalesce(orderRank, "zzzzzz") asc, _createdAt desc) {
  referencia,
  "slug": slug.current,
  nombre,
  comunidad,
  tipo,
  "colores": coalesce(colores, []),
  precio,
  "descripcion": coalesce(descripcion, ""),
  medidas,
  "disponible": coalesce(disponible, true),
  "_updatedAt": _updatedAt,
  "fotos": coalesce(fotos[defined(asset)]{
    asset, crop, hotspot,
    "alt": coalesce(alt, ""),
    "ancho": asset->metadata.dimensions.width,
    "alto": asset->metadata.dimensions.height
  }, [])
}`;

interface FotoCruda {
  asset: SanityImageSource;
  crop?: unknown;
  hotspot?: unknown;
  alt: string;
  ancho: number;
  alto: number;
}

interface MochilaCruda extends Omit<Mochila, 'fotos' | 'comunidad' | 'tipo'> {
  comunidad?: string;
  /** Campo legado: documentos creados antes de mover Mostacilla al campo `comunidad`. */
  tipo?: string;
  _updatedAt?: string;
  fotos: FotoCruda[];
}

function aFoto(f: FotoCruda, nombre: string): Foto {
  const imagen = () => imagenes!.image(f as SanityImageSource);
  const base = imagen().auto('format').fit('max');
  return {
    url: base.width(1200).url(),
    miniatura: base.width(600).url(),
    // JPG fijo y liviano (< 300 KB): WhatsApp rechaza WebP/AVIF y descarta fotos pesadas (> 300 KB).
    // fit('crop') respeta el punto de interés (hotspot) que marquen en el Studio.
    social: imagen().width(800).height(420).fit('crop').format('jpg').quality(70).url(),
    alt: f.alt || nombre,
    ancho: f.ancho,
    alto: f.alto,
  };
}

/** Trae todas las mochilas publicadas. Se ejecuta al construir el sitio, no en cada visita. */
export async function mochilasDeSanity(): Promise<Mochila[]> {
  if (!cliente) return [];
  const crudas = await cliente.fetch<MochilaCruda[]>(CONSULTA);

  const disponibles: Mochila[] = [];
  const vendidas: Array<{ mochila: Mochila; actualizada: string }> = [];

  for (const m of crudas) {
    // El esquema lo impone el Studio, no la base: se descarta lo que no cumpla en vez de romper el build.
    if (!m.referencia || !m.nombre) {
      console.warn(`[sanity] Mochila omitida por datos incompletos: ${m.slug}`);
      continue;
    }
    // Compatibilidad hacia atrás: documentos viejos con `tipo: 'mostacilla'` bajo otra comunidad pasan a `mostacilla`.
    const comunidadValida = CATEGORIAS.includes(m.comunidad as Categoria) ? (m.comunidad as Categoria) : null;
    const comunidad: Categoria | null =
      comunidadValida === 'mostacilla' || comunidadValida === 'otro'
        ? comunidadValida
        : m.tipo === 'mostacilla'
          ? 'mostacilla'
          : comunidadValida;
    if (!comunidad) {
      console.warn(`[sanity] Mochila omitida por categoría inválida: ${m.slug}`);
      continue;
    }
    // Solo `mostacilla` y `otro` pueden tener varias unidades; las comunidades indígenas siempre son pieza única.
    const permiteVarias = comunidad === 'mostacilla' || comunidad === 'otro';
    const tipo: TipoMochila = permiteVarias && m.tipo === 'mostacilla' ? 'mostacilla' : 'unica';
    const { _updatedAt, ...resto } = m;
    const mochila: Mochila = {
      ...resto,
      comunidad,
      tipo,
      colores: tipo === 'mostacilla' ? m.colores : [],
      precio: typeof m.precio === 'number' ? m.precio : null,
      fotos: m.fotos.map((f) => aFoto(f, m.nombre)),
    };
    if (mochila.disponible) {
      disponibles.push(mochila);
    } else {
      vendidas.push({ mochila, actualizada: _updatedAt ?? '' });
    }
  }

  // Las vendidas se ordenan por fecha de última actualización (las vendidas más recientemente primero).
  vendidas.sort((a, b) => b.actualizada.localeCompare(a.actualizada));
  return [...disponibles, ...vendidas.map((v) => v.mochila)];
}
