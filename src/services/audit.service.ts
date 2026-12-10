import { Types } from 'mongoose';
import { auditLogRepo } from '../repos';

export interface AuditEntryInput {
  actorId?: string | Types.ObjectId;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}

export const auditService = {
  async log(entry: AuditEntryInput): Promise<void> {
    try {
      await auditLogRepo.create({
        actorId: entry.actorId ? new Types.ObjectId(entry.actorId.toString()) : undefined,
        actorRole: entry.actorRole,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        metadata: entry.metadata,
      });
    } catch (err) {
      // Never break primary workflow if audit write fails
      console.error('[audit] Failed to record audit log:', err);
    }
  },

  async listLogs(page = 1, limit = 50, resourceType?: string) {
    const filter = resourceType ? { resourceType } : {};
    return auditLogRepo.list(filter, page, limit);
  },
};
