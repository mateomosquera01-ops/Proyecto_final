import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';
import { env } from '../../config/environment';

export interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  roles: string[];
  isActive: boolean;
  createdAt: string;
}

export interface StoredCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
}

export interface StoredProductAttribute {
  name: string;
  value: string;
  unit: string | null;
}

export interface StoredProduct {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  status: string;
  categoryId: string;
  categoryName: string;
  primaryImageUrl: string | null;
  attributes: StoredProductAttribute[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredLead {
  id: string;
  fullName: string;
  email: string;
  interestRole: string;
  message: string;
  status: string;
  source: string;
  catalogDispatched: boolean;
  consentGiven: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCatalog {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  season: string | null;
  pdfUrl: string | null;
  isActive: boolean;
  productCount: number;
}

export interface StoredInquiry {
  id: string;
  productId: string | null;
  contactName: string;
  contactEmail: string;
  quantity: number;
  notes: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const now = new Date().toISOString();

const catTelasId = randomUUID();
const catSastreriaId = randomUUID();
const catDeportivaId = randomUUID();

const categories: StoredCategory[] = [
  {
    id: catTelasId,
    name: 'Telas Técnicas',
    slug: 'telas-tecnicas',
    description: 'Tejidos de alto rendimiento para confección industrial y deportiva.',
    parentId: null,
  },
  {
    id: catSastreriaId,
    name: 'Sastrería y Trajes',
    slug: 'sastreria-y-trajes',
    description: 'Prendas ejecutivas y tejidos finos de lana fría y lino.',
    parentId: null,
  },
  {
    id: catDeportivaId,
    name: 'Ropa Deportiva DryFit',
    slug: 'ropa-deportiva-dryfit',
    description: 'Prendas con control de humedad y protección UV.',
    parentId: catTelasId,
  },
];

const products: StoredProduct[] = [
  {
    id: randomUUID(),
    sku: 'TXT-SAS-001',
    name: 'Traje Ejecutivo Slim Fit Lana Fría',
    description: 'Traje de dos piezas confeccionado en lana fría transpirable con acabado antiarrugas.',
    price: 420.0,
    stock: 45,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80',
    attributes: [
      { name: 'Composición', value: '80% Lana Virgen, 20% Poliéster Técnico', unit: '%' },
      { name: 'Gramaje', value: '240', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-TEC-002',
    name: 'Chaqueta Impermeable Ripstop Pro',
    description: 'Chaqueta técnica con membrana hidrofóbica y costuras termoselladas.',
    price: 185.5,
    stock: 120,
    status: 'ACTIVE',
    categoryId: catTelasId,
    categoryName: 'Telas Técnicas',
    primaryImageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    attributes: [
      { name: 'Composición', value: '100% Poliamida Ripstop', unit: '%' },
      { name: 'Gramaje', value: '165', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-DEP-003',
    name: 'Camiseta Técnica Microfibra UV50+',
    description: 'Prenda ligera de secado rápido diseñada para alto desempeño deportivo.',
    price: 48.0,
    stock: 300,
    status: 'ACTIVE',
    categoryId: catDeportivaId,
    categoryName: 'Ropa Deportiva DryFit',
    primaryImageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    attributes: [
      { name: 'Composición', value: '92% Poliéster Reciclado, 8% Elastano', unit: '%' },
      { name: 'Gramaje', value: '135', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-SAS-004',
    name: 'Blazer Corporativo Lino-Algodón',
    description: 'Blazer estructurado de corte moderno ideal para uniformes ejecutivos.',
    price: 260.0,
    stock: 75,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    attributes: [
      { name: 'Composición', value: '55% Lino Europeo, 45% Algodón Peinado', unit: '%' },
      { name: 'Gramaje', value: '210', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
];

const users: StoredUser[] = [];

if (env.adminPassword) {
  users.push({
    id: randomUUID(),
    email: env.adminEmail || 'admin@textech.com',
    fullName: 'Administrador Textech',
    passwordHash: bcrypt.hashSync(env.adminPassword, 10),
    roles: ['ADMIN'],
    isActive: true,
    createdAt: now,
  });
}

const leads: StoredLead[] = [
  {
    id: randomUUID(),
    fullName: 'Carlos Mendoza',
    email: 'cmendoza@confeccionesandinas.com',
    interestRole: 'DISTRIBUTOR',
    message: 'Interesado en precios mayoristas para dotación ejecutiva y telas Ripstop.',
    status: 'NEW',
    source: 'LANDING_FORM',
    catalogDispatched: true,
    consentGiven: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    fullName: 'Laura Gómez',
    email: 'laura.gomez@ateliermoda.co',
    interestRole: 'DESIGNER',
    message: 'Solicito catálogo técnico con especificaciones de gramaje y composición.',
    status: 'CONTACTED',
    source: 'LANDING_FORM',
    catalogDispatched: true,
    consentGiven: true,
    createdAt: now,
    updatedAt: now,
  },
];

const catalogs: StoredCatalog[] = [
  {
    id: randomUUID(),
    title: 'Catálogo Textech Colección 2026',
    slug: 'catalogo-textech-2026',
    description: 'Portafolio oficial de prendas ejecutivas, textiles técnicos y línea deportiva.',
    season: '2026',
    pdfUrl: 'https://textech.example.com/catalogos/textech-2026.pdf',
    isActive: true,
    productCount: products.length,
  },
];

const inquiries: StoredInquiry[] = [];

export async function upsertCatalogUserInMemory(input: {
  email: string;
  fullName: string;
  roleName: string;
}): Promise<StoredUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    existing.fullName = input.fullName;
    if (!existing.roles.includes(input.roleName)) {
      existing.roles.push(input.roleName);
    }
    return existing;
  }

  const placeholderHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
  const created: StoredUser = {
    id: randomUUID(),
    email: normalizedEmail,
    fullName: input.fullName,
    passwordHash: placeholderHash,
    roles: [input.roleName],
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  users.unshift(created);
  return created;
}

export const inMemoryStore = {
  users,
  categories,
  products,
  leads,
  catalogs,
  inquiries,
};
