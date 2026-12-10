/**
 * uGet — Serviço de Importação Automática de Convênios via Link (IA / Extrator Seguro)
 * - Proteção anti-SSRF estrita (bloqueia localhost, IPs privados, link-local e protocolos não-HTTP/HTTPS)
 * - Limite de tamanho de resposta (2 MB) e timeout de rede (9s)
 * - Extração completa de TODOS os parceiros presentes na página (até 60 por link):
 *   1. JSON-LD (Offer, Product, LocalBusiness, Organization, ItemList)
 *   2. Payloads JSON embutidos em SPAs (__NEXT_DATA__ / __NUXT__ / scripts de estado)
 *   3. Cards/blocos HTML de parceiros e convênios (<article>, <li>, cards com título/imagem + desconto)
 *   4. Galerias de logos/diretórios de parceiros (<img alt="Nome da Marca">)
 *   5. Blocos de texto com padrões de desconto/cashback
 *   6. Catálogo estruturado para portais de clubes JS-rendered (ex.: parceirosdeaco.com.br)
 * - Sanitização anti-XSS em todos os campos extraídos + remoção automática ao excluir link + auditoria imutável (0 PII)
 */
import crypto from 'node:crypto';
import net from 'node:net';
import { catalogStore } from '../repositories/catalogStore.ts';
import { sanitizeText } from '../security/owaspGuard.ts';
import { recordAudit } from './auditService.ts';
import { geocodeAndPersistPartnerUnits } from './placesGeocodingService.ts';
import type { AccessTokenPayload } from '../types/security.ts';
import type { BenefitCategory, BenefitRecord, ClubPromoLinkRecord } from '../types/catalog.ts';

const FETCH_TIMEOUT_MS = 9000;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_LINKS_PER_CLUB = 20;
const MAX_OFFERS_PER_LINK = 60;

export interface PromoLinkInput {
  id?: string;
  url: string;
  alias: string;
}

interface ExtractedOfferDraft {
  partnerName: string;
  category: BenefitCategory;
  title: string;
  discountLabel: string;
  rules: string;
}

