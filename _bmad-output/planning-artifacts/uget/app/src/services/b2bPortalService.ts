/**
 * uGet — Serviço do Portal Web B2B Multi-Tenant (Módulo 5: Clubes & Parceiros)
 * - Isolamento estrito por tenantId (RBAC)
 * - Relatórios 100% agregados (ZERO PII: sem nomes, e-mails ou CPFs de associados)
 * - Gestão de convênios (criar / ativar / pausar) com sanitização anti-XSS e auditoria
 * - Validador de Caixa uGet Pass respeitando escopo do parceiro/clube
 */
import crypto from 'node:crypto';
import { catalogStore } from '../repositories/catalogStore.ts';
import { passStore } from '../repositories/passStore.ts';
import { assertTenantAccess, hasPermission } from '../security/rbac.ts';
import { decryptPii, encryptPii, hashPassword } from '../security/cryptoService.ts';
import { isValidEmail, sanitizeCpf, sanitizeText } from '../security/owaspGuard.ts';
import { verifyAndValidatePassCode } from './passSurveyService.ts';
import { recordAudit } from './auditService.ts';
import { syncClubPromoLinks, validateSafeExternalUrl, type PromoLinkInput } from './linkImportService.ts';
import { enqueueClubLinkResyncJob, getClubSyncJobStatus } from './linkSyncWorker.ts';
import { ROLES, type AccessTokenPayload } from '../types/security.ts';
import type {
  BenefitBeneficiaryInput,
  BenefitBeneficiaryRecord,
  BenefitBeneficiaryView,
  BenefitRecord
} from '../types/catalog.ts';

