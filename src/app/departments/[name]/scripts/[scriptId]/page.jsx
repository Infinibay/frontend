'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import yaml from 'js-yaml';
import {
  Calendar,
  Clock,
  FileCode,
  History,
  Monitor,
  Server,
  Tag as TagIcon,
  Terminal,
  User,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  CodeBlock,
  LoadingOverlay,
  Page,
  PropertyList,
  ResponsiveGrid,
  ResponsiveStack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from '@infinibay/harbor';

import { useDepartmentsQuery, useScriptQuery } from '@/gql/hooks';
import { usePageHeader } from '@/hooks/usePageHeader';

import ExecutionLogsTab from './components/ExecutionLogsTab';
import ScheduleTab from './components/ScheduleTab';

// The Script query returns raw YAML in `content`; extract the runnable body the
// same way the editor page does (there is no `parsedContent` field). Kept at
// module scope so the try/catch lives outside the component's useMemo — the
// React compiler cannot preserve memoization around a try/catch inside a hook.
function parseScriptBody(content) {
  if (!content) return '';
  try {
    const parsed = yaml.load(content);
    return parsed?.script || '';
  } catch {
    return '';
  }
}

// OS enum values arrive uppercase (WINDOWS / LINUX). Normalize before comparing
// and render a human-friendly label.
function formatOsLabel(os) {
  const value = String(os || '').toLowerCase();
  if (!value) return 'Unknown';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function ScriptDetailPage() {
  const params = useParams();
  const router = useRouter();
  const departmentName = params.name;
  const scriptId = params.scriptId;

  const [activeTab, setActiveTab] = useState('overview');

  const { data, loading, error } = useScriptQuery({
    variables: { id: scriptId },
  });

  const { data: departmentsData, loading: departmentLoading } =
    useDepartmentsQuery();

  const script = data?.script;

  const department = useMemo(() => {
    if (!departmentsData?.departments || !departmentName) return null;
    return departmentsData.departments.find(
      (d) => d.name.toLowerCase() === departmentName.toLowerCase(),
    );
  }, [departmentsData, departmentName]);

  const departmentId = department?.id;

  const scriptBody = useMemo(
    () => parseScriptBody(script?.content),
    [script?.content],
  );

  const helpConfig = useMemo(
    () => ({
      title: 'Script Details Help',
      description: 'Understand script configuration and execution',
      icon: <FileCode size={18} />,
      sections: [
        {
          id: 'overview',
          title: 'Overview Tab',
          icon: <FileCode size={14} />,
          content: (
            <ResponsiveStack direction="col" gap={2}>
              <span>
                View script metadata, configuration, inputs, and full code.
              </span>
            </ResponsiveStack>
          ),
        },
        {
          id: 'schedule',
          title: 'Schedule Tab',
          icon: <Calendar size={14} />,
          content: (
            <ResponsiveStack direction="col" gap={2}>
              <span>
                Execute immediately or schedule later on selected VMs.
              </span>
            </ResponsiveStack>
          ),
        },
        {
          id: 'logs',
          title: 'Execution Logs Tab',
          icon: <History size={14} />,
          content: (
            <ResponsiveStack direction="col" gap={2}>
              <span>
                View execution history across all VMs, filter by status, VM,
                and date.
              </span>
            </ResponsiveStack>
          ),
        },
      ],
      quickTips: [
        'Use the Overview tab to verify script configuration',
        'Use the Schedule tab to configure when and where scripts run',
        'View execution history and debug logs in the Execution Logs tab',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Departments', href: '/departments' },
        {
          label: departmentName || 'Department',
          href: `/departments/${departmentName}`,
        },
        {
          label: 'Scripts',
          href: `/departments/${departmentName}/scripts`,
        },
        { label: script?.name || 'Script', isCurrent: true },
      ],
      title: script?.name || 'Script Details',
      backButton: {
        href: `/departments/${departmentName}/scripts`,
        label: 'Back to Scripts',
      },
      actions: [
        {
          id: 'edit',
          label: 'Edit',
          icon: 'Edit3',
          variant: 'outline',
          size: 'sm',
          onClick: () => router.push(`/scripts/${scriptId}`),
          tooltip: 'Edit script in editor',
        },
      ],
      helpConfig,
      helpTooltip: 'Script details help',
    },
    [departmentName, script?.name, scriptId],
  );

  // First-load only: warm-cache navigation / background revalidation keeps prior
  // data, so don't blank the whole page (and remount the active polling tab) once
  // the script has loaded.
  if (loading && !data) {
    return (
      <Page>
        <LoadingOverlay label="Loading script details…" />
      </Page>
    );
  }

  if (error || !script) {
    return (
      <Page>
        <Alert
          tone="danger"
          title="Script not found"
          icon={<FileCode size={16} />}
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push(`/departments/${departmentName}/scripts`)}
            >
              Back to Scripts
            </Button>
          }
        >
          The requested script could not be found.
        </Alert>
      </Page>
    );
  }

  const osList = Array.isArray(script.os)
    ? script.os.filter(Boolean)
    : script.os
      ? [script.os]
      : [];
  const inputCount =
    script.inputCount ?? script.parsedInputs?.length ?? 0;

  const metadataItems = [
    {
      key: 'created',
      label: (
        <ResponsiveStack direction="row" gap={1} align="center">
          <Clock size={12} />
          <span>Created</span>
        </ResponsiveStack>
      ),
      value: new Date(script.createdAt).toLocaleDateString(),
    },
    script.updatedAt && {
      key: 'updated',
      label: (
        <ResponsiveStack direction="row" gap={1} align="center">
          <Clock size={12} />
          <span>Updated</span>
        </ResponsiveStack>
      ),
      value: new Date(script.updatedAt).toLocaleDateString(),
    },
    script.createdBy && {
      key: 'author',
      label: (
        <ResponsiveStack direction="row" gap={1} align="center">
          <User size={12} />
          <span>Created by</span>
        </ResponsiveStack>
      ),
      value:
        [script.createdBy.firstName, script.createdBy.lastName]
          .filter(Boolean)
          .join(' ') ||
        script.createdBy.email ||
        'Unknown',
    },
  ].filter(Boolean);

  return (
    <Page>
      <Tabs value={activeTab} onValueChange={setActiveTab} variant="pill">
        <TabList>
          <Tab value="overview" icon={<FileCode size={12} />}>
            Overview
          </Tab>
          <Tab value="schedule" icon={<Calendar size={12} />}>
            Schedule
          </Tab>
          <Tab value="logs" icon={<History size={12} />}>
            Execution Logs
          </Tab>
        </TabList>

        <TabPanel value="overview">
          <ResponsiveStack direction="col" gap={4}>
            <div className="studio-card p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <FileCode size={17} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-fg">{script.name}</h2>
                  <p className="text-xs text-fg-muted mt-0.5">
                    {script.description || 'No description provided'}
                  </p>
                </div>
              </div>
              {script.tags?.length ? (
                <ResponsiveStack direction="row" gap={1} wrap>
                  {script.tags.map((tag) => (
                    <Badge
                      key={tag}
                      tone="neutral"
                      icon={<TagIcon size={10} />}
                    >
                      {tag}
                    </Badge>
                  ))}
                </ResponsiveStack>
              ) : null}
              <PropertyList items={metadataItems} variant="cards" />
            </div>

            <div className="studio-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-fg">Configuration</h3>
              <ResponsiveGrid columns={{ base: 1, md: 2 }} gap={4}>
                {osList.length > 0 ? (
                  <ResponsiveStack direction="col" gap={2}>
                    <strong className="text-xs text-fg-subtle">Operating systems</strong>
                    <ResponsiveStack direction="row" gap={1} wrap>
                      {osList.map((os) => (
                        <Badge
                          key={os}
                          tone="neutral"
                          icon={
                            String(os).toLowerCase() === 'windows' ? (
                              <Monitor size={10} />
                            ) : (
                              <Server size={10} />
                            )
                          }
                        >
                          {formatOsLabel(os)}
                        </Badge>
                      ))}
                    </ResponsiveStack>
                  </ResponsiveStack>
                ) : null}

                <ResponsiveStack direction="col" gap={2}>
                  <strong className="text-xs text-fg-subtle">Shell type</strong>
                  <ResponsiveStack direction="row" gap={1}>
                    <Badge tone="neutral" icon={<Terminal size={10} />}>
                      {script.shell}
                    </Badge>
                  </ResponsiveStack>
                </ResponsiveStack>

                {script.hasInputs ? (
                  <ResponsiveStack direction="col" gap={2}>
                    <strong className="text-xs text-fg-subtle">Script inputs</strong>
                    <ResponsiveStack direction="row" gap={1}>
                      <Badge tone="neutral">
                        {inputCount} input
                        {inputCount !== 1 ? 's' : ''} configured
                      </Badge>
                    </ResponsiveStack>
                  </ResponsiveStack>
                ) : null}
              </ResponsiveGrid>
            </div>

            {script.hasInputs && script.parsedInputs?.length ? (
              <div className="studio-card p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-fg">Script inputs</h3>
                  <p className="text-xs text-fg-muted mt-0.5">
                    Parameters requested when running this script
                  </p>
                </div>
                <ResponsiveStack direction="col" gap={2}>
                  {script.parsedInputs.map((input, index) => (
                    <div
                      key={`${input.name}-${index}`}
                      className="rounded-lg border border-border-subtle bg-surface-1/60 p-3"
                    >
                      <ResponsiveGrid columns={{ base: 1, md: 4 }} gap={3}>
                        <ResponsiveStack direction="col" gap={1}>
                          <strong className="text-xs text-fg">{input.label || input.name}</strong>
                          {input.description ? (
                            <span className="text-xs text-fg-muted">{input.description}</span>
                          ) : null}
                        </ResponsiveStack>
                        <Badge tone="neutral">{input.type}</Badge>
                        <Badge tone={input.required ? 'danger' : 'neutral'}>
                          {input.required ? 'Required' : 'Optional'}
                        </Badge>
                        {input.default ? (
                          <code className="font-mono text-xs text-fg">{input.default}</code>
                        ) : (
                          <span className="text-xs text-fg-subtle">—</span>
                        )}
                      </ResponsiveGrid>
                    </div>
                  ))}
                </ResponsiveStack>
              </div>
            ) : null}

            <div className="studio-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-fg">Script content</h3>
              <CodeBlock
                lang={script.shell || 'bash'}
                code={scriptBody || '# No content available'}
              />
            </div>
          </ResponsiveStack>
        </TabPanel>

        <TabPanel value="schedule">
          {script && departmentId ? (
            <ScheduleTab
              scriptId={scriptId}
              departmentId={departmentId}
              departmentName={departmentName}
              script={script}
            />
          ) : (
            <Alert tone="info" icon={<Calendar size={14} />}>
              {departmentLoading
                ? 'Loading…'
                : 'Unable to load scheduling data.'}
            </Alert>
          )}
        </TabPanel>

        <TabPanel value="logs">
          {script && departmentId ? (
            <ExecutionLogsTab
              scriptId={scriptId}
              departmentId={departmentId}
              departmentName={departmentName}
              script={script}
            />
          ) : (
            <Alert tone="info" icon={<History size={14} />}>
              {departmentLoading
                ? 'Loading…'
                : 'Unable to load execution logs.'}
            </Alert>
          )}
        </TabPanel>
      </Tabs>
    </Page>
  );
}
