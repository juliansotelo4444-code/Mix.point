import { GOOGLE_BUSINESS_PROFILE, GOOGLE_REVIEWS } from '../data/googleReviews';

function GoogleLogoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function StarRating({ rating, sizeClass = 'w-4 h-4' }: { rating: number; sizeClass?: string }) {
  return (
    <div
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating} de 5 estrellas`}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const filled = index < Math.round(rating);
        return (
          <svg
            key={index}
            className={sizeClass}
            viewBox="0 0 20 20"
            fill={filled ? '#FBBC04' : '#E5E7EB'}
            aria-hidden="true"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.158c.969 0 1.371 1.24.588 1.81l-3.364 2.444a1 1 0 00-.364 1.118l1.286 3.955c.3.921-.755 1.688-1.538 1.118l-3.364-2.444a1 1 0 00-1.175 0l-3.364 2.444c-.783.57-1.838-.197-1.538-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.067 9.382c-.783-.57-.38-1.81.588-1.81h4.158a1 1 0 00.95-.69l1.286-3.955Z" />
          </svg>
        );
      })}
    </div>
  );
}

/**
 * Sección de reseñas reales de Google Maps para la página de inicio.
 */
export function GoogleReviewsSection() {
  return (
    <section
      id="resenas-google"
      aria-labelledby="google-reviews-heading"
      className="w-full bg-[#FAF8F5] border-t border-[#E6DFD3] py-14 px-4 sm:px-6"
    >
      <div className="max-w-7xl mx-auto">
        {/* Cabecera y resumen de calificación en Google */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6DFD3] shadow-sm text-xs font-bold text-[#3d3730] mb-3">
              <GoogleLogoIcon className="w-4 h-4" />
              <span>Reseñas verificadas en Google</span>
            </div>
            <h2
              id="google-reviews-heading"
              className="text-2xl md:text-3xl font-extrabold text-[#163327] tracking-tight"
            >
              Lo que opinan nuestros clientes en Google
            </h2>
            <p className="text-sm md:text-base text-[#5E5850] mt-1.5 max-w-xl">
              Opiniones reales de comercios, dietéticas y familias que compran frutos secos y mixes en Mix Point.
            </p>
          </div>

          {/* Tarjeta resumen de Google Maps */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] shadow-sm p-5 flex flex-col sm:flex-row sm:items-center gap-5 shrink-0">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] flex items-center justify-center shrink-0">
                <GoogleLogoIcon className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl font-extrabold text-[#163327] leading-none">
                    {GOOGLE_BUSINESS_PROFILE.rating.toFixed(1)}
                  </span>
                  <StarRating rating={GOOGLE_BUSINESS_PROFILE.rating} sizeClass="w-5 h-5" />
                </div>
                <p className="text-xs text-[#5E5850] font-medium mt-1">
                  Basado en {GOOGLE_BUSINESS_PROFILE.totalReviews} opiniones
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col gap-2">
              <a
                href={GOOGLE_BUSINESS_PROFILE.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#1B4332] hover:bg-[#76A33E] text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-colors text-center"
              >
                Escribir una reseña
              </a>
              <a
                href={GOOGLE_BUSINESS_PROFILE.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#FAF8F5] hover:bg-[#EFEAE0] text-[#163327] border border-[#E6DFD3] text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition-colors text-center"
              >
                Ver todas en Google →
              </a>
            </div>
          </div>
        </div>

        {/* Grilla en desktop / carrusel horizontal con snap en móvil */}
        <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 overflow-x-auto md:overflow-visible pb-4 md:pb-0 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
          {GOOGLE_REVIEWS.map((review) => (
            <article
              key={review.id}
              className="min-w-[82vw] sm:min-w-[320px] md:min-w-0 snap-center bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-sm hover:shadow-md hover:border-[#76A33E]/50 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {/* Autor y logo de Google */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: review.avatarBg }}
                      aria-hidden="true"
                    >
                      {review.iniciales}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-gray-900 truncate">
                        {review.autor}
                      </h3>
                      <p className="text-xs text-gray-500 truncate">
                        {review.subtitulo}
                      </p>
                    </div>
                  </div>
                  <GoogleLogoIcon className="w-4 h-4 shrink-0 mt-0.5" />
                </div>

                {/* Estrellas y fecha */}
                <div className="flex items-center gap-2 mt-3.5">
                  <StarRating rating={review.rating} sizeClass="w-4 h-4" />
                  <span className="text-xs text-gray-500">{review.fecha}</span>
                </div>

                {/* Texto literal de la reseña */}
                <p className="text-sm text-gray-700 leading-relaxed mt-3">
                  "{review.texto}"
                </p>
              </div>

              {/* Pie de verificación y enlace a Google Maps */}
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full bg-[#76A33E] inline-block"
                    aria-hidden="true"
                  />
                  Publicada en Google
                </span>
                <a
                  href={GOOGLE_BUSINESS_PROFILE.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#5c8030] hover:underline"
                >
                  Ver en Maps ↗
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Sugerencia visual de deslizamiento en dispositivos móviles */}
        <p className="md:hidden text-center text-xs text-gray-500 mt-1">
          Deslizá hacia los costados para ver más reseñas
        </p>
      </div>
    </section>
  );
}
