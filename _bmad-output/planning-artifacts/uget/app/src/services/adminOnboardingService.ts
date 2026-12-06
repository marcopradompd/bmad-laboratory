/**
 * uGet — Serviço Administrativo de Cadastro de Clubes e Parceiros (Backoffice)
 * Restrito a SUPER_ADMIN com sanitização anti-XSS, criação opcional de acesso
 * para gestores e logs de auditoria imutáveis.
 */
import crypto from 'node:crypto';
import { catalogStore } from '../repositories/catalogStore.ts';
import { hasPermission } from '../security/rbac.ts';
import { sanitizeText } from '../security/owaspGuard.ts';
import { registerUser } from './authService.ts';
import { recordAudit } from './auditService.ts';
import { syncClubPromoLinks, type PromoLinkInput } from './linkImportService.ts';
import { ROLES, type AccessTokenPayload } from '../types/security.ts';
import type { BenefitCategory } from '../types/catalog.ts';

const VALID_CATEGORIES: BenefitCategory[] = [
  'Saúde',
  'Gastronomia',
  'Bem-Estar',
  'Educação',
  'Serviços',
  'Varejo'
];

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

function assertAdmin(actor: AccessTokenPayload): void {
  if (!hasPermission(actor.role, 'admin:manage_all')) {
    throw new Error('FORBIDDEN:Acesso restrito à equipe administrativa.');
  }
}

export function getAdminDirectory(actor: AccessTokenPayload) {
  assertAdmin(actor);
  const clubs = catalogStore.listClubs(true);
  const partners = catalogStore.listPartners(true).map((p) => ({
    ...p,
    units: catalogStore.listUnitsByPartner(p.id)
  }));
  return {
    totals: {
      clubs: clubs.length,
      activeClubs: clubs.filter((c) => c.isActive).length,
      partners: partners.length,
      activePartners: partners.filter((p) => p.isActive).length
    },
    clubs,
    partners
  };
}

export async function adminCreateClub(
  actor: AccessTokenPayload,
  input: {
    name: string;
    segment: string;
    membersEstimate?: number;
    managerEmail?: string;
    managerPassword?: string;
    promoLinks?: PromoLinkInput[];
  },
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const name = sanitizeText(input.name, 80);
  const segment = sanitizeText(input.segment, 60);
  if (name.length < 3 || segment.length < 3) {
    throw new Error('VALIDATION:Informe nome e segmento válidos para o clube.');
  }

  const slug = slugify(name) || crypto.randomBytes(3).toString('hex');
  const id = `club-${slug}-${crypto.randomBytes(2).toString('hex')}`;
  const membersEstimate = Math.max(0, Math.round(Number(input.membersEstimate || 1000)));

  let club = catalogStore.createClub({
    id,
    slug,
    name,
    segment,
    membersEstimate,
    isActive: true,
    promoLinks: []
  });

  let managerCreated = false;
  if (input.managerEmail && input.managerPassword) {
    await registerUser({
      name: `Gestor ${name}`,
      email: input.managerEmail,
      password: input.managerPassword,
      role: ROLES.CLUB_MANAGER,
      tenantId: club.id,
      acceptTerms: true,
      ip: ctx.ip,
      correlationId: ctx.correlationId
    });
    managerCreated = true;
  }

  let extractedCount = 0;
  if (Array.isArray(input.promoLinks) && input.promoLinks.length > 0) {
    const syncRes = await syncClubPromoLinks(actor, club.id, input.promoLinks, ctx);
    extractedCount = syncRes.extractedBenefits.length;
    club = catalogStore.getClubById(club.id) || club;
  }

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_CLUB_CREATED',
    resource: `club:${club.id}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { managerCreated, extractedCount }
  });

  return { club, managerCreated, extractedCount };
}

export function adminToggleClubStatus(
  actor: AccessTokenPayload,
  clubId: string,
  isActive: boolean,
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const club = catalogStore.setClubActive(clubId, isActive);
  if (!club) throw new Error('VALIDATION:Clube não encontrado.');
  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_CLUB_STATUS_UPDATED',
    resource: `club:${clubId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { isActive }
  });
  return club;
}

