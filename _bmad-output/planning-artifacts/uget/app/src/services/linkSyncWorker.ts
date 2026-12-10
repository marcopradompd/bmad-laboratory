/**
 * uGet — Worker Assíncrono & Agendador Periódico de Captura de Links (Módulo 8)
 * - Fila nativa em background sem dependências externas (zero bloqueio nas rotas HTTP)
 * - Reexecução periódica configurável via UGET_LINK_RESYNC_INTERVAL_MS (padrão 6h)
 * - Registro de status, duração, contagem de convênios/unidades e erros por job
 */
import crypto from 'node:crypto';
import { catalogStore } from '../repositories/catalogStore.ts';
import { syncClubPromoLinks } from './linkImportService.ts';
import { ROLES, type AccessTokenPayload } from '../types/security.ts';

export interface LinkSyncJobStatus {
  jobId: string;
  clubId: string;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  startedAt: string;
  finishedAt?: string;
  extractedCount: number;
  updatedCount: number;
  geocodedUnitsCount: number;
  error?: string;
}

const jobHistoryByClub = new Map<string, LinkSyncJobStatus>();
let periodicTimer: NodeJS.Timeout | null = null;

export function getClubSyncJobStatus(clubId: string): LinkSyncJobStatus | null {
  const job = jobHistoryByClub.get(clubId);
  return job ? { ...job } : null;
}

/**
 * Enfileira uma re-sincronização assíncrona em background para os links de um clube.
 */
export function enqueueClubLinkResyncJob(
  actor: AccessTokenPayload,
  clubId: string,
  ctx: { ip: string; correlationId: string }
): LinkSyncJobStatus {
  const club = catalogStore.getClubById(clubId);
  if (!club) throw new Error('VALIDATION:Clube não encontrado.');

  const job: LinkSyncJobStatus = {
    jobId: `job-lnk-${crypto.randomBytes(4).toString('hex')}`,
    clubId,
    status: 'QUEUED',
    startedAt: new Date().toISOString(),
    extractedCount: 0,
    updatedCount: 0,
    geocodedUnitsCount: 0
  };
  jobHistoryByClub.set(clubId, job);

  setImmediate(async () => {
    job.status = 'RUNNING';
    try {
      const currentClub = catalogStore.getClubById(clubId);
      const links = (currentClub?.promoLinks || []).map((l) => ({
        id: l.id,
        url: l.url,
        alias: l.alias
      }));
      const result = await syncClubPromoLinks(actor, clubId, links, ctx, {
        forceResync: true,
        geocodePartners: true
      });
      job.status = 'COMPLETED';
      job.extractedCount = result.extractedBenefits.length;
      job.updatedCount = result.updatedBenefitsCount;
      job.geocodedUnitsCount = result.geocodedUnitsCount;
      job.finishedAt = new Date().toISOString();
    } catch (err: unknown) {
      job.status = 'FAILED';
      job.error = err instanceof Error ? err.message : 'Erro desconhecido no worker';
      job.finishedAt = new Date().toISOString();
    }
  });

  return { ...job };
}

/**
 * Inicia agendador periódico (cron leve nativo) para revalidar links de todos os clubes ativos.
 */
export function startPeriodicLinkSync(intervalMs: number): void {
  if (periodicTimer || intervalMs < 60_000) return;
  const systemActor: AccessTokenPayload = {
    sub: 'system-link-sync-worker',
    role: ROLES.SUPER_ADMIN,
    jti: 'worker',
    iat: 0,
    exp: Number.MAX_SAFE_INTEGER
  };

  periodicTimer = setInterval(() => {
    const clubs = catalogStore.listClubs(false).filter((c) => (c.promoLinks || []).length > 0);
    for (const club of clubs) {
      enqueueClubLinkResyncJob(systemActor, club.id, {
        ip: '127.0.0.1',
        correlationId: crypto.randomUUID()
      });
    }
  }, intervalMs);

  // Não impede o encerramento limpo do processo Node.js
  if (typeof periodicTimer.unref === 'function') {
    periodicTimer.unref();
  }
}

export function stopPeriodicLinkSync(): void {
  if (periodicTimer) {
    clearInterval(periodicTimer);
    periodicTimer = null;
  }
}
