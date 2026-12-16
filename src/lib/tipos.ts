/** Comunidades indígenas de las piezas únicas (usadas en la portada). */
export const COMUNIDADES = ['wayuu', 'arhuaca', 'kankuama'] as const;
export type Comunidad = (typeof COMUNIDADES)[number];

export const NOMBRE_COMUNIDAD: Record<Comunidad, string> = {
  wayuu: 'Wayuu',
  arhuaca: 'Arhuaca',
  kankuama: 'Kankuama',
};

/** Todas las categorías del catálogo: 3 comunidades, Mostacilla y Otros (hamacas, llaveros, accesorios). */
export const CATEGORIAS = ['wayuu', 'arhuaca', 'kankuama', 'mostacilla', 'otro'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  wayuu: 'Wayuu',
  arhuaca: 'Arhuaca',
  kankuama: 'Kankuama',
  mostacilla: 'Mostacilla',
  otro: 'Otros',
};

/**
 * - `unica`: pieza única (Wayuu, Arhuaca o Kankuama), existencia 1. Se vende una sola vez.
 * - `mostacilla`: modelo que se repite, permite pedir varias unidades (y elegir color si aplica).
 */
export type TipoMochila = 'unica' | 'mostacilla';

export interface Foto {
  /** URL de la foto grande (ficha de producto). */
  url: string;
  /** URL de la versión pequeña (tarjetas del catálogo). */
  miniatura: string;
  /** 1200×630 en JPG, para la vista previa de WhatsApp/Facebook (og:image). */
  social: string;
  /** Texto alternativo para lectores de pantalla. */
  alt: string;
  ancho: number;
  alto: number;
}

export interface Mochila {
  referencia: string;
  /** Segmento de la URL: /mochila/<slug> */
  slug: string;
  nombre: string;
  /** Categoría del catálogo (`wayuu`, `arhuaca`, `kankuama` o `mostacilla`). */
  comunidad: Categoria;
  /** Derivado automáticamente de la categoría (`mostacilla` vs `unica`). */
  tipo: TipoMochila;
  /** Solo para mostacilla (opcional). */
  colores: string[];
  /** En COP. `null` = precio a consultar. */
  precio: number | null;
  descripcion: string;
  medidas: string | null;
  fotos: Foto[];
  disponible: boolean;
}