export async function adminUpdateClub(
  actor: AccessTokenPayload,
  clubId: string,
  input: {
    name?: string;
    segment?: string;
    membersEstimate?: number;
    managerEmail?: string;
    managerPassword?: string;
    promoLinks?: PromoLinkInput[];
  },
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const existing = catalogStore.getClubById(clubId);
  if (!existing) throw new Error('VALIDATION:Clube não encontrado.');

  const name = input.name !== undefined ? sanitizeText(input.name, 80) : existing.name;
  const segment = input.segment !== undefined ? sanitizeText(input.segment, 60) : existing.segment;
  if (name.length < 3 || segment.length < 3) {
    throw new Error('VALIDATION:Informe nome e segmento válidos para o clube.');
  }
  const membersEstimate =
    input.membersEstimate !== undefined
      ? Math.max(0, Math.round(Number(input.membersEstimate || 0)))
      : existing.membersEstimate;

  let club = catalogStore.updateClub(clubId, { name, segment, membersEstimate });
  if (!club) throw new Error('VALIDATION:Clube não encontrado.');

  let managerCreated = false;
  if (input.managerEmail && input.managerPassword) {
    await registerUser({
      name: `Gestor ${name}`,
      email: input.managerEmail,
      password: input.managerPassword,
      role: ROLES.CLUB_MANAGER,
      tenantId: club.id,
      acceptTerms: true,
      ip: ctx.ip,
      correlationId: ctx.correlationId
    });
    managerCreated = true;
  }

  let extractedCount = 0;
  if (Array.isArray(input.promoLinks)) {
    const syncRes = await syncClubPromoLinks(actor, club.id, input.promoLinks, ctx);
    extractedCount = syncRes.extractedBenefits.length;
    club = catalogStore.getClubById(club.id) || club;
  }

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_CLUB_UPDATED',
    resource: `club:${clubId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { managerCreated, extractedCount }
  });

  return { club, managerCreated, extractedCount };
}

export function adminDeleteClub(
  actor: AccessTokenPayload,
  clubId: string,
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const deleted = catalogStore.deleteClub(clubId);
  if (!deleted) throw new Error('VALIDATION:Clube não encontrado.');
  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_CLUB_DELETED',
    resource: `club:${clubId}`,
    status: 'SUCCESS',
    ip: ctx.ip
  });
  return { deleted: true, id: clubId };
}

export async function adminCreatePartner(
  actor: AccessTokenPayload,
  input: {
    name: string;
    category: string;
    description?: string;
    phone?: string;
    website?: string;
    unitName?: string;
    address: string;
    neighborhood: string;
    city?: string;
    state?: string;
    lat?: number;
    lon?: number;
    managerEmail?: string;
    managerPassword?: string;
  },
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const name = sanitizeText(input.name, 90);
  const address = sanitizeText(input.address, 120);
  const neighborhood = sanitizeText(input.neighborhood, 60);
  const category = VALID_CATEGORIES.includes(input.category as BenefitCategory)
    ? (input.category as BenefitCategory)
    : 'Serviços';

  if (name.length < 3 || address.length < 4 || neighborhood.length < 2) {
    throw new Error('VALIDATION:Informe nome, endereço e bairro válidos para o parceiro.');
  }

  const slug = slugify(name) || crypto.randomBytes(3).toString('hex');
  const partnerId = `ptr-${slug}-${crypto.randomBytes(2).toString('hex')}`;
  const unitId = `unit-${slug}-${crypto.randomBytes(2).toString('hex')}`;

  const lat = Number.isFinite(Number(input.lat)) ? Number(input.lat) : -13.0082;
  const lon = Number.isFinite(Number(input.lon)) ? Number(input.lon) : -38.5318;

  const { partner, unit } = catalogStore.createPartnerWithUnit(
    {
      id: partnerId,
      name,
      category,
      description: sanitizeText(input.description || 'Parceiro oficial da rede uGet.', 220),
      phone: sanitizeText(input.phone || '+557133330000', 25),
      whatsapp: sanitizeText(input.phone || '5571999990000', 25).replace(/\D/g, ''),
      website: sanitizeText(input.website || 'https://uget.app', 120),
      rating: 5.0,
      isActive: true
    },
    {
      id: unitId,
      partnerId,
      unitName: sanitizeText(input.unitName || `Unidade ${neighborhood}`, 80),
      address,
      neighborhood,
      city: sanitizeText(input.city || 'Salvador', 50),
      state: sanitizeText(input.state || 'BA', 4),
      lat,
      lon
    }
  );

  let managerCreated = false;
  if (input.managerEmail && input.managerPassword) {
    await registerUser({
      name: `Gestor ${name}`,
      email: input.managerEmail,
      password: input.managerPassword,
      role: ROLES.PARTNER_MANAGER,
      tenantId: partner.id,
      acceptTerms: true,
      ip: ctx.ip,
      correlationId: ctx.correlationId
    });
    managerCreated = true;
  }

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_PARTNER_CREATED',
    resource: `partner:${partner.id}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { category, managerCreated }
  });

  return { partner, unit, managerCreated };
}

