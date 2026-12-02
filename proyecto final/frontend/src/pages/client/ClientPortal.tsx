import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MainLayout } from '../../components/layout/MainLayout';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { categoryService } from '../../services/categoryService';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { CategoryDTO } from '../../types/catalog';
import { OrderDTO } from '../../types/order';
import { ProductDTO } from '../../types/product';
import { formatCurrency } from '../../utils/formatters';
import { isValidEmail, isValidPhone } from '../../utils/validators';

function getMinDeliveryDate(shippingDays: number): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + Math.max(1, shippingDays));
  return d.toISOString().slice(0, 10);
}

function generateStrongPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;
  const array = new Uint32Array(length);
  window.crypto.getRandomValues(array);
  const required = [
    upper[array[0] % upper.length],
    lower[array[1] % lower.length],
    digits[array[2] % digits.length],
    symbols[array[3] % symbols.length],
  ];
  for (let i = 4; i < length; i++) {
    required.push(all[array[i] % all.length]);
  }
  return required.join('');
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  IN_PRODUCTION: 'En producción',
  DISPATCHED: 'Despachado',
  CANCELLED: 'Cancelado',
};

export const ClientPortal: React.FC = () => {
  const { user, isLoading: authLoading, login, register, logout } = useAuth();

  // Auth form state
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Logged-in portal section state (ONLY 2 sections: 'products' | 'orders')
  const [activeSection, setActiveSection] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [portalAlert, setPortalAlert] = useState<{
    type: 'success' | 'danger';
    text: string;
  } | null>(null);

  // Extended catalog filter & draft quantity/date per product
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [draftQty, setDraftQty] = useState<Record<string, number>>({});
  const [draftDate, setDraftDate] = useState<Record<string, string>>({});
  const [submittingOrderFor, setSubmittingOrderFor] = useState<string | null>(null);

  // Order edits (quantity & desiredDeliveryDate only — shippingDays is NEVER editable)
  const [editQty, setEditQty] = useState<Record<string, number>>({});
  const [editDate, setEditDate] = useState<Record<string, string>>({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Change / generate new password panel for authenticated user
  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdUpdating, setPwdUpdating] = useState(false);

  const alertRef = useRef<HTMLDivElement>(null);

  const notify = (type: 'success' | 'danger', text: string) => {
    setPortalAlert({ type, text });
    setTimeout(() => alertRef.current?.focus(), 80);
  };

  const loadPortalData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [prods, cats, myOrders] = await Promise.all([
        productService.getAll({ status: 'ACTIVE' }),
        categoryService.getAll(),
        orderService.getMyOrders(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setOrders(myOrders);

      setDraftQty((prev) => {
        const next = { ...prev };
        for (const p of prods) {
          if (next[p.id] === undefined) next[p.id] = 1;
        }
        return next;
      });
      setDraftDate((prev) => {
        const next = { ...prev };
        for (const p of prods) {
          if (!next[p.id]) next[p.id] = getMinDeliveryDate(p.shippingDays);
        }
        return next;
      });
      setEditQty(() => {
        const next: Record<string, number> = {};
        for (const o of myOrders) next[o.id] = o.quantity;
        return next;
      });
      setEditDate(() => {
        const next: Record<string, string> = {};
        for (const o of myOrders) next[o.id] = o.desiredDeliveryDate;
        return next;
      });
    } catch {
      notify('danger', 'No pudimos cargar el catálogo extendido o tus pedidos.');
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadPortalData();
    }
  }, [user, loadPortalData]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId && p.categoryId !== categoryId) return false;
      if (q) {
        const text = `${p.name} ${p.sku} ${p.description} ${p.categoryName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, categoryId]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(loginEmail) || !loginPassword) {
      setAuthError('Ingresa un correo electrónico válido y tu contraseña.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError('');
    try {
      await login(loginEmail.trim().toLowerCase(), loginPassword);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Correo o contraseña incorrectos.',
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regName.trim().length < 2) {
      setAuthError('Ingresa tu nombre completo.');
      return;
    }
    if (!isValidEmail(regEmail)) {
      setAuthError('Ingresa un correo electrónico válido.');
      return;
    }
    if (regPhone.trim() && !isValidPhone(regPhone)) {
      setAuthError('El número de teléfono debe tener entre 7 y 15 dígitos.');
      return;
    }
    if (regPassword.length < 8) {
      setAuthError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (regPassword !== regConfirm) {
      setAuthError('Las contraseñas no coinciden.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');
    try {
      await register({
        fullName: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        phone: regPhone.trim() || undefined,
        password: regPassword,
      });
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'No se pudo completar el registro.',
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGenerateRegPassword = () => {
    const generated = generateStrongPassword(12);
    setRegPassword(generated);
    setRegConfirm(generated);
    setShowRegPassword(true);
  };

  const handleGenerateNewPassword = () => {
    const generated = generateStrongPassword(12);
    setNewPassword(generated);
    setConfirmNewPassword(generated);
    setShowNewPwd(true);
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      notify('danger', 'Ingresa tu contraseña actual y una nueva clave de al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      notify('danger', 'La nueva contraseña y su confirmación no coinciden.');
      return;
    }
    setPwdUpdating(true);
    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowPasswordPanel(false);
      notify('success', 'Tu contraseña ha sido actualizada correctamente.');
    } catch (err: unknown) {
      notify(
        'danger',
        err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.',
      );
    } finally {
      setPwdUpdating(false);
    }
  };

  const handleCreateOrder = async (product: ProductDTO) => {
    const quantity = Math.max(1, Math.floor(Number(draftQty[product.id] ?? 1)));
    const desiredDeliveryDate =
      draftDate[product.id] || getMinDeliveryDate(product.shippingDays);
    const minDate = getMinDeliveryDate(product.shippingDays);

    if (quantity > product.stock) {
      notify('danger', `Cantidad superior al stock disponible (${product.stock}).`);
      return;
    }
    if (desiredDeliveryDate < minDate) {
      notify(
        'danger',
        `El envío fijo es de ${product.shippingDays} días. Elige una fecha igual o posterior al ${minDate}.`,
      );
      return;
    }

    setSubmittingOrderFor(product.id);
    try {
      const created = await orderService.create({
        productId: product.id,
        quantity,
        desiredDeliveryDate,
      });
      setOrders((prev) => [created, ...prev]);
      setEditQty((prev) => ({ ...prev, [created.id]: created.quantity }));
      setEditDate((prev) => ({ ...prev, [created.id]: created.desiredDeliveryDate }));
      notify(
        'success',
        `Pedido ${created.orderNumber} creado para "${created.productName}". Puedes gestionarlo en la sección "Gestionar Pedido".`,
      );
    } catch (err: unknown) {
      notify(
        'danger',
        err instanceof Error ? err.message : 'No se pudo registrar el pedido.',
      );
    } finally {
      setSubmittingOrderFor(null);
    }
  };

  const handleUpdateOrder = async (order: OrderDTO) => {
    const quantity = Math.max(1, Math.floor(Number(editQty[order.id] ?? order.quantity)));
    const desiredDeliveryDate = editDate[order.id] || order.desiredDeliveryDate;
    const minDate = getMinDeliveryDate(order.shippingDays);

    if (desiredDeliveryDate < minDate) {
      notify(
        'danger',
        `El tiempo de envío (${order.shippingDays} días) no es modificable. Selecciona una fecha desde el ${minDate}.`,
      );
      return;
    }

    setUpdatingOrderId(order.id);
    try {
      const updated = await orderService.update(order.id, {
        quantity,
        desiredDeliveryDate,
      });
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      notify('success', `Pedido ${order.orderNumber} actualizado.`);
    } catch (err: unknown) {
      notify(
        'danger',
        err instanceof Error ? err.message : 'No se pudo actualizar el pedido.',
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleCancelOrder = async (order: OrderDTO) => {
    if (!window.confirm(`¿Cancelar el pedido ${order.orderNumber} (${order.productName})?`)) {
      return;
    }
    setUpdatingOrderId(order.id);
    try {
      const cancelled = await orderService.cancel(order.id);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? cancelled : o)));
      notify('success', `Pedido ${order.orderNumber} cancelado.`);
    } catch (err: unknown) {
      notify(
        'danger',
        err instanceof Error ? err.message : 'No se pudo cancelar el pedido.',
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (authLoading) {
    return (
      <MainLayout>
        <div className="container py-5 text-center" role="status" aria-live="polite">
          <div className="spinner-border text-textech-primary" aria-hidden="true" />
          <p className="mt-2 text-muted">Verificando sesión…</p>
        </div>
      </MainLayout>
    );
  }

  // Vista de inicio de sesión o registro exclusivo para usuarios
  if (!user) {
    return (
      <MainLayout>
        <div className="container py-5">
          <div className="row justify-content-center align-items-start g-4">
            <div className="col-12 col-lg-5">
              <p className="small fw-semibold text-textech-primary mb-1">
                Área exclusiva para clientes
              </p>
              <h1 className="fw-bold fs-2 mb-3">
                Portal de Usuarios y Catálogo Extendido
              </h1>
              <p className="text-muted mb-4">
                Inicia sesión o regístrate con tu correo electrónico creando o generando una nueva
                contraseña para acceder al catálogo extendido de más de 20 productos y gestionar
                tus pedidos programando la fecha de entrega deseada.
              </p>
              <div className="border rounded-4 p-4 bg-white">
                <h2 className="fs-6 fw-bold mb-2">¿Qué puedes hacer en este portal?</h2>
                <ul className="small text-muted mb-0 d-flex flex-column gap-2 ps-3">
                  <li>Explorar la versión extendida de todos los productos disponibles.</li>
                  <li>Elegir el producto y la cantidad exacta que deseas adquirir.</li>
                  <li>Consultar en <strong>Gestionar Pedido</strong> la descripción, categoría, cantidad y el tiempo de envío asignado por Textech.</li>
                  <li>Establecer la fecha en la que deseas recibir tu pedido.</li>
                </ul>
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="card border rounded-4 shadow-sm p-4 p-md-5 bg-white">
                <div
                  className="d-flex gap-2 p-1 bg-light rounded-3 mb-4"
                  role="tablist"
                  aria-label="Opciones de acceso para clientes"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'login'}
                    className={`btn flex-grow-1 btn-sm py-2 ${
                      authTab === 'login' ? 'btn-textech' : 'btn-light text-dark'
                    }`}
                    onClick={() => {
                      setAuthTab('login');
                      setAuthError('');
                    }}
                  >
                    Iniciar Sesión
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'register'}
                    className={`btn flex-grow-1 btn-sm py-2 ${
                      authTab === 'register' ? 'btn-textech' : 'btn-light text-dark'
                    }`}
                    onClick={() => {
                      setAuthTab('register');
                      setAuthError('');
                    }}
                  >
                    Registrarse y Crear Contraseña
                  </button>
                </div>

                {authError && (
                  <div className="alert alert-danger py-2 small" role="alert">
                    {authError}
                  </div>
                )}

                {authTab === 'login' ? (
                  <form onSubmit={handleLoginSubmit} noValidate>
                    <div className="mb-3">
                      <label htmlFor="portal-login-email" className="form-label fw-semibold">
                        Correo electrónico
                      </label>
                      <input
                        id="portal-login-email"
                        type="email"
                        className="form-control textech-input"
                        placeholder="usuario@empresa.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div className="mb-4">
                      <label htmlFor="portal-login-password" className="form-label fw-semibold">
                        Contraseña
                      </label>
                      <input
                        id="portal-login-password"
                        type="password"
                        className="form-control textech-input"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-textech w-100 py-2"
                      disabled={authSubmitting}
                    >
                      {authSubmitting ? 'Verificando…' : 'Entrar al Catálogo Extendido'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} noValidate>
                    <div className="mb-3">
                      <label htmlFor="portal-reg-name" className="form-label fw-semibold">
                        Nombre completo <span className="text-danger">*</span>
                      </label>
                      <input
                        id="portal-reg-name"
                        type="text"
                        className="form-control textech-input"
                        placeholder="Ej. Andrés Restrepo"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        autoComplete="name"
                        required
                      />
                    </div>
                    <div className="row g-3 mb-3">
                      <div className="col-12 col-sm-6">
                        <label htmlFor="portal-reg-email" className="form-label fw-semibold">
                          Correo electrónico <span className="text-danger">*</span>
                        </label>
                        <input
                          id="portal-reg-email"
                          type="email"
                          className="form-control textech-input"
                          placeholder="usuario@empresa.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          autoComplete="email"
                          required
                        />
                      </div>
                      <div className="col-12 col-sm-6">
                        <label htmlFor="portal-reg-phone" className="form-label fw-semibold">
                          Teléfono (opcional)
                        </label>
                        <input
                          id="portal-reg-phone"
                          type="tel"
                          className="form-control textech-input"
                          placeholder="+57 300 123 4567"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          autoComplete="tel"
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label htmlFor="portal-reg-password" className="form-label fw-semibold mb-0">
                          Crear nueva contraseña <span className="text-danger">*</span>
                        </label>
                        <button
                          type="button"
                          className="btn btn-outline-textech btn-sm py-1 px-2"
                          onClick={handleGenerateRegPassword}
                        >
                          Generar contraseña segura
                        </button>
                      </div>
                      <div className="input-group">
                        <input
                          id="portal-reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          className="form-control textech-input"
                          placeholder="Mínimo 8 caracteres"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                        >
                          {showRegPassword ? 'Ocultar' : 'Ver'}
                        </button>
                      </div>
                    </div>

                    <div className="mb-4">
                      <label htmlFor="portal-reg-confirm" className="form-label fw-semibold">
                        Confirmar contraseña <span className="text-danger">*</span>
                      </label>
                      <input
                        id="portal-reg-confirm"
                        type={showRegPassword ? 'text' : 'password'}
                        className="form-control textech-input"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-textech w-100 py-2"
                      disabled={authSubmitting}
                    >
                      {authSubmitting ? 'Creando cuenta…' : 'Registrarme y Acceder'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Vista exclusiva del usuario autenticado: SOLO Sección de Productos y Sección de Gestionar Pedido
  return (
    <MainLayout>
      <div className="container py-4 py-md-5">
        {/* Encabezado de usuario con acceso exclusivo a sus dos secciones */}
        <div className="card border rounded-4 p-4 bg-white mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="small text-muted">
                Sesión de usuario · {user.email}
              </div>
              <h1 className="fs-3 fw-bold mb-0">
                Bienvenido, <span className="text-textech-primary">{user.fullName}</span>
              </h1>
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setShowPasswordPanel((prev) => !prev)}
              >
                {showPasswordPanel ? 'Cerrar cambio de clave' : 'Generar o cambiar contraseña'}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={logout}
              >
                Cerrar Sesión
              </button>
            </div>
          </div>

          {showPasswordPanel && (
            <form
              onSubmit={handlePasswordChangeSubmit}
              className="mt-4 pt-3 border-top"
              aria-label="Cambiar o generar nueva contraseña"
            >
              <div className="row g-3 align-items-end">
                <div className="col-12 col-md-3">
                  <label htmlFor="pwd-current" className="form-label small fw-semibold">
                    Contraseña actual
                  </label>
                  <input
                    id="pwd-current"
                    type="password"
                    className="form-control form-control-sm textech-input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="col-12 col-md-4">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label htmlFor="pwd-new" className="form-label small fw-semibold mb-0">
                      Nueva contraseña
                    </label>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-textech-primary text-decoration-none"
                      onClick={handleGenerateNewPassword}
                    >
                      Generar automática
                    </button>
                  </div>
                  <div className="input-group input-group-sm">
                    <input
                      id="pwd-new"
                      type={showNewPwd ? 'text' : 'password'}
                      className="form-control textech-input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowNewPwd((prev) => !prev)}
                    >
                      {showNewPwd ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>
                </div>
                <div className="col-12 col-md-3">
                  <label htmlFor="pwd-confirm" className="form-label small fw-semibold">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    id="pwd-confirm"
                    type={showNewPwd ? 'text' : 'password'}
                    className="form-control form-control-sm textech-input"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="col-12 col-md-2">
                  <button
                    type="submit"
                    className="btn btn-textech btn-sm w-100"
                    disabled={pwdUpdating}
                  >
                    {pwdUpdating ? 'Guardando…' : 'Actualizar'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Únicas 2 secciones permitidas al cliente: Productos y Gestionar Pedido */}
        <div
          className="d-flex flex-wrap gap-2 p-1 bg-light border rounded-3 mb-4"
          role="tablist"
          aria-label="Secciones exclusivas del usuario"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'products'}
            className={`btn px-4 py-2 text-nowrap ${
              activeSection === 'products' ? 'btn-textech' : 'btn-light text-dark'
            }`}
            onClick={() => setActiveSection('products')}
          >
            Productos — Catálogo Extendido ({products.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'orders'}
            className={`btn px-4 py-2 text-nowrap ${
              activeSection === 'orders' ? 'btn-textech' : 'btn-light text-dark'
            }`}
            onClick={() => setActiveSection('orders')}
          >
            Gestionar Pedido ({orders.length})
          </button>
        </div>

        {portalAlert && (
          <div
            ref={alertRef}
            tabIndex={-1}
            role="alert"
            aria-live="assertive"
            className={`alert alert-${portalAlert.type} d-flex justify-content-between align-items-center mb-4`}
          >
            <span>{portalAlert.text}</span>
            <button
              type="button"
              className="btn-close"
              aria-label="Cerrar aviso"
              onClick={() => setPortalAlert(null)}
            />
          </div>
        )}

        {loadingData ? (
          <div className="text-center py-5" role="status" aria-live="polite">
            <div className="spinner-border text-textech-primary" aria-hidden="true" />
            <p className="mt-2 text-muted">Cargando información…</p>
          </div>
        ) : activeSection === 'products' ? (
          /* ── SECCIÓN 1: PRODUCTOS (CATÁLOGO EXTENDIDO) ── */
          <section aria-label="Sección de productos extendida">
            <div className="row g-3 mb-4">
              <div className="col-12 col-md-7">
                <label htmlFor="portal-search" className="visually-hidden">
                  Buscar en catálogo extendido
                </label>
                <input
                  id="portal-search"
                  type="search"
                  className="form-control textech-input"
                  placeholder="Buscar por nombre, SKU, descripción o categoría…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="col-12 col-md-5">
                <label htmlFor="portal-category" className="visually-hidden">
                  Filtrar por categoría
                </label>
                <select
                  id="portal-category"
                  className="form-select textech-input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">Todas las categorías ({products.length} productos)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-4">
              {filteredProducts.map((product) => {
                const minDate = getMinDeliveryDate(product.shippingDays);
                const selectedQty = draftQty[product.id] ?? 1;
                const selectedDate = draftDate[product.id] || minDate;

                return (
                  <div key={product.id} className="col">
                    <article className="card product-card-surface h-100 bg-white shadow-sm">
                      <div className="ratio ratio-4x3 bg-light overflow-hidden">
                        {product.primaryImageUrl && !failedImages[product.id] ? (
                          <img
                            src={product.primaryImageUrl}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-100 h-100 object-fit-cover"
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                            }
                          />
                        ) : (
                          <div className="w-100 h-100 d-flex align-items-center justify-content-center bg-textech-soft text-textech-primary fw-semibold">
                            {product.sku}
                          </div>
                        )}
                      </div>

                      <div className="card-body d-flex flex-column p-4">
                        <div className="small text-muted mb-1">
                          {product.categoryName} · <span className="font-mono-tabular">{product.sku}</span>
                        </div>
                        <h2 className="fs-5 fw-bold text-dark mb-2">{product.name}</h2>
                        <p className="small text-muted mb-3">{product.description}</p>

                        {product.attributes.length > 0 && (
                          <div className="border-top border-bottom py-2 mb-3 small">
                            {product.attributes.map((attr) => (
                              <div key={attr.name} className="d-flex justify-content-between gap-2">
                                <span className="text-muted">{attr.name}:</span>
                                <span className="fw-medium text-dark text-end">{attr.value}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="d-flex justify-content-between align-items-baseline mb-3">
                          <span className="fs-5 fw-bold text-textech-primary font-mono-tabular">
                            {formatCurrency(product.price)}
                          </span>
                          <span className="small text-muted tabular-nums">
                            Stock: {product.stock} · Envío fijo: {product.shippingDays} días hábiles
                          </span>
                        </div>

                        <div className="row g-2 mb-3 mt-auto">
                          <div className="col-5">
                            <label
                              htmlFor={`qty-${product.id}`}
                              className="form-label small fw-semibold mb-1"
                            >
                              Cantidad
                            </label>
                            <input
                              id={`qty-${product.id}`}
                              type="number"
                              min={1}
                              max={Math.max(1, product.stock)}
                              className="form-control form-control-sm textech-input tabular-nums"
                              value={selectedQty}
                              onChange={(e) =>
                                setDraftQty((prev) => ({
                                  ...prev,
                                  [product.id]: Math.max(1, Number(e.target.value) || 1),
                                }))
                              }
                            />
                          </div>
                          <div className="col-7">
                            <label
                              htmlFor={`date-${product.id}`}
                              className="form-label small fw-semibold mb-1"
                            >
                              Fecha deseada
                            </label>
                            <input
                              id={`date-${product.id}`}
                              type="date"
                              min={minDate}
                              className="form-control form-control-sm textech-input tabular-nums"
                              value={selectedDate}
                              onChange={(e) =>
                                setDraftDate((prev) => ({
                                  ...prev,
                                  [product.id]: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-textech w-100"
                          disabled={product.stock <= 0 || submittingOrderFor === product.id}
                          onClick={() => handleCreateOrder(product)}
                        >
                          {submittingOrderFor === product.id
                            ? 'Registrando pedido…'
                            : product.stock <= 0
                            ? 'Sin stock disponible'
                            : `Solicitar Pedido (${formatCurrency(product.price * selectedQty)})`}
                        </button>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          /* ── SECCIÓN 2: GESTIONAR PEDIDO ── */
          <section aria-label="Sección de gestionar pedido">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
              <div>
                <h2 className="fs-4 fw-bold mb-1">Gestionar Pedido</h2>
                <p className="text-muted small mb-0">
                  Consulta la descripción, categoría, cantidad y tiempo de envío (establecido por Textech, no modificable). Puedes ajustar la cantidad o la fecha en que deseas recibir tu pedido.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-textech btn-sm"
                onClick={() => setActiveSection('products')}
              >
                Agregar otro producto
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="card border rounded-4 p-5 text-center bg-white">
                <h3 className="fs-5 fw-bold mb-2">Aún no tienes pedidos registrados</h3>
                <p className="text-muted mb-4">
                  Ve a la sección de Productos, selecciona la referencia y cantidad que deseas
                  adquirir y fija la fecha de entrega deseada.
                </p>
                <div>
                  <button
                    type="button"
                    className="btn btn-textech px-4"
                    onClick={() => setActiveSection('products')}
                  >
                    Explorar Productos
                  </button>
                </div>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {orders.map((order) => {
                  const minDate = getMinDeliveryDate(order.shippingDays);
                  const currentQty = editQty[order.id] ?? order.quantity;
                  const currentDate = editDate[order.id] ?? order.desiredDeliveryDate;
                  const isLockedOrder =
                    order.status === 'DISPATCHED' || order.status === 'CANCELLED';

                  return (
                    <article
                      key={order.id}
                      className="card border rounded-4 p-4 bg-white shadow-sm"
                    >
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 mb-3 border-bottom">
                        <div>
                          <div className="small text-muted mb-1">
                            Pedido <strong className="font-mono-tabular text-dark">{order.orderNumber}</strong> · Categoría: <strong className="text-dark">{order.categoryName}</strong>
                          </div>
                          <h3 className="fs-5 fw-bold mb-1 text-dark">{order.productName}</h3>
                          <p className="small text-muted mb-0">
                            <strong>Descripción:</strong> {order.productDescription}
                          </p>
                        </div>
                        <div className="text-md-end">
                          <div className="small text-muted">Estado</div>
                          <div className="fw-semibold text-textech-primary mb-1">
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </div>
                          <div className="fs-5 fw-bold font-mono-tabular text-dark">
                            {formatCurrency(order.unitPrice * currentQty)}
                          </div>
                        </div>
                      </div>

                      <div className="row g-3 align-items-end">
                        <div className="col-12 col-sm-6 col-lg-3">
                          <label
                            htmlFor={`order-qty-${order.id}`}
                            className="form-label small fw-semibold"
                          >
                            Cantidad solicitada
                          </label>
                          <input
                            id={`order-qty-${order.id}`}
                            type="number"
                            min={1}
                            disabled={isLockedOrder || updatingOrderId === order.id}
                            className="form-control textech-input tabular-nums"
                            value={currentQty}
                            onChange={(e) =>
                              setEditQty((prev) => ({
                                ...prev,
                                [order.id]: Math.max(1, Number(e.target.value) || 1),
                              }))
                            }
                          />
                        </div>

                        <div className="col-12 col-sm-6 col-lg-3">
                          <label
                            htmlFor={`order-shipping-${order.id}`}
                            className="form-label small fw-semibold"
                          >
                            Tiempo que tarda el envío (Fijo)
                          </label>
                          <input
                            id={`order-shipping-${order.id}`}
                            type="text"
                            readOnly
                            disabled
                            className="form-control bg-light text-muted tabular-nums"
                            value={`${order.shippingDays} días hábiles`}
                            aria-describedby={`shipping-note-${order.id}`}
                          />
                          <div id={`shipping-note-${order.id}`} className="form-text small">
                            Establecido por logística Textech (no editable).
                          </div>
                        </div>

                        <div className="col-12 col-sm-6 col-lg-3">
                          <label
                            htmlFor={`order-date-${order.id}`}
                            className="form-label small fw-semibold"
                          >
                            Fecha deseada del pedido
                          </label>
                          <input
                            id={`order-date-${order.id}`}
                            type="date"
                            min={minDate}
                            disabled={isLockedOrder || updatingOrderId === order.id}
                            className="form-control textech-input tabular-nums"
                            value={currentDate}
                            onChange={(e) =>
                              setEditDate((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                          />
                          <div className="form-text small">
                            Disponible desde {minDate}.
                          </div>
                        </div>

                        <div className="col-12 col-sm-6 col-lg-3 d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-textech flex-grow-1"
                            disabled={isLockedOrder || updatingOrderId === order.id}
                            onClick={() => handleUpdateOrder(order)}
                          >
                            {updatingOrderId === order.id ? 'Guardando…' : 'Guardar'}
                          </button>
                          {!isLockedOrder && (
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleCancelOrder(order)}
                            >
                              Cancelar
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </MainLayout>
  );
};
