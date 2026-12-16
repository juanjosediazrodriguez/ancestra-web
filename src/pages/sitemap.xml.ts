import type { APIRoute } from 'astro';
import { obtenerMochilas } from '../lib/catalogo';

const escaparXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/**
 * Genera dist/sitemap.xml de forma estática al compilar el sitio.
 * Incluye portada, catálogo y todas las fichas publicadas en Sanity.
 */
export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://mochilasancestra.com');
  const mochilas = await obtenerMochilas();

  const entradas = [
    { ruta: '/', prioridad: '1.0' },
    { ruta: '/catalogo', prioridad: '0.9' },
    ...mochilas.map((m) => ({
      ruta: `/mochila/${encodeURIComponent(m.slug)}`,
      prioridad: m.disponible ? '0.8' : '0.5',
    })),
  ];

  const cuerpo = entradas
    .map(
      ({ ruta, prioridad }) =>
        `  <url>\n    <loc>${escaparXml(new URL(ruta, base).href)}</loc>\n    <priority>${prioridad}</priority>\n  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${cuerpo}\n</urlset>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
