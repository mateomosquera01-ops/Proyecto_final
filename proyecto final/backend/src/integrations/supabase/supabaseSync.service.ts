import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import net from 'net';
import { prisma } from '../../config/database';
import { env } from '../../config/environment';

export interface SupabaseUserRecord {
  id: string;
  email: string;
  full_name: string;
  password_hash?: string;
  is_active: boolean;
  created_at?: string;
}

function isSafeSupabaseHttpsUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return false;
    }
    if (net.isIP(host)) {
      if (
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        host === '::1'
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

class SupabaseSyncService {
  private get hasRestConfig(): boolean {
    return Boolean(
      env.supabaseUrl &&
        env.supabaseServiceRoleKey &&
        isSafeSupabaseHttpsUrl(env.supabaseUrl),
    );
  }

  private get hasPrismaConfig(): boolean {
    return Boolean(env.databaseUrl);
  }

  private async restRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const isJwtKey = env.supabaseServiceRoleKey.startsWith('eyJ');

    try {
      const headers: Record<string, string> = {
        apikey: env.supabaseServiceRoleKey,
        'Content-Type': 'application/json',
        ...(init.headers as Record<string, string> | undefined),
      };

      if (isJwtKey) {
        headers.Authorization = `Bearer ${env.supabaseServiceRoleKey}`;
      }

      const response = await fetch(`${env.supabaseUrl}/rest/v1${path}`, {
        ...init,
        signal: controller.signal,
        headers,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`Supabase REST ${response.status}: ${errText.slice(0, 200)}`);
      }

      if (response.status === 204) {
        return undefined as T;
      }
      const text = await response.text();
      if (!text) return undefined as T;
      return JSON.parse(text) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureRoleRest(roleName: string): Promise<string | null> {
    const found = await this.restRequest<Array<{ id: string }>>(
      `/roles?name=eq.${encodeURIComponent(roleName)}&select=id&limit=1`,
    );
    if (found[0]?.id) return found[0].id;

    const created = await this.restRequest<Array<{ id: string }>>('/roles', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ name: roleName }),
    });
    return created[0]?.id ?? null;
  }

  private deriveUsername(email: string, suffix = ''): string {
    const local = email.split('@')[0] || 'usuario';
    const base =
      local
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40) || 'usuario';
    return suffix ? `${base}_${suffix}` : base;
  }

  private async insertRestUser(input: {
    email: string;
    fullName: string;
    passwordHash: string;
  }): Promise<string | undefined> {
    const payload = {
      email: input.email,
      username: this.deriveUsername(input.email),
      full_name: input.fullName,
      password_hash: input.passwordHash,
      is_active: true,
    };

    try {
      const inserted = await this.restRequest<SupabaseUserRecord[]>('/users', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
      return inserted[0]?.id;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('23505') && msg.includes('username')) {
        const retryInserted = await this.restRequest<SupabaseUserRecord[]>('/users', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            ...payload,
            username: this.deriveUsername(input.email, randomBytes(3).toString('hex')),
          }),
        });
        return retryInserted[0]?.id;
      }
      throw error;
    }
  }

  async syncCatalogRequestUserAndLead(input: {
    leadId: string;
    fullName: string;
    email: string;
    phone?: string;
    interestRole: string;
    message: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ userSynced: boolean; leadSynced: boolean }> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const cleanPhone = input.phone?.trim() || '';
    const randomPlaceholderSecret = randomBytes(32).toString('hex');
    const placeholderHash = await bcrypt.hash(randomPlaceholderSecret, 10);

    if (this.hasRestConfig) {
      try {
        const existingUsers = await this.restRequest<SupabaseUserRecord[]>(
          `/users?email=eq.${encodeURIComponent(normalizedEmail)}&select=id,email,full_name,is_active&limit=1`,
        );

        let userId: string | undefined = existingUsers[0]?.id;
        if (userId) {
          await this.restRequest(`/users?id=eq.${encodeURIComponent(userId)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              full_name: input.fullName,
              updated_at: new Date().toISOString(),
            }),
          });
        } else {
          userId = await this.insertRestUser({
            email: normalizedEmail,
            fullName: input.fullName,
            passwordHash: placeholderHash,
          });
        }

        const roleId = await this.ensureRoleRest(input.interestRole);
        if (userId && roleId) {
          await this.restRequest('/user_roles?on_conflict=user_id,role_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
            body: JSON.stringify({ user_id: userId, role_id: roleId }),
          });
        }

        const leadPayloadBase = {
          id: input.leadId,
          full_name: input.fullName,
          email: normalizedEmail,
          role_id: roleId,
          message: input.message,
          status: 'NEW',
          source: 'LANDING_FORM',
        };

        try {
          await this.restRequest('/leads', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(
              cleanPhone ? { ...leadPayloadBase, phone: cleanPhone } : leadPayloadBase,
            ),
          });
        } catch (leadErr) {
          const msg = leadErr instanceof Error ? leadErr.message : '';
          if (cleanPhone && msg.includes('phone')) {
            await this.restRequest('/leads', {
              method: 'POST',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({
                ...leadPayloadBase,
                message: `${input.message}\nTeléfono: ${cleanPhone}`,
              }),
            });
          } else {
            throw leadErr;
          }
        }

        await this.restRequest('/consent_logs', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({
            lead_id: input.leadId,
            consent_given: true,
            policy_version: 'v1.0',
            ip_address: input.ipAddress?.slice(0, 64) ?? null,
            user_agent: input.userAgent?.slice(0, 512) ?? null,
          }),
        });

        return { userSynced: true, leadSynced: true };
      } catch (error) {
        console.warn('[SupabaseSync] Error sincronizando vía REST:', error);
      }
    }

    if (this.hasPrismaConfig) {
      try {
        const user = await prisma.user.upsert({
          where: { email: normalizedEmail },
          update: { fullName: input.fullName },
          create: {
            email: normalizedEmail,
            fullName: input.fullName,
            passwordHash: placeholderHash,
            isActive: true,
          },
        });

        const role = await prisma.role.upsert({
          where: { name: input.interestRole },
          update: {},
          create: { name: input.interestRole },
        });

        await prisma.userRole.upsert({
          where: { userId_roleId: { userId: user.id, roleId: role.id } },
          update: {},
          create: { userId: user.id, roleId: role.id },
        });

        await prisma.lead.create({
          data: {
            id: input.leadId,
            fullName: input.fullName,
            email: normalizedEmail,
            roleId: role.id,
            message: input.message,
            status: 'NEW',
            source: 'LANDING_FORM',
          },
        });

        await prisma.consentLog.create({
          data: {
            leadId: input.leadId,
            consentGiven: true,
            policyVersion: 'v1.0',
            ipAddress: input.ipAddress?.slice(0, 64) ?? null,
            userAgent: input.userAgent?.slice(0, 512) ?? null,
          },
        });

        return { userSynced: true, leadSynced: true };
      } catch (error) {
        console.warn('[SupabaseSync] Error sincronizando vía Prisma:', error);
      }
    }

    return { userSynced: false, leadSynced: false };
  }

  async listUsers(): Promise<Array<{
    id: string;
    email: string;
    fullName: string;
    roles: string[];
    isActive: boolean;
    createdAt: string;
  }> | null> {
    if (!this.hasRestConfig) return null;
    try {
      const rows = await this.restRequest<
        Array<{
          id: string;
          email: string;
          full_name: string;
          is_active: boolean;
          created_at: string;
          user_roles?: Array<{ roles: { name: string } | null }>;
        }>
      >('/users?select=id,email,full_name,is_active,created_at,user_roles(roles(name))&order=created_at.desc');

      return rows.map((r) => ({
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        roles: (r.user_roles || [])
          .map((ur) => ur.roles?.name)
          .filter((name): name is string => Boolean(name)),
        isActive: r.is_active,
        createdAt: r.created_at,
      }));
    } catch (error) {
      console.warn('[SupabaseSync] Error listando usuarios vía REST:', error);
      return null;
    }
  }

  async listLeads(): Promise<Array<{
    id: string;
    fullName: string;
    email: string;
    phone: string;
    interestRole: string;
    message: string;
    status: string;
    source: string;
    catalogDispatched: boolean;
    createdAt: string;
  }> | null> {
    if (!this.hasRestConfig) return null;
    try {
      const rows = await this.restRequest<
        Array<{
          id: string;
          full_name: string;
          email: string;
          phone?: string | null;
          message: string;
          status: string;
          source: string;
          created_at: string;
          roles?: { name: string } | null;
        }>
      >('/leads?select=id,full_name,email,message,status,source,created_at,roles(name)&order=created_at.desc');

      return rows.map((r) => {
        const phoneMatch = r.message?.match(/\n?Teléfono:\s*([^\n]+)/i);
        const extractedPhone = r.phone || (phoneMatch ? phoneMatch[1].trim() : '');
        const cleanMsg = phoneMatch
          ? r.message.replace(/\n?Teléfono:\s*[^\n]+/i, '').trim()
          : r.message;

        return {
          id: r.id,
          fullName: r.full_name,
          email: r.email,
          phone: extractedPhone,
          interestRole: r.roles?.name || 'BUYER',
          message: cleanMsg,
          status: r.status,
          source: r.source,
          catalogDispatched: true,
          createdAt: r.created_at,
        };
      });
    } catch (error) {
      console.warn('[SupabaseSync] Error listando leads vía REST:', error);
      return null;
    }
  }

  async updateLeadStatus(id: string, status: string): Promise<boolean> {
    if (!this.hasRestConfig) return false;
    try {
      await this.restRequest(`/leads?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
      });
      return true;
    } catch (error) {
      console.warn('[SupabaseSync] Error actualizando lead en Supabase:', error);
      return false;
    }
  }

  async deleteLead(id: string): Promise<boolean> {
    if (!this.hasRestConfig) return false;
    try {
      await this.restRequest(`/leads?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      return true;
    } catch (error) {
      console.warn('[SupabaseSync] Error eliminando lead en Supabase:', error);
      return false;
    }
  }

  async upsertUserWithRole(input: {
    email: string;
    fullName: string;
    passwordHash: string;
    roleName: string;
  }): Promise<boolean> {
    const normalizedEmail = input.email.trim().toLowerCase();

    if (this.hasRestConfig) {
      try {
        const existingUsers = await this.restRequest<SupabaseUserRecord[]>(
          `/users?email=eq.${encodeURIComponent(normalizedEmail)}&select=id&limit=1`,
        );

        let userId: string | undefined = existingUsers[0]?.id;
        if (userId) {
          await this.restRequest(`/users?id=eq.${encodeURIComponent(userId)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              full_name: input.fullName,
              password_hash: input.passwordHash,
              is_active: true,
              updated_at: new Date().toISOString(),
            }),
          });
        } else {
          userId = await this.insertRestUser({
            email: normalizedEmail,
            fullName: input.fullName,
            passwordHash: input.passwordHash,
          });
        }

        const roleId = await this.ensureRoleRest(input.roleName);
        if (userId && roleId) {
          await this.restRequest('/user_roles?on_conflict=user_id,role_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
            body: JSON.stringify({ user_id: userId, role_id: roleId }),
          });
        }
        return true;
      } catch (error) {
        console.warn('[SupabaseSync] Error guardando usuario vía REST:', error);
      }
    }

    if (this.hasPrismaConfig) {
      try {
        const user = await prisma.user.upsert({
          where: { email: normalizedEmail },
          update: {
            fullName: input.fullName,
            passwordHash: input.passwordHash,
            isActive: true,
          },
          create: {
            email: normalizedEmail,
            fullName: input.fullName,
            passwordHash: input.passwordHash,
            isActive: true,
          },
        });

        const role = await prisma.role.upsert({
          where: { name: input.roleName },
          update: {},
          create: { name: input.roleName },
        });

        await prisma.userRole.upsert({
          where: { userId_roleId: { userId: user.id, roleId: role.id } },
          update: {},
          create: { userId: user.id, roleId: role.id },
        });
        return true;
      } catch (error) {
        console.warn('[SupabaseSync] Error guardando usuario vía Prisma:', error);
      }
    }

    return false;
  }

  async findUserForAuth(email: string): Promise<{
    id: string;
    email: string;
    fullName: string;
    passwordHash: string;
    roles: string[];
    isActive: boolean;
  } | null> {
    const normalizedEmail = email.trim().toLowerCase();

    if (this.hasRestConfig) {
      try {
        const users = await this.restRequest<SupabaseUserRecord[]>(
          `/users?email=eq.${encodeURIComponent(normalizedEmail)}&select=id,email,full_name,password_hash,is_active&limit=1`,
        );
        const u = users[0];
        if (u && u.password_hash) {
          const userRoles = await this.restRequest<
            Array<{ roles: { name: string } | null }>
          >(
            `/user_roles?user_id=eq.${encodeURIComponent(u.id)}&select=roles(name)`,
          );
          const roles = userRoles
            .map((ur) => ur.roles?.name)
            .filter((r): r is string => Boolean(r));
          return {
            id: u.id,
            email: u.email,
            fullName: u.full_name,
            passwordHash: u.password_hash,
            roles: roles.length > 0 ? roles : ['BUYER'],
            isActive: u.is_active,
          };
        }
      } catch (error) {
        console.warn('[SupabaseSync] Error consultando usuario vía REST:', error);
      }
    }

    if (this.hasPrismaConfig) {
      try {
        const u = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          include: { userRoles: { include: { role: true } } },
        });
        if (u) {
          return {
            id: u.id,
            email: u.email,
            fullName: u.fullName,
            passwordHash: u.passwordHash,
            roles: u.userRoles.map((ur: { role: { name: string } }) => ur.role.name),
            isActive: u.isActive,
          };
        }
      } catch (error) {
        console.warn('[SupabaseSync] Error consultando usuario vía Prisma:', error);
      }
    }

    return null;
  }

  async hasAdminInSupabase(): Promise<boolean> {
    if (this.hasRestConfig) {
      try {
        const roles = await this.restRequest<Array<{ id: string }>>(
          `/roles?name=eq.ADMIN&select=id&limit=1`,
        );
        if (roles[0]?.id) {
          const links = await this.restRequest<Array<{ id: string }>>(
            `/user_roles?role_id=eq.${encodeURIComponent(roles[0].id)}&select=id&limit=1`,
          );
          if (links.length > 0) return true;
        }
      } catch {
        // Ignore and fall back
      }
    }

    if (this.hasPrismaConfig) {
      try {
        const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
        if (adminRole) {
          const count = await prisma.userRole.count({ where: { roleId: adminRole.id } });
          if (count > 0) return true;
        }
      } catch {
        // Ignore and fall back
      }
    }

    return false;
  }

  async ensureInitialAdminAndRoles(): Promise<{ seeded: boolean; adminEmail?: string }> {
    const defaultRoles = [
      { name: 'ADMIN', description: 'Administrador general de la plataforma Textech' },
      { name: 'DISTRIBUTOR', description: 'Distribuidor mayorista interesado en catálogo textil' },
      { name: 'DESIGNER', description: 'Diseñador de moda y confección' },
      { name: 'BUYER', description: 'Comprador corporativo o minorista' },
    ];

    if (this.hasRestConfig) {
      try {
        for (const r of defaultRoles) {
          const found = await this.restRequest<Array<{ id: string }>>(
            `/roles?name=eq.${encodeURIComponent(r.name)}&select=id&limit=1`,
          );
          if (!found[0]?.id) {
            await this.restRequest('/roles', {
              method: 'POST',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify(r),
            });
          }
        }

        if (env.adminPassword) {
          const email = env.adminEmail || 'admin@textech.com';
          const passwordHash = await bcrypt.hash(env.adminPassword, 10);
          await this.upsertUserWithRole({
            email,
            fullName: 'Administrador Textech',
            passwordHash,
            roleName: 'ADMIN',
          });
          return { seeded: true, adminEmail: email };
        }
        return { seeded: true };
      } catch (error) {
        console.warn('[SupabaseSync] Error inicializando roles/admin vía REST:', error);
      }
    }

    if (this.hasPrismaConfig) {
      try {
        for (const r of defaultRoles) {
          await prisma.role.upsert({
            where: { name: r.name },
            update: { description: r.description },
            create: r,
          });
        }

        if (env.adminPassword) {
          const email = env.adminEmail || 'admin@textech.com';
          const passwordHash = await bcrypt.hash(env.adminPassword, 10);
          await this.upsertUserWithRole({
            email,
            fullName: 'Administrador Textech',
            passwordHash,
            roleName: 'ADMIN',
          });
          return { seeded: true, adminEmail: email };
        }
        return { seeded: true };
      } catch (error) {
        console.warn('[SupabaseSync] Error inicializando roles/admin vía Prisma:', error);
      }
    }

    return { seeded: false };
  }
}

export const supabaseSyncService = new SupabaseSyncService();
