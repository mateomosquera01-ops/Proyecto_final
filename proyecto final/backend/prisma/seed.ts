import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import type { Contract } from '../src/prisma/contract.js';
import contractJson from '../src/prisma/contract.json' with { type: 'json' };

// Cliente Prisma 8 para el seed: mismo contrato emitido, URL por DATABASE_URL.
const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL'] ?? '',
});

async function main() {
  console.log('Iniciando seed de base de datos Textech...');

  // 1. Roles
  const rolesData = [
    { name: 'ADMIN', description: 'Administrador general de la plataforma Textech' },
    { name: 'DISTRIBUTOR', description: 'Distribuidor mayorista interesado en catálogo textil' },
    { name: 'DESIGNER', description: 'Diseñador de moda y confección' },
    { name: 'BUYER', description: 'Comprador corporativo o minorista' },
  ];

  const roles: Record<string, { id: string; name: string }> = {};
  for (const r of rolesData) {
    const existing = await db.orm.public.Role.where({ name: r.name }).first();
    const role = existing
      ? await db.orm.public.Role.where({ id: existing.id }).update({ description: r.description })
      : await db.orm.public.Role.create({ id: randomUUID(), name: r.name, description: r.description });
    roles[r.name] = { id: role.id, name: role.name };
  }

  // 2. Permisos
  const permissionsData = [
    { code: 'products:read', description: 'Ver productos del catálogo' },
    { code: 'products:write', description: 'Crear, editar y eliminar productos' },
    { code: 'leads:read', description: 'Consultar leads captados' },
    { code: 'leads:write', description: 'Actualizar estado de leads' },
    { code: 'catalogs:manage', description: 'Administrar catálogos digitales' },
    { code: 'users:manage', description: 'Gestionar usuarios y roles' },
  ];

  for (const p of permissionsData) {
    const existing = await db.orm.public.Permission.where({ code: p.code }).first();
    const perm = existing
      ? await db.orm.public.Permission.where({ id: existing.id }).update({ description: p.description })
      : await db.orm.public.Permission.create({ id: randomUUID(), code: p.code, description: p.description });

    const link = await db.orm.public.RolePermission
      .where({ roleId: roles.ADMIN.id, permissionId: perm.id })
      .first();
    if (!link) {
      await db.orm.public.RolePermission.create({
        id: randomUUID(),
        roleId: roles.ADMIN.id,
        permissionId: perm.id,
      });
    }
  }

  // 3. Usuario Administrador inicial
  const adminPasswordHash = await bcrypt.hash('TextechAdmin2026!', 10);
  const adminExisting = await db.orm.public.User.where({ email: 'admin@textech.com' }).first();
  const adminUser = adminExisting
    ? adminExisting
    : await db.orm.public.User.create({
        id: randomUUID(),
        email: 'admin@textech.com',
        fullName: 'Administrador Textech',
        passwordHash: adminPasswordHash,
        isActive: true,
      });

  const adminRoleLink = await db.orm.public.UserRole
    .where({ userId: adminUser.id, roleId: roles.ADMIN.id })
    .first();
  if (!adminRoleLink) {
    await db.orm.public.UserRole.create({
      id: randomUUID(),
      userId: adminUser.id,
      roleId: roles.ADMIN.id,
    });
  }

  // 4. Categorías Textiles (con jerarquía parent_id)
  async function upsertCategory(
    slug: string,
    data: { name: string; description: string; parentId?: string },
  ) {
    const existing = await db.orm.public.Category.where({ slug }).first();
    if (existing) return existing;
    return db.orm.public.Category.create({ id: randomUUID(), slug, ...data });
  }

  const catTelas = await upsertCategory('telas-tecnicas', {
    name: 'Telas Técnicas',
    description: 'Tejidos de alto rendimiento para confección industrial y deportiva.',
  });

  const catSastreria = await upsertCategory('sastreria-y-trajes', {
    name: 'Sastrería y Trajes',
    description: 'Prendas ejecutivas y tejidos finos de lana fría y lino.',
  });

  const catDeportiva = await upsertCategory('ropa-deportiva-dryfit', {
    name: 'Ropa Deportiva DryFit',
    description: 'Prendas con control de humedad y protección UV.',
    parentId: catTelas.id,
  });

  // 5. Atributos textiles
  async function upsertAttribute(name: string, unit: string) {
    const existing = await db.orm.public.Attribute.where({ name }).first();
    if (existing) return existing;
    return db.orm.public.Attribute.create({ id: randomUUID(), name, unit });
  }

  const attrComposicion = await upsertAttribute('Composición', '%');
  const attrGramaje = await upsertAttribute('Gramaje', 'g/m²');

  // 6. Productos Textiles iniciales
  const productsSeed = [
    {
      sku: 'TXT-SAS-001',
      name: 'Traje Ejecutivo Slim Fit Lana Fría',
      description: 'Traje de dos piezas confeccionado en lana fría transpirable con acabado antiarrugas.',
      price: '420.00',
      stock: 45,
      status: 'ACTIVE',
      categoryId: catSastreria.id,
      composicion: '80% Lana Virgen, 20% Poliéster Técnico',
      gramaje: '240',
      imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'TXT-TEC-002',
      name: 'Chaqueta Impermeable Ripstop Pro',
      description: 'Chaqueta técnica con membrana hidrofóbica y costuras termoselladas.',
      price: '185.50',
      stock: 120,
      status: 'ACTIVE',
      categoryId: catTelas.id,
      composicion: '100% Poliamida Ripstop',
      gramaje: '165',
      imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'TXT-DEP-003',
      name: 'Camiseta Técnica Microfibra UV50+',
      description: 'Prenda ligera de secado rápido diseñada para alto desempeño deportivo.',
      price: '48.00',
      stock: 300,
      status: 'ACTIVE',
      categoryId: catDeportiva.id,
      composicion: '92% Poliéster Reciclado, 8% Elastano',
      gramaje: '135',
      imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'TXT-SAS-004',
      name: 'Blazer Corporativo Lino-Algodón',
      description: 'Blazer estructurado de corte moderno ideal para uniformes ejecutivos.',
      price: '260.00',
      stock: 75,
      status: 'ACTIVE',
      categoryId: catSastreria.id,
      composicion: '55% Lino Europeo, 45% Algodón Peinado',
      gramaje: '210',
      imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const createdProductIds: string[] = [];

  for (const p of productsSeed) {
    const existingProduct = await db.orm.public.Product.where({ sku: p.sku }).first();
    const productId = existingProduct
      ? (
          await db.orm.public.Product.where({ id: existingProduct.id }).update({
            name: p.name,
            description: p.description,
            price: p.price,
            stock: p.stock,
            status: p.status,
            categoryId: p.categoryId,
          })
        ).id
      : (
          await db.orm.public.Product.create({
            id: randomUUID(),
            sku: p.sku,
            name: p.name,
            description: p.description,
            price: p.price,
            stock: p.stock,
            status: p.status,
            categoryId: p.categoryId,
          })
        ).id;
    createdProductIds.push(productId);

    for (const attribute of [
      { attributeId: attrComposicion.id, value: p.composicion },
      { attributeId: attrGramaje.id, value: p.gramaje },
    ]) {
      const existingLink = await db.orm.public.ProductAttribute
        .where({ productId, attributeId: attribute.attributeId })
        .first();
      if (existingLink) {
        await db.orm.public.ProductAttribute
          .where({ id: existingLink.id })
          .update({ value: attribute.value });
      } else {
        await db.orm.public.ProductAttribute.create({
          id: randomUUID(),
          productId,
          attributeId: attribute.attributeId,
          value: attribute.value,
        });
      }
    }

    const existingImages = await db.orm.public.ProductImage
      .where({ productId })
      .aggregate((aggregate) => ({ total: aggregate.count() }));
    if (existingImages.total === 0) {
      await db.orm.public.ProductImage.create({
        id: randomUUID(),
        productId,
        url: p.imageUrl,
        altText: p.name,
        isPrimary: true,
        sortOrder: 1,
      });
    }
  }

  // 7. Catálogo Digital Corporativo
  const catalogSlug = 'catalogo-textech-2026';
  const existingCatalog = await db.orm.public.Catalog.where({ slug: catalogSlug }).first();
  const catalog = existingCatalog
    ? existingCatalog
    : await db.orm.public.Catalog.create({
        id: randomUUID(),
        title: 'Catálogo Textech Colección 2026',
        slug: catalogSlug,
        description: 'Portafolio oficial de prendas ejecutivas, textiles técnicos y línea deportiva.',
        season: '2026',
        pdfUrl: 'https://textech.example.com/catalogos/textech-2026.pdf',
        isActive: true,
      });

  for (let i = 0; i < createdProductIds.length; i++) {
    const existingItem = await db.orm.public.CatalogProduct
      .where({ catalogId: catalog.id, productId: createdProductIds[i] })
      .first();
    if (existingItem) {
      await db.orm.public.CatalogProduct
        .where({ id: existingItem.id })
        .update({ sortOrder: i + 1 });
    } else {
      await db.orm.public.CatalogProduct.create({
        id: randomUUID(),
        catalogId: catalog.id,
        productId: createdProductIds[i],
        sortOrder: i + 1,
      });
    }
  }

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error('Error ejecutando seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    process.exit(0);
  });
