import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const Header: React.FC = () => {
  const { user, isAdmin, isClient, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky-top bg-white border-bottom">
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>
      <nav
        className="navbar navbar-expand-lg container py-3"
        aria-label="Navegación principal"
      >
        <Link
          className="navbar-brand fw-bold font-display text-dark fs-4 text-nowrap flex-shrink-0 me-lg-4"
          to="/"
        >
          Textech
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          aria-controls="textechNavbar"
          aria-expanded={menuOpen}
          aria-label="Alternar menú de navegación"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}
          id="textechNavbar"
        >
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-4">
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link-textech d-inline-block ${isActive ? 'active' : ''}`
                }
                to="/"
                end
                onClick={() => setMenuOpen(false)}
              >
                Inicio
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link-textech d-inline-block ${isActive ? 'active' : ''}`
                }
                to="/catalog"
                onClick={() => setMenuOpen(false)}
              >
                Catálogo
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link-textech d-inline-block ${isActive ? 'active' : ''}`
                }
                to="/portal"
                onClick={() => setMenuOpen(false)}
              >
                Portal Clientes
              </NavLink>
            </li>
            <li className="nav-item">
              <Link
                className="nav-link-textech d-inline-block"
                to="/#lead-form-section"
                onClick={() => setMenuOpen(false)}
              >
                Solicitar Catálogo
              </Link>
            </li>
          </ul>

          <div className="dropdown flex-shrink-0">
            <button
              className="btn btn-textech dropdown-toggle text-nowrap px-3 py-2"
              type="button"
              id="accountAccessDropdown"
              aria-expanded={dropdownOpen}
              aria-haspopup="true"
              onClick={() => setDropdownOpen((prev) => !prev)}
            >
              {user ? user.fullName : 'Acceso'}
            </button>
            <ul
              className={`dropdown-menu dropdown-menu-end ${dropdownOpen ? 'show' : ''}`}
              aria-labelledby="accountAccessDropdown"
            >
              {isClient && (
                <>
                  <li>
                    <Link
                      className="dropdown-item fw-semibold text-textech-primary"
                      to="/portal"
                      onClick={() => {
                        setDropdownOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      Mi Portal y Pedidos
                    </Link>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button
                      className="dropdown-item text-danger"
                      type="button"
                      onClick={handleLogout}
                    >
                      Cerrar Sesión
                    </button>
                  </li>
                </>
              )}

              {isAdmin && (
                <>
                  <li>
                    <Link
                      className="dropdown-item fw-semibold text-textech-primary"
                      to="/admin"
                      onClick={() => {
                        setDropdownOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      Panel Administrativo
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="dropdown-item"
                      to="/portal"
                      onClick={() => {
                        setDropdownOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      Portal Clientes
                    </Link>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button
                      className="dropdown-item text-danger"
                      type="button"
                      onClick={handleLogout}
                    >
                      Cerrar Sesión
                    </button>
                  </li>
                </>
              )}

              {!user && (
                <>
                  <li>
                    <Link
                      className="dropdown-item fw-semibold text-textech-primary"
                      to="/portal"
                      onClick={() => {
                        setDropdownOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      Portal de Usuarios (Clientes)
                    </Link>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <Link
                      className="dropdown-item"
                      to="/login"
                      onClick={() => {
                        setDropdownOpen(false);
                        setMenuOpen(false);
                      }}
                    >
                      Acceso Administrativo
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
};