function formatCpfMasked(digits: string): string {
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

function decryptBeneficiaryView(rec: BenefitBeneficiaryRecord): BenefitBeneficiaryView {
  return {
    id: rec.id,
    name: decryptPii(rec.nameEncrypted),
    birthDate: decryptPii(rec.birthDateEncrypted),
    cpf: decryptPii(rec.cpfEncrypted),
    address: decryptPii(rec.addressEncrypted),
    phone: decryptPii(rec.phoneEncrypted),
    email: decryptPii(rec.emailEncrypted),
    registeredAt: rec.registeredAt
  };
}

async function buildEncryptedBeneficiaries(
  benefitId: string,
  inputs: BenefitBeneficiaryInput[],
  existingRecords: BenefitBeneficiaryRecord[]
): Promise<BenefitBeneficiaryRecord[]> {
  const existingById = new Map(existingRecords.map((r) => [r.id, r]));
  const result: BenefitBeneficiaryRecord[] = [];
  const nowIso = new Date().toISOString();

  for (const item of inputs) {
    const name = sanitizeText(item.name, 100);
    const birthDate = sanitizeText(item.birthDate, 20);
    const cpfDigits = sanitizeCpf(item.cpf);
    const address = sanitizeText(item.address, 180);
    const phone = sanitizeText(item.phone, 28);
    const email = sanitizeText(item.email, 254).toLowerCase();
    const prev = item.id ? existingById.get(item.id) : undefined;

    if (name.length < 2) throw new Error('VALIDATION:Nome completo do beneficiário é obrigatório.');
    if (!birthDate) throw new Error('VALIDATION:Data de nascimento do beneficiário é obrigatória.');
    if (!cpfDigits) throw new Error('VALIDATION:CPF do beneficiário inválido (informe 11 dígitos).');
    if (address.length < 4) throw new Error('VALIDATION:Endereço do beneficiário é obrigatório.');
    if (phone.length < 8) throw new Error('VALIDATION:Telefone do beneficiário é obrigatório.');
    if (!isValidEmail(email)) throw new Error('VALIDATION:E-mail do beneficiário inválido.');

    let passwordHash = prev?.passwordHash || '';
    const rawPass = typeof item.password === 'string' ? item.password : '';
    if (rawPass.length > 0) {
      if (rawPass.length < 6) {
        throw new Error('VALIDATION:Senha do beneficiário deve ter ao menos 6 caracteres.');
      }
      passwordHash = await hashPassword(rawPass);
    } else if (!prev) {
      throw new Error('VALIDATION:Senha é obrigatória ao cadastrar novo beneficiário.');
    }

    result.push({
      id: prev ? prev.id : `bnf-${crypto.randomBytes(4).toString('hex')}`,
      benefitId,
      nameEncrypted: encryptPii(name),
      birthDateEncrypted: encryptPii(birthDate),
      cpfEncrypted: encryptPii(formatCpfMasked(cpfDigits)),
      addressEncrypted: encryptPii(address),
      phoneEncrypted: encryptPii(phone),
      emailEncrypted: encryptPii(email),
      passwordHash,
      registeredAt: prev ? prev.registeredAt : (item.registeredAt || nowIso),
      updatedAt: nowIso
    });
  }

  return result;
}

function isB2bActor(actor: AccessTokenPayload): boolean {
  return (
    actor.role === ROLES.SUPER_ADMIN ||
    actor.role === ROLES.CLUB_MANAGER ||
    actor.role === ROLES.PARTNER_MANAGER
  );
}

export function listTenantScopedBenefits(actor: AccessTokenPayload) {
  if (!isB2bActor(actor) || !hasPermission(actor.role, 'reports:read_tenant')) {
    throw new Error('FORBIDDEN:Acesso restrito a gestores B2B (Clubes, Parceiros ou Super Admin).');
  }

  const all = catalogStore.listBenefits(true);
  const filtered = all.filter((b) => {
    if (actor.role === ROLES.SUPER_ADMIN) return true;
    if (actor.role === ROLES.CLUB_MANAGER) return b.clubId === actor.tenantId;
    if (actor.role === ROLES.PARTNER_MANAGER) return b.partnerId === actor.tenantId;
    return false;
  });

  return filtered.map((b) => ({
    ...b,
    clubName: catalogStore.getClubById(b.clubId)?.name || b.clubId,
    partnerName: catalogStore.getPartnerById(b.partnerId)?.name || b.partnerId,
    beneficiariesCount: catalogStore.listBenefitBeneficiaries(b.id).length
  }));
}

export function getTenantDashboard(actor: AccessTokenPayload) {
  if (!isB2bActor(actor) || !hasPermission(actor.role, 'reports:read_tenant')) {
    throw new Error('FORBIDDEN:Acesso restrito a gestores B2B.');
  }

  const scopedBenefits = listTenantScopedBenefits(actor);
  const redemptions = passStore.listAllRedemptions().filter((r) => {
    if (actor.role === ROLES.SUPER_ADMIN) return true;
    if (actor.role === ROLES.CLUB_MANAGER) return r.clubId === actor.tenantId;
    if (actor.role === ROLES.PARTNER_MANAGER) return r.partnerId === actor.tenantId;
    return false;
  });

  const surveys = passStore.listAllSurveys().filter((s) => {
    if (actor.role === ROLES.SUPER_ADMIN) return true;
    if (actor.role === ROLES.CLUB_MANAGER) return s.clubId === actor.tenantId;
    if (actor.role === ROLES.PARTNER_MANAGER) return s.partnerId === actor.tenantId;
    return false;
  });

  const validatedCount = redemptions.filter((r) => r.status === 'VALIDATED').length;
  const averageRating =
    surveys.length > 0
      ? Number((surveys.reduce((acc, s) => acc + s.rating, 0) / surveys.length).toFixed(2))
      : 0;
  const honoredRatePct =
    surveys.length > 0
      ? Math.round((surveys.filter((s) => s.discountHonored).length / surveys.length) * 100)
      : 100;
  const totalEstimatedSavingsBrl = Number(
    surveys.reduce((acc, s) => acc + s.savedEstimateBrl, 0).toFixed(2)
  );

  return {
    scope: {
      role: actor.role,
      tenantId: actor.tenantId || 'ALL',
      aggregatedOnly: true
    },
    kpis: {
      totalBenefits: scopedBenefits.length,
      activeBenefits: scopedBenefits.filter((b) => b.isActive).length,
      totalRedemptionsIssued: redemptions.length,
      totalRedemptionsValidated: validatedCount,
      surveyResponses: surveys.length,
      averageRating,
      honoredRatePct,
      totalEstimatedSavingsBrl
    },
    benefits: scopedBenefits,
    clubs: catalogStore.listClubs(),
    partners: catalogStore.listPartners()
  };
}

export async function createTenantBenefit(
  actor: AccessTokenPayload,
  input: {
    clubId: string;
    partnerId: string;
    title: string;
    discountLabel: string;
    rules: string;
    validFromHour?: number;
    validToHour?: number;
    isVip?: boolean;
    sourceLinkUrl?: string;
    sourceLinkAlias?: string;
    beneficiaries?: BenefitBeneficiaryInput[];
  },
  ctx: { ip: string; correlationId: string }
): Promise<{ benefit: BenefitRecord; beneficiariesCount: number }> {
  const canManageClub = hasPermission(actor.role, 'club:manage_own');
  const canManagePartner = hasPermission(actor.role, 'partner:manage_own');
  if (!canManageClub && !canManagePartner) {
    throw new Error('FORBIDDEN:Permissão insuficiente para criar convênios.');
  }

  const clubId = String(input.clubId || '').trim();
  const partnerId = String(input.partnerId || '').trim();

  if (actor.role === ROLES.CLUB_MANAGER && !assertTenantAccess(actor, clubId)) {
    throw new Error('FORBIDDEN:CLUB_MANAGER só pode criar convênios para o próprio clube (multi-tenant).');
  }
  if (actor.role === ROLES.PARTNER_MANAGER && !assertTenantAccess(actor, partnerId)) {
    throw new Error('FORBIDDEN:PARTNER_MANAGER só pode criar convênios para o próprio parceiro (multi-tenant).');
  }

  if (!catalogStore.getClubById(clubId)) throw new Error('VALIDATION:Clube inválido.');
  if (!catalogStore.getPartnerById(partnerId)) throw new Error('VALIDATION:Parceiro inválido.');

  const title = sanitizeText(String(input.title || ''));
  const discountLabel = sanitizeText(String(input.discountLabel || ''));
  const rules = sanitizeText(String(input.rules || ''));
  if (title.length < 4 || discountLabel.length < 2 || rules.length < 6) {
    throw new Error('VALIDATION:Preencha título, desconto e regras válidas.');
  }

  const fromH = Math.max(0, Math.min(23, Number(input.validFromHour ?? 8)));
  const toH = Math.max(0, Math.min(23, Number(input.validToHour ?? 20)));
  const pad = (n: number) => String(n).padStart(2, '0');
  const benefitId = `ben-${crypto.randomBytes(4).toString('hex')}`;

  const rawBeneficiaries = Array.isArray(input.beneficiaries) ? input.beneficiaries : [];
  const encryptedBeneficiaries =
    rawBeneficiaries.length > 0
      ? await buildEncryptedBeneficiaries(benefitId, rawBeneficiaries, [])
      : [];

  let safeSourceUrl: string | undefined;
  let safeSourceAlias: string | undefined;
  if (input.sourceLinkUrl && String(input.sourceLinkUrl).trim()) {
    const parsed = validateSafeExternalUrl(String(input.sourceLinkUrl).trim());
    safeSourceUrl = parsed.href;
    safeSourceAlias = sanitizeText(input.sourceLinkAlias || parsed.hostname.replace(/^www\./, ''), 60);
  }

  const created = catalogStore.createBenefit({
    id: benefitId,
    clubId,
    partnerId,
    title,
    discountLabel,
    rules,
    validFromHour: fromH,
    validToHour: toH,
    validWindowLabel: `Todos os dias · ${pad(fromH)}h às ${pad(toH)}h`,
    isVip: Boolean(input.isVip),
    isActive: true,
    ...(safeSourceUrl ? { sourceLinkUrl: safeSourceUrl, sourceLinkAlias: safeSourceAlias } : {})
  });

  if (encryptedBeneficiaries.length > 0) {
    catalogStore.replaceBenefitBeneficiaries(created.id, encryptedBeneficiaries);
  }

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'B2B_BENEFIT_CREATED',
    resource: `benefit:${created.id}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { clubId, partnerId, beneficiariesCount: encryptedBeneficiaries.length }
  });

  return { benefit: created, beneficiariesCount: encryptedBeneficiaries.length };
}

function assertBenefitOwnership(actor: AccessTokenPayload, existing: BenefitRecord): void {
  if (actor.role === ROLES.USER_ASSOCIATE) {
    throw new Error('FORBIDDEN:Acesso restrito a gestores B2B.');
  }
  if (actor.role === ROLES.CLUB_MANAGER && !assertTenantAccess(actor, existing.clubId)) {
    throw new Error('FORBIDDEN:Não é permitido acessar ou alterar convênios de outro clube.');
  }
  if (actor.role === ROLES.PARTNER_MANAGER && !assertTenantAccess(actor, existing.partnerId)) {
    throw new Error('FORBIDDEN:Não é permitido acessar ou alterar convênios de outro parceiro.');
  }
}

export function getTenantBenefitDetail(actor: AccessTokenPayload, benefitId: string) {
  const existing = catalogStore.getBenefitById(benefitId);
  if (!existing) throw new Error('VALIDATION:Benefício não encontrado.');
  assertBenefitOwnership(actor, existing);

  const beneficiaries = catalogStore
    .listBenefitBeneficiaries(benefitId)
    .map(decryptBeneficiaryView);

  return { benefit: existing, beneficiaries };
}

export async function updateTenantBenefit(
  actor: AccessTokenPayload,
  benefitId: string,
  input: {
    clubId?: string;
    partnerId?: string;
    title?: string;
    discountLabel?: string;
    rules?: string;
    beneficiaries?: BenefitBeneficiaryInput[];
  },
  ctx: { ip: string; correlationId: string }
) {
  const existing = catalogStore.getBenefitById(benefitId);
  if (!existing) throw new Error('VALIDATION:Benefício não encontrado.');
  assertBenefitOwnership(actor, existing);

  const clubId = input.clubId ? String(input.clubId).trim() : existing.clubId;
  const partnerId = input.partnerId ? String(input.partnerId).trim() : existing.partnerId;

  if (actor.role === ROLES.CLUB_MANAGER && !assertTenantAccess(actor, clubId)) {
    throw new Error('FORBIDDEN:Não é permitido transferir convênio para outro clube.');
  }
  if (actor.role === ROLES.PARTNER_MANAGER && !assertTenantAccess(actor, partnerId)) {
    throw new Error('FORBIDDEN:Não é permitido transferir convênio para outro parceiro.');
  }
  if (!catalogStore.getClubById(clubId)) throw new Error('VALIDATION:Clube inválido.');
  if (!catalogStore.getPartnerById(partnerId)) throw new Error('VALIDATION:Parceiro inválido.');

  const title = input.title !== undefined ? sanitizeText(String(input.title)) : existing.title;
  const discountLabel = input.discountLabel !== undefined ? sanitizeText(String(input.discountLabel)) : existing.discountLabel;
  const rules = input.rules !== undefined ? sanitizeText(String(input.rules)) : existing.rules;
  if (title.length < 4 || discountLabel.length < 2 || rules.length < 6) {
    throw new Error('VALIDATION:Preencha título, desconto e regras válidas.');
  }

  let beneficiariesCount = catalogStore.listBenefitBeneficiaries(benefitId).length;
  if (Array.isArray(input.beneficiaries)) {
    const prevRecords = catalogStore.listBenefitBeneficiaries(benefitId);
    const encrypted = await buildEncryptedBeneficiaries(benefitId, input.beneficiaries, prevRecords);
    catalogStore.replaceBenefitBeneficiaries(benefitId, encrypted);
    beneficiariesCount = encrypted.length;
  }

  const updated = catalogStore.updateBenefit(benefitId, {
    clubId,
    partnerId,
    title,
    discountLabel,
    rules
  })!;

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'B2B_BENEFIT_UPDATED',
    resource: `benefit:${benefitId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { beneficiariesCount }
  });

  return { benefit: updated, beneficiariesCount };
}

