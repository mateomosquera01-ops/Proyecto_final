import React, { useState } from 'react';
import { ProductDTO } from '../../types/product';
import { formatCurrency } from '../../utils/formatters';

interface ProductCardProps {
  product: ProductDTO;
  onViewDetail?: (id: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onViewDetail }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      className="card product-card-surface h-100 bg-white shadow-sm"
      aria-label={`Producto: ${product.name}`}
    >
      <div className="ratio ratio-4x3 bg-light overflow-hidden">
        {product.primaryImageUrl && !imgError ? (
          <img
            src={product.primaryImageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-100 h-100 object-fit-cover"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center p-3 text-center bg-textech-soft">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#d93f3f" strokeWidth="1.5" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16M8 4v16M16 4v16" />
            </svg>
            <span className="small fw-semibold text-textech-primary mt-2">{product.sku}</span>
          </div>
        )}
      </div>
      <div className="card-body d-flex flex-column p-3">
        <div className="small text-muted mb-1">
          {product.categoryName} · <span className="font-mono-tabular">{product.sku}</span>
        </div>
        <h3 className="card-title fs-6 fw-bold mb-1 text-dark">{product.name}</h3>
        <p className="card-text text-muted small flex-grow-1 mb-3 lh-sm">
          {product.description.length > 95
            ? `${product.description.slice(0, 95)}…`
            : product.description}
        </p>
        <div className="d-flex justify-content-between align-items-center mt-auto pt-2 border-top small">
          <strong className="text-textech-primary fs-6 font-mono-tabular">
            {formatCurrency(product.price)}
          </strong>
          <span className="text-muted tabular-nums">
            {product.stock > 0 ? `Stock: ${product.stock}` : 'Agotado'} · Envío {product.shippingDays}d
          </span>
        </div>
        {onViewDetail && (
          <button
            type="button"
            className="btn btn-outline-textech btn-sm mt-3 w-100"
            onClick={() => onViewDetail(product.id)}
            aria-label={`Ver detalles de ${product.name}`}
          >
            Ver detalles
          </button>
        )}
      </div>
    </article>
  );
};
