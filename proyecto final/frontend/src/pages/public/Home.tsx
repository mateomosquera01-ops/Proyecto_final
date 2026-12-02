import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LeadForm } from '../../components/forms/LeadForm';
import { TestimonialsReel } from '../../components/home/TestimonialsReel';
import { VisitorChartSection } from '../../components/home/VisitorChartSection';
import { MainLayout } from '../../components/layout/MainLayout';

const BENEFITS = [
  {
    image: '/images/benefit_digital_catalog.jpg',
    alt: 'Comprador textil revisando el catálogo digital Textech junto a muestras de telas',
    category: '01. Portafolio Digital',
    title: 'Catálogo Digital Actualizado',
    description:
      'Accede al portafolio completo con más de 20 referencias de prendas técnicas, sastrería ejecutiva y línea deportiva desde cualquier dispositivo.',
  },
  {
    image: '/images/benefit_commercial_team.jpg',
    alt: 'Especialistas comerciales de Textech analizando muestrarios textiles con clientes',
    category: '02. Asesoría B2B',
    title: 'Atención Comercial Personalizada',
    description:
      'Un asesor Textech te acompaña en la selección de gramajes, composiciones y tallajes para estructurar la mejor propuesta textil.',
  },
  {
    image: '/images/benefit_stock_logistics.jpg',
    alt: 'Centro logístico de Textech con inventario organizado de prendas y rollos textiles',
    category: '03. Inventario Activo',
    title: 'Stock Garantizado B2B',
    description:
      'Disponibilidad verificada para distribuidores, diseñadores y compradores corporativos con tiempos de despacho transparentes.',
  },
  {
    image: '/images/benefit_quality_tailoring.jpg',
    alt: 'Inspección técnica de calidad y medición de gramaje en sastrería Textech',
    category: '04. Control de Calidad',
    title: 'Gramaje y Acabado Certificado',
    description:
      'Cada lote pasa por verificación dimensional, resistencia al lavado y pruebas de solidez del color antes de salir a despacho.',
  },
  {
    image: '/images/benefit_sport_performance.jpg',
    alt: 'Chaqueta técnica Ripstop impermeable y camiseta DryFit de alto desempeño',
    category: '05. Tejidos Técnicos',
    title: 'Rendimiento DryFit e Impermeabilidad',
    description:
      'Membranas hidrofóbicas, protección solar UPF 50+ y telas antifluidos diseñadas para exigencias corporativas y deportivas.',
  },
  {
    image: '/images/hero_textech_showroom.jpg',
    alt: 'Showroom de sastrería corporativa y entregas programadas de Textech',
    category: '06. Entregas Programadas',
    title: 'Fecha Deseada de Entrega',
    description:
      'Desde nuestro portal de clientes puedes elegir la fecha en la que deseas recibir tu pedido respetando la ventana logística garantizada.',
  },
];

export const Home: React.FC = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [hash]);

  return (
    <MainLayout>
      {/* ── HERO SECTION ── */}
      <section className="hero-textech py-5" aria-labelledby="hero-heading">
        <div className="container py-2 py-lg-4">
          <div className="row align-items-stretch g-4 g-lg-5">
            <div className="col-12 col-lg-6 d-flex flex-column justify-content-center">
              <p className="small fw-semibold text-textech-primary mb-2">
                Colección Textil 2026 · Sastrería, Técnicos y DryFit
              </p>
              <h1 id="hero-heading" className="hero-headline fw-bold mb-3">
                Ropa Corporativa y{' '}
                <span className="text-textech-primary">Textil Técnico</span>{' '}
                para Tu Negocio
              </h1>
              <p className="lead text-muted mb-4">
                Textech conecta a distribuidores, diseñadores y compradores con un
                catálogo digital de alto rendimiento — confección ejecutiva, telas
                técnicas y gestión directa de pedidos.
              </p>
              <div className="d-flex gap-3 flex-wrap">
                <a
                  href="#lead-form-section"
                  className="btn btn-textech btn-lg px-4 py-2 text-nowrap"
                  aria-label="Solicitar catálogo textil gratuito"
                >
                  Solicitar Catálogo Gratis
                </a>
                <Link
                  to="/portal"
                  className="btn btn-outline-textech btn-lg px-4 py-2 text-nowrap"
                >
                  Ir al Portal Clientes
                </Link>
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="hero-media-frame position-relative h-100" style={{ minHeight: 320 }}>
                <img
                  src="/images/hero_textech_showroom.jpg"
                  alt="Showroom Textech con trajes corporativos de lana fría y rollos de textiles técnicos"
                  referrerPolicy="no-referrer"
                  className="w-100 h-100 object-fit-cover"
                  style={{ minHeight: 320, maxHeight: 460 }}
                />
                <div className="position-absolute bottom-0 start-0 end-0 p-4 text-white hero-media-scrim">
                  <div className="small text-white-50 mb-1">
                    Showroom Textech · Bogotá D.C.
                  </div>
                  <div className="fw-semibold fs-6">
                    Más de 22 referencias activas en sastrería ejecutiva, dotación antifluido y línea DryFit
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── BENEFICIOS (6 CARDS CON IMÁGENES REALISTAS) ── */}
      <section className="py-5 bg-white" aria-labelledby="benefits-heading">
        <div className="container">
          <div className="text-center mb-5">
            <h2 id="benefits-heading" className="fw-bold fs-2 mb-2">
              ¿Por qué elegir{' '}
              <span className="text-textech-primary">Textech</span>?
            </h2>
            <p className="text-muted col-md-7 mx-auto mb-0">
              Calidad textil comprobada, inventario digital en tiempo real y un servicio comercial
              diseñado para responder a escala empresarial.
            </p>
          </div>
          <div className="row g-4">
            {BENEFITS.map((b) => (
              <div key={b.title} className="col-12 col-md-6 col-lg-4">
                <article className="card benefit-card bg-white shadow-sm h-100">
                  <div className="ratio ratio-4x3 bg-light overflow-hidden">
                    <img
                      src={b.image}
                      alt={b.alt}
                      referrerPolicy="no-referrer"
                      className="w-100 h-100 object-fit-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 d-flex flex-column flex-grow-1">
                    <div className="small fw-semibold text-textech-primary mb-1">
                      {b.category}
                    </div>
                    <h3 className="fs-5 fw-bold mb-2 text-dark">{b.title}</h3>
                    <p className="text-muted mb-0 small lh-base">{b.description}</p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIOS EN REEL ── */}
      <TestimonialsReel />

      {/* ── CATÁLOGO PREVIEW ── */}
      <section className="py-5 bg-white" aria-labelledby="catalog-preview-heading">
        <div className="container text-center">
          <h2 id="catalog-preview-heading" className="fw-bold fs-2 mb-2">
            Colección{' '}
            <span className="text-textech-primary">Textech 2026</span>
          </h2>
          <p className="text-muted mb-4 col-md-7 mx-auto">
            Explora nuestras 22+ referencias textiles o ingresa al Portal de Clientes para
            seleccionar cantidades y programar tu fecha deseada de pedido.
          </p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/catalog" className="btn btn-textech btn-lg px-4">
              Explorar Catálogo Público
            </Link>
            <Link to="/portal" className="btn btn-outline-textech btn-lg px-4">
              Acceder al Portal de Pedidos
            </Link>
          </div>
        </div>
      </section>

      {/* ── FORMULARIO CAPTURA ── */}
      <LeadForm />

      {/* ── GRÁFICA DE VISITANTES (DESPUÉS DEL FORMULARIO) ── */}
      <VisitorChartSection />
    </MainLayout>
  );
};
