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
    <div className="flex items-center gap-1.5 text-xs text-stone-400">
      <User size={12} />
      <span>
        {isUpdate ? 'Diedit' : 'Dibuat'}
        {updatedBy && ` oleh ${updatedBy}`}
        {' • '}
        {timeAgo}
      </span>
    </div>
  );
}
