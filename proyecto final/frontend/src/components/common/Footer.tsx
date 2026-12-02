import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-dark text-light pt-5 pb-4 mt-auto">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary">
          {/* Marca */}
          <div className="col-12 col-md-4">
            <div className="fs-4 fw-bold font-display text-white mb-2">Textech</div>
            <p className="text-white-50 small mb-3">
              Plataforma B2B/B2C de confección ejecutiva, textiles técnicos y dotación
              corporativa con inventario certificado y entregas programadas.
            </p>
            <div className="d-flex align-items-center gap-3" aria-label="Redes sociales de Textech">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-50 text-decoration-none"
                aria-label="Instagram de Textech"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-50 text-decoration-none"
                aria-label="LinkedIn de Textech"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-50 text-decoration-none"
                aria-label="Facebook de Textech"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href="https://wa.me/573104829100"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-50 text-decoration-none"
                aria-label="WhatsApp comercial de Textech"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Contactos de la compañía */}
          <div className="col-12 col-sm-6 col-md-4">
            <h3 className="fs-6 fw-bold text-white mb-3">Contactos de la compañía</h3>
            <ul className="list-unstyled small text-white-50 mb-0 d-flex flex-column gap-2">
              <li>
                <span className="text-white">Correo:</span>{' '}
                <a href="mailto:contacto@textech.com" className="link-light text-decoration-none">
                  contacto@textech.com
                </a>
              </li>
              <li>
                <span className="text-white">Teléfono:</span>{' '}
                <a href="tel:+576014829100" className="link-light text-decoration-none font-mono-tabular">
                  +57 (601) 482 9100
                </a>
              </li>
              <li>
                <span className="text-white">WhatsApp:</span>{' '}
                <span className="font-mono-tabular">+57 310 482 9100</span>
              </li>
              <li>
                <span className="text-white">Dirección:</span> Calle 18 #42-65, Zona Industrial Textil, Bogotá D.C.
              </li>
              <li>
                <span className="text-white">Horario:</span> Lun–Vie 8:00 a.m. – 6:00 p.m.
              </li>
            </ul>
          </div>

          {/* Navegación y Políticas */}
          <div className="col-12 col-sm-6 col-md-4">
            <h3 className="fs-6 fw-bold text-white mb-3">Políticas y enlaces</h3>
            <nav aria-label="Enlaces del pie de página">
              <ul className="list-unstyled small mb-0 d-flex flex-column gap-2">
                <li>
                  <Link className="link-light text-decoration-none" to="/catalog">
                    Catálogo Digital
                  </Link>
                </li>
                <li>
                  <Link className="link-light text-decoration-none" to="/portal">
                    Portal Exclusivo de Clientes
                  </Link>
                </li>
                <li>
                  <Link className="link-light text-decoration-none" to="/#lead-form-section">
                    Solicitar Catálogo
                  </Link>
                </li>
                <li>
                  <Link className="link-light text-decoration-none" to="/privacy">
                    Política de Privacidad y Tratamiento de Datos
                  </Link>
                </li>
                <li>
                  <Link className="link-light text-decoration-none" to="/login">
                    Acceso Administrativo
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-3 gap-2 small text-white-50">
          <span>© {new Date().getFullYear()} Textech. Todos los derechos reservados.</span>
          <Link className="link-light text-decoration-none" to="/privacy">
            Política de Privacidad
          </Link>
        </div>
      </div>
    </footer>
  );
};