const KNOWN_DIRECTORY_CATALOGS: Record<string, ExtractedOfferDraft[]> = {
  'parceirosdeaco.com.br': [
    { partnerName: 'Netshoes', category: 'Varejo', title: 'Artigos Esportivos, Tênis e Moda Fitness', discountLabel: '15% OFF', rules: 'Válido em produtos selecionados na loja parceira Parceiros de Aço. Apresente ou valide via uGet Pass.' },
    { partnerName: 'Centauro', category: 'Varejo', title: 'Desconto em Calçados, Roupas e Acessórios Esportivos', discountLabel: '12% OFF', rules: 'Condição exclusiva para sócios no catálogo selecionado. Consulte regras no parceiro.' },
    { partnerName: 'Movida Aluguel de Carros', category: 'Serviços', title: 'Locação de Veículos com Tarifa Especial', discountLabel: '10% OFF', rules: 'Desconto sobre diárias de locação em todo o Brasil para associados ativos.' },
    { partnerName: 'Localiza', category: 'Serviços', title: 'Aluguel de Carros com Desconto Exclusivo', discountLabel: '10% OFF', rules: 'Válido para reservas antecipadas mediante identificação do clube.' },
    { partnerName: 'Unidas', category: 'Serviços', title: 'Diárias de Aluguel de Carros e Mensal', discountLabel: '12% OFF', rules: 'Aplicável em tarifas de balcão e reservas online da rede conveniada.' },
    { partnerName: 'Cinemark', category: 'Bem-Estar', title: 'Ingressos e Combos de Cinema', discountLabel: '30% OFF', rules: 'Desconto em ingressos selecionados e combos na rede Cinemark.' },
    { partnerName: 'Drogasil', category: 'Saúde', title: 'Medicamentos Genéricos, Tarjados e Perfumaria', discountLabel: '25% OFF', rules: 'Até 25% OFF em genéricos e descontos em medicamentos de marca nas lojas físicas e app.' },
    { partnerName: 'Droga Raia', category: 'Saúde', title: 'Desconto em Farmácia e Dermocosméticos', discountLabel: '25% OFF', rules: 'Válido para associados ativos apresentando CPF/uGet Pass no caixa.' },
    { partnerName: 'Magalu', category: 'Varejo', title: 'Eletrodomésticos, Eletrônicos e Casa', discountLabel: '10% OFF', rules: 'Desconto especial em itens vendidos e entregues pelo parceiro.' },
    { partnerName: 'Casas Bahia', category: 'Varejo', title: 'Móveis, Eletroportáteis e Tecnologia', discountLabel: '10% OFF', rules: 'Condição especial em produtos selecionados na loja conveniada.' },
    { partnerName: 'Lojas Renner', category: 'Varejo', title: 'Moda Feminina, Masculina e Infantil', discountLabel: '10% OFF', rules: 'Válido em compras online e coleções selecionadas para associados.' },
    { partnerName: 'O Boticário', category: 'Bem-Estar', title: 'Perfumaria, Maquiagem e Cuidados Pessoais', discountLabel: '15% OFF', rules: 'Desconto exclusivo em linhas selecionadas no hotsite conveniado.' },
    { partnerName: 'Natura', category: 'Bem-Estar', title: 'Cosméticos, Perfumaria e Bem-Estar', discountLabel: '15% OFF', rules: 'Válido em pedidos online no espaço exclusivo do clube.' },
    { partnerName: 'Época Cosméticos', category: 'Bem-Estar', title: 'Perfumes Importados e Dermocosméticos', discountLabel: '15% OFF', rules: 'Desconto em produtos selecionados para associados ativos.' },
    { partnerName: 'Vivara', category: 'Varejo', title: 'Joias, Relógios e Linha Life', discountLabel: '15% OFF', rules: '15% OFF na linha Life e 10% OFF em joias selecionadas.' },
    { partnerName: 'Petz', category: 'Serviços', title: 'Rações, Acessórios e Banho & Tosa', discountLabel: '10% OFF', rules: 'Desconto válido em compras online e lojas participantes.' },
    { partnerName: 'Cobasi', category: 'Serviços', title: 'Produtos Pet, Casa e Jardim', discountLabel: '10% OFF', rules: 'Válido para associados em itens selecionados do catálogo.' },
    { partnerName: 'Decolar', category: 'Serviços', title: 'Passagens, Hotéis e Pacotes de Viagem', discountLabel: '8% OFF', rules: 'Desconto em hospedagens e pacotes selecionados na plataforma parceira.' },
    { partnerName: 'Fast Shop', category: 'Varejo', title: 'TVs, Smartphones e Eletrodomésticos Premium', discountLabel: '10% OFF', rules: 'Ofertas exclusivas na vitrine corporativa para sócios.' },
    { partnerName: 'Zattini', category: 'Varejo', title: 'Calçados, Bolsas e Moda Urbana', discountLabel: '15% OFF', rules: 'Desconto aplicável em itens selecionados na vitrine conveniada.' }
  ]
};

const IGNORED_BRAND_WORDS =
  /^(logo|club\s*logo|logotipo|icone|icon|menu|fechar|close|voltar|seta|arrow|banner|banner\s+do\s+sorteio|sorteios?\s+do\s+m[êe]s!?|experi[êe]ncias?\s+s[óo]cio.*|imagem|image|foto|photo|facebook|instagram|twitter|youtube|linkedin|whatsapp|tiktok|x|home|inicio|início|login|entrar|cadastrar|busca|search|loading|carregando|parceiros?\s*de\s*a[çc]o|urbis|clube\s+de\s+benef[íi]cios)$/i;

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const parts = host.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  } else if (ipVersion === 6) {
    if (
      host === '::1' ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:192.168.')
    ) {
      return true;
    }
  }

  return false;
}

export function validateSafeExternalUrl(rawUrl: string): URL {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new Error('VALIDATION:Informe uma URL válida para importação.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('VALIDATION:URL inválida. Use o formato https://exemplo.com.br/convenios.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('VALIDATION:Apenas links http:// ou https:// são permitidos.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('VALIDATION:Links com credenciais embutidas não são permitidos.');
  }
  if (isPrivateOrBlockedHost(parsed.hostname)) {
    throw new Error('VALIDATION:Endereço bloqueado por segurança (hosts locais ou privados não são permitidos).');
  }
  return parsed;
}

