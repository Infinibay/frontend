'use client';

/**
 * BackgroundTasksMenu
 *
 * Header dropdown (to the left of the notification bell) that lists long-running
 * server tasks — cross-node VM migrations, golden image captures, etc. — with live
 * progress + status from the `backgroundTasks` Redux slice.
 */

import { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Activity,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRightLeft,
  Layers,
  X,
} from 'lucide-react';
import { Progress, Tooltip } from '@infinibay/harbor';
import {
  selectBackgroundTasks,
  selectRunningTaskCount,
  taskDismissed,
  clearFinishedTasks,
} from '@/state/slices/backgroundTasks';

const KIND_ICON = {
  migration: ArrowRightLeft,
  golden_image: Layers,
};

function timeAgo(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return `${h}h ago`;
}

function StatusIcon({ status }) {
  if (status === 'success') {
    return <CheckCircle2 size={15} className="text-success shrink-0" />;
  }
  if (status === 'error') {
    return <AlertCircle size={15} className="text-danger shrink-0" />;
  }
  return <Loader2 size={15} className="animate-spin text-accent shrink-0" />;
}

function TaskRow({ task, onDismiss }) {
  const KindIcon = KIND_ICON[task.kind] || Activity;
  const isRunning = task.status === 'running';
  const tone = task.status === 'error' ? 'rose' : task.status === 'success' ? 'green' : 'sky';

  return (
    <div className="flex gap-2.5 p-2.5 rounded-lg bg-surface-1 border border-border-subtle">
      <div className="pt-0.5">
        <StatusIcon status={task.status} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <KindIcon size={12} className="text-fg-muted shrink-0" />
          <span className="text-xs font-semibold text-fg truncate">{task.title}</span>
          <span className="ml-auto text-[11px] text-fg-muted shrink-0">
            {timeAgo(task.updatedAt)}
          </span>
        </div>

        <div
          className={`text-[11px] mt-0.5 truncate ${
            task.status === 'error' ? 'text-danger' : 'text-fg-muted'
          }`}
          title={task.status === 'error' ? task.error || task.detail : task.detail}
        >
          {task.status === 'error' ? task.error || task.detail : task.detail}
        </div>

        {task.status !== 'error' ? (
          <div className="mt-2">
            <Progress
              value={Math.max(0, Math.min(100, task.progress ?? 0))}
              tone={tone}
              shimmer={isRunning}
              showValue={false}
            />
          </div>
        ) : null}
      </div>

      {!isRunning ? (
        <button
          type="button"
          onClick={() => onDismiss(task.id)}
          aria-label="Dismiss task"
          className="self-start p-1 rounded text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
        >
          <X size={13} />
        </button>
      ) : (
        <div className="w-5 shrink-0" />
      )}
    </div>
  );
}

export function BackgroundTasksMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const dispatch = useDispatch();
  const tasks = useSelector(selectBackgroundTasks);
  const running = useSelector(selectRunningTaskCount);

  useEffect(() => {
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) setIsOpen(false);
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    if (isOpen) document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  if (tasks.length === 0) return null;

  const hasFinished = tasks.some((t) => t.status !== 'running');

  return (
    <div ref={ref} className="relative inline-block">
      <Tooltip
        content={
          running > 0
            ? `${running} background task${running > 1 ? 's' : ''} running`
            : 'Background tasks'
        }
      >
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-label={
            running > 0
              ? `${running} background task${running > 1 ? 's' : ''} running`
              : 'Background tasks'
          }
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          className="relative h-8 w-8 rounded-md border border-border-subtle bg-surface-1 flex items-center justify-center text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
        >
          {running > 0 ? (
            <Loader2 size={14} className="animate-spin text-accent" />
          ) : (
            <Activity size={14} />
          )}
          {running > 0 ? (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent text-[10px] font-semibold text-white flex items-center justify-center pointer-events-none">
              {running > 99 ? '99+' : running}
            </span>
          ) : null}
        </button>
      </Tooltip>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Background tasks"
          className="absolute top-[calc(100%+8px)] right-0 w-[360px] max-w-[calc(100vw-24px)] rounded-xl border border-border-strong bg-surface-raised shadow-2xl z-[60] overflow-hidden"
        >
          <div className="flex items-center gap-2 px-3.5 py-3 border-b border-border-subtle">
            <span className="text-xs font-bold text-fg">Background tasks</span>
            {running > 0 ? (
              <span className="text-[11px] text-fg-muted">{running} running</span>
            ) : null}
            {hasFinished ? (
              <button
                type="button"
                onClick={() => dispatch(clearFinishedTasks())}
                className="ml-auto text-[11px] font-medium text-fg-muted hover:text-fg transition-colors"
              >
                Clear finished
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 p-2.5 max-h-[400px] overflow-y-auto">
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onDismiss={(id) => dispatch(taskDismissed(id))}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default BackgroundTasksMenu;
