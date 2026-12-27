'use client';

import {
  Alert,
  Button,
  EmptyState,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import { RefreshCw } from 'lucide-react';
import { StatusChip } from '@/components/common/StatusChip';

import { timeAgo } from './utils';

export function SyncRunsSection({ runs, loading, error, onRetry }) {
  const renderBody = () => {
    if (loading && runs.length === 0) {
      return (
        <div className="studio-card p-5">
          <ResponsiveStack direction="col" gap={2}>
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={40} />
          </ResponsiveStack>
        </div>
      );
    }

    if (error && runs.length === 0) {
      return (
        <Alert
          tone="danger"
          title="Could not load sync runs"
          actions={
            onRetry ? (
              <Button size="sm" variant="secondary" onClick={onRetry}>
                Retry
              </Button>
            ) : null
          }
        >
          {error.message || 'Something went wrong while loading recent sync runs.'}
        </Alert>
      );
    }

    if (runs.length > 0) {
      return (
        <ResponsiveStack direction="col" gap={2}>
          {error ? (
            <Alert
              tone="danger"
              title="Couldn't refresh sync runs"
              actions={
                onRetry ? (
                  <Button size="sm" variant="secondary" onClick={onRetry}>
                    Retry
                  </Button>
                ) : null
              }
            >
              Showing the last-known runs.
            </Alert>
          ) : null}
          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Started</th>
                    <th className="text-right">+ Users</th>
                    <th className="text-right">~ Users</th>
                    <th className="text-right">- Users</th>
                    <th className="text-right">Groups</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => {
                    const chipStatus =
                      r.status === 'SUCCESS'
                        ? 'online'
                        : r.status === 'ERROR'
                          ? 'error'
                          : 'provisioning';
                    const label =
                      r.status === 'SUCCESS'
                        ? 'Success'
                        : r.status === 'ERROR'
                          ? 'Failed'
                          : 'Running';
                    return (
                      <tr key={r.id}>
                        <td>
                          <StatusChip status={chipStatus} label={label} />
                        </td>
                        <td className="text-xs text-fg-muted whitespace-nowrap">
                          {timeAgo(r.startedAt)}
                        </td>
                        <td className="font-mono text-xs text-right text-fg">{r.usersCreated}</td>
                        <td className="font-mono text-xs text-right text-fg">{r.usersUpdated}</td>
                        <td className="font-mono text-xs text-right text-fg">{r.usersDisabled}</td>
                        <td className="font-mono text-xs text-right text-fg">{r.groupsSeen}</td>
                        <td className={r.error ? 'text-xs text-danger' : 'text-xs text-fg-muted'}>
                          {r.error || r.message || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </ResponsiveStack>
      );
    }

    return (
      <div className="studio-card p-8">
        <EmptyState
          icon={<RefreshCw size={20} />}
          title="No sync runs yet"
          description="Run a manual sync to import directory users and record the first sync result."
        />
      </div>
    );
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-fg m-0">
          Recent Sync Runs <span className="text-fg-muted text-xs font-normal">· {runs.length}</span>
        </h2>
      </div>
      {renderBody()}
    </section>
  );
}
