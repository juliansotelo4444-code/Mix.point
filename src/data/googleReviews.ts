import { GOOGLE_MAPS_URL } from '../config/constants';

/**
 * Representa una reseña verificada publicada por un cliente en Google Maps.
 */
export interface GoogleReview {
  id: string;
  autor: string;
  iniciales: string;
  subtitulo: string;
  rating: number;
  fecha: string;
  texto: string;
  avatarBg: string;
}

/**
 * Metadatos del perfil comercial de Mix Point en Google Maps.
 */
export interface GoogleBusinessProfile {
  name: string;
  rating: number;
  totalReviews: number;
  mapsUrl: string;
}

export const GOOGLE_BUSINESS_PROFILE: GoogleBusinessProfile = {
  name: 'Mix Point frutos secos por mayor y menor',
  rating: 5.0,
  totalReviews: 10,
  mapsUrl: GOOGLE_MAPS_URL,
};

export const GOOGLE_REVIEWS: GoogleReview[] = [
  {
    id: 'franco-sotelo',
    autor: 'Franco Sotelo',
    iniciales: 'FS',
    subtitulo: '2 opiniones',
    rating: 5,
    fecha: 'Hace 5 meses',
    texto: 'Buenos precios, calidad en los productos, buena atención muy amables y entrega en tiempo y forma.',
    avatarBg: '#1b2e24',
  },
  {
    id: 'norma-ruiz',
    autor: 'Norma Ruiz',
    iniciales: 'NR',
    subtitulo: 'Local Guide · 15 opiniones',
    rating: 5,
    fecha: 'Hace 3 meses',
    texto: 'Impecable. Exelente mercadería. Lo recomiendo',
    avatarBg: '#76A33E',
  },
  {
    id: 'emi-quiroga',
    autor: 'Emi Quiroga',
    iniciales: 'EQ',
    subtitulo: '4 opiniones',
    rating: 5,
    fecha: 'Hace 3 meses',
    texto: 'Exelente producto, muy buena Calidad lo recomiendo',
    avatarBg: '#2D6A4F',
  },
  {
    id: 'nahuel-bravo',
    autor: 'Nahuel Bravo',
    iniciales: 'NB',
    subtitulo: '2 opiniones',
    rating: 5,
    fecha: 'Hace 3 meses',
    texto: 'La verdad q muy buenos productos, recomendadisimo!!',
    avatarBg: '#5c8030',
  },
];
