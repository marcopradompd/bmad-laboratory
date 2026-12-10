/**
 * uGet — Tipos de Domínio do Módulo 2 (Clubes, Parceiros Geoespaciais & Benefícios)
 */

export type BenefitCategory =
  | 'Saúde'
  | 'Gastronomia'
  | 'Bem-Estar'
  | 'Educação'
  | 'Serviços'
  | 'Varejo';

export type PromoLinkSyncStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED';

export interface ClubPromoLinkRecord {
  id: string;
  url: string;
  alias: string;
  addedAt: string;
  lastSyncedAt?: string;
  extractedCount?: number;
  geocodedUnitsCount?: number;
  status?: PromoLinkSyncStatus;
  lastError?: string;
  lastRunDurationMs?: number;
}

export interface ClubRecord {
  id: string;
  slug: string;
  name: string;
  segment: string;
  membersEstimate: number;
  city?: string;
  state?: string;
  isActive: boolean;
  promoLinks?: ClubPromoLinkRecord[];
}

export interface PartnerUnitRecord {
  id: string;
  partnerId: string;
  unitName: string;
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
}

export interface PartnerRecord {
  id: string;
  name: string;
  category: BenefitCategory;
  description: string;
  phone: string;
  whatsapp: string;
  website: string;
  rating: number;
  isActive: boolean;
}

export interface BenefitRecord {
  id: string;
  clubId: string;
  partnerId: string;
  title: string;
  discountLabel: string;
  rules: string;
  validFromHour: number;
  validToHour: number;
  validWindowLabel: string;
  isVip: boolean;
  isActive: boolean;
  sourceLinkId?: string;
  sourceLinkAlias?: string;
  sourceLinkUrl?: string;
}

export interface EnrichedBenefitItem {
  id: string;
  title: string;
  discountLabel: string;
  rules: string;
  validFromHour: number;
  validToHour: number;
  validWindowLabel: string;
  isValidNow: boolean;
  isVip: boolean;
  isFavorite: boolean;
  club: { id: string; slug: string; name: string; segment: string };
  partner: {
    id: string;
    name: string;
    category: BenefitCategory;
    description: string;
    phone: string;
    whatsapp: string;
    website: string;
    rating: number;
  };
  unit: PartnerUnitRecord;
  distanceMeters: number;
  distanceLabel: string;
  mapsUrl: string;
  sourceLinkAlias?: string;
  sourceLinkUrl?: string;
}

export interface BenefitBeneficiaryRecord {
  id: string;
  benefitId: string;
  nameEncrypted: string;
  birthDateEncrypted: string;
  cpfEncrypted: string;
  addressEncrypted: string;
  phoneEncrypted: string;
  emailEncrypted: string;
  passwordHash: string;
  registeredAt: string;
  updatedAt: string;
}

export interface BenefitBeneficiaryInput {
  id?: string;
  name: string;
  birthDate: string;
  cpf: string;
  address: string;
  phone: string;
  email: string;
  password?: string;
  registeredAt?: string;
}

export interface BenefitBeneficiaryView {
  id: string;
  name: string;
  birthDate: string;
  cpf: string;
  address: string;
  phone: string;
  email: string;
  registeredAt: string;
}