export function adminTogglePartnerStatus(
  actor: AccessTokenPayload,
  partnerId: string,
  isActive: boolean,
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const partner = catalogStore.setPartnerActive(partnerId, isActive);
  if (!partner) throw new Error('VALIDATION:Parceiro não encontrado.');
  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_PARTNER_STATUS_UPDATED',
    resource: `partner:${partnerId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { isActive }
  });
  return partner;
}

export async function adminUpdatePartner(
  actor: AccessTokenPayload,
  partnerId: string,
  input: {
    name?: string;
    category?: string;
    phone?: string;
    address?: string;
    neighborhood?: string;
    lat?: number;
    lon?: number;
    managerEmail?: string;
    managerPassword?: string;
  },
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const existing = catalogStore.getPartnerById(partnerId);
  if (!existing) throw new Error('VALIDATION:Parceiro não encontrado.');

  const name = input.name !== undefined ? sanitizeText(input.name, 90) : existing.name;
  const category =
    input.category && VALID_CATEGORIES.includes(input.category as BenefitCategory)
      ? (input.category as BenefitCategory)
      : existing.category;
  if (name.length < 3) {
    throw new Error('VALIDATION:Informe um nome válido para o parceiro.');
  }

  const phone = input.phone !== undefined ? sanitizeText(input.phone, 25) : existing.phone;
  const partner = catalogStore.updatePartner(partnerId, {
    name,
    category,
    phone,
    whatsapp: phone ? phone.replace(/\D/g, '') : existing.whatsapp
  });
  if (!partner) throw new Error('VALIDATION:Parceiro não encontrado.');

  const unitPatch: {
    address?: string;
    neighborhood?: string;
    unitName?: string;
    lat?: number;
    lon?: number;
  } = {};
  if (input.address !== undefined) {
    const cleanAddress = sanitizeText(input.address, 120);
    if (cleanAddress.length < 4) throw new Error('VALIDATION:Informe um endereço válido para o parceiro.');
    unitPatch.address = cleanAddress;
  }
  if (input.neighborhood !== undefined) {
    const cleanNeighborhood = sanitizeText(input.neighborhood, 60);
    if (cleanNeighborhood.length >= 2) {
      unitPatch.neighborhood = cleanNeighborhood;
      unitPatch.unitName = `Unidade ${cleanNeighborhood}`;
    }
  }
  if (input.lat !== undefined && Number.isFinite(Number(input.lat))) unitPatch.lat = Number(input.lat);
  if (input.lon !== undefined && Number.isFinite(Number(input.lon))) unitPatch.lon = Number(input.lon);

  const unit = Object.keys(unitPatch).length > 0 ? catalogStore.updatePrimaryUnit(partnerId, unitPatch) : null;

  let managerCreated = false;
  if (input.managerEmail && input.managerPassword) {
    await registerUser({
      name: `Gestor ${name}`,
      email: input.managerEmail,
      password: input.managerPassword,
      role: ROLES.PARTNER_MANAGER,
      tenantId: partner.id,
      acceptTerms: true,
      ip: ctx.ip,
      correlationId: ctx.correlationId
    });
    managerCreated = true;
  }

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_PARTNER_UPDATED',
    resource: `partner:${partnerId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { category, managerCreated }
  });

  return { partner, unit, managerCreated };
}

export function adminDeletePartner(
  actor: AccessTokenPayload,
  partnerId: string,
  ctx: { ip: string; correlationId: string }
) {
  assertAdmin(actor);
  const deleted = catalogStore.deletePartner(partnerId);
  if (!deleted) throw new Error('VALIDATION:Parceiro não encontrado.');
  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'ADMIN_PARTNER_DELETED',
    resource: `partner:${partnerId}`,
    status: 'SUCCESS',
    ip: ctx.ip
  });
  return { deleted: true, id: partnerId };
}
