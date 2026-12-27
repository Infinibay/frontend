'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Info,
  KeyRound,
  Lock,
  Network,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Shield,
  Terminal,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Button,
  CodeBlock,
  EmptyState,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Switch,
} from '@infinibay/harbor';
import { toast } from 'sonner';
import { useDepartmentNetworkDiagnosticsQuery } from '@/gql/hooks';

import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import NetworkHealthScore from './NetworkHealthScore';
import NetworkFlowDiagram from './NetworkFlowDiagram';
import ComponentStatusCards from './ComponentStatusCards';
import DhcpTrafficCapture from './DhcpTrafficCapture';
import DepartmentNetworkFilterCard from './DepartmentNetworkFilterCard';
import { calculateNetworkHealth } from './networkDiagnosticsHelp';
import { buildVmDnsHostname } from '@/utils/privateDns';
import {
  ADD_DEPT_NETWORK_FILTER_M,
  ADD_DEPT_PORT_FORWARD_M,
  ADD_DEPT_VPN_PEER_M,
  DEPARTMENT_NETWORK_CONFIG_Q,
  PIN_DEPT_DHCP_LEASE_M,
  REMOVE_DEPT_NETWORK_FILTER_M,
  REMOVE_DEPT_PORT_FORWARD_M,
  REMOVE_DEPT_VPN_PEER_M,
  TOGGLE_DEPT_VPN_M,
  UNPIN_DEPT_DHCP_LEASE_M,
  UPDATE_DEPT_NETWORK_FILTER_M,
  UPDATE_DEPT_NETWORK_POLICIES_M,
} from './departmentGql';

const buildDnsHostname = (lease, domain) =>
  buildVmDnsHostname(lease?.machineName || lease?.hostname, domain, {
    dnsHostname: lease?.dnsHostname || null,
  });

