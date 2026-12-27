'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Settings as SettingsIcon,
  Palette,
  Package as PackageIcon,
  Disc,
  FileCode,
  Sparkles,
} from 'lucide-react';

import { usePageHeader } from '@/hooks/usePageHeader';
import { PageHeader } from '@/components/common/PageHeader';
import AppearanceTab from '@/components/settings/AppearanceTab';
import PreviewFeaturesTab from '@/components/settings/PreviewFeaturesTab';
import PackagesSection from '@/components/settings/PackagesSection';
import IsosTab from '@/components/settings/IsosTab';
import ScriptsSection from '@/components/settings/ScriptsSection';

const VALID_TABS = ['appearance', 'preview', 'packages', 'isos', 'scripts'];
const DEFAULT_TAB = 'appearance';

const TAB_ITEMS = [
  { id: 'appearance', label: 'Appearance & Themes', icon: Palette },
  { id: 'preview', label: 'Preview Features', icon: Sparkles },
  { id: 'packages', label: 'Packages', icon: PackageIcon },
  { id: 'isos', label: 'ISOs', icon: Disc },
  { id: 'scripts', label: 'Scripts', icon: FileCode },
];

export default function SettingsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabFromUrl = searchParams?.get('tab');
  const [activeTab, setActiveTab] = useState(() =>
    VALID_TABS.includes(tabFromUrl) ? tabFromUrl : DEFAULT_TAB,
  );

  useEffect(() => {
    const next = VALID_TABS.includes(tabFromUrl) ? tabFromUrl : DEFAULT_TAB;
    setActiveTab((current) => (current === next ? current : next));
  }, [tabFromUrl]);

  const handleTabChange = useCallback(
    (value) => {
      const next = VALID_TABS.includes(value) ? value : DEFAULT_TAB;
      setActiveTab(next);
      const params = new URLSearchParams(searchParams?.toString());
      params.set('tab', next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const helpConfig = useMemo(
    () => ({
      title: 'Settings',
      description: 'Configure IDE-style themes, branding, preview features, and system catalogs.',
      icon: <SettingsIcon size={20} />,
      sections: [
        {
          id: 'appearance',
          title: 'Appearance & Themes',
          icon: <Palette size={16} />,
          content: (
            <p>
              Choose independent Dark and Light presets or clone any built-in theme to customize
              all 10 surface/accent colors, border radius, shadow depth, font size, and density.
            </p>
          ),
        },
        {
          id: 'preview',
          title: 'Preview features',
          icon: <Sparkles size={16} />,
          content: (
            <p>
              Toggle experimental navigation and backend feature flags. Only super admins can change
              cluster-wide feature flags.
            </p>
          ),
        },
      ],
      quickTips: [
        'Dark and Light modes remember their active theme independently',
        'Clone any built-in preset to unlock full 10-token color and geometry editing',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Settings', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Settings help',
    },
    [helpConfig],
  );

  return (
    <div className="max-w-[1600px] w-full mx-auto px-5 py-6 lg:px-10 lg:py-8 space-y-5">
      <PageHeader
        title="Settings"
        description="Deep IDE-style themes for Dark and Light independently, whitelabel branding, and Preview features."
      />

      {/* Clean Studio Tab Strip */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex flex-wrap items-center gap-0.5 rounded-md border border-border-default bg-surface-1 p-0.5 text-xs"
      >
        {TAB_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleTabChange(item.id)}
              className={`px-3 py-1.5 rounded font-medium flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-fg-muted hover:text-fg hover:bg-surface-2/60'
              }`}
            >
              <Icon size={13} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === 'appearance' && <AppearanceTab />}
        {activeTab === 'preview' && <PreviewFeaturesTab />}
        {activeTab === 'packages' && <PackagesSection embedded />}
        {activeTab === 'isos' && <IsosTab />}
        {activeTab === 'scripts' && <ScriptsSection embedded />}
      </div>
    </div>
  );
}
