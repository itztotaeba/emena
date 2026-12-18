import { formatTimeAgo } from '../helpers/auditTrail';
import { User } from 'lucide-react';

interface AuditBadgeProps {
  updatedBy?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
}

export default function AuditBadge({ updatedBy, updatedAt, createdAt }: AuditBadgeProps) {
  const displayDate = updatedAt || createdAt;

  if (!displayDate) return null;

  const timeAgo = formatTimeAgo(displayDate);
  const isUpdate = !!updatedAt;

  return (
    <div className="flex min-w-0 max-w-full items-center gap-1.5 text-xs text-ink-subtle">
      <User size={12} aria-hidden="true" className="shrink-0" />
      <span className="truncate">
        {isUpdate ? 'Diedit' : 'Dibuat'}
        {updatedBy && ` oleh ${updatedBy}`}
        {' • '}
        {timeAgo}
      </span>
    </div>
  );
}
