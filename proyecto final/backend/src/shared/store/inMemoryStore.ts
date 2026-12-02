import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';
import { env } from '../../config/environment';

export interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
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
  shippingDays: number;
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
  phone: string;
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

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'DISPATCHED'
  | 'CANCELLED';

export interface StoredOrder {
  id: string;
  orderNumber: string;
  userId: string;
  userEmail: string;
  userName: string;
  productId: string;
  productName: string;
  productDescription: string;
  categoryName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  shippingDays: number;
  desiredDeliveryDate: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VisitorDayPoint {
  date: string;
  label: string;
  visitors: number;
  catalogViews: number;
}

const now = new Date().toISOString();

const catTelasId = randomUUID();
const catSastreriaId = randomUUID();
const catDeportivaId = randomUUID();
const catUniformesId = randomUUID();
const catInsumosId = randomUUID();

const categories: StoredCategory[] = [
  {
    id: catTelasId,
    name: 'Telas Técnicas',
    slug: 'telas-tecnicas',
    description: 'Tejidos de alto rendimiento para confección industrial y exterior.',
    parentId: null,
  },
  {
    id: catSastreriaId,
    name: 'Sastrería y Trajes',
    slug: 'sastreria-y-trajes',
    description: 'Prendas ejecutivas y tejidos finos de lana fría y lino europeo.',
    parentId: null,
  },
  {
    id: catDeportivaId,
    name: 'Ropa Deportiva DryFit',
    slug: 'ropa-deportiva-dryfit',
    description: 'Prendas con control de humedad, microfibra y protección UV.',
    parentId: catTelasId,
  },
  {
    id: catUniformesId,
    name: 'Uniformes Corporativos',
    slug: 'uniformes-corporativos',
    description: 'Dotación empresarial duradera con acabados antifluidos y antiarrugas.',
    parentId: null,
  },
  {
    id: catInsumosId,
    name: 'Tejidos e Insumos Especiales',
    slug: 'tejidos-e-insumos',
    description: 'Rollos textiles certificados por metro y acabados industriales.',
    parentId: null,
  },
];

const IMG_TAILORING = '/images/benefit_quality_tailoring.jpg';
const IMG_SPORT = '/images/benefit_sport_performance.jpg';
const IMG_CATALOG = '/images/benefit_digital_catalog.jpg';
const IMG_STOCK = '/images/benefit_stock_logistics.jpg';
const IMG_SHOWROOM = '/images/hero_textech_showroom.jpg';

const products: StoredProduct[] = [
  {
    id: randomUUID(),
    sku: 'TXT-SAS-001',
    name: 'Traje Ejecutivo Slim Fit Lana Fría',
    description: 'Traje de dos piezas confeccionado en lana fría transpirable con acabado antiarrugas y forro satinado.',
    price: 420.0,
    stock: 45,
    shippingDays: 5,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: IMG_SHOWROOM,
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
    description: 'Chaqueta técnica con membrana hidrofóbica de 10.000 mm, capucha oculta y costuras termoselladas.',
    price: 185.5,
    stock: 120,
    shippingDays: 3,
    status: 'ACTIVE',
    categoryId: catTelasId,
    categoryName: 'Telas Técnicas',
    primaryImageUrl: IMG_SPORT,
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
    description: 'Prenda ligera de secado rápido diseñada para alto desempeño deportivo con paneles de ventilación.',
    price: 48.0,
    stock: 300,
    shippingDays: 2,
    status: 'ACTIVE',
    categoryId: catDeportivaId,
    categoryName: 'Ropa Deportiva DryFit',
    primaryImageUrl: IMG_SPORT,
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
    description: 'Blazer estructurado de corte moderno con doble abertura posterior ideal para uniformes ejecutivos.',
    price: 260.0,
    stock: 75,
    shippingDays: 4,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: IMG_TAILORING,
    attributes: [
      { name: 'Composición', value: '55% Lino Europeo, 45% Algodón Peinado', unit: '%' },
      { name: 'Gramaje', value: '210', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-UNI-005',
    name: 'Camisa Oxford Antifluido Corporativa',
    description: 'Camisa de dotación ejecutiva con tratamiento repelente a líquidos y cuello fusionado de alta durabilidad.',
    price: 58.0,
    stock: 220,
    shippingDays: 2,
    status: 'ACTIVE',
    categoryId: catUniformesId,
    categoryName: 'Uniformes Corporativos',
    primaryImageUrl: IMG_SHOWROOM,
    attributes: [
      { name: 'Composición', value: '65% Algodón Pima, 35% Poliéster', unit: '%' },
      { name: 'Gramaje', value: '155', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-UNI-006',
    name: 'Pantalón Chino Stretch Empresarial',
    description: 'Pantalón ergonómico con 4% elastano, pretina reforzada y resistencia a múltiples ciclos de lavado.',
    price: 74.0,
    stock: 180,
    shippingDays: 3,
    status: 'ACTIVE',
    categoryId: catUniformesId,
    categoryName: 'Uniformes Corporativos',
    primaryImageUrl: IMG_TAILORING,
    attributes: [
      { name: 'Composición', value: '96% Algodón Sarga, 4% Elastano', unit: '%' },
      { name: 'Gramaje', value: '250', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-TEC-007',
    name: 'Chaleco Térmico Softshell Tricapa',
    description: 'Chaleco cortaviento con membrana transpirable e interior en micropolar para operaciones logísticas y corporativas.',
    price: 112.0,
    stock: 95,
    shippingDays: 3,
    status: 'ACTIVE',
    categoryId: catTelasId,
    categoryName: 'Telas Técnicas',
    primaryImageUrl: IMG_SPORT,
    attributes: [
      { name: 'Composición', value: '94% Poliéster Softshell, 6% Spandex', unit: '%' },
      { name: 'Gramaje', value: '310', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-INS-008',
    name: 'Rollo Tela Antifluido Lafayette 50m',
    description: 'Rollo textil técnico de 1.50m de ancho con barrera antifluido certificada para confección de uniformes.',
    price: 390.0,
    stock: 40,
    shippingDays: 4,
    status: 'ACTIVE',
    categoryId: catInsumosId,
    categoryName: 'Tejidos e Insumos Especiales',
    primaryImageUrl: IMG_CATALOG,
    attributes: [
      { name: 'Rendimiento', value: '50 Metros x 1.50m Ancho', unit: 'm' },
      { name: 'Gramaje', value: '180', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-DEP-009',
    name: 'Sudadera Training Termorreguladora',
    description: 'Conjunto deportivo de tejido técnico bi-elástico con bolsillos con cremallera sellada y secado rápido.',
    price: 132.0,
    stock: 110,
    shippingDays: 3,
    status: 'ACTIVE',
    categoryId: catDeportivaId,
    categoryName: 'Ropa Deportiva DryFit',
    primaryImageUrl: IMG_SPORT,
    attributes: [
      { name: 'Composición', value: '88% Poliamida, 12% Elastano', unit: '%' },
      { name: 'Gramaje', value: '220', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-SAS-010',
    name: 'Abrigo Tres Cuartos Paño Italiano',
    description: 'Abrigo ejecutivo de corte sastre con solapa clásica y tejido compacto térmico de alta caída.',
    price: 495.0,
    stock: 28,
    shippingDays: 7,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: IMG_SHOWROOM,
    attributes: [
      { name: 'Composición', value: '75% Lana Merino, 25% Poliamida', unit: '%' },
      { name: 'Gramaje', value: '420', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-UNI-011',
    name: 'Polo Piqué Institucional Mercerizado',
    description: 'Camiseta polo corporativa en algodón mercerizado que conserva su color y forma tras más de 80 lavados.',
    price: 42.0,
    stock: 350,
    shippingDays: 2,
    status: 'ACTIVE',
    categoryId: catUniformesId,
    categoryName: 'Uniformes Corporativos',
    primaryImageUrl: IMG_STOCK,
    attributes: [
      { name: 'Composición', value: '100% Algodón Peinado Piqué', unit: '%' },
      { name: 'Gramaje', value: '215', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-TEC-012',
    name: 'Parka Alta Visibilidad Ignífuga',
    description: 'Prenda técnica industrial con cintas reflectivas segmentadas y tejido retardante a la llama.',
    price: 245.0,
    stock: 60,
    shippingDays: 5,
    status: 'ACTIVE',
    categoryId: catTelasId,
    categoryName: 'Telas Técnicas',
    primaryImageUrl: IMG_STOCK,
    attributes: [
      { name: 'Norma', value: 'NFPA 2112 / EN ISO 11612', unit: 'ISO' },
      { name: 'Gramaje', value: '295', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-INS-013',
    name: 'Rollo Gabardina Stretch Sastrería 40m',
    description: 'Tejido de diagonal marcada con recuperación elástica superior para confección de trajes y blazers.',
    price: 460.0,
    stock: 32,
    shippingDays: 4,
    status: 'ACTIVE',
    categoryId: catInsumosId,
    categoryName: 'Tejidos e Insumos Especiales',
    primaryImageUrl: IMG_TAILORING,
    attributes: [
      { name: 'Composición', value: '68% Poliéster, 29% Viscosa, 3% Elastano', unit: '%' },
      { name: 'Gramaje', value: '275', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-DEP-014',
    name: 'Licra Compresiva Alto Rendimiento',
    description: 'Malla deportiva de compresión graduada con costuras planas antifricción y filtro solar UPF 50+.',
    price: 64.0,
    stock: 190,
    shippingDays: 2,
    status: 'ACTIVE',
    categoryId: catDeportivaId,
    categoryName: 'Ropa Deportiva DryFit',
    primaryImageUrl: IMG_SPORT,
    attributes: [
      { name: 'Composición', value: '78% Nylon Econyl, 22% Lycra Sport', unit: '%' },
      { name: 'Gramaje', value: '230', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-SAS-015',
    name: 'Chaleco Sastre Ejecutivo Cuatro Botones',
    description: 'Chaleco formal de sastrería con espalda en tafeta regulable para completar conjuntos corporativos de tres piezas.',
    price: 138.0,
    stock: 65,
    shippingDays: 4,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: IMG_TAILORING,
    attributes: [
      { name: 'Composición', value: '70% Lana Fría, 30% Poliéster', unit: '%' },
      { name: 'Gramaje', value: '235', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-UNI-016',
    name: 'Bata Clínica y Laboratorio Antibacterial',
    description: 'Bata con acabado antimicrobiano de iones de plata, resistencia al cloro y bolsillos reforzados.',
    price: 68.0,
    stock: 210,
    shippingDays: 2,
    status: 'ACTIVE',
    categoryId: catUniformesId,
    categoryName: 'Uniformes Corporativos',
    primaryImageUrl: IMG_CATALOG,
    attributes: [
      { name: 'Composición', value: '65% Poliéster, 35% Algodón', unit: '%' },
      { name: 'Gramaje', value: '195', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-INS-017',
    name: 'Rollo Malla DryFit Microperforada 60m',
    description: 'Tejido técnico transpirable para sublimación y confección de uniformes deportivos de clubes.',
    price: 340.0,
    stock: 50,
    shippingDays: 3,
    status: 'ACTIVE',
    categoryId: catInsumosId,
    categoryName: 'Tejidos e Insumos Especiales',
    primaryImageUrl: IMG_CATALOG,
    attributes: [
      { name: 'Rendimiento', value: '60 Metros x 1.60m Ancho', unit: 'm' },
      { name: 'Gramaje', value: '140', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-TEC-018',
    name: 'Cortavientos Ultraligero Packable',
    description: 'Chaqueta rompevientos plegable en su propio bolsillo con tratamiento DWR repelente al agua y viento.',
    price: 118.0,
    stock: 145,
    shippingDays: 3,
    status: 'ACTIVE',
    categoryId: catTelasId,
    categoryName: 'Telas Técnicas',
    primaryImageUrl: IMG_SPORT,
    attributes: [
      { name: 'Composición', value: '100% Nylon Micro-Ripstop 20D', unit: '%' },
      { name: 'Gramaje', value: '75', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-DEP-019',
    name: 'Short Deportivo Dual-Layer Pro',
    description: 'Pantaloneta con forro interno de soporte ergonómico, cintura elástica respirable y bolsillo posterior.',
    price: 54.0,
    stock: 260,
    shippingDays: 2,
    status: 'ACTIVE',
    categoryId: catDeportivaId,
    categoryName: 'Ropa Deportiva DryFit',
    primaryImageUrl: IMG_SPORT,
    attributes: [
      { name: 'Composición', value: '90% Poliéster Mecánico, 10% Elastano', unit: '%' },
      { name: 'Gramaje', value: '145', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-SAS-020',
    name: 'Pantalón Sastre Pinza Italiana',
    description: 'Pantalón de vestir con caída impecable, pretina interior antideslizante y acabado resistente a arrugas.',
    price: 155.0,
    stock: 90,
    shippingDays: 4,
    status: 'ACTIVE',
    categoryId: catSastreriaId,
    categoryName: 'Sastrería y Trajes',
    primaryImageUrl: IMG_TAILORING,
    attributes: [
      { name: 'Composición', value: '78% Lana Super 110s, 22% Poliéster', unit: '%' },
      { name: 'Gramaje', value: '230', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-UNI-021',
    name: 'Overol Industrial Twill Reforzado',
    description: 'Overol completo con triple costura de seguridad, refuerzo en rodillas y cierre bidireccional metálico.',
    price: 129.0,
    stock: 130,
    shippingDays: 5,
    status: 'ACTIVE',
    categoryId: catUniformesId,
    categoryName: 'Uniformes Corporativos',
    primaryImageUrl: IMG_STOCK,
    attributes: [
      { name: 'Composición', value: '100% Algodón Drill Sanforizado', unit: '%' },
      { name: 'Gramaje', value: '320', unit: 'g/m²' },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: randomUUID(),
    sku: 'TXT-INS-022',
    name: 'Rollo Lino Europeo Pre-Lavado 35m',
    description: 'Lino natural suavizado enzimáticamente para camisería de verano y sastrería ligera de diseñador.',
    price: 520.0,
    stock: 25,
    shippingDays: 6,
    status: 'ACTIVE',
    categoryId: catInsumosId,
    categoryName: 'Tejidos e Insumos Especiales',
    primaryImageUrl: IMG_CATALOG,
    attributes: [
      { name: 'Composición', value: '100% Lino Certificado Europeo', unit: '%' },
      { name: 'Gramaje', value: '175', unit: 'g/m²' },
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
    phone: '+57 315 482 1904',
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
    phone: '+57 301 774 8821',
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
const orders: StoredOrder[] = [];

// 14-day visitor timeline seeded realistically up to today
function buildInitialVisitorTimeline(): VisitorDayPoint[] {
  const baseCounts = [142, 168, 155, 189, 214, 176, 134, 228, 254, 241, 279, 308, 292, 326];
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const points: VisitorDayPoint[] = [];
  const today = new Date();
  for (let i = baseCounts.length - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
    const visitors = baseCounts[baseCounts.length - 1 - i];
    points.push({
      date: iso,
      label,
      visitors,
      catalogViews: Math.round(visitors * 0.68),
    });
  }
  return points;
}

const visitorTimeline: VisitorDayPoint[] = buildInitialVisitorTimeline();

export function recordSiteVisit(): VisitorDayPoint[] {
  const todayIso = new Date().toISOString().slice(0, 10);
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const d = new Date();
  const label = `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
  const last = visitorTimeline[visitorTimeline.length - 1];
  if (last && last.date === todayIso) {
    last.visitors += 1;
    last.catalogViews += 1;
  } else {
    visitorTimeline.push({
      date: todayIso,
      label,
      visitors: 1,
      catalogViews: 1,
    });
    if (visitorTimeline.length > 14) {
      visitorTimeline.shift();
    }
  }
  return visitorTimeline;
}

export async function upsertCatalogUserInMemory(input: {
  email: string;
  fullName: string;
  phone?: string;
  roleName: string;
}): Promise<StoredUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    existing.fullName = input.fullName;
    if (input.phone) existing.phone = input.phone;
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
    phone: input.phone,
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
  orders,
  visitorTimeline,
};
