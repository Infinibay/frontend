'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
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
  Card,
  CodeBlock,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  FormField,
  NumberField,
  ResponsiveGrid,
  ResponsiveStack,
  Select,
  Skeleton,
  Switch,
  TextField,
} from '@infinibay/harbor';
import { toast } from 'sonner';
import { useDepartmentNetworkDiagnosticsQuery } from '@/gql/hooks';

import NetworkHealthScore from './NetworkHealthScore';
import NetworkFlowDiagram from './NetworkFlowDiagram';
import ComponentStatusCards from './ComponentStatusCards';
import DhcpTrafficCapture from './DhcpTrafficCapture';
import DepartmentNetworkFilterCard from './DepartmentNetworkFilterCard';
import { calculateNetworkHealth } from './networkDiagnosticsHelp';
import { buildVmDnsHostname } from '@/utils/privateDns';
import {
  ADD_DEPT_PORT_FORWARD_M,
  ADD_DEPT_VPN_PEER_M,
  DEPARTMENT_NETWORK_CONFIG_Q,
  PIN_DEPT_DHCP_LEASE_M,
  REMOVE_DEPT_PORT_FORWARD_M,
  REMOVE_DEPT_VPN_PEER_M,
  TOGGLE_DEPT_VPN_M,
  UNPIN_DEPT_DHCP_LEASE_M,
  UPDATE_DEPT_NETWORK_POLICIES_M,
} from './departmentGql';

const buildDnsHostname = (lease, domain) =>
  buildVmDnsHostname(lease?.machineName || lease?.hostname, domain, {
    dnsHostname: lease?.dnsHostname || null,
  });