export function deleteTenantBenefit(
  actor: AccessTokenPayload,
  benefitId: string,
  ctx: { ip: string; correlationId: string }
) {
  const existing = catalogStore.getBenefitById(benefitId);
  if (!existing) throw new Error('VALIDATION:Benefício não encontrado.');
  assertBenefitOwnership(actor, existing);

  catalogStore.deleteBenefit(benefitId);
  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'B2B_BENEFIT_DELETED',
    resource: `benefit:${benefitId}`,
    status: 'SUCCESS',
    ip: ctx.ip
  });
  return { ok: true, id: benefitId };
}

export function toggleTenantBenefitStatus(
  actor: AccessTokenPayload,
  benefitId: string,
  isActive: boolean,
  ctx: { ip: string; correlationId: string }
): BenefitRecord {
  const existing = catalogStore.getBenefitById(benefitId);
  if (!existing) throw new Error('VALIDATION:Benefício não encontrado.');

  if (actor.role === ROLES.USER_ASSOCIATE) {
    throw new Error('FORBIDDEN:Acesso restrito a gestores B2B.');
  }
  if (actor.role === ROLES.CLUB_MANAGER && !assertTenantAccess(actor, existing.clubId)) {
    throw new Error('FORBIDDEN:Não é permitido alterar convênios de outro clube.');
  }
  if (actor.role === ROLES.PARTNER_MANAGER && !assertTenantAccess(actor, existing.partnerId)) {
    throw new Error('FORBIDDEN:Não é permitido alterar convênios de outro parceiro.');
  }

  const updated = catalogStore.setBenefitActive(benefitId, isActive)!;
  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'B2B_BENEFIT_STATUS_UPDATED',
    resource: `benefit:${benefitId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: { isActive }
  });
  return updated;
}

export function validatePassAtB2bCheckout(
  actor: AccessTokenPayload,
  signedCode: string,
  ctx: { ip: string; correlationId: string }
) {
  if (!isB2bActor(actor)) {
    throw new Error('FORBIDDEN:Apenas operadores de parceiro, clube ou admin podem validar no caixa.');
  }

  const result = verifyAndValidatePassCode({
    signedCode,
    actorId: actor.sub,
    actorRole: actor.role,
    ip: ctx.ip,
    correlationId: ctx.correlationId
  });

  if (!result.valid) {
    return result;
  }

  // Verifica isolamento multi-tenant caso o código esteja associado a um resgate específico
  if (result.redemption) {
    if (actor.role === ROLES.PARTNER_MANAGER && !assertTenantAccess(actor, result.redemption.partnerId)) {
      throw new Error('FORBIDDEN:Este uGet Pass pertence a outro parceiro.');
    }
    if (actor.role === ROLES.CLUB_MANAGER && !assertTenantAccess(actor, result.redemption.clubId)) {
      throw new Error('FORBIDDEN:Este uGet Pass pertence a outro clube.');
    }
  }

  return {
    valid: true,
    status: result.redemption?.status || 'VALIDATED',
    partnerName: result.redemption?.partnerName || null,
    discountLabel: result.redemption?.discountLabel || null,
    validatedAt: result.redemption?.validatedAt || new Date().toISOString()
  };
}

export function getActorOrganization(actor: AccessTokenPayload) {
  if (actor.role === ROLES.CLUB_MANAGER && actor.tenantId) {
    const club = catalogStore.getClubById(actor.tenantId);
    if (!club) throw new Error('VALIDATION:Clube vinculado não encontrado.');
    return {
      kind: 'club' as const,
      id: club.id,
      name: club.name,
      segment: club.segment,
      membersEstimate: club.membersEstimate
    };
  }
  if (actor.role === ROLES.PARTNER_MANAGER && actor.tenantId) {
    const partner = catalogStore.getPartnerById(actor.tenantId);
    if (!partner) throw new Error('VALIDATION:Parceiro vinculado não encontrado.');
    return {
      kind: 'partner' as const,
      id: partner.id,
      name: partner.name,
      category: partner.category,
      description: partner.description,
      phone: partner.phone,
      website: partner.website
    };
  }
  throw new Error('FORBIDDEN:Apenas gestores de clube ou parceiro possuem organização vinculada.');
}

export function updateActorOrganization(
  actor: AccessTokenPayload,
  input: { name?: unknown; segment?: unknown; description?: unknown; phone?: unknown; website?: unknown },
  ctx: { ip: string; correlationId: string }
) {
  if (actor.role === ROLES.CLUB_MANAGER && actor.tenantId && hasPermission(actor.role, 'club:manage_own')) {
    const name = input.name !== undefined ? sanitizeText(input.name, 80) : undefined;
    const segment = input.segment !== undefined ? sanitizeText(input.segment, 60) : undefined;
    if (name !== undefined && name.length < 3) throw new Error('VALIDATION:Nome do clube inválido.');
    const updated = catalogStore.updateClub(actor.tenantId, { name, segment });
    if (!updated) throw new Error('VALIDATION:Clube não encontrado.');
    recordAudit({
      correlationId: ctx.correlationId,
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'ORGANIZATION_UPDATED',
      resource: `club:${actor.tenantId}`,
      status: 'SUCCESS',
      ip: ctx.ip
    });
    return { kind: 'club' as const, id: updated.id, name: updated.name, segment: updated.segment, membersEstimate: updated.membersEstimate };
  }

  if (actor.role === ROLES.PARTNER_MANAGER && actor.tenantId && hasPermission(actor.role, 'partner:manage_own')) {
    const name = input.name !== undefined ? sanitizeText(input.name, 90) : undefined;
    const description = input.description !== undefined ? sanitizeText(input.description, 220) : undefined;
    const phone = input.phone !== undefined ? sanitizeText(input.phone, 25) : undefined;
    const website = input.website !== undefined ? sanitizeText(input.website, 120) : undefined;
    if (name !== undefined && name.length < 3) throw new Error('VALIDATION:Nome do parceiro inválido.');
    const updated = catalogStore.updatePartner(actor.tenantId, { name, description, phone, website });
    if (!updated) throw new Error('VALIDATION:Parceiro não encontrado.');
    recordAudit({
      correlationId: ctx.correlationId,
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'ORGANIZATION_UPDATED',
      resource: `partner:${actor.tenantId}`,
      status: 'SUCCESS',
      ip: ctx.ip
    });
    return {
      kind: 'partner' as const,
      id: updated.id,
      name: updated.name,
      category: updated.category,
      description: updated.description,
      phone: updated.phone,
      website: updated.website
    };
  }

  throw new Error('FORBIDDEN:Permissão insuficiente para editar dados da instituição.');
}

export function getTenantClubPromoLinks(actor: AccessTokenPayload, requestedClubId?: string) {
  if (actor.role === ROLES.CLUB_MANAGER) {
    if (!actor.tenantId) throw new Error('FORBIDDEN:Conta sem clube vinculado.');
    if (requestedClubId && requestedClubId !== actor.tenantId) {
      throw new Error('FORBIDDEN:Você só pode acessar os links do seu próprio clube ou associação.');
    }
    const club = catalogStore.getClubById(actor.tenantId);
    if (!club) throw new Error('VALIDATION:Clube não encontrado.');
    return {
      clubId: club.id,
      clubName: club.name,
      links: club.promoLinks || [],
      lastJob: getClubSyncJobStatus(club.id)
    };
  }

  if (actor.role === ROLES.SUPER_ADMIN) {
    const targetId = requestedClubId || catalogStore.listClubs(true)[0]?.id;
    const club = targetId ? catalogStore.getClubById(targetId) : null;
    if (!club) throw new Error('VALIDATION:Clube não encontrado.');
    return {
      clubId: club.id,
      clubName: club.name,
      links: club.promoLinks || [],
      lastJob: getClubSyncJobStatus(club.id)
    };
  }

  throw new Error('FORBIDDEN:Apenas gestores de clube ou administradores podem gerenciar links de convênios.');
}

export function triggerTenantClubLinksResync(
  actor: AccessTokenPayload,
  requestedClubId: string | undefined,
  ctx: { ip: string; correlationId: string }
) {
  let targetClubId: string | undefined;
  if (actor.role === ROLES.CLUB_MANAGER) {
    if (!actor.tenantId) throw new Error('FORBIDDEN:Conta sem clube vinculado.');
    if (requestedClubId && requestedClubId !== actor.tenantId) {
      throw new Error('FORBIDDEN:Você só pode reprocessar links do seu próprio clube.');
    }
    targetClubId = actor.tenantId;
  } else if (actor.role === ROLES.SUPER_ADMIN) {
    targetClubId = requestedClubId || catalogStore.listClubs(true)[0]?.id;
  } else {
    throw new Error('FORBIDDEN:Apenas gestores de clube ou administradores podem reprocessar links.');
  }
  if (!targetClubId) throw new Error('VALIDATION:Clube não identificado.');
  return enqueueClubLinkResyncJob(actor, targetClubId, ctx);
}

export async function updateTenantClubPromoLinks(
  actor: AccessTokenPayload,
  input: { clubId?: string; links: PromoLinkInput[]; forceResync?: boolean },
  ctx: { ip: string; correlationId: string }
) {
  let targetClubId: string | undefined;
  if (actor.role === ROLES.CLUB_MANAGER) {
    if (!actor.tenantId) throw new Error('FORBIDDEN:Conta sem clube vinculado.');
    if (input.clubId && input.clubId !== actor.tenantId) {
      throw new Error('FORBIDDEN:Você só pode adicionar convênios referentes ao seu próprio clube ou associação.');
    }
    targetClubId = actor.tenantId;
  } else if (actor.role === ROLES.SUPER_ADMIN) {
    targetClubId = input.clubId || catalogStore.listClubs(true)[0]?.id;
  } else {
    throw new Error('FORBIDDEN:Apenas gestores de clube ou administradores podem gerenciar links de convênios.');
  }

  if (!targetClubId) throw new Error('VALIDATION:Clube não identificado.');
  const result = await syncClubPromoLinks(actor, targetClubId, input.links, ctx, {
    forceResync: Boolean(input.forceResync),
    geocodePartners: true
  });
  return {
    clubId: targetClubId,
    links: result.links,
    extractedCount: result.extractedBenefits.length,
    updatedBenefitsCount: result.updatedBenefitsCount,
    geocodedUnitsCount: result.geocodedUnitsCount,
    extractedBenefits: result.extractedBenefits
  };
}
