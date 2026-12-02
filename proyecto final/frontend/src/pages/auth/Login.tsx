import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';

export const Login: React.FC = () => {
  const { login, setupAdmin, user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || '/admin';

  const [requiresSetup, setRequiresSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [mode, setMode] = useState<'login' | 'setup'>('login');

  const [fullName, setFullName] = useState('Administrador Textech');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    authService
      .getSetupStatus()
      .then((res) => {
        setRequiresSetup(res.requiresSetup);
        setMode(res.requiresSetup ? 'setup' : 'login');
        if (res.requiresSetup) {
          setEmail((prev) => prev || 'admin@textech.com');
        }
      })
      .catch(() => {
        setRequiresSetup(false);
        setMode('login');
      })
      .finally(() => setCheckingSetup(false));
  }, []);

  if (!isLoading && user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'setup') {
      if (!fullName.trim() || !email.trim() || !password.trim()) {
        setError('Todos los campos son obligatorios.');
        setTimeout(() => errorRef.current?.focus(), 100);
        return;
      }
      if (password.length < 8) {
        setError('La contraseña debe tener al menos 8 caracteres.');
        setTimeout(() => errorRef.current?.focus(), 100);
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        setTimeout(() => errorRef.current?.focus(), 100);
        return;
      }

      setIsSubmitting(true);
      setError('');
      try {
        await setupAdmin({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        navigate(from, { replace: true });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'No se pudo configurar el acceso.';
        setError(msg);
        setTimeout(() => errorRef.current?.focus(), 100);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('El correo y la contraseña son obligatorios.');
      setTimeout(() => errorRef.current?.focus(), 100);
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      await login(email.trim().toLowerCase(), password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Credenciales inválidas.';
      setError(msg);
      setTimeout(() => errorRef.current?.focus(), 100);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="container py-5 d-flex justify-content-center">
        <div className="card border-0 shadow-sm p-4" style={{ width: '100%', maxWidth: 440 }}>
          <h1 className="fs-4 fw-bold text-textech-primary mb-2 text-center">
            {mode === 'setup'
              ? 'Configurar Acceso Administrativo'
              : 'Acceso Panel Administrativo'}
          </h1>

          <p className="text-muted small text-center mb-4">
            {mode === 'setup'
              ? 'Crea el primer usuario administrador para acceder al panel de gestión de productos, leads y usuarios.'
              : 'Ingresa con el correo y contraseña configurados en ADMIN_EMAIL / ADMIN_PASSWORD o tu cuenta ADMIN en Supabase.'}
          </p>

          {error && (
            <div
              ref={errorRef}
              className="alert alert-danger d-flex align-items-center gap-2"
              role="alert"
              aria-live="assertive"
              tabIndex={-1}
            >
              <span aria-hidden="true">✗</span>
              {error}
            </div>
          )}

          {checkingSetup ? (
            <div className="text-center py-4" role="status" aria-live="polite">
              <div className="spinner-border text-textech-primary" aria-hidden="true" />
              <p className="mt-2 mb-0 text-muted small">Verificando configuración…</p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              aria-label={
                mode === 'setup'
                  ? 'Formulario de configuración de administrador'
                  : 'Formulario de inicio de sesión'
              }
            >
              {mode === 'setup' && (
                <div className="mb-3">
                  <label htmlFor="setup-fullName" className="form-label fw-semibold">
                    Nombre completo
                  </label>
                  <input
                    id="setup-fullName"
                    type="text"
                    className="form-control textech-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete="name"
                    aria-required="true"
                  />
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="login-email" className="form-label fw-semibold">
                  Correo electrónico
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="form-control textech-input"
                  placeholder="correo@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  aria-required="true"
                  autoFocus
                />
              </div>

              <div className="mb-3">
                <label htmlFor="login-password" className="form-label fw-semibold">
                  Contraseña
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="form-control textech-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                  aria-required="true"
                />
              </div>

              {mode === 'setup' && (
                <div className="mb-4">
                  <label htmlFor="setup-confirm-password" className="form-label fw-semibold">
                    Confirmar contraseña
                  </label>
                  <input
                    id="setup-confirm-password"
                    type="password"
                    className="form-control textech-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    aria-required="true"
                  />
                </div>
              )}

              <button
                type="submit"
                className="btn btn-textech w-100 py-2"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Verificando…
                  </>
                ) : mode === 'setup' ? (
                  'Crear Administrador y Entrar'
                ) : (
                  'Iniciar Sesión'
                )}
              </button>

              {requiresSetup && (
                <div className="text-center mt-3">
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-muted text-decoration-none"
                    onClick={() => {
                      setError('');
                      setMode((prev) => (prev === 'setup' ? 'login' : 'setup'));
                    }}
                  >
                    {mode === 'setup'
                      ? 'Ya tengo una cuenta configurada — Iniciar sesión'
                      : 'Configurar acceso administrativo inicial'}
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </MainLayout>
  );
};