const DepartmentNetworkTab = ({ departmentId, initialOpenVpn = false }) => {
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

  // Expose Port modal state
  const [portModalOpen, setPortModalOpen] = useState(false);
  const [editingPort, setEditingPort] = useState(null);
  const [useCustomIp, setUseCustomIp] = useState(false);
  const [portForm, setPortForm] = useState({
    targetIp: '',
    machineId: '',
    targetPort: 8080,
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
          // Restore previous rule if the updated rule failed validation/creation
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
      setPortForm({ targetIp: '', machineId: '', targetPort: 8080, hostPort: 18080, protocol: 'tcp', label: '' });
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

  const diagnostics = diagQ.data?.departmentNetworkDiagnostics;
  const net = netQ.data?.departmentNetworkConfig;
  const recommendations = diagnostics?.recommendations || [];
  const manualCommands = diagnostics?.manualCommands || [];
  const recentLogs = diagnostics?.dnsmasq?.recentLogLines || [];
  const health = diagnostics ? calculateNetworkHealth(diagnostics) : null;
  const showIssues = health && health.status !== 'healthy' && recommendations.length > 0;

  return (
    <ResponsiveStack direction="col" gap={5}>
      {/* Compact Top Health + Flow Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="info" icon={<Network size={12} />}>
            {net?.ipSubnet || 'Subnet active'}
          </Badge>
          {net?.gatewayIP ? (
            <span className="text-xs font-mono text-fg-muted">
              gw {net.gatewayIP}
            </span>
          ) : null}
          {diagnostics?.timestamp ? (
            <span className="text-xs text-fg-muted">
              · checked {new Date(diagnostics.timestamp).toLocaleTimeString()}
            </span>
          ) : null}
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

      {diagnostics ? (
        <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
          <NetworkHealthScore diagnostics={diagnostics} />
          <NetworkFlowDiagram diagnostics={diagnostics} />
        </ResponsiveGrid>
      ) : null}

      {showIssues ? (
        <Alert tone="danger" icon={<AlertCircle size={14} />} title="Network issues detected">
          <ResponsiveStack direction="col" gap={1}>
            {recommendations.map((rec, idx) => (
              <span key={idx}>• {rec}</span>
            ))}
          </ResponsiveStack>
        </Alert>
      ) : null}

      {/* Actionable Networking Row: WireGuard VPN + Network Policies */}
      <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
        {/* WireGuard Department VPN */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<KeyRound size={18} />}
          leadingIconTone="purple"
          title={
            <ResponsiveStack direction="row" gap={2} align="center">
              <span>WireGuard Department VPN</span>
              <Badge tone={net?.vpnEnabled ? 'success' : 'neutral'}>
                {net?.vpnEnabled ? 'Active' : 'Off'}
              </Badge>
            </ResponsiveStack>
          }
          description={
            net?.vpnEnabled
              ? `Tunnel ${net.vpnSubnet || ''} · Endpoint ${net.vpnEndpoint || ''} → reaches ${net.ipSubnet || 'subnet'}`
              : 'Connect laptops, phones, or Raspberry Pi clients directly into this private subnet.'
          }
          footer={
            <ResponsiveStack direction="row" justify="between" align="center" wrap>
              <Switch
                label={net?.vpnEnabled ? 'VPN enabled' : 'Enable VPN'}
                checked={Boolean(net?.vpnEnabled)}
                disabled={togglingVpn}
                onChange={(e) => handleToggleVpn(e.target.checked)}
              />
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
            </ResponsiveStack>
          }
        >
          {net?.vpnPeers?.length ? (
            <div className="flex flex-col gap-2">
              {net.vpnPeers.map((peer) => (
                <div
                  key={peer.id}
                  className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 flex items-center justify-between gap-2 text-xs"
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
                    onClick={() => handleRemovePeer(peer)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-fg-muted py-1">
              No VPN devices registered yet. Click <strong>Add Device</strong> to generate a 1-click WireGuard config.
            </div>
          )}
        </Card>

        {/* Network Policies & Isolation */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Shield size={18} />}
          leadingIconTone="sky"
          title="Network Policies & Isolation"
          description="Control how desktops resolve names and communicate inside and outside this subnet."
        >
          <div className="flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[color:var(--harbor-border-subtle)]">
              <div>
                <div className="text-sm font-medium text-fg flex items-center gap-1.5">
                  <Globe size={14} className="text-sky-400" />
                  <span>Private DNS</span>
                  <Badge tone="neutral">*.{net?.privateDnsDomain || 'dept.local'}</Badge>
                </div>
                <p className="text-xs text-fg-muted m-0 mt-0.5">
                  Reach desktops by name instead of memorizing IP addresses
                  {net?.privateDnsEnabled && net?.gatewayIP
                    ? ` (resolves via ${net.gatewayIP} inside this subnet or over VPN).`
                    : '.'}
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

            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[color:var(--harbor-border-subtle)]">
              <div>
                <div className="text-sm font-medium text-fg flex items-center gap-1.5">
                  <Lock size={14} className="text-amber-400" />
                  <span>VM-to-VM Isolation</span>
                </div>
                <p className="text-xs text-fg-muted m-0 mt-0.5">
                  Block lateral traffic between desktops on this bridge (ideal for labs or contractors).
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

            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-fg flex items-center gap-1.5">
                  <WifiOff size={14} className="text-rose-400" />
                  <span>Air-gapped Mode</span>
                </div>
                <p className="text-xs text-fg-muted m-0 mt-0.5">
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
        </Card>
      </ResponsiveGrid>

      {/* Active DHCP Leases (Static IP Pinning) + Port Forwarding */}
      <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Pin size={18} />}
          leadingIconTone="emerald"
          title={`Active DHCP Leases (${net?.dhcpLeases?.length || 0})`}
          description="Pin any desktop IP to make it permanent across reboots."
        >
          {net?.dhcpLeases?.length ? (
            <div className="flex flex-col gap-2">
              {net.dhcpLeases.map((lease) => {
                const dnsName = net.privateDnsEnabled
                  ? buildDnsHostname(lease, net.privateDnsDomain)
                  : null;
                const isCopied = dnsName && copiedDns === dnsName;
                return (
                <div
                  key={lease.id}
                  className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-fg">
                        {lease.ipAddress}
                      </span>
                      {lease.isPinned ? <Badge tone="success">Static</Badge> : <Badge tone="neutral">DHCP</Badge>}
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
                      <div className="font-mono text-[11px] text-fg-muted mt-0.5">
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
        </Card>

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Globe size={18} />}
          leadingIconTone="amber"
          title={`Port Forwarding (${net?.portForwards?.length || 0})`}
          description="Expose an internal VM port on the host without touching iptables."
          footer={
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                const firstLease = net?.dhcpLeases?.[0];
                setEditingPort(null);
                setUseCustomIp(false);
                setPortForm({
                  targetIp: firstLease?.ipAddress || '',
                  machineId: firstLease?.machineId || '',
                  targetPort: 8080,
                  hostPort: 18080,
                  protocol: 'tcp',
                  label: '',
                });
                setPortModalOpen(true);
              }}
            >
              Expose Port
            </Button>
          }
        >
          {net?.portForwards?.length ? (
            <div className="flex flex-col gap-2">
              {net.portForwards.map((pf) => (
                <div
                  key={pf.id}
                  className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono">
                      <Badge tone="purple">:{pf.hostPort}</Badge>
                      <span>→</span>
                      <span className="text-fg">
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
                        const knownIps = new Set((net?.dhcpLeases || []).map((l) => l.ipAddress));
                        setEditingPort(pf);
                        setUseCustomIp(Boolean(pf.targetIp && !knownIps.has(pf.targetIp)));
                        setPortForm({
                          targetIp: pf.targetIp || '',
                          machineId: pf.machineId || '',
                          targetPort: Number(pf.targetPort) || 8080,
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
            <div className="text-xs text-fg-muted py-1">
              No exposed ports yet. Useful for reaching web apps, SSH, or game servers inside a desktop.
            </div>
          )}
        </Card>
      </ResponsiveGrid>

      {/* Content & Network Filter (DNS block/redirect + IP block/DNAT) */}
      {net ? (
        <DepartmentNetworkFilterCard
          departmentId={departmentId}
          gatewayIP={net.gatewayIP}
          filters={net.networkFilters || []}
          onChanged={() => netQ.refetch()}
        />
      ) : null}

      {/* Advanced Diagnostics Accordion (collapsed by default so main view stays clean) */}
      {diagnostics ? (
        <Accordion>
          <AccordionItem
            value="advanced"
            title="Advanced diagnostics, component details & DHCP packet capture"
            icon={<Terminal size={14} />}
          >
            <ResponsiveStack direction="col" gap={4}>
              <Card
                variant="default"
                spotlight={false}
                glow={false}
                leadingIcon={<Info size={16} />}
                leadingIconTone="neutral"
                title="Component details"
              >
                <ComponentStatusCards diagnostics={diagnostics} />
              </Card>

              <DhcpTrafficCapture departmentId={departmentId} />

              {recentLogs.length > 0 ? (
                <Card
                  variant="default"
                  spotlight={false}
                  glow={false}
                  leadingIcon={<FileText size={16} />}
                  leadingIconTone="sky"
                  title={`Recent DHCP logs (${recentLogs.length} lines)`}
                >
                  <CodeBlock code={recentLogs.join('\n')} />
                </Card>
              ) : null}

              {manualCommands.length > 0 ? (
                <Card
                  variant="default"
                  spotlight={false}
                  glow={false}
                  leadingIcon={<Terminal size={16} />}
                  leadingIconTone="purple"
                  title="Manual commands"
                  footer={
                    <ResponsiveStack direction="row" justify="end">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={copiedCommand ? <Check size={12} /> : <Copy size={12} />}
                        onClick={() => copyCommands(manualCommands)}
                      >
                        {copiedCommand ? 'Copied!' : 'Copy all'}
                      </Button>
                    </ResponsiveStack>
                  }
                >
                  <CodeBlock code={manualCommands.join('\n')} />
                </Card>
              ) : null}
            </ResponsiveStack>
          </AccordionItem>
        </Accordion>
      ) : null}

      {/* Add WireGuard Device Dialog */}
      <Dialog
        open={vpnModalOpen}
        onClose={() => setVpnModalOpen(false)}
        size="md"
      >
        <DialogTitle>WireGuard VPN Device</DialogTitle>
        <DialogDescription>
          Generate a dedicated WireGuard tunnel config to access {net?.ipSubnet || 'this subnet'} remotely.
        </DialogDescription>
        <DialogBody>
          {generatedConfig ? (
            <ResponsiveStack direction="col" gap={3}>
              <Alert tone="success" title={`Ready for "${generatedConfig.name}" (${generatedConfig.allowedIp})`}>
                Save this config now — the private key is generated once and never stored on the server.
              </Alert>
              <CodeBlock code={generatedConfig.config} />
              <ResponsiveStack direction="row" gap={2}>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Download size={14} />}
                  onClick={() =>
                    downloadWgConfig(generatedConfig.name, generatedConfig.config)
                  }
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
              </ResponsiveStack>
            </ResponsiveStack>
          ) : (
            <FormField label="Device name" helper="e.g. MacBook Pro, Living Room Raspberry Pi, Android Phone">
              <TextField
                value={newPeerName}
                onChange={(e) => setNewPeerName(e.target.value)}
                placeholder="My Laptop"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddPeer();
                }}
              />
            </FormField>
          )}
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setVpnModalOpen(false)}>
            Close
          </Button>
          {!generatedConfig ? (
            <Button
              variant="primary"
              loading={addingPeer}
              onClick={handleAddPeer}
            >
              Generate Config
            </Button>
          ) : null}
        </DialogButtons>
      </Dialog>

      {/* Expose Port Dialog */}
      <Dialog
        open={portModalOpen}
        onClose={() => {
          setPortModalOpen(false);
          setEditingPort(null);
          setUseCustomIp(false);
        }}
        size="sm"
      >
        <DialogTitle>{editingPort ? 'Edit Port Forward' : 'Expose Internal Port'}</DialogTitle>
        <DialogDescription>
          Pick a desktop in this department to expose one of its ports.
        </DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={3}>
            {(() => {
              const leases = netQ.data?.departmentNetworkConfig?.dhcpLeases || [];
              const desktopOptions = leases
                .filter((l) => l.ipAddress)
                .map((l) => ({
                  value: l.ipAddress,
                  label: l.machineName
                    ? `${l.machineName} · ${l.ipAddress}${l.machineStatus ? ` (${l.machineStatus})` : ''}`
                    : `${l.hostname || 'Desktop'} · ${l.ipAddress}`,
                  machineId: l.machineId || '',
                  machineName: l.machineName || l.hostname || '',
                }));
              const showManual = useCustomIp || desktopOptions.length === 0;
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-fg">
                      {showManual ? 'Desktop IP' : 'Desktop'}
                    </span>
                    {desktopOptions.length > 0 ? (
                      <button
                        type="button"
                        className="text-xs text-accent hover:underline"
                        onClick={() => setUseCustomIp((v) => !v)}
                      >
                        {showManual ? 'Choose from desktop list' : 'Enter custom IP…'}
                      </button>
                    ) : null}
                  </div>
                  {showManual ? (
                    <TextField
                      value={portForm.targetIp}
                      onChange={(e) => setPortForm((f) => ({ ...f, targetIp: e.target.value }))}
                      placeholder="10.10.1.15"
                    />
                  ) : (
                    <Select
                      value={portForm.targetIp}
                      onChange={(ip) => {
                        const hit = desktopOptions.find((o) => o.value === ip);
                        setPortForm((f) => ({
                          ...f,
                          targetIp: ip,
                          machineId: hit?.machineId || '',
                          label: f.label || (hit?.machineName ? `${hit.machineName} service` : ''),
                        }));
                      }}
                      options={[
                        { value: '', label: '— choose a desktop —' },
                        ...desktopOptions.map(({ value, label }) => ({ value, label })),
                      ]}
                    />
                  )}
                </div>
              );
            })()}
            <ResponsiveGrid columns={{ base: 2 }} gap={3}>
              <NumberField
                label="Desktop port"
                value={portForm.targetPort}
                min={1}
                max={65535}
                onChange={(v) => setPortForm((f) => ({ ...f, targetPort: v }))}
              />
              <NumberField
                label="Host port (1024+)"
                value={portForm.hostPort}
                min={1024}
                max={65535}
                onChange={(v) => setPortForm((f) => ({ ...f, hostPort: v }))}
              />
            </ResponsiveGrid>
            <ResponsiveGrid columns={{ base: 2 }} gap={3}>
              <FormField label="Protocol">
                <Select
                  value={portForm.protocol}
                  onChange={(v) => setPortForm((f) => ({ ...f, protocol: v }))}
                  options={[
                    { value: 'tcp', label: 'TCP' },
                    { value: 'udp', label: 'UDP' },
                  ]}
                />
              </FormField>
              <FormField label="Label (optional)">
                <TextField
                  value={portForm.label}
                  onChange={(e) => setPortForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="Dev Server"
                />
              </FormField>
            </ResponsiveGrid>
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setPortModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={addingPort}
            onClick={handleAddPortForward}
          >
            {editingPort ? 'Save Changes' : 'Expose Port'}
          </Button>
        </DialogButtons>
      </Dialog>
    </ResponsiveStack>
  );
};

export default DepartmentNetworkTab;