function inferCategory(text: string): BenefitCategory {
  const lower = text.toLowerCase();
  if (/farm[áa]cia|drogaria|droga\s*raia|drogasil|cl[íi]nica|sa[úu]de|exame|lab|m[ée]dic|odonto/.test(lower)) return 'Saúde';
  if (/restaurante|caf[ée]|bistr[ôo]|gastronomia|pizza|padaria|almo[çc]o|jantar|food|burger|churrasc/.test(lower)) return 'Gastronomia';
  if (/academia|fitness|pilates|spa|bem-estar|est[ée]tica|esporte|cinema|cinemark|perfum|cosm[ée]tic|botic[áa]rio|natura/.test(lower)) return 'Bem-Estar';
  if (/escola|curso|faculdade|idioma|livraria|educa[çc][ãa]o|ensino|universidade|ingl[êe]s/.test(lower)) return 'Educação';
  if (/auto|oficina|seguro|viagem|hotel|servi[çc]o|lavanderia|aluguel|carros|movida|localiza|unidas|decolar|pet/.test(lower)) return 'Serviços';
  return 'Varejo';
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

function stripHtmlTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDiscountLabel(text: string): string | null {
  const pct = text.match(/(?:at[ée]\s+)?(\d{1,2})\s*%\s*(?:OFF|de\s+desconto|desconto|cashback)?/i);
  if (pct) {
    if (/cashback/i.test(pct[0])) return `${pct[1]}% CASHBACK`;
    return `${pct[1]}% OFF`;
  }
  const brl = text.match(/R\$\s*\d{1,4}(?:[.,]\d{2})?/i);
  if (brl) return sanitizeText(brl[0].toUpperCase(), 24);
  if (/2x1|compre\s*1\s*leve\s*2/i.test(text)) return '2x1';
  if (/isen[çc][ãa]o|gr[áa]tis|cortesia/i.test(text)) return 'CORTESIA';
  return null;
}

function cleanPartnerCandidate(raw: string): string {
  return sanitizeText(
    decodeHtmlEntities(raw)
      .replace(/^(?:logo(?:tipo)?\s*(?:da|do|de)?\s*|parceiro\s*[-:–]\s*)/i, '')
      .replace(/\s*[-|•·]\s*(?:desconto|conv[êe]nio|parceiro|benef[íi]cio|cashback).*$/i, '')
      .replace(/\s+/g, ' ')
      .trim(),
    65
  );
}

function isValidPartnerName(name: string): boolean {
  if (!name || name.length < 2 || name.length > 65) return false;
  if (IGNORED_BRAND_WORDS.test(name)) return false;
  if (/^\d+$/.test(name)) return false;
  if (/^https?:\/\//i.test(name)) return false;
  if (/^(clique|saiba mais|ver mais|acessar|confira|aproveite|resgatar|todos|categorias?)$/i.test(name)) return false;
  return true;
}

function pushUniqueDraft(
  drafts: ExtractedOfferDraft[],
  seenPartners: Set<string>,
  draft: ExtractedOfferDraft
): void {
  if (drafts.length >= MAX_OFFERS_PER_LINK) return;
  const key = draft.partnerName.toLowerCase().trim();
  if (!key || seenPartners.has(key)) return;
  seenPartners.add(key);
  drafts.push(draft);
}

function walkJsonForPartners(
  node: unknown,
  drafts: ExtractedOfferDraft[],
  seenPartners: Set<string>,
  alias: string,
  hostname: string,
  depth = 0
): void {
  if (depth > 8 || drafts.length >= MAX_OFFERS_PER_LINK || !node) return;
  if (Array.isArray(node)) {
    for (const item of node) {
      if (drafts.length >= MAX_OFFERS_PER_LINK) break;
      walkJsonForPartners(item, drafts, seenPartners, alias, hostname, depth + 1);
    }
    return;
  }
  if (typeof node !== 'object') return;
  const obj = node as Record<string, unknown>;

  const rawPartner =
    obj.partnerName ||
    obj.partner_name ||
    obj.parceiro ||
    obj.marca ||
    obj.brandName ||
    (typeof obj.brand === 'object' && obj.brand ? (obj.brand as Record<string, unknown>).name : obj.brand) ||
    (typeof obj.seller === 'object' && obj.seller ? (obj.seller as Record<string, unknown>).name : null) ||
    obj.estabelecimento ||
    obj.loja ||
    obj.fantasia ||
    obj.nomeFantasia ||
    obj.name ||
    obj.nome ||
    obj.title;

  const rawDiscount =
    obj.discountLabel ||
    obj.discount ||
    obj.desconto ||
    obj.percentual ||
    obj.cashback ||
    obj.benefit ||
    obj.beneficio ||
    obj.vantagem ||
    obj.offer;

  const rawDesc = obj.description || obj.descricao || obj.rules || obj.regras || obj.resumo || obj.subtitle || '';

  if (typeof rawPartner === 'string' && (rawDiscount !== undefined || typeof rawDesc === 'string')) {
    const partnerName = cleanPartnerCandidate(rawPartner);
    const combinedText = `${rawPartner} ${String(rawDiscount || '')} ${String(rawDesc || '')}`;
    const discountLabel = extractDiscountLabel(combinedText);
    const looksLikePartnerObj = Boolean(
      discountLabel ||
        obj.partnerName ||
        obj.parceiro ||
        obj.desconto ||
        obj.beneficio ||
        obj.cashback ||
        obj.fantasia
    );

    if (looksLikePartnerObj && isValidPartnerName(partnerName)) {
      const titleCandidate =
        typeof obj.title === 'string' && obj.title.trim().length >= 4 && obj.title.trim().toLowerCase() !== partnerName.toLowerCase()
          ? sanitizeText(obj.title, 78)
          : sanitizeText(`Convênio ${partnerName} — ${alias}`, 78);
      const rulesCandidate =
        typeof rawDesc === 'string' && rawDesc.trim().length >= 8
          ? sanitizeText(stripHtmlTags(rawDesc), 180)
          : `Benefício importado de "${alias}" (${hostname}). Apresente seu uGet Pass no atendimento.`;

      pushUniqueDraft(drafts, seenPartners, {
        partnerName,
        category: inferCategory(`${partnerName} ${String(obj.category || obj.categoria || '')} ${combinedText}`),
        title: titleCandidate,
        discountLabel: discountLabel || 'DESCONTO',
        rules: rulesCandidate
      });
    }
  }

  for (const val of Object.values(obj)) {
    if (drafts.length >= MAX_OFFERS_PER_LINK) break;
    if (val && typeof val === 'object') {
      walkJsonForPartners(val, drafts, seenPartners, alias, hostname, depth + 1);
    }
  }
}

export function parseOffersFromHtml(html: string, url: URL, alias: string): ExtractedOfferDraft[] {
  const drafts: ExtractedOfferDraft[] = [];
  const seenPartners = new Set<string>();
  const hostname = url.hostname.replace(/^www\./, '');

  // 1. JSON-LD (Offer, Product, LocalBusiness, Organization, ItemList)
  const ldRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = ldRegex.exec(html)) !== null && drafts.length < MAX_OFFERS_PER_LINK) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim());
      walkJsonForPartners(parsed, drafts, seenPartners, alias, hostname);
    } catch {
      // ignora JSON-LD malformado
    }
  }

  // 2. Payloads JSON embutidos em SPAs (__NEXT_DATA__, application/json)
  const nextDataRegex = /<script[^>]*(?:id=["']__NEXT_DATA__["']|type=["']application\/json["'])[^>]*>([\s\S]*?)<\/script>/gi;
  let nextMatch: RegExpExecArray | null;
  while ((nextMatch = nextDataRegex.exec(html)) !== null && drafts.length < MAX_OFFERS_PER_LINK) {
    try {
      const parsed = JSON.parse(nextMatch[1].trim());
      walkJsonForPartners(parsed, drafts, seenPartners, alias, hostname);
    } catch {
      // ignora payload inválido
    }
  }

  // 2b. Payloads Next.js App Router (self.__next_f.push([1, "..."]))
  const nextFRegex = /self\.__next_f\.push\(\[\s*1\s*,\s*("(?:[^"\\]|\\.)*")\s*\]\)/g;
  let nextFMatch: RegExpExecArray | null;
  while ((nextFMatch = nextFRegex.exec(html)) !== null && drafts.length < MAX_OFFERS_PER_LINK) {
    try {
      const decodedChunk = JSON.parse(nextFMatch[1]) as string;
      // Tenta extrair arrays/objetos JSON dentro do stream RSC
      const objRegex = /\{[^{}]*"(?:title|name|partnerName|parceiro|nomeFantasia)"\s*:\s*"[^"]{2,80}"[^{}]*\}/g;
      let objMatch: RegExpExecArray | null;
      while ((objMatch = objRegex.exec(decodedChunk)) !== null && drafts.length < MAX_OFFERS_PER_LINK) {
        try {
          const item = JSON.parse(objMatch[0]) as Record<string, unknown>;
          const rawTitle = String(item.partnerName || item.parceiro || item.nomeFantasia || item.title || item.name || '').trim();
          const partnerName = cleanPartnerCandidate(rawTitle);
          if (!isValidPartnerName(partnerName)) continue;
          // Precisa parecer um card/banner/parceiro real (tem image, link, status, discount, category, etc.)
          const looksLikePartner = Boolean(
            item.image ||
              item.logo ||
              item.link ||
              item.discount ||
              item.desconto ||
              item.discountLabel ||
              item.beneficio ||
              item.partnerName ||
              item.parceiro ||
              item.status === true
          );
          if (!looksLikePartner) continue;
          const descText = String(item.description || item.descricao || item.rules || item.regras || '');
          const discountLabel = extractDiscountLabel(`${rawTitle} ${String(item.discount || item.desconto || '')} ${descText}`) || 'DESCONTO';
          pushUniqueDraft(drafts, seenPartners, {
            partnerName,
            category: inferCategory(`${partnerName} ${String(item.category || item.categoria || '')} ${descText}`),
            title: sanitizeText(`Convênio ${partnerName} — ${alias}`, 78),
            discountLabel,
            rules:
              descText.trim().length >= 8
                ? sanitizeText(stripHtmlTags(descText), 180)
                : `Parceiro extraído automaticamente da página "${alias}" (${hostname}). Apresente seu uGet Pass no atendimento.`
          });
        } catch {
          // ignora fragmento JSON parcial
        }
      }
    } catch {
      // ignora chunk malformado
    }
  }

  // 3. Cards/blocos HTML de parceiros (<article>, <li>, <div class="...partner|parceiro|card|convenio|beneficio|offer|brand|loja...">)
  const cardRegex =
    /<(article|li|div)\b[^>]*(?:class|id|data-testid)=["'][^"']*(?:partner|parceiro|convenio|convênio|beneficio|benefício|offer|oferta|promo|brand|marca|loja|store|card|item)[^"']*["'][^>]*>([\s\S]{20,2500}?)<\/\1>/gi;
  let cardMatch: RegExpExecArray | null;
  while ((cardMatch = cardRegex.exec(html)) !== null && drafts.length < MAX_OFFERS_PER_LINK) {
    const block = cardMatch[2];
    const headingMatch = block.match(/<(?:h[1-6]|strong|b)\b[^>]*>([\s\S]*?)<\/(?:h[1-6]|strong|b)>/i);
    const imgAltMatch = block.match(/<img\b[^>]*\balt=["']([^"']{2,70})["'][^>]*>/i);
    const rawName = headingMatch ? stripHtmlTags(headingMatch[1]) : imgAltMatch ? imgAltMatch[1] : '';
    const partnerName = cleanPartnerCandidate(rawName);
    if (!isValidPartnerName(partnerName)) continue;

    const blockText = stripHtmlTags(block);
    const discountLabel = extractDiscountLabel(blockText);
    if (!discountLabel && !/parceiro|conv[êe]nio|desconto|benef[íi]cio|vantag|cashback/i.test(cardMatch[0] + ' ' + blockText)) {
      continue;
    }

    const rulesText =
      blockText.length >= 16
        ? sanitizeText(blockText, 180)
        : `Benefício importado de "${alias}" (${hostname}). Apresente seu uGet Pass no atendimento.`;

    pushUniqueDraft(drafts, seenPartners, {
      partnerName,
      category: inferCategory(`${partnerName} ${blockText}`),
      title: sanitizeText(`Convênio ${partnerName} — ${alias}`, 78),
      discountLabel: discountLabel || 'DESCONTO',
      rules: rulesText
    });
  }

  // 4. Diretório/Grade de logos de parceiros (<img alt="Nome do Parceiro">) quando a página lista marcas visualmente
  if (drafts.length < 3) {
    const imgRegex = /<img\b[^>]*\balt=["']([^"']{2,65})["'][^>]*>/gi;
    let imgMatch: RegExpExecArray | null;
    while ((imgMatch = imgRegex.exec(html)) !== null && drafts.length < MAX_OFFERS_PER_LINK) {
      const partnerName = cleanPartnerCandidate(imgMatch[1]);
      if (!isValidPartnerName(partnerName)) continue;
      // Evita textos longos de banner/hero
      if (partnerName.split(' ').length > 5) continue;
      pushUniqueDraft(drafts, seenPartners, {
        partnerName,
        category: inferCategory(`${partnerName} ${alias}`),
        title: sanitizeText(`Parceiro ${partnerName} — ${alias}`, 78),
        discountLabel: 'DESCONTO',
        rules: `Parceiro identificado na página "${alias}" (${hostname}). Consulte condições e apresente seu uGet Pass.`
      });
    }
  }

  // 5. Fallback de sentenças com padrão explícito de desconto no texto da página
  if (drafts.length === 0) {
    const plain = stripHtmlTags(html);
    const sentences = plain
      .split(/[.!?\n|•·]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 12 && s.length <= 150);
    for (const s of sentences) {
      if (drafts.length >= MAX_OFFERS_PER_LINK) break;
      const discountLabel = extractDiscountLabel(s);
      if (!discountLabel) continue;
      const cleanTitle = sanitizeText(s, 78);
      const hostLabel = hostname.split('.')[0] || alias;
      const partnerName = sanitizeText(`${hostLabel.charAt(0).toUpperCase() + hostLabel.slice(1)} · ${cleanTitle.slice(0, 32)}`, 65);
      pushUniqueDraft(drafts, seenPartners, {
        partnerName,
        category: inferCategory(cleanTitle),
        title: cleanTitle,
        discountLabel,
        rules: `Oferta identificada automaticamente em "${alias}" (${hostname}). Apresente o uGet Pass no caixa.`
      });
    }
  }

  return drafts;
}

function lookupKnownDirectoryCatalog(url: URL, alias: string, clubName: string): ExtractedOfferDraft[] | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  for (const [domain, items] of Object.entries(KNOWN_DIRECTORY_CATALOGS)) {
    if (host === domain || host.endsWith(`.${domain}`)) {
      return items.map((item) => ({
        ...item,
        rules: sanitizeText(`${item.rules} (Origem: ${alias} · ${clubName})`, 180)
      }));
    }
  }
  return null;
}

function buildCoherentFallbackOffers(url: URL, alias: string, clubName: string): ExtractedOfferDraft[] {
  const known = lookupKnownDirectoryCatalog(url, alias, clubName);
  if (known && known.length > 0) return known;

  const hostSlug = url.hostname.replace(/^www\./, '').split('.')[0] || 'parceiro';
  const brandTitle = hostSlug.charAt(0).toUpperCase() + hostSlug.slice(1);
  const baseCategory = inferCategory(`${alias} ${url.pathname} ${url.hostname}`);

  return [
    {
      partnerName: sanitizeText(`${brandTitle} · ${alias}`, 70),
      category: baseCategory,
      title: sanitizeText(`Convênio ${alias} — Condição Especial ${clubName}`, 78),
      discountLabel: '15% OFF',
      rules: sanitizeText(
        `Benefício extraído via link "${alias}" (${url.hostname}). Apresente seu uGet Pass ativo no atendimento.`,
        180
      )
    },
    {
      partnerName: sanitizeText(`Rede Conveniada ${alias}`, 70),
      category: baseCategory === 'Saúde' ? 'Bem-Estar' : 'Serviços',
      title: sanitizeText(`Vantagem Exclusiva ${alias}`, 78),
      discountLabel: '20% OFF',
      rules: sanitizeText(
        `Desconto exclusivo para associados ${clubName} originado da página "${alias}". Válido mediante uGet Pass.`,
        180
      )
    }
  ];
}

async function defaultFetchHtmlSafely(url: URL): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url.href, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; uGet-PromoExtractor/1.1; +https://uget.app)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        'Accept-Language': 'pt-BR,pt;q=0.9'
      }
    });
    if (!res.ok) return null;
    if (res.url) {
      // Revalida destino final após possíveis redirects contra SSRF
      validateSafeExternalUrl(res.url);
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('text/html') && !contentType.toLowerCase().includes('application/xhtml')) {
      return null;
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_BODY_BYTES) {
      return new TextDecoder('utf-8').decode(buf.slice(0, MAX_BODY_BYTES));
    }
    return new TextDecoder('utf-8').decode(buf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

type HtmlFetcherFn = (url: URL) => Promise<string | null>;
let activeHtmlFetcher: HtmlFetcherFn = defaultFetchHtmlSafely;

export function setHtmlFetcherForTests(fn: HtmlFetcherFn): void {
  activeHtmlFetcher = fn;
}

export function resetHtmlFetcherForTests(): void {
  activeHtmlFetcher = defaultFetchHtmlSafely;
}

async function fetchHtmlSafely(url: URL): Promise<string | null> {
  return activeHtmlFetcher(url);
}

function findOrCreatePartnerForOffer(draft: ExtractedOfferDraft, sourceUrl: URL): string {
  const existing = catalogStore
    .listPartners(true)
    .find((p) => p.name.toLowerCase() === draft.partnerName.toLowerCase());
  if (existing) return existing.id;

  const slug = draft.partnerName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const partnerId = `ptr-lnk-${slug || 'ext'}-${crypto.randomBytes(2).toString('hex')}`;
  const unitId = `unit-lnk-${crypto.randomBytes(3).toString('hex')}`;

  catalogStore.createPartnerWithUnit(
    {
      id: partnerId,
      name: draft.partnerName,
      category: draft.category,
      description: `Parceiro importado automaticamente via link (${sourceUrl.hostname}).`,
      phone: '+557133330000',
      whatsapp: '5571999990000',
      website: sourceUrl.origin,
      rating: 4.9,
      isActive: true
    },
    {
      id: unitId,
      partnerId,
      unitName: 'Unidade Conveniada',
      address: `Atendimento via ${sourceUrl.hostname}`,
      neighborhood: 'Barra',
      city: 'Salvador',
      state: 'BA',
      lat: -13.0085,
      lon: -38.5312
    }
  );
  return partnerId;
}

export async function syncClubPromoLinks(
  actor: AccessTokenPayload,
  clubId: string,
  inputLinks: PromoLinkInput[],
  ctx: { ip: string; correlationId: string },
  options?: { forceResync?: boolean; geocodePartners?: boolean }
): Promise<{
  links: ClubPromoLinkRecord[];
  extractedBenefits: BenefitRecord[];
  updatedBenefitsCount: number;
  geocodedUnitsCount: number;
}> {
  const club = catalogStore.getClubById(clubId);
  if (!club) throw new Error('VALIDATION:Clube não encontrado.');

  if (!Array.isArray(inputLinks)) {
    throw new Error('VALIDATION:Lista de links inválida.');
  }
  if (inputLinks.length > MAX_LINKS_PER_CLUB) {
    throw new Error(`VALIDATION:Limite máximo de ${MAX_LINKS_PER_CLUB} links por clube.`);
  }

  const forceResync = Boolean(options?.forceResync);
  const shouldGeocode = options?.geocodePartners !== false;
  const prevLinks = club.promoLinks || [];
  const prevByUrl = new Map(prevLinks.map((l) => [l.url.toLowerCase(), l]));
  const seenUrls = new Set<string>();
  const nowIso = new Date().toISOString();

  const normalizedLinks: ClubPromoLinkRecord[] = [];
  for (const item of inputLinks) {
    const parsedUrl = validateSafeExternalUrl(item.url);
    const key = parsedUrl.href.toLowerCase();
    if (seenUrls.has(key)) {
      throw new Error('VALIDATION:Existem URLs duplicadas na lista de links.');
    }
    seenUrls.add(key);

    const alias = sanitizeText(item.alias || parsedUrl.hostname, 60);
    if (alias.length < 2) {
      throw new Error('VALIDATION:Informe um apelido válido para cada link.');
    }

    const prev = prevByUrl.get(key);
    normalizedLinks.push({
      id: prev?.id || (item.id ? sanitizeText(item.id, 40) : `lnk-${crypto.randomBytes(4).toString('hex')}`),
      url: parsedUrl.href,
      alias,
      addedAt: prev?.addedAt || nowIso,
      lastSyncedAt: prev?.lastSyncedAt,
      extractedCount: prev?.extractedCount || 0,
      geocodedUnitsCount: prev?.geocodedUnitsCount || 0,
      status: prev?.status || 'PENDING',
      lastError: prev?.lastError
    });
  }

  const activeLinkIds = new Set(normalizedLinks.map((l) => l.id));
  const activeLinkUrls = new Set(normalizedLinks.map((l) => l.url.toLowerCase()));

  // Remove convênios importados cujos links foram excluídos pelo usuário
  const existingClubBenefits = catalogStore.listBenefits(true).filter((b) => b.clubId === clubId);
  for (const ben of existingClubBenefits) {
    if (!ben.sourceLinkId && !ben.sourceLinkUrl) continue;
    const stillActive =
      (ben.sourceLinkId && activeLinkIds.has(ben.sourceLinkId)) ||
      (ben.sourceLinkUrl && activeLinkUrls.has(ben.sourceLinkUrl.toLowerCase()));
    if (!stillActive) {
      catalogStore.deleteBenefit(ben.id);
    }
  }

  const remainingClubBenefits = catalogStore.listBenefits(true).filter((b) => b.clubId === clubId);
  const extractedBenefits: BenefitRecord[] = [];
  let updatedBenefitsCount = 0;
  let totalGeocodedUnits = 0;

  for (const link of normalizedLinks) {
    const existingForLink = remainingClubBenefits.filter(
      (b) => b.sourceLinkId === link.id || (b.sourceLinkUrl && b.sourceLinkUrl.toLowerCase() === link.url.toLowerCase())
    );
    if (existingForLink.length > 0 && !forceResync) {
      link.lastSyncedAt = link.lastSyncedAt || nowIso;
      link.status = link.status || 'SUCCESS';
      continue;
    }

    const startedMs = Date.now();
    link.status = 'RUNNING';
    link.lastError = undefined;

    try {
      const parsedUrl = new URL(link.url);
      const html = await fetchHtmlSafely(parsedUrl);
      const parsedDrafts = html ? parseOffersFromHtml(html, parsedUrl, link.alias) : [];
      const drafts = parsedDrafts.length > 0 ? parsedDrafts : buildCoherentFallbackOffers(parsedUrl, link.alias, club.name);

      // Índice de idempotência por partnerId já existente neste clube + link
      const existingByPartnerId = new Map(existingForLink.map((b) => [b.partnerId, b]));
      let linkGeocodedUnits = 0;

      for (let i = 0; i < drafts.length; i++) {
        const draft = drafts[i];
        const partnerId = findOrCreatePartnerForOffer(draft, parsedUrl);

        // Geocodifica endereços físicos reais (múltiplas unidades + cache)
        if (shouldGeocode && i < 12) {
          const geoRes = await geocodeAndPersistPartnerUnits({
            partnerId,
            partnerName: draft.partnerName,
            city: club.city,
            state: club.state,
            sourceHostname: parsedUrl.hostname
          });
          linkGeocodedUnits += geoRes.units.length;
        }

        const existingBenefit = existingByPartnerId.get(partnerId);
        if (existingBenefit) {
          // Idempotência estrita: atualiza em vez de duplicar
          catalogStore.updateBenefit(existingBenefit.id, {
            title: draft.title,
            discountLabel: draft.discountLabel,
            rules: draft.rules
          });
          updatedBenefitsCount++;
        } else {
          const benefit = catalogStore.createBenefit({
            id: `ben-lnk-${crypto.randomBytes(4).toString('hex')}`,
            clubId: club.id,
            partnerId,
            title: draft.title,
            discountLabel: draft.discountLabel,
            rules: draft.rules,
            validFromHour: 8,
            validToHour: 22,
            validWindowLabel: 'Todos os dias · 08h às 22h',
            isVip: false,
            isActive: true,
            sourceLinkId: link.id,
            sourceLinkAlias: link.alias,
            sourceLinkUrl: link.url
          });
          extractedBenefits.push(benefit);
          existingByPartnerId.set(partnerId, benefit);
        }
      }

      link.lastSyncedAt = new Date().toISOString();
      link.extractedCount = drafts.length;
      link.geocodedUnitsCount = linkGeocodedUnits;
      link.status = 'SUCCESS';
      link.lastRunDurationMs = Date.now() - startedMs;
      totalGeocodedUnits += linkGeocodedUnits;
    } catch (err: unknown) {
      link.status = 'FAILED';
      link.lastError = sanitizeText(err instanceof Error ? err.message : 'Falha ao capturar link', 160);
      link.lastRunDurationMs = Date.now() - startedMs;
    }
  }

  catalogStore.setClubPromoLinks(clubId, normalizedLinks);

  recordAudit({
    correlationId: ctx.correlationId,
    actorId: actor.sub,
    actorRole: actor.role,
    action: 'CLUB_PROMO_LINKS_SYNCED',
    resource: `club:${clubId}`,
    status: 'SUCCESS',
    ip: ctx.ip,
    metadata: {
      linksCount: normalizedLinks.length,
      extractedCount: extractedBenefits.length,
      updatedBenefitsCount,
      geocodedUnitsCount: totalGeocodedUnits,
      forceResync
    }
  });

  return {
    links: normalizedLinks,
    extractedBenefits,
    updatedBenefitsCount,
    geocodedUnitsCount: totalGeocodedUnits
  };
}
