'use client';

import { useMemo, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  ArrowRight,
  Ban,
  Filter,
  Globe,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  Switch,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import {
  ADD_DEPT_NETWORK_FILTER_M,
  BULK_IMPORT_DEPT_NETWORK_FILTERS_M,
  CLEAR_DEPT_NETWORK_FILTERS_M,
  REMOVE_DEPT_NETWORK_FILTER_M,
  UPDATE_DEPT_NETWORK_FILTER_M,
} from './departmentGql';

const STARTER_PRESETS = [
  {
    label: 'Social Media',
    category: 'Social Media',
    entries: [
      'facebook.com',
      'fbcdn.net',
      'instagram.com',
      'tiktok.com',
      'x.com',
      'twitter.com',
      'reddit.com',
    ].join('\n'),
  },
  {
    label: 'Common Ads & Trackers',
    category: 'Ads & Trackers',
    entries: [
      'doubleclick.net',
      'googlesyndication.com',
      'googleadservices.com',
      'adservice.google.com',
      'ads.yahoo.com',
      'taboola.com',
      'outbrain.com',
      'scorecardresearch.com',
      'hotjar.com',
      'mixpanel.com',
    ].join('\n'),
  },
  {
    label: 'Personal Cloud Storage',
    category: 'Cloud Storage',
    entries: ['mega.nz', 'wetransfer.com', 'mediafire.com'].join('\n'),
  },
];

const ACTION_OPTIONS = [
  { value: 'BLOCK', label: 'Block' },
  { value: 'REDIRECT', label: 'Redirect to IPv4' },
];

const DepartmentNetworkFilterCard = ({
  departmentId,
  gatewayIP,
  filters = [],
  desktopOptions = [],
  onChanged,
}) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [quickIp, setQuickIp] = useState('');
  const [quickDomain, setQuickDomain] = useState('');

  // Add / Edit modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    target: '',
    action: 'BLOCK',
    redirectTo: '',
    category: '',
    note: '',
  });

  // Bulk import modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importForm, setImportForm] = useState({
    rawList: '',
    action: 'BLOCK',
    redirectTo: '',
    category: '',
  });

  // Clear confirmation modal
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const [addFilter, { loading: adding }] = useMutation(ADD_DEPT_NETWORK_FILTER_M);
  const [bulkImport, { loading: importing }] = useMutation(BULK_IMPORT_DEPT_NETWORK_FILTERS_M);
  const [updateFilter, { loading: updating }] = useMutation(UPDATE_DEPT_NETWORK_FILTER_M);
  const [removeFilter] = useMutation(REMOVE_DEPT_NETWORK_FILTER_M);
  const [clearFilters, { loading: clearing }] = useMutation(CLEAR_DEPT_NETWORK_FILTERS_M);

  const categories = useMemo(() => {
    const set = new Set();
    for (const f of filters) {
      if (f.category) set.add(f.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [filters]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filters.filter((f) => {
      if (actionFilter !== 'ALL' && f.action !== actionFilter) return false;
      if (categoryFilter !== 'ALL' && (f.category || '') !== categoryFilter) return false;
      if (!q) return true;
      return (
        f.target.toLowerCase().includes(q) ||
        (f.redirectTo || '').toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q) ||
        (f.note || '').toLowerCase().includes(q)
      );
    });
  }, [filters, search, actionFilter, categoryFilter]);

  const activeCount = useMemo(
    () => filters.filter((f) => f.enabled).length,
    [filters],
  );

  const handleQuickAdd = async (rawTarget, categoryLabel, clearFn) => {
    const val = rawTarget.trim();
    if (!val) return;
    try {
      await addFilter({
        variables: {
          departmentId,
          input: {
            target: val,
            action: 'BLOCK',
            category: categoryLabel,
          },
        },
      });
      toast.success(`Blocked ${val}`);
      clearFn('');
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || `Could not block ${val}`);
    }
  };

  const handleQuickPresetBlock = async (preset) => {
    try {
      const res = await bulkImport({
        variables: {
          departmentId,
          input: {
            rawList: preset.entries,
            action: 'BLOCK',
            category: preset.category,
          },
        },
      });
      const r = res.data?.bulkImportDepartmentNetworkFilters;
      toast.success(
        `Applied ${preset.label} pack (${r?.added || 0} added${r?.duplicates ? `, ${r.duplicates} already existed` : ''})`,
      );
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || `Could not apply ${preset.label} pack`);
    }
  };

  const openAddModal = () => {
    setEditingRule(null);
    setRuleForm({
      target: '',
      action: 'BLOCK',
      redirectTo: '',
      category: categoryFilter !== 'ALL' ? categoryFilter : '',
      note: '',
    });
    setRuleModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setRuleForm({
      target: rule.target,
      action: rule.action,
      redirectTo: rule.redirectTo || '',
      category: rule.category || '',
      note: rule.note || '',
    });
    setRuleModalOpen(true);
  };

  const handleSaveRule = async () => {
    try {
      if (editingRule) {
        await updateFilter({
          variables: {
            departmentId,
            id: editingRule.id,
            input: {
              action: ruleForm.action,
              redirectTo: ruleForm.action === 'REDIRECT' ? ruleForm.redirectTo.trim() : null,
              category: ruleForm.category.trim(),
              note: ruleForm.note.trim(),
            },
          },
        });
        toast.success(`Updated filter for ${editingRule.target}`);
      } else {
        await addFilter({
          variables: {
            departmentId,
            input: {
              target: ruleForm.target.trim(),
              action: ruleForm.action,
              redirectTo: ruleForm.action === 'REDIRECT' ? ruleForm.redirectTo.trim() : undefined,
              category: ruleForm.category.trim() || undefined,
              note: ruleForm.note.trim() || undefined,
            },
          },
        });
        toast.success(`Saved filter rule for ${ruleForm.target.trim()}`);
      }
      setRuleModalOpen(false);
      setEditingRule(null);
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || 'Could not save filter rule');
    }
  };

  const handleBulkImport = async () => {
    try {
      const res = await bulkImport({
        variables: {
          departmentId,
          input: {
            rawList: importForm.rawList,
            action: importForm.action,
            redirectTo: importForm.action === 'REDIRECT' ? importForm.redirectTo.trim() : undefined,
            category: importForm.category.trim() || undefined,
          },
        },
      });
      const r = res.data?.bulkImportDepartmentNetworkFilters;
      const parts = [`${r?.added || 0} added`];
      if (r?.duplicates) parts.push(`${r.duplicates} already existed`);
      if (r?.skipped) parts.push(`${r.skipped} skipped`);
      toast.success(`Imported filter list (${parts.join(', ')})`);
      setImportModalOpen(false);
      setImportForm({ rawList: '', action: 'BLOCK', redirectTo: '', category: '' });
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || 'Could not import filter list');
    }
  };

  const handleToggleRule = async (rule, enabled) => {
    try {
      await updateFilter({
        variables: {
          departmentId,
          id: rule.id,
          input: { enabled },
        },
      });
      toast.success(`${enabled ? 'Enabled' : 'Disabled'} ${rule.target}`);
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || 'Could not toggle filter rule');
    }
  };

  const handleRemoveRule = async (rule) => {
    try {
      await removeFilter({
        variables: { departmentId, id: rule.id },
      });
      toast.success(`Removed filter for ${rule.target}`);
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || 'Could not remove filter rule');
    }
  };

  const handleClear = async () => {
    try {
      const targetCategory = categoryFilter !== 'ALL' ? categoryFilter : undefined;
      await clearFilters({
        variables: { departmentId, category: targetCategory },
      });
      toast.success(
        targetCategory
          ? `Cleared all rules in "${targetCategory}"`
          : 'Cleared all network filter rules',
      );
      setClearConfirmOpen(false);
      setCategoryFilter('ALL');
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || 'Could not clear filter rules');
    }
  };

  const applyPresetToModal = (preset) => {
    setImportForm((prev) => ({
      ...prev,
      rawList: prev.rawList.trim()
        ? `${prev.rawList.trim()}\n${preset.entries}`
        : preset.entries,
      category: prev.category.trim() || preset.category,
    }));
  };

  return (
    <div className="space-y-5">
      {/* Quick IP & Website Blocking Row (Matches Prototype Studio) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="studio-card p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-danger/15 text-danger flex items-center justify-center shrink-0">
                <Ban size={15} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-fg">IP &amp; CIDR Blocklist</h3>
                <p className="text-xs text-fg-muted truncate">
                  Block external IPv4 or CIDR ranges via nftables.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={quickIp}
                onChange={(e) => setQuickIp(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' && handleQuickAdd(quickIp, 'IP Blocklist', setQuickIp)
                }
                placeholder="e.g. 203.0.113.45 or 198.51.100.0/24"
                className="flex-1 min-w-0 h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
              />
              <Button
                variant="secondary"
                size="sm"
                icon={<Plus size={13} />}
                className="shrink-0 whitespace-nowrap"
                loading={adding}
                disabled={!quickIp.trim()}
                onClick={() => handleQuickAdd(quickIp, 'IP Blocklist', setQuickIp)}
              >
                Block IP
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] min-h-[24px]">
            <span className="text-fg-subtle truncate">
              Enforced on department bridge egress (IPv4 &amp; CIDR).
            </span>
            <button
              type="button"
              onClick={() => {
                setImportForm({ rawList: '', action: 'BLOCK', redirectTo: '', category: 'IP Blocklist' });
                setImportModalOpen(true);
              }}
              className="shrink-0 rounded border border-border-subtle bg-surface-1 hover:border-accent px-2 py-0.5 text-fg-muted hover:text-fg transition-colors whitespace-nowrap"
            >
              + Bulk import
            </button>
          </div>
        </div>

        <div className="studio-card p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-warning/15 text-warning flex items-center justify-center shrink-0">
                <Globe size={15} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-fg">Website &amp; Domain Blocking</h3>
                <p className="text-xs text-fg-muted truncate">
                  Enforced at department DNS{gatewayIP ? ` (${gatewayIP})` : ''} — domains &amp; subdomains.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={quickDomain}
                onChange={(e) => setQuickDomain(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' && handleQuickAdd(quickDomain, 'Websites', setQuickDomain)
                }
                placeholder="e.g. tiktok.com, youtube.com"
                className="flex-1 min-w-0 h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
              />
              <Button
                variant="secondary"
                size="sm"
                icon={<Plus size={13} />}
                className="shrink-0 whitespace-nowrap"
                loading={adding}
                disabled={!quickDomain.trim()}
                onClick={() => handleQuickAdd(quickDomain, 'Websites', setQuickDomain)}
              >
                Block Site
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] min-h-[24px]">
            <span className="text-fg-subtle font-medium whitespace-nowrap">Quick packs:</span>
            {STARTER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                title={preset.label}
                disabled={importing}
                onClick={() => handleQuickPresetBlock(preset)}
                className="rounded border border-border-subtle bg-surface-1 hover:border-accent px-2 py-0.5 text-fg-muted hover:text-fg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                + {preset.category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Content & Network Filters Table / List */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-fg">
              Active Content &amp; Network Filters ({activeCount}/{filters.length})
            </h3>
            <p className="text-xs text-fg-muted mt-0.5">
              Block or redirect websites and IPv4/CIDR ranges across all desktops in this department.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={openAddModal}
            >
              Add Rule
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Upload size={14} />}
              onClick={() => setImportModalOpen(true)}
            >
              Import List
            </Button>
            {filters.length > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash2 size={13} />}
                onClick={() => setClearConfirmOpen(true)}
              >
                {categoryFilter !== 'ALL' ? `Clear "${categoryFilter}"` : 'Clear all'}
              </Button>
            ) : null}
          </div>
        </div>

        {filters.length === 0 ? (
          <EmptyState
            variant="dashed"
            icon={<Filter size={16} />}
            title="No network filter rules"
            description="Block social media, ad/tracker lists, or unsafe IPs, or redirect domains to an internal server."
          />
        ) : (
          <div className="space-y-3">
            {/* Search & filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search domain, IP, category, or note…"
                  className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-8 pr-3 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
              </div>
              <div className="flex items-center gap-1">
                {['ALL', 'BLOCK', 'REDIRECT'].map((mode) => (
                  <Button
                    key={mode}
                    size="sm"
                    variant={actionFilter === mode ? 'secondary' : 'ghost'}
                    onClick={() => setActionFilter(mode)}
                  >
                    {mode === 'ALL' ? 'All' : mode === 'BLOCK' ? 'Block' : 'Redirect'}
                  </Button>
                ))}
              </div>
              {categories.length > 0 ? (
                <div className="min-w-[160px]">
                  <StudioSelect
                    size="sm"
                    value={categoryFilter}
                    onChange={(v) => setCategoryFilter(v || 'ALL')}
                    ariaLabel="Filter by category"
                    options={[
                      { value: 'ALL', label: 'All categories' },
                      ...categories.map((c) => ({ value: c, label: c })),
                    ]}
                  />
                </div>
              ) : null}
            </div>

            {filteredRules.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<Search size={16} />}
                title="No matching filter rules"
                description="Try clearing your search or category filter."
              />
            ) : (
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredRules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      rule.enabled ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={rule.action === 'BLOCK' ? 'danger' : 'info'}>
                          {rule.action === 'BLOCK' ? 'Block' : 'Redirect'}
                        </Badge>
                        <span className="font-mono font-medium text-fg truncate">
                          {rule.target}
                        </span>
                        {rule.action === 'REDIRECT' && rule.redirectTo ? (
                          <span className="inline-flex items-center gap-1 font-mono text-fg-muted">
                            <ArrowRight size={11} />
                            <span className="text-fg">{rule.redirectTo}</span>
                          </span>
                        ) : null}
                        <Badge tone="neutral">
                          {rule.targetType === 'IP' ? 'IP' : 'Domain'}
                        </Badge>
                        {rule.category ? (
                          <Badge tone="neutral">{rule.category}</Badge>
                        ) : null}
                      </div>
                      {rule.note ? (
                        <div className="text-fg-muted mt-0.5 truncate">{rule.note}</div>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Switch
                        checked={Boolean(rule.enabled)}
                        onChange={(e) => handleToggleRule(rule, e.target.checked)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Edit filter ${rule.target}`}
                        icon={<Pencil size={13} />}
                        onClick={() => openEditModal(rule)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove filter ${rule.target}`}
                        icon={<Trash2 size={13} />}
                        onClick={() => handleRemoveRule(rule)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Rule Modal */}
      <StudioModal
        open={ruleModalOpen}
        onClose={() => {
          setRuleModalOpen(false);
          setEditingRule(null);
        }}
        title={editingRule ? 'Edit Filter Rule' : 'Add Network Filter Rule'}
        description="Domains also match subdomains (e.g. facebook.com blocks www.facebook.com)."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setRuleModalOpen(false);
                setEditingRule(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={adding || updating}
              disabled={
                !ruleForm.target.trim() ||
                (ruleForm.action === 'REDIRECT' && !ruleForm.redirectTo.trim())
              }
              onClick={handleSaveRule}
            >
              {editingRule ? 'Save Changes' : 'Add Rule'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Domain, URL, IPv4, or CIDR
            </label>
            <input
              value={ruleForm.target}
              disabled={Boolean(editingRule)}
              onChange={(e) => setRuleForm((f) => ({ ...f, target: e.target.value }))}
              placeholder="facebook.com or 185.220.101.0/24"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && ruleForm.target.trim()) handleSaveRule();
              }}
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg disabled:opacity-60 focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Action</label>
            <StudioSelect
              size="sm"
              value={ruleForm.action}
              onChange={(v) => setRuleForm((f) => ({ ...f, action: v }))}
              ariaLabel="Filter action"
              options={ACTION_OPTIONS}
            />
          </div>

          {ruleForm.action === 'REDIRECT' ? (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-fg-subtle">
                Redirect destination (Desktop or IPv4)
              </label>
              {desktopOptions.length > 0 ? (
                <StudioSelect
                  size="sm"
                  searchable
                  value={
                    desktopOptions.some((o) => o.value === ruleForm.redirectTo)
                      ? ruleForm.redirectTo
                      : ''
                  }
                  placeholder="Pick a desktop in this department…"
                  ariaLabel="Pick destination desktop"
                  onChange={(ip) => setRuleForm((f) => ({ ...f, redirectTo: ip }))}
                  options={desktopOptions}
                />
              ) : null}
              <input
                value={ruleForm.redirectTo}
                onChange={(e) => setRuleForm((f) => ({ ...f, redirectTo: e.target.value }))}
                placeholder="Or enter IPv4 directly (e.g. 10.10.1.50)"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          ) : null}

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Category (optional)
            </label>
            <input
              value={ruleForm.category}
              onChange={(e) => setRuleForm((f) => ({ ...f, category: e.target.value }))}
              placeholder="Social Media, Ads, Malware…"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Note (optional)
            </label>
            <input
              value={ruleForm.note}
              onChange={(e) => setRuleForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Blocked per company policy"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>
        </div>
      </StudioModal>

      {/* Bulk Import Modal */}
      <StudioModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Filter List"
        description="Paste domains, URLs, IPv4/CIDR addresses, hosts-file lines (0.0.0.0 domain), or AdBlock rules (||domain^). Up to 2,000 entries per import."
        size="md"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setImportModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={importing}
              disabled={
                !importForm.rawList.trim() ||
                (importForm.action === 'REDIRECT' && !importForm.redirectTo.trim())
              }
              onClick={handleBulkImport}
            >
              Import Rules
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-fg-muted mr-1">Starter presets:</span>
            {STARTER_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                size="sm"
                variant="secondary"
                onClick={() => applyPresetToModal(preset)}
              >
                + {preset.label}
              </Button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Entries (one per line)
            </label>
            <textarea
              rows={7}
              value={importForm.rawList}
              onChange={(e) => setImportForm((f) => ({ ...f, rawList: e.target.value }))}
              placeholder={'facebook.com\n0.0.0.0 doubleclick.net\n||googlesyndication.com^\n185.220.101.0/24'}
              className="w-full rounded-lg border border-border-default bg-surface-1 px-3 py-2 font-mono text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Action</label>
              <StudioSelect
                size="sm"
                value={importForm.action}
                onChange={(v) => setImportForm((f) => ({ ...f, action: v }))}
                ariaLabel="Import action"
                options={ACTION_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Category (optional)
              </label>
              <input
                value={importForm.category}
                onChange={(e) => setImportForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="Ads & Trackers"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {importForm.action === 'REDIRECT' ? (
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Redirect IPv4 address
              </label>
              <input
                value={importForm.redirectTo}
                onChange={(e) => setImportForm((f) => ({ ...f, redirectTo: e.target.value }))}
                placeholder="10.10.1.50"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          ) : null}
        </div>
      </StudioModal>

      {/* Clear Confirmation Modal */}
      <StudioModal
        open={clearConfirmOpen}
        onClose={() => !clearing && setClearConfirmOpen(false)}
        title={
          categoryFilter !== 'ALL'
            ? `Clear "${categoryFilter}" rules?`
            : 'Clear all filter rules?'
        }
        description={
          categoryFilter !== 'ALL'
            ? `This will permanently delete all network filter rules in the "${categoryFilter}" category and immediately restore access.`
            : 'This will permanently delete all network filter rules in this department and immediately restore access.'
        }
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={clearing}
              onClick={() => setClearConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" size="sm" loading={clearing} onClick={handleClear}>
              Clear Rules
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted">This action cannot be undone.</p>
      </StudioModal>
    </div>
  );
};

export default DepartmentNetworkFilterCard;
