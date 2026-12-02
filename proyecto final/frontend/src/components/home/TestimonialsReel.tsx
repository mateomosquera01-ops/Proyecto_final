import React from 'react';

interface TestimonialItem {
  id: string;
  author: string;
  role: string;
  organization: string;
  outcome: string;
  quote: string;
  category: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't1',
    author: 'Carlos Eduardo Mendoza',
    role: 'Director de Compras',
    organization: 'Confecciones Andinas S.A.S.',
    outcome: '-42% en tiempo de reposición B2B',
    category: 'Uniformes Corporativos',
    quote:
      'Antes tardábamos semanas validando gramajes con distintos proveedores. Con Textech programamos la dotación de 1,200 colaboradores en una sola semana y todas las entregas llegaron en la fecha acordada.',
  },
  {
    id: 't2',
    author: 'Laura Sofía Gómez',
    role: 'Directora Creativa',
    organization: 'Atelier Nova Moda',
    outcome: '100% fidelidad de lote y acabado',
    category: 'Sastrería y Lino',
    quote:
      'La consistencia en la lana fría y el lino pre-lavado nos permitió lanzar nuestra colección ejecutiva sin mermas en corte. El catálogo técnico digital facilita decidir cada referencia en minutos.',
  },
  {
    id: 't3',
    author: 'Andrés Felipe Restrepo',
    role: 'Gerente de Operaciones',
    organization: 'Grupo Logístico Altavista',
    outcome: '+35% durabilidad en campo',
    category: 'Telas Técnicas Ripstop',
    quote:
      'Las chaquetas Ripstop Pro y chalecos Softshell resistieron jornadas intensas de lluvia y fricción sin perder impermeabilidad. Poder fijar nuestra fecha de recepción nos dio control total del inventario.',
  },
  {
    id: 't4',
    author: 'Mariana Valencia',
    role: 'Coordinadora de Indumentaria',
    organization: 'Club Deportivo Norte',
    outcome: '680 kits deportivos en 48 horas',
    category: 'Línea DryFit UV50+',
    quote:
      'La microfibra DryFit mantiene la frescura en competencia y el estampado no se decolora. La trazabilidad desde el portal de clientes hace que cada reposición de tallas sea inmediata.',
  },
  {
    id: 't5',
    author: 'Ricardo Salcedo',
    role: 'Jefe de Abastecimiento',
    organization: 'Clínica Metropolitana del Sur',
    outcome: '99.4% cumplimiento en entregas',
    category: 'Batas y Textil Antifluido',
    quote:
      'Las batas antibacteriales y la tela antifluido certificada resistieron lavados industriales continuos sin encogimiento. Seleccionar cantidades y programar nuestras fechas de entrega nos ahorró horas operativas.',
  },
  {
    id: 't6',
    author: 'Juliana Morales',
    role: 'Fundadora y Patronista',
    organization: 'Estudio Textil Origen',
    outcome: '+50% rapidez en muestreo',
    category: 'Insumos y Rollos Especiales',
    quote:
      'Contar con rollos de gabardina stretch y lino europeo en stock real nos dio seguridad para comprometernos con colecciones corporativas exigentes sin retrasos de importación.',
  },
];

export const TestimonialsReel: React.FC = () => {
  return (
    <section
      id="testimonials-section"
      className="py-5 bg-white border-top border-bottom"
      aria-labelledby="testimonials-heading"
    >
      <div className="container">
        <div className="mb-4">
          <p className="text-uppercase small fw-semibold text-textech-primary mb-1">
            Testimonios verificados
          </p>
          <h2 id="testimonials-heading" className="fw-bold fs-2 mb-1">
            Empresas y diseñadores que confían en Textech
          </h2>
          <p className="text-muted mb-0">
            Resultados reales en confección ejecutiva, dotación industrial y textiles técnicos.
          </p>
        </div>

        <div
          className="testimonials-reel-static"
          role="region"
          aria-label="Reel estático de testimonios de clientes"
        >
          {TESTIMONIALS.map((item) => (
            <article
              key={item.id}
              onClick={(e) =>
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'start',
                  block: 'nearest',
                })
              }
              style={{ cursor: 'pointer' }}
              className="testimonials-reel-slide card bg-white border rounded-4 p-4 d-flex flex-column justify-content-between"
            >
              <div>
                <div className="d-flex justify-content-between align-items-center text-muted small mb-3 gap-2">
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="fw-semibold text-textech-primary text-end">
                    {item.outcome}
                  </span>
                </div>
                <blockquote className="mb-4 text-dark lh-base">
                  “{item.quote}”
                </blockquote>
              </div>
              <footer className="pt-3 border-top">
                <div className="fw-bold text-dark">{item.author}</div>
                <div className="small text-muted">
                  {item.role} · {item.organization}
                </div>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
