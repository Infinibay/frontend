'use client';

import { useState } from 'react';
import {
  CheckCircle,
  ChevronRight,
  Globe,
  HelpCircle,
  Monitor,
  Network,
  Route,
  Server,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  IconButton,
  IconTile,
  PropertyList,
  ResponsiveStack,
  Tooltip,
} from '@infinibay/harbor';
import {
  COMPONENT_INFO,
  getFlowStatus,
} from './networkDiagnosticsHelp';

const FlowNode = ({ icon, label, status, isOk, details, info }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <ResponsiveStack direction="col" gap={2} align="center">
        <IconTile
          icon={icon}
          tone={isOk ? 'green' : 'rose'}
          size="lg"
        />
        <span>{label}</span>
        <Badge
          tone={isOk ? 'success' : 'danger'}
          icon={isOk ? <CheckCircle size={10} /> : <XCircle size={10} />}
        >
          {status}
        </Badge>
        <IconButton
          size="sm"
          variant="ghost"
          label={`Details for ${label}`}
          icon={<HelpCircle size={14} />}
          onClick={() => setIsOpen(true)}
        />
      </ResponsiveStack>

      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        size="md"
      >
        <DialogTitle>
          <ResponsiveStack direction="row" gap={2} align="center">
            <IconTile icon={icon} tone={isOk ? 'green' : 'rose'} size="sm" />
            <span>{info.name}</span>
            <Badge tone={isOk ? 'success' : 'danger'}>
              {isOk ? 'OK' : 'Issue'}
            </Badge>
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>{info.description}</DialogDescription>
        <DialogBody>
        <ResponsiveStack direction="col" gap={3}>
          <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 space-y-1 text-xs">
            <div className="font-bold text-fg flex items-center gap-1.5">
              <HelpCircle size={14} className="text-sky-400" />
              <span>What it does</span>
            </div>
            <div className="text-fg-muted">{info.whatItDoes}</div>
          </div>
          {!isOk ? (
            <div className="rounded-lg border border-danger/30 bg-danger/10 p-3.5 space-y-1 text-xs">
              <div className="font-bold text-danger flex items-center gap-1.5">
                <XCircle size={14} />
                <span>Impact</span>
              </div>
              <div className="text-fg-muted">{info.ifFails}</div>
            </div>
          ) : null}
          {details && details.length > 0 ? (
            <PropertyList
              items={details.map((d, idx) => ({
                key: `d-${idx}`,
                label: d.label,
                value: d.value,
              }))}
            />
          ) : null}
        </ResponsiveStack>
        </DialogBody>
      </Dialog>
    </>
  );
};

const FlowConnector = () => (
  <ResponsiveStack direction="row" gap={0} align="center">
    <ChevronRight size={16} />
  </ResponsiveStack>
);

const NetworkFlowDiagram = ({ diagnostics }) => {
  const flowStatus = getFlowStatus(diagnostics);

  const bridgeDetails = diagnostics?.bridge
    ? [
        { label: 'IP address', value: diagnostics.bridge.ipAddresses?.join(', ') || 'None' },
        { label: 'MTU', value: diagnostics.bridge.mtu || 'Unknown' },
        { label: 'State', value: diagnostics.bridge.state || 'Unknown' },
        { label: 'Interfaces', value: diagnostics.bridge.attachedInterfaces?.length || 0 },
      ]
    : [];

  const dnsmasqDetails = diagnostics?.dnsmasq
    ? [
        { label: 'PID', value: diagnostics.dnsmasq.pid || 'N/A' },
        { label: 'Port 67', value: diagnostics.dnsmasq.listeningPort ? 'Listening' : 'Not listening' },
        { label: 'Config', value: diagnostics.dnsmasq.configExists ? 'Exists' : 'Missing' },
        { label: 'Leases', value: diagnostics.dnsmasq.leaseFileExists ? 'Exists' : 'Missing' },
      ]
    : [];

  const natDetails = diagnostics?.nat
    ? [
        { label: 'NAT rule', value: diagnostics.nat.ruleExists ? 'Configured' : 'Missing' },
        { label: 'IP forward', value: diagnostics.nat.ipForwardingEnabled ? 'Enabled' : 'Disabled' },
        { label: 'Table', value: diagnostics.nat.tableExists ? 'Exists' : 'Missing' },
        { label: 'Chain', value: diagnostics.nat.chainExists ? 'Exists' : 'Missing' },
      ]
    : [];

  const allOk = flowStatus.bridge.ok && flowStatus.dnsmasq.ok && flowStatus.nat.ok;

  return (
    <div className="studio-card p-5 space-y-4">
      <div className="flex items-center gap-2 text-sm font-bold text-fg">
        <div className="h-8 w-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
          <Network size={15} />
        </div>
        <span>Network flow</span>
        <Tooltip content="This diagram shows the path network traffic takes from your desktops to the internet. Click on each component to see details.">
          <span className="text-fg-subtle">
            <HelpCircle size={12} />
          </span>
        </Tooltip>
      </div>

      <ResponsiveStack direction="row" gap={3} align="center" justify="center" wrap>
        <ResponsiveStack direction="col" gap={2} align="center">
          <IconTile icon={<Monitor size={18} />} tone="neutral" size="lg" />
          <span className="text-xs text-fg-muted">VMs</span>
        </ResponsiveStack>

        <FlowConnector />

        <FlowNode
          icon={<Network size={18} />}
          label="Bridge"
          status={flowStatus.bridge.label}
          isOk={flowStatus.bridge.ok}
          details={bridgeDetails}
          info={COMPONENT_INFO.bridge}
        />

        <FlowConnector />

        <FlowNode
          icon={<Server size={18} />}
          label="DHCP/DNS"
          status={flowStatus.dnsmasq.label}
          isOk={flowStatus.dnsmasq.ok}
          details={dnsmasqDetails}
          info={COMPONENT_INFO.dnsmasq}
        />

        <FlowConnector />

        <FlowNode
          icon={<Route size={18} />}
          label="NAT"
          status={flowStatus.nat.label}
          isOk={flowStatus.nat.ok}
          details={natDetails}
          info={COMPONENT_INFO.nat}
        />

        <FlowConnector />

        <ResponsiveStack direction="col" gap={2} align="center">
          <IconTile
            icon={<Globe size={18} />}
            tone={allOk ? 'sky' : 'neutral'}
            size="lg"
          />
          <span className="text-xs text-fg-muted">Internet</span>
          <Badge tone={allOk ? 'info' : 'neutral'}>
            {allOk ? 'Reachable' : 'Blocked'}
          </Badge>
        </ResponsiveStack>
      </ResponsiveStack>

      <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-center gap-4 text-[11px] text-fg-muted">
        <span className="inline-flex items-center gap-1">
          <CheckCircle size={10} className="text-success" /> Working
        </span>
        <span className="inline-flex items-center gap-1">
          <XCircle size={10} className="text-danger" /> Issue detected
        </span>
        <span>Click the help icon on any node for details</span>
      </div>
    </div>
  );
};

export default NetworkFlowDiagram;
