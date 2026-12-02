import React, { useEffect, useState } from 'react';
import { analyticsService } from '../../services/analyticsService';
import { VisitorAnalyticsDTO } from '../../types/analytics';

let visitTrackedInSession = false;

export const VisitorChartSection: React.FC = () => {
  const [data, setData] = useState<VisitorAnalyticsDTO | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = visitTrackedInSession
          ? await analyticsService.getVisitors()
          : await analyticsService.trackVisit();
        visitTrackedInSession = true;
        setData(res);
      } catch {
        setError(true);
      }
    };
    load();
  }, []);

  if (error || !data) {
    return (
      <section className="py-5 bg-white" aria-labelledby="visitors-heading">
        <div className="container">
          <div className="card border rounded-4 p-4 text-center text-muted">
            {error
              ? 'No fue posible cargar la estadística de visitantes.'
              : 'Cargando gráfica de visitantes…'}
          </div>
        </div>
      </section>
    );
  }

  const points = data.timeline;
  const maxVal = Math.max(...points.map((p) => p.visitors), 100);
  const yCeiling = Math.ceil(maxVal / 50) * 50;

  const svgWidth = 860;
  const svgHeight = 280;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 42;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const coords = points.map((p, idx) => {
    const x =
      points.length > 1
        ? padLeft + (idx / (points.length - 1)) * plotW
        : padLeft + plotW / 2;
    const y = padTop + plotH - (p.visitors / yCeiling) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const activePoint = hoveredIndex !== null ? coords[hoveredIndex] : coords[coords.length - 1];

  return (
    <section
      id="visitor-analytics-section"
      className="py-5 bg-white border-top"
      aria-labelledby="visitors-heading"
    >
      <div className="container">
        <div className="row align-items-end g-3 mb-4">
          <div className="col-12 col-lg-6">
            <p className="text-uppercase small fw-semibold text-textech-primary mb-1">
              Actividad en la plataforma
            </p>
            <h2 id="visitors-heading" className="fw-bold fs-2 mb-1">
              Visitantes en la página Textech
            </h2>
            <p className="text-muted mb-0">
              Registro diario de compradores, diseñadores y distribuidores que consultan el catálogo.
            </p>
          </div>
          <div className="col-12 col-lg-6">
            <div className="row g-3 text-lg-end">
              <div className="col-4">
                <div className="border rounded-3 p-3 bg-light h-100">
                  <div className="small text-muted">Últimos 14 días</div>
                  <div className="fs-4 fw-bold font-mono-tabular text-dark">
                    {data.totalVisitors.toLocaleString('es-CO')}
                  </div>
                </div>
              </div>
              <div className="col-4">
                <div className="border rounded-3 p-3 bg-light h-100">
                  <div className="small text-muted">Visitantes hoy</div>
                  <div className="fs-4 fw-bold font-mono-tabular text-textech-primary">
                    {data.todayVisitors.toLocaleString('es-CO')}
                  </div>
                </div>
              </div>
              <div className="col-4">
                <div className="border rounded-3 p-3 bg-light h-100">
                  <div className="small text-muted">Variación diaria</div>
                  <div className="fs-4 fw-bold font-mono-tabular text-dark">
                    {data.growthPercent >= 0 ? `+${data.growthPercent}%` : `${data.growthPercent}%`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card border rounded-4 p-3 p-md-4 bg-white">
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
            <div className="small text-muted">
              Detalle seleccionado:{' '}
              <strong className="text-dark">
                {activePoint?.label} ({activePoint?.date})
              </strong>{' '}
              —{' '}
              <span className="font-mono-tabular fw-semibold text-textech-primary">
                {activePoint?.visitors.toLocaleString('es-CO')} visitantes
              </span>{' '}
              ·{' '}
              <span className="font-mono-tabular">
                {activePoint?.catalogViews.toLocaleString('es-CO')} vistas de catálogo
              </span>
            </div>
            <div className="small text-muted">
              Pasa el cursor o selecciona un día para inspeccionar
            </div>
          </div>

          <div className="w-100 overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-100"
              style={{ minWidth: 560, height: 'auto' }}
              role="img"
              aria-label="Gráfica de línea y barras del número de visitantes diarios en la página"
            >
              <defs>
                <linearGradient id="visitorAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d93f3f" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#d93f3f" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = padTop + plotH - ratio * plotH;
                const val = Math.round(yCeiling * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="#e5e7eb"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#6b7280"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Subtle bar background per day */}
              {coords.map((c, idx) => {
                const barW = Math.max(14, (plotW / coords.length) * 0.42);
                const barH = padTop + plotH - c.y;
                const isActive = hoveredIndex === idx;
                return (
                  <rect
                    key={`bar-${c.date}`}
                    x={c.x - barW / 2}
                    y={c.y}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx={4}
                    fill={isActive ? 'rgba(217, 63, 63, 0.28)' : 'rgba(217, 63, 63, 0.1)'}
                  />
                );
              })}

              {/* Area & Line */}
              {areaPath && <path d={areaPath} fill="url(#visitorAreaGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#d93f3f"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Interactive points & X labels */}
              {coords.map((c, idx) => {
                const isActive =
                  hoveredIndex === idx || (hoveredIndex === null && idx === coords.length - 1);
                return (
                  <g
                    key={c.date}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    tabIndex={0}
                    role="button"
                    aria-label={`${c.label}: ${c.visitors} visitantes`}
                    style={{ cursor: 'pointer', outline: 'none' }}
                  >
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isActive ? 6 : 4}
                      fill={isActive ? '#b92b2b' : '#ffffff'}
                      stroke="#d93f3f"
                      strokeWidth="2.5"
                    />
                    <text
                      x={c.x}
                      y={svgHeight - 14}
                      textAnchor="middle"
                      fontSize="11"
                      fill={isActive ? '#111827' : '#6b7280'}
                      fontWeight={isActive ? '700' : '400'}
                    >
                      {c.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};
