'use client';

import { useMemo, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  ArrowRight,
  Ban,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  FormField,
  ResponsiveStack,
  Select,
  Switch,
  TextField,
} from '@infinibay/harbor';
import { toast } from 'sonner';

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
];

const ACTION_OPTIONS = [
  { value: 'BLOCK', label: 'Block' },
  { value: 'REDIRECT', label: 'Redirect to IPv4' },
];

const DepartmentNetworkFilterCard = ({
  departmentId,
  gatewayIP,
  filters = [],
  onChanged,
}) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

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

  const applyPreset = (preset) => {
    setImportForm((prev) => ({
      ...prev,
      rawList: prev.rawList.trim()
        ? `${prev.rawList.trim()}\n${preset.entries}`
        : preset.entries,
      category: prev.category.trim() || preset.category,
    }));
  };

  return (
    <>
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<Ban size={18} />}
        leadingIconTone="rose"
        title={`Content & Network Filter (${activeCount}/${filters.length})`}
        description={`Block or redirect websites (domains & subdomains via DNS${gatewayIP ? ` on ${gatewayIP}` : ''}) and IPv4/CIDR addresses (via nftables on this bridge).`}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2">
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
            </div>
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
        }
      >
        {filters.length === 0 ? (
          <EmptyState
            variant="dashed"
            icon={<Filter size={16} />}
            title="No network filter rules"
            description="Block social media, ad/tracker lists, or unsafe IPs, or redirect domains to an internal server."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {/* Search & filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[200px]">
                <TextField
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search domain, IP, category, or note…"
                  leadingIcon={<Search size={14} />}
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
                <div className="min-w-[150px]">
                  <Select
                    value={categoryFilter}
                    onChange={(v) => setCategoryFilter(v || 'ALL')}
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
              <div className="flex flex-col gap-1.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredRules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 flex items-center justify-between gap-2 text-xs ${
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
      </Card>

      {/* Add / Edit Rule Dialog */}
      <Dialog
        open={ruleModalOpen}
        onClose={() => {
          setRuleModalOpen(false);
          setEditingRule(null);
        }}
        size="sm"
      >
        <DialogTitle>{editingRule ? 'Edit Filter Rule' : 'Add Network Filter Rule'}</DialogTitle>
        <DialogDescription>
          Domains also match subdomains (e.g. facebook.com blocks www.facebook.com).
        </DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={3}>
            <FormField
              label="Domain, URL, IPv4, or CIDR"
              helper="URLs are automatically normalized to their domain (e.g. https://facebook.com/watch → facebook.com)."
            >
              <TextField
                value={ruleForm.target}
                disabled={Boolean(editingRule)}
                onChange={(e) => setRuleForm((f) => ({ ...f, target: e.target.value }))}
                placeholder="facebook.com or 185.220.101.0/24"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && ruleForm.target.trim()) handleSaveRule();
                }}
              />
            </FormField>
            <FormField label="Action">
              <Select
                value={ruleForm.action}
                onChange={(v) => setRuleForm((f) => ({ ...f, action: v }))}
                options={ACTION_OPTIONS}
              />
            </FormField>
            {ruleForm.action === 'REDIRECT' ? (
              <FormField
                label="Redirect IPv4 address"
                helper="Destination IPv4 address where matching DNS or IP traffic is sent (e.g. 10.10.1.50 or 127.0.0.1)."
              >
                <TextField
                  value={ruleForm.redirectTo}
                  onChange={(e) => setRuleForm((f) => ({ ...f, redirectTo: e.target.value }))}
                  placeholder="10.10.1.50"
                />
              </FormField>
            ) : null}
            <FormField label="Category (optional)">
              <TextField
                value={ruleForm.category}
                onChange={(e) => setRuleForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="Social Media, Ads, Malware…"
              />
            </FormField>
            <FormField label="Note (optional)">
              <TextField
                value={ruleForm.note}
                onChange={(e) => setRuleForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Blocked per company policy"
              />
            </FormField>
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => {
              setRuleModalOpen(false);
              setEditingRule(null);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={adding || updating}
            disabled={!ruleForm.target.trim() || (ruleForm.action === 'REDIRECT' && !ruleForm.redirectTo.trim())}
            onClick={handleSaveRule}
          >
            {editingRule ? 'Save Changes' : 'Add Rule'}
          </Button>
        </DialogButtons>
      </Dialog>

      {/* Bulk Import Dialog */}
      <Dialog
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        size="md"
      >
        <DialogTitle>Import Filter List</DialogTitle>
        <DialogDescription>
          Paste domains, URLs, IPv4/CIDR addresses, hosts-file lines (0.0.0.0 domain), or AdBlock rules (||domain^). Up to 2,000 entries per import.
        </DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={3}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-fg-muted mr-1">Starter presets:</span>
              {STARTER_PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  size="sm"
                  variant="secondary"
                  onClick={() => applyPreset(preset)}
                >
                  + {preset.label}
                </Button>
              ))}
            </div>
            <FormField label="Entries (one per line)">
              <textarea
                rows={8}
                value={importForm.rawList}
                onChange={(e) => setImportForm((f) => ({ ...f, rawList: e.target.value }))}
                placeholder={'facebook.com\n0.0.0.0 doubleclick.net\n||googlesyndication.com^\n185.220.101.0/24'}
                className="w-full rounded-lg border border-[color:var(--harbor-border-default)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 font-mono text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-[color:var(--harbor-border-strong)]"
              />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Action">
                <Select
                  value={importForm.action}
                  onChange={(v) => setImportForm((f) => ({ ...f, action: v }))}
                  options={ACTION_OPTIONS}
                />
              </FormField>
              <FormField label="Category (optional)">
                <TextField
                  value={importForm.category}
                  onChange={(e) => setImportForm((f) => ({ ...f, category: e.target.value }))}
                  placeholder="Ads & Trackers"
                />
              </FormField>
            </div>
            {importForm.action === 'REDIRECT' ? (
              <FormField label="Redirect IPv4 address">
                <TextField
                  value={importForm.redirectTo}
                  onChange={(e) => setImportForm((f) => ({ ...f, redirectTo: e.target.value }))}
                  placeholder="10.10.1.50"
                />
              </FormField>
            ) : null}
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setImportModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={importing}
            disabled={!importForm.rawList.trim() || (importForm.action === 'REDIRECT' && !importForm.redirectTo.trim())}
            onClick={handleBulkImport}
          >
            Import Rules
          </Button>
        </DialogButtons>
      </Dialog>

      {/* Clear Confirmation Dialog */}
      <Dialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        size="sm"
      >
        <DialogTitle>
          {categoryFilter !== 'ALL' ? `Clear "${categoryFilter}" rules?` : 'Clear all filter rules?'}
        </DialogTitle>
        <DialogDescription>
          {categoryFilter !== 'ALL'
            ? `This will permanently delete all network filter rules in the "${categoryFilter}" category and immediately restore access.`
            : 'This will permanently delete all network filter rules in this department and immediately restore access.'}
        </DialogDescription>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setClearConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" loading={clearing} onClick={handleClear}>
            Clear Rules
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
};

export default DepartmentNetworkFilterCard;
