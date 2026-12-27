import { Alert, Button, EmptyState, ResponsiveStack, Skeleton } from '@infinibay/harbor';
import { History, RefreshCw } from 'lucide-react';

import { SectionCard } from './section-card';
import { formatWhen } from './policy-helpers';

// Access change log (the "Audit log" tab body). State stays owned by the page
// and arrives as props. Distinguishes the four async states: loading, error,
// empty and populated — a failed fetch must never look like "no changes yet".
export const AuditTab = ({ audit, loading, error, onRetry }) => {
  return (
    <SectionCard icon={<History size={16} className="text-accent" />} title="Access change log">
      {error ? (
        <Alert
          tone="danger"
          title="Couldn't load the audit log"
          actions={
            onRetry ? (
              <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={onRetry}>
                Retry
              </Button>
            ) : null
          }
        >
          {error}
        </Alert>
      ) : loading && !audit.length ? (
        <ResponsiveStack direction="col" gap={2}>
          <Skeleton height={36} />
          <Skeleton height={36} />
          <Skeleton height={36} />
          <Skeleton height={36} />
        </ResponsiveStack>
      ) : audit.length ? (
        <div className="rounded-lg border border-border-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="clean-table">
              <thead>
                <tr>
                  <th className="w-48">When</th>
                  <th className="w-44">Actor</th>
                  <th>Change</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((row) => (
                  <tr key={row.id}>
                    <td className="font-mono text-xs text-fg-subtle whitespace-nowrap">
                      {formatWhen(row.createdAt)}
                    </td>
                    <td className="font-semibold text-fg whitespace-nowrap">
                      {row.actorName || 'System'}
                    </td>
                    <td className="text-fg-muted">{row.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<History size={18} />}
          title="No changes recorded yet"
          description="Role and permission policy changes will appear here as they happen."
        />
      )}
    </SectionCard>
  );
};