const DepartmentNetworkTab = ({
  departmentId,
  initialOpenVpn = false,
}) => {
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [copiedDns, setCopiedDns] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleCopyDns = (dnsName) => {
    navigator.clipboard?.writeText(dnsName).then(
      () => {
        setCopiedDns(dnsName);
        toast.success(`Copied ${dnsName}`);
        setTimeout(() => setCopiedDns((prev) => (prev === dnsName ? null : prev)), 1800);
      },
      () => {
        toast.error('Could not copy to clipboard');
      },
    );
  };

  // WireGuard Add Device modal state
  const [vpnModalOpen, setVpnModalOpen] = useState(initialOpenVpn);
  const [newPeerName, setNewPeerName] = useState('');
  const [generatedConfig, setGeneratedConfig] = useState(null);
  const [copiedConfig, setCopiedConfig] = useState(false);

  // Local Redirect (Custom .local DNS -> VM IP) modal state
  const [localRedirectOpen, setLocalRedirectOpen] = useState(false);
  const [localRedirectCustomIp, setLocalRedirectCustomIp] = useState(false);
  const [localRedirectForm, setLocalRedirectForm] = useState({
    domain: '',
    targetIp: '',
    note: '',
  });

  // Inline editable Private DNS suffix
  const [editingDnsDomain, setEditingDnsDomain] = useState(false);
  const [draftDnsDomain, setDraftDnsDomain] = useState('');

  // Expose Port (Global / Host Port Forwarding -> VM Port) modal state
  const [portModalOpen, setPortModalOpen] = useState(false);
  const [editingPort, setEditingPort] = useState(null);
  const [useCustomIp, setUseCustomIp] = useState(false);
  const [portForm, setPortForm] = useState({
    targetIp: '',
    machineId: '',
    targetPort: 80,
    hostPort: 18080,
    protocol: 'tcp',
    label: '',
  });

  const diagQ = useDepartmentNetworkDiagnosticsQuery({
    variables: { departmentId },
    skip: !departmentId,
  });

  const netQ = useQuery(DEPARTMENT_NETWORK_CONFIG_Q, {
    variables: { departmentId },
    skip: !departmentId,
    fetchPolicy: 'cache-and-network',
  });

  const [updatePolicies, { loading: savingPolicy }] = useMutation(
    UPDATE_DEPT_NETWORK_POLICIES_M,
  );
  const [toggleVpn, { loading: togglingVpn }] = useMutation(TOGGLE_DEPT_VPN_M);
  const [addVpnPeer, { loading: addingPeer }] = useMutation(ADD_DEPT_VPN_PEER_M);
  const [removeVpnPeer] = useMutation(REMOVE_DEPT_VPN_PEER_M);
  const [pinLease] = useMutation(PIN_DEPT_DHCP_LEASE_M);
  const [unpinLease] = useMutation(UNPIN_DEPT_DHCP_LEASE_M);
  const [addPortForward, { loading: addingPort }] = useMutation(
    ADD_DEPT_PORT_FORWARD_M,
  );
  const [removePortForward] = useMutation(REMOVE_DEPT_PORT_FORWARD_M);
  const [addNetworkFilter, { loading: addingRedirect }] = useMutation(
    ADD_DEPT_NETWORK_FILTER_M,
  );
  const [updateNetworkFilter] = useMutation(UPDATE_DEPT_NETWORK_FILTER_M);
  const [removeNetworkFilter] = useMutation(REMOVE_DEPT_NETWORK_FILTER_M);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([diagQ.refetch(), netQ.refetch()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handlePolicyChange = async (patch, label) => {
    try {
      await updatePolicies({
        variables: { departmentId, input: patch },
      });
      toast.success(`${label} updated`);
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || `Failed to update ${label}`);
    }
  };

  const handleToggleVpn = async (enabled) => {
    try {
      await toggleVpn({ variables: { departmentId, enabled } });
      toast.success(enabled ? 'WireGuard Department VPN enabled' : 'WireGuard VPN disabled');
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not toggle WireGuard VPN');
    }
  };

  const handleAddPeer = async () => {
    if (!newPeerName.trim()) {
      toast.error('Enter a device name (e.g. Andres Laptop)');
      return;
    }
    try {
      const res = await addVpnPeer({
        variables: { departmentId, name: newPeerName.trim() },
      });
      const result = res.data?.addDepartmentVpnPeer;
      if (result?.clientConfig) {
        setGeneratedConfig({
          name: result.peer.name,
          allowedIp: result.peer.allowedIp,
          config: result.clientConfig,
        });
        setNewPeerName('');
        toast.success(`VPN device "${result.peer.name}" added`);
        netQ.refetch();
      }
    } catch (err) {
      toast.error(err?.message || 'Could not add VPN device');
    }
  };

  const handleRemovePeer = async (peer) => {
    try {
      await removeVpnPeer({ variables: { peerId: peer.id } });
      toast.success(`Revoked "${peer.name}"`);
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not revoke device');
    }
  };

  const handlePinToggle = async (lease) => {
    try {
      if (lease.isPinned && lease.reservationId) {
        await unpinLease({ variables: { reservationId: lease.reservationId } });
        toast.success(`Unpinned ${lease.ipAddress}`);
      } else {
        if (!lease.macAddress) {
          toast.error('Cannot pin lease without a MAC address');
          return;
        }
        await pinLease({
          variables: {
            departmentId,
            macAddress: lease.macAddress,
            ipAddress: lease.ipAddress,
            hostname: lease.hostname || lease.machineName || undefined,
            machineId: lease.machineId || undefined,
          },
        });
        toast.success(`Pinned ${lease.ipAddress} as static IP`);
      }
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update DHCP reservation');
    }
  };

  const handleSaveLocalRedirect = async () => {
    const domain = localRedirectForm.domain.trim();
    const targetIp = localRedirectForm.targetIp.trim();
    if (!domain || !targetIp) {
      toast.error('Enter a domain (e.g. myapp.local) and pick a destination desktop IP');
      return;
    }
    try {
      await addNetworkFilter({
        variables: {
          departmentId,
          input: {
            target: domain,
            action: 'REDIRECT',
            redirectTo: targetIp,
            category: 'Local DNS',
            note: localRedirectForm.note.trim() || undefined,
          },
        },
      });
      toast.success(`Local DNS redirect saved: ${domain} → ${targetIp}`);
      setLocalRedirectOpen(false);
      setLocalRedirectForm({ domain: '', targetIp: '', note: '' });
      setLocalRedirectCustomIp(false);
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not save local DNS redirect');
    }
  };

  const handleToggleLocalRedirect = async (rule, enabled) => {
    try {
      await updateNetworkFilter({
        variables: { departmentId, id: rule.id, input: { enabled } },
      });
      toast.success(`${enabled ? 'Enabled' : 'Disabled'} ${rule.target}`);
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update local redirect');
    }
  };

  const handleRemoveLocalRedirect = async (rule) => {
    try {
      await removeNetworkFilter({
        variables: { departmentId, id: rule.id },
      });
      toast.success(`Removed local redirect for ${rule.target}`);
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not remove local redirect');
    }
  };

  const handleAddPortForward = async () => {
    const payload = {
      targetIp: portForm.targetIp.trim(),
      machineId: !useCustomIp && portForm.machineId ? portForm.machineId : undefined,
      targetPort: Number(portForm.targetPort),
      hostPort: Number(portForm.hostPort),
      protocol: portForm.protocol,
      label: portForm.label.trim() || undefined,
    };
    try {
      if (editingPort) {
        await removePortForward({ variables: { id: editingPort.id } });
        try {
          await addPortForward({
            variables: { departmentId, input: payload },
          });
        } catch (addErr) {
          await addPortForward({
            variables: {
              departmentId,
              input: {
                targetIp: editingPort.targetIp,
                machineId: editingPort.machineId || undefined,
                targetPort: Number(editingPort.targetPort),
                hostPort: Number(editingPort.hostPort),
                protocol: editingPort.protocol,
                label: editingPort.label || undefined,
              },
            },
          }).catch(() => {});
          throw addErr;
        }
        toast.success(`Updated port forward :${payload.hostPort} → ${payload.targetIp}:${payload.targetPort}`);
      } else {
        await addPortForward({
          variables: { departmentId, input: payload },
        });
        toast.success(`Exposed port :${payload.hostPort} → ${payload.targetIp}:${payload.targetPort}`);
      }
      setPortModalOpen(false);
      setEditingPort(null);
      setUseCustomIp(false);
      setPortForm({ targetIp: '', machineId: '', targetPort: 80, hostPort: 18080, protocol: 'tcp', label: '' });
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || (editingPort ? 'Could not update port forward' : 'Could not expose port'));
    }
  };

  const handleRemovePortForward = async (pf) => {
    try {
      await removePortForward({ variables: { id: pf.id } });
      toast.success(`Removed port forward :${pf.hostPort}`);
      netQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not remove port forward');
    }
  };

  const downloadWgConfig = (name, configText) => {
    const blob = new Blob([configText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.conf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCommands = (commands) => {
    navigator.clipboard.writeText(commands.join('\n'));
    setCopiedCommand(true);
    setTimeout(() => setCopiedCommand(false), 2000);
  };

  const diagnostics = diagQ.data?.departmentNetworkDiagnostics;
  const net = netQ.data?.departmentNetworkConfig;

  const leases = useMemo(() => net?.dhcpLeases || [], [net?.dhcpLeases]);
  const desktopOptions = useMemo(
    () =>
      leases
        .filter((l) => l.ipAddress)
        .map((l) => ({
          value: l.ipAddress,
          label: l.machineName || l.hostname || 'Desktop',
          subtitle: `${l.ipAddress}${l.machineStatus ? ` · ${l.machineStatus}` : ''}`,
          machineId: l.machineId || '',
          machineName: l.machineName || l.hostname || '',
        })),
    [leases],
  );

  const vmNameByIp = useMemo(() => {
    const map = new Map();
    for (const l of leases) {
      if (l.ipAddress && (l.machineName || l.hostname)) {
        map.set(l.ipAddress, l.machineName || l.hostname);
      }
    }
    return map;
  }, [leases]);

  const localRedirectRules = useMemo(
    () => (net?.networkFilters || []).filter((f) => f.action === 'REDIRECT'),
    [net?.networkFilters],
  );
  const blockedRulesCount = useMemo(
    () => (net?.networkFilters || []).filter((f) => f.action === 'BLOCK' && f.enabled).length,
    [net?.networkFilters],
  );

  if (diagQ.loading && !diagQ.data?.departmentNetworkDiagnostics && netQ.loading && !netQ.data) {
    return (
      <ResponsiveStack direction="col" gap={4}>
        <Skeleton height={90} />
        <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
          <Skeleton height={220} />
          <Skeleton height={220} />
        </ResponsiveGrid>
        <Skeleton height={180} />
      </ResponsiveStack>
    );
  }

  const recommendations = diagnostics?.recommendations || [];
  const manualCommands = diagnostics?.manualCommands || [];
  const recentLogs = diagnostics?.dnsmasq?.recentLogLines || [];
  const health = diagnostics ? calculateNetworkHealth(diagnostics) : null;
  const showIssues = health && health.status !== 'healthy' && recommendations.length > 0;

  return (
    <div className="space-y-5">
      {/* Compact Top Subnet Summary Header */}
      <div className="studio-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Badge tone="info" icon={<Network size={12} />}>
            {net?.ipSubnet || 'Subnet active'}
          </Badge>
          {net?.gatewayIP ? (
            <span className="font-mono text-fg-muted">Gateway {net.gatewayIP}</span>
          ) : null}
          {net?.bridgeName ? (
            <span className="font-mono text-fg-subtle">Bridge {net.bridgeName}</span>
          ) : null}
          <span className="text-fg-subtle">·</span>
          <span className="text-fg-muted">
            {localRedirectRules.length} local DNS · {net?.portForwards?.length || 0} exposed ports · {blockedRulesCount} blocked
          </span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={handleRefresh}
          disabled={isRefreshing}
          loading={isRefreshing}
        >
          {isRefreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {showIssues ? (
        <Alert tone="danger" icon={<AlertCircle size={14} />} title="Network issues detected">
          <ResponsiveStack direction="col" gap={1}>
            {recommendations.map((rec, idx) => (
              <span key={idx}>• {rec}</span>
            ))}
          </ResponsiveStack>
        </Alert>
      ) : null}

      {/* PROMINENT ROW 1: Local DNS Redirects (*.local -> VM) + Global Port Forwarding (Host Port -> VM Port) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* Local Redirects / Custom .local DNS */}
        <div className="studio-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Globe size={15} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-fg">
                  Local Redirects &amp; Custom `.local` DNS ({localRedirectRules.length})
                </h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  Point any domain (e.g. <span className="font-mono">myapp.local</span>) to a desktop in this department for team web apps.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                const firstLease = leases[0];
                setLocalRedirectCustomIp(false);
                setLocalRedirectForm({
                  domain: '',
                  targetIp: firstLease?.ipAddress || '',
                  note: '',
                });
                setLocalRedirectOpen(true);
              }}
            >
              Add Local Redirect
            </Button>
          </div>

          {localRedirectRules.length ? (
            <div className="space-y-2">
              {localRedirectRules.map((rule) => {
                const targetVm = vmNameByIp.get(rule.redirectTo);
                return (
                  <div
                    key={rule.id}
                    className={`rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      rule.enabled ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono">
                        <button
                          type="button"
                          onClick={() => handleCopyDns(rule.target)}
                          title={`Copy ${rule.target}`}
                          className="inline-flex items-center gap-1 font-semibold text-fg hover:text-accent transition-colors"
                        >
                          <span>{rule.target}</span>
                          {copiedDns === rule.target ? (
                            <Check size={11} className="text-success" />
                          ) : (
                            <Copy size={10} className="opacity-65" />
                          )}
                        </button>
                        <ArrowRight size={11} className="text-fg-subtle shrink-0" />
                        <Badge tone="info">{rule.redirectTo}</Badge>
                        {targetVm ? (
                          <span className="font-sans text-fg-muted truncate">({targetVm})</span>
                        ) : null}
                      </div>
                      {rule.note ? (
                        <div className="text-fg-muted mt-0.5 truncate">{rule.note}</div>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Switch
                        checked={Boolean(rule.enabled)}
                        onChange={(e) => handleToggleLocalRedirect(rule, e.target.checked)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove redirect ${rule.target}`}
                        icon={<Trash2 size={13} />}
                        onClick={() => handleRemoveLocalRedirect(rule)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-fg-muted">
              No custom local redirects yet. Example: map <span className="font-mono text-fg">crm.local</span> → a desktop running Nginx so everyone in this department reaches it by name.
            </p>
          )}
        </div>

        {/* Port Forwarding / Global Expose (Host Port -> VM Port) */}
        <div className="studio-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <ExternalLink size={15} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-fg">
                  Port Forwarding / External Expose ({net?.portForwards?.length || 0})
                </h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  Expose a VM service (e.g. Nginx, API, SSH) outside this department via a host port.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                const firstLease = leases[0];
                setEditingPort(null);
                setUseCustomIp(false);
                setPortForm({
                  targetIp: firstLease?.ipAddress || '',
                  machineId: firstLease?.machineId || '',
                  targetPort: 80,
                  hostPort: 18080,
                  protocol: 'tcp',
                  label: '',
                });
                setPortModalOpen(true);
              }}
            >
              Expose Port
            </Button>
          </div>

          {net?.portForwards?.length ? (
            <div className="space-y-2">
              {net.portForwards.map((pf) => (
                <div
                  key={pf.id}
                  className="rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono">
                      <Badge tone="info">Host :{pf.hostPort}</Badge>
                      <ArrowRight size={11} className="text-fg-subtle shrink-0" />
                      <span className="text-fg font-semibold">
                        {pf.targetIp}:{pf.targetPort}
                      </span>
                      <Badge tone="neutral">{pf.protocol.toUpperCase()}</Badge>
                    </div>
                    {pf.label || pf.machineName ? (
                      <div className="text-fg-muted mt-0.5 truncate">
                        {[pf.label, pf.machineName].filter(Boolean).join(' · ')}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Edit port forward"
                      icon={<Pencil size={13} />}
                      onClick={() => {
                        const knownIps = new Set(leases.map((l) => l.ipAddress));
                        setEditingPort(pf);
                        setUseCustomIp(Boolean(pf.targetIp && !knownIps.has(pf.targetIp)));
                        setPortForm({
                          targetIp: pf.targetIp || '',
                          machineId: pf.machineId || '',
                          targetPort: Number(pf.targetPort) || 80,
                          hostPort: Number(pf.hostPort) || 18080,
                          protocol: (pf.protocol || 'tcp').toLowerCase(),
                          label: pf.label || '',
                        });
                        setPortModalOpen(true);
                      }}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Remove port forward"
                      icon={<Trash2 size={13} />}
                      onClick={() => handleRemovePortForward(pf)}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-fg-muted">
              No exposed ports yet. Example: forward host port <span className="font-mono text-fg">:8080</span> → a desktop&apos;s Nginx port <span className="font-mono text-fg">:80</span> to reach it externally.
            </p>
          )}
        </div>
      </div>

      {/* PROMINENT ROW 2: Department-wide Website / Subdomain & IP Blocking + Content Filters */}
      {net ? (
        <DepartmentNetworkFilterCard
          departmentId={departmentId}
          gatewayIP={net.gatewayIP}
          filters={net.networkFilters || []}
          desktopOptions={desktopOptions}
          onChanged={() => netQ.refetch()}
        />
      ) : null}

      {/* ROW 3: WireGuard VPN + Network Policies & Isolation */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* WireGuard Department VPN */}
        <div className="studio-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <KeyRound size={15} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-fg">WireGuard Department VPN</h2>
                  <Badge tone={net?.vpnEnabled ? 'success' : 'neutral'}>
                    {net?.vpnEnabled ? 'Active' : 'Off'}
                  </Badge>
                </div>
                <p className="text-xs text-fg-muted mt-0.5">
                  {net?.vpnEnabled
                    ? `Tunnel ${net.vpnSubnet || ''} · Endpoint ${net.vpnEndpoint || ''} → reaches ${net.ipSubnet || 'subnet'}`
                    : 'Connect laptops, phones, or thin clients directly into this private subnet.'}
                </p>
              </div>
            </div>
            <Switch
              checked={Boolean(net?.vpnEnabled)}
              disabled={togglingVpn}
              onChange={(e) => handleToggleVpn(e.target.checked)}
            />
          </div>

          {net?.vpnPeers?.length ? (
            <div className="space-y-2">
              {net.vpnPeers.map((peer) => (
                <div
                  key={peer.id}
                  className="rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-fg truncate">{peer.name}</div>
                    <div className="font-mono text-fg-muted">
                      {peer.allowedIp}
                      {peer.lastHandshakeAt
                        ? ` · seen ${new Date(peer.lastHandshakeAt).toLocaleTimeString()}`
                        : ' · awaiting handshake'}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 size={13} />}
                    aria-label={`Revoke ${peer.name}`}
                    onClick={() => handleRemovePeer(peer)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-fg-muted">
              No VPN devices registered yet. Click <strong>Add Device</strong> to generate a 1-click WireGuard config.
            </p>
          )}

          <div className="pt-3 border-t border-border-subtle flex justify-end">
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                setGeneratedConfig(null);
                setVpnModalOpen(true);
              }}
            >
              Add Device
            </Button>
          </div>
        </div>

        {/* Network Policies & Isolation */}
        <div className="studio-card p-5 space-y-4">
          <div className="flex items-start gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
              <Shield size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-fg">Network Policies &amp; Isolation</h2>
              <p className="text-xs text-fg-muted mt-0.5">
                Control private DNS resolution, lateral desktop isolation, and outbound internet access.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border-subtle">
            <div className="py-3 first:pt-0 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-fg flex items-center gap-1.5 flex-wrap">
                    <Globe size={13} className="text-sky-400" />
                    <span>Private DNS</span>
                    <Badge tone="neutral">*.{net?.privateDnsDomain || 'dept.local'}</Badge>
                    {!editingDnsDomain ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDraftDnsDomain(net?.privateDnsDomain || '');
                          setEditingDnsDomain(true);
                        }}
                        className="text-[11px] font-medium text-accent hover:underline"
                      >
                        Edit domain
                      </button>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-fg-muted mt-0.5">
                    Auto-publishes every desktop as <span className="font-mono">&lt;name&gt;.{net?.privateDnsDomain || 'dept.local'}</span>
                    {net?.privateDnsEnabled && net?.gatewayIP ? ` via ${net.gatewayIP}.` : '.'}
                  </p>
                </div>
                <Switch
                  checked={Boolean(net?.privateDnsEnabled)}
                  disabled={savingPolicy}
                  onChange={(e) =>
                    handlePolicyChange({ privateDnsEnabled: e.target.checked }, 'Private DNS')
                  }
                />
              </div>

              {editingDnsDomain ? (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    value={draftDnsDomain}
                    onChange={(e) => setDraftDnsDomain(e.target.value)}
                    placeholder="e.g. engineering.local"
                    className="flex-1 h-8 rounded-md border border-border-default bg-surface-1 px-2.5 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    loading={savingPolicy}
                    onClick={async () => {
                      const trimmed = draftDnsDomain.trim();
                      if (!trimmed) return;
                      await handlePolicyChange({ privateDnsDomain: trimmed }, 'Private DNS domain');
                      setEditingDnsDomain(false);
                    }}
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setEditingDnsDomain(false)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="py-3 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-fg flex items-center gap-1.5">
                  <Lock size={13} className="text-amber-400" />
                  <span>Desktop-to-Desktop Lateral Isolation</span>
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5">
                  Block direct traffic between desktops on this bridge while allowing gateway &amp; shared drive access.
                </p>
              </div>
              <Switch
                checked={Boolean(net?.vmIsolationEnabled)}
                disabled={savingPolicy}
                onChange={(e) =>
                  handlePolicyChange({ vmIsolationEnabled: e.target.checked }, 'VM-to-VM Isolation')
                }
              />
            </div>

            <div className="pt-3 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-fg flex items-center gap-1.5">
                  <WifiOff size={13} className="text-danger" />
                  <span>Air-gapped Mode</span>
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5">
                  Cut all outbound internet access from this department subnet immediately.
                </p>
              </div>
              <Switch
                checked={Boolean(net?.airGappedEnabled)}
                disabled={savingPolicy}
                onChange={(e) =>
                  handlePolicyChange({ airGappedEnabled: e.target.checked }, 'Air-gapped Mode')
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* ROW 4: Active DHCP Leases (Static IP Pinning) */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
            <Pin size={15} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-fg">
              Active DHCP Leases ({leases.length})
            </h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Pin any desktop IP to make it permanent across reboots (recommended for desktops hosting local apps or exposed ports).
            </p>
          </div>
        </div>

        {leases.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {leases.map((lease) => {
              const dnsName = net?.privateDnsEnabled
                ? buildDnsHostname(lease, net.privateDnsDomain)
                : null;
              const isCopied = dnsName && copiedDns === dnsName;
              return (
                <div
                  key={lease.id}
                  className="rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-fg">
                        {lease.ipAddress}
                      </span>
                      {lease.isPinned ? (
                        <Badge tone="success">Static</Badge>
                      ) : (
                        <Badge tone="neutral">DHCP</Badge>
                      )}
                      {lease.machineName || lease.hostname ? (
                        <span className="text-fg-muted truncate">
                          {lease.machineName || lease.hostname}
                        </span>
                      ) : null}
                    </div>
                    {dnsName ? (
                      <div className="mt-0.5 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyDns(dnsName)}
                          title={`Copy ${dnsName}`}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-fg-muted hover:text-fg transition-colors cursor-pointer truncate max-w-full"
                        >
                          <Globe size={10} className="shrink-0" />
                          <span className="truncate">{dnsName}</span>
                          {isCopied ? (
                            <Check size={10} className="text-success shrink-0" />
                          ) : (
                            <Copy size={10} className="shrink-0 opacity-70" />
                          )}
                        </button>
                      </div>
                    ) : null}
                    {lease.macAddress ? (
                      <div className="font-mono text-[11px] text-fg-subtle mt-0.5">
                        {lease.macAddress}
                      </div>
                    ) : null}
                  </div>
                  {lease.macAddress ? (
                    <Button
                      size="sm"
                      variant={lease.isPinned ? 'secondary' : 'ghost'}
                      icon={lease.isPinned ? <PinOff size={12} /> : <Pin size={12} />}
                      onClick={() => handlePinToggle(lease)}
                    >
                      {lease.isPinned ? 'Unpin' : 'Pin IP'}
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            variant="dashed"
            icon={<Network size={16} />}
            title="No active DHCP leases"
            description="Start a desktop in this department to see its live IP lease here."
          />
        )}
      </div>

      {/* ROW 5: Network Health & Flow Diagnostics */}
      {diagnostics ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <NetworkHealthScore diagnostics={diagnostics} />
          <NetworkFlowDiagram diagnostics={diagnostics} />
        </div>
      ) : null}

      {/* Advanced Diagnostics Accordion */}
      {diagnostics ? (
        <div className="studio-card overflow-hidden">
          <Accordion>
            <AccordionItem
              value="advanced"
              title="Advanced diagnostics, component details & DHCP packet capture"
              icon={<Terminal size={14} />}
            >
              <div className="space-y-4 pt-2">
                <div className="studio-card p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-fg">
                    <Info size={14} className="text-fg-muted" />
                    <span>Component details</span>
                  </div>
                  <ComponentStatusCards diagnostics={diagnostics} />
                </div>

                <DhcpTrafficCapture departmentId={departmentId} />

                {recentLogs.length > 0 ? (
                  <div className="studio-card p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-fg">
                      <FileText size={14} className="text-sky-400" />
                      <span>Recent DHCP logs ({recentLogs.length} lines)</span>
                    </div>
                    <CodeBlock code={recentLogs.join('\n')} />
                  </div>
                ) : null}

                {manualCommands.length > 0 ? (
                  <div className="studio-card p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-fg">
                        <Terminal size={14} className="text-accent" />
                        <span>Manual commands</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={copiedCommand ? <Check size={12} /> : <Copy size={12} />}
                        onClick={() => copyCommands(manualCommands)}
                      >
                        {copiedCommand ? 'Copied!' : 'Copy all'}
                      </Button>
                    </div>
                    <CodeBlock code={manualCommands.join('\n')} />
                  </div>
                ) : null}
              </div>
            </AccordionItem>
          </Accordion>
        </div>
      ) : null}

      {/* Add Local DNS Redirect Modal */}
      <StudioModal
        open={localRedirectOpen}
        onClose={() => !addingRedirect && setLocalRedirectOpen(false)}
        title="Add Local DNS Redirect"
        description="Route a custom domain (like myapp.local) to any desktop inside this department."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={addingRedirect}
              onClick={() => setLocalRedirectOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={addingRedirect}
              disabled={!localRedirectForm.domain.trim() || !localRedirectForm.targetIp.trim()}
              onClick={handleSaveLocalRedirect}
            >
              Save Redirect
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Local Domain
            </label>
            <input
              autoFocus
              value={localRedirectForm.domain}
              onChange={(e) =>
                setLocalRedirectForm((f) => ({ ...f, domain: e.target.value }))
              }
              placeholder="e.g. myapp.local or staging.team.local"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-fg-subtle">
                {localRedirectCustomIp || desktopOptions.length === 0
                  ? 'Destination IPv4'
                  : 'Destination Desktop'}
              </label>
              {desktopOptions.length > 0 ? (
                <button
                  type="button"
                  className="text-[11px] text-accent hover:underline"
                  onClick={() => setLocalRedirectCustomIp((v) => !v)}
                >
                  {localRedirectCustomIp ? 'Choose from desktop list' : 'Enter custom IP…'}
                </button>
              ) : null}
            </div>
            {localRedirectCustomIp || desktopOptions.length === 0 ? (
              <input
                value={localRedirectForm.targetIp}
                onChange={(e) =>
                  setLocalRedirectForm((f) => ({ ...f, targetIp: e.target.value }))
                }
                placeholder="10.10.1.15"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            ) : (
              <StudioSelect
                size="sm"
                searchable
                value={localRedirectForm.targetIp}
                placeholder="Choose a desktop…"
                ariaLabel="Destination desktop"
                onChange={(ip) =>
                  setLocalRedirectForm((f) => ({ ...f, targetIp: ip }))
                }
                options={desktopOptions}
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Note (optional)
            </label>
            <input
              value={localRedirectForm.note}
              onChange={(e) =>
                setLocalRedirectForm((f) => ({ ...f, note: e.target.value }))
              }
              placeholder="e.g. Internal Nginx app server"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>
        </div>
      </StudioModal>

      {/* Add WireGuard Device Modal */}
      <StudioModal
        open={vpnModalOpen}
        onClose={() => setVpnModalOpen(false)}
        title="WireGuard VPN Device"
        description={`Generate a dedicated WireGuard tunnel config to access ${net?.ipSubnet || 'this subnet'} remotely.`}
        size="md"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setVpnModalOpen(false)}>
              {generatedConfig ? 'Done' : 'Cancel'}
            </Button>
            {!generatedConfig ? (
              <Button variant="primary" size="sm" loading={addingPeer} onClick={handleAddPeer}>
                Generate Config
              </Button>
            ) : null}
          </>
        }
      >
        {generatedConfig ? (
          <div className="space-y-3">
            <Alert tone="success" title={`Ready for "${generatedConfig.name}" (${generatedConfig.allowedIp})`}>
              Save this config now — the private key is generated once and never stored on the server.
            </Alert>
            <CodeBlock code={generatedConfig.config} />
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="primary"
                icon={<Download size={14} />}
                onClick={() => downloadWgConfig(generatedConfig.name, generatedConfig.config)}
              >
                Download .conf
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={copiedConfig ? <Check size={14} /> : <Copy size={14} />}
                onClick={() => {
                  navigator.clipboard.writeText(generatedConfig.config);
                  setCopiedConfig(true);
                  setTimeout(() => setCopiedConfig(false), 1800);
                }}
              >
                {copiedConfig ? 'Copied!' : 'Copy config'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5 text-xs">
            <label className="block text-[11px] font-semibold text-fg-subtle">Device name</label>
            <input
              autoFocus
              value={newPeerName}
              onChange={(e) => setNewPeerName(e.target.value)}
              placeholder="e.g. MacBook Pro, Android Phone"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddPeer();
              }}
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
            <p className="text-[11px] text-fg-muted">
              A unique WireGuard keypair and tunnel IP will be generated for this device.
            </p>
          </div>
        )}
      </StudioModal>

      {/* Expose Port Modal */}
      <StudioModal
        open={portModalOpen}
        onClose={() => {
          setPortModalOpen(false);
          setEditingPort(null);
          setUseCustomIp(false);
        }}
        title={editingPort ? 'Edit Port Forward' : 'Expose Internal Port'}
        description="Pick a desktop in this department to expose one of its ports externally on the host."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setPortModalOpen(false);
                setEditingPort(null);
                setUseCustomIp(false);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={addingPort} onClick={handleAddPortForward}>
              {editingPort ? 'Save Changes' : 'Expose Port'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-fg-subtle">
                {useCustomIp || desktopOptions.length === 0 ? 'Desktop IP' : 'Desktop'}
              </label>
              {desktopOptions.length > 0 ? (
                <button
                  type="button"
                  className="text-[11px] text-accent hover:underline"
                  onClick={() => setUseCustomIp((v) => !v)}
                >
                  {useCustomIp ? 'Choose from desktop list' : 'Enter custom IP…'}
                </button>
              ) : null}
            </div>
            {useCustomIp || desktopOptions.length === 0 ? (
              <input
                value={portForm.targetIp}
                onChange={(e) => setPortForm((f) => ({ ...f, targetIp: e.target.value }))}
                placeholder="10.10.1.15"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            ) : (
              <StudioSelect
                size="sm"
                searchable
                value={portForm.targetIp}
                placeholder="Choose a desktop…"
                ariaLabel="Target desktop"
                onChange={(ip) => {
                  const hit = desktopOptions.find((o) => o.value === ip);
                  setPortForm((f) => ({
                    ...f,
                    targetIp: ip,
                    machineId: hit?.machineId || '',
                    label: f.label || (hit?.machineName ? `${hit.machineName} service` : ''),
                  }));
                }}
                options={desktopOptions}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Desktop port (e.g. 80)
              </label>
              <input
                type="number"
                min={1}
                max={65535}
                value={portForm.targetPort}
                onChange={(e) => setPortForm((f) => ({ ...f, targetPort: Number(e.target.value) || 80 }))}
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Host port (1024+)
              </label>
              <input
                type="number"
                min={1024}
                max={65535}
                value={portForm.hostPort}
                onChange={(e) => setPortForm((f) => ({ ...f, hostPort: Number(e.target.value) || 18080 }))}
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Protocol</label>
              <StudioSelect
                size="sm"
                value={portForm.protocol}
                onChange={(v) => setPortForm((f) => ({ ...f, protocol: v }))}
                ariaLabel="Protocol"
                options={[
                  { value: 'tcp', label: 'TCP' },
                  { value: 'udp', label: 'UDP' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Label (optional)
              </label>
              <input
                value={portForm.label}
                onChange={(e) => setPortForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="Nginx Web Server"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        </div>
      </StudioModal>
    </div>
  );
};

export default DepartmentNetworkTab;
