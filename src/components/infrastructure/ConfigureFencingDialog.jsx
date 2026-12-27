'use client';

import { useEffect, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  ResponsiveStack,
  Switch,
  TextField,
} from '@infinibay/harbor';
import { StudioSelect } from '@/components/common/StudioSelect';
import { Shield } from 'lucide-react';
import {
  UPDATE_NODE_FENCING_MUTATION,
  extractHaGraphqlError,
} from '@/gql/ha';
import { useToast } from '@/hooks/use-toast';

const FENCING_MODE_OPTIONS = [
  {
    value: 'manual',
    label: 'Manual (no auto-restart)',
    subtitle: 'Marks desktops stranded when offline until operator confirms host is off.',
  },
  {
    value: 'self_fence',
    label: 'Self-Fence (30s lease)',
    subtitle: 'Compute agent kills local QEMU processes after 30s without heartbeat.',
  },
  {
    value: 'watchdog',
    label: 'Watchdog (/dev/watchdog)',
    subtitle: 'Self-fence reinforced with a Linux kernel watchdog to cover host freezes.',
  },
  {
    value: 'ipmi',
    label: 'IPMI / Redfish (STONITH)',
    subtitle: 'Physical power-off via Redfish BMC (iDRAC / iLO / Supermicro) before failover.',
  },
];

/**
 * Configure Fencing modal for a cluster node (`manual` | `self_fence` | `watchdog` | `ipmi`).
 */
export function ConfigureFencingDialog({ node, onClose, onSaved }) {
  const { toast } = useToast();
  const [mode, setMode] = useState('manual');
  const [bmcUrl, setBmcUrl] = useState('');
  const [bmcUsername, setBmcUsername] = useState('');
  const [bmcPassword, setBmcPassword] = useState('');
  const [bmcSystemId, setBmcSystemId] = useState('');
  const [insecureSkipVerify, setInsecureSkipVerify] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const [updateFencing, { loading: saving }] = useMutation(UPDATE_NODE_FENCING_MUTATION);

  useEffect(() => {
    if (!node) return;
    setMode(node.haFencingMode || 'manual');
    setBmcUrl(node.bmcUrl || '');
    setBmcUsername('');
    setBmcPassword('');
    setBmcSystemId(node.bmcSystemId || '');
    setInsecureSkipVerify(Boolean(node.bmcInsecureSkipVerify));
    setValidationError(null);
  }, [node]);

  const handleClose = () => {
    if (saving) return;
    onClose?.();
  };

  const handleSave = async () => {
    if (!node || saving) return;
    setValidationError(null);

    let bmcConfig = null;
    if (mode === 'ipmi') {
      const trimmedUrl = bmcUrl.trim();
      const trimmedUser = bmcUsername.trim();
      const hasExisting = Boolean(node.hasBmcConfig);

      if (!trimmedUrl || !/^https:\/\/.+/i.test(trimmedUrl)) {
        setValidationError('Enter a valid HTTPS Redfish endpoint URL (for example https://10.0.10.101).');
        return;
      }
      if (!hasExisting && !trimmedUser) {
        setValidationError('BMC/Redfish username is required when configuring IPMI for the first time.');
        return;
      }
      if (!hasExisting && !bmcPassword) {
        setValidationError('BMC/Redfish password is required when configuring IPMI for the first time.');
        return;
      }

      bmcConfig = {
        url: trimmedUrl,
        ...(trimmedUser ? { username: trimmedUser } : {}),
        ...(bmcPassword ? { password: bmcPassword } : {}),
        systemId: bmcSystemId.trim() || null,
        insecureSkipVerify,
      };
    }

    try {
      await updateFencing({
        variables: {
          nodeId: node.id,
          mode,
          ...(bmcConfig ? { bmcConfig } : {}),
        },
      });
      toast({
        variant: 'success',
        title: 'Fencing updated',
        description: `Fencing mode for "${node.name}" set to ${mode}.`,
      });
      onSaved?.();
      onClose?.();
    } catch (err) {
      const msg = extractHaGraphqlError(err, `Could not update fencing for "${node.name}".`);
      if (msg) setValidationError(msg);
    }
  };

  return (
    <Dialog open={!!node} onClose={handleClose} size="md">
      <DialogTitle>
        <ResponsiveStack direction="row" gap={2} align="center">
          <Shield size={16} />
          Configure fencing
        </ResponsiveStack>
      </DialogTitle>
      <DialogDescription>
        {node
          ? `Choose how Infinibay isolates "${node.name}" before restarting its VMs on another host.`
          : 'Node fencing configuration'}
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={4}>
          <div>
            <label className="block text-xs font-medium text-fg mb-1.5">Fencing mode</label>
            <StudioSelect
              size="md"
              ariaLabel="Fencing mode"
              value={mode}
              onChange={(val) => {
                setMode(val);
                setValidationError(null);
              }}
              options={FENCING_MODE_OPTIONS}
            />
          </div>

          {mode === 'manual' ? (
            <Alert tone="info" title="Safe default mode">
              If this node goes offline, its VMs will be marked <strong>stranded</strong> and will
              not restart on another host until you explicitly confirm the host is powered off.
            </Alert>
          ) : null}

          {mode === 'ipmi' ? (
            <ResponsiveStack direction="col" gap={3}>
              {node?.hasBmcConfig ? (
                <Alert tone="info" title="Saved BMC credentials detected">
                  Encrypted Redfish credentials are already stored for this node (
                  {node.bmcUrl || 'endpoint configured'}). Leave username and password blank to
                  reuse them while updating endpoint settings.
                </Alert>
              ) : null}

              <TextField
                label="Redfish / BMC URL (HTTPS)"
                placeholder="https://10.0.10.101"
                value={bmcUrl}
                onChange={(e) => setBmcUrl(e.target.value)}
                disabled={saving}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField
                  label={node?.hasBmcConfig ? 'BMC username (optional)' : 'BMC username'}
                  placeholder={node?.hasBmcConfig ? 'Keep saved username' : 'admin'}
                  value={bmcUsername}
                  onChange={(e) => setBmcUsername(e.target.value)}
                  disabled={saving}
                />
                <TextField
                  label={node?.hasBmcConfig ? 'BMC password (optional)' : 'BMC password'}
                  type="password"
                  placeholder={node?.hasBmcConfig ? 'Keep saved password' : '••••••••'}
                  value={bmcPassword}
                  onChange={(e) => setBmcPassword(e.target.value)}
                  disabled={saving}
                />
              </div>

              <TextField
                label="System ID (optional)"
                placeholder="System.Embedded.1"
                hint="Leave blank to auto-detect the first system under /redfish/v1/Systems."
                value={bmcSystemId}
                onChange={(e) => setBmcSystemId(e.target.value)}
                disabled={saving}
              />

              <Switch
                label="Allow self-signed TLS certificate"
                description="Useful for iDRAC / iLO / Supermicro interfaces using an internal certificate."
                checked={insecureSkipVerify}
                onChange={(e) => setInsecureSkipVerify(Boolean(e.target.checked))}
                disabled={saving}
              />
            </ResponsiveStack>
          ) : null}

          {validationError ? (
            <Alert tone="danger" title="Could not save fencing">
              {validationError}
            </Alert>
          ) : null}
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" loading={saving} onClick={handleSave}>
          Save fencing
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export default ConfigureFencingDialog;
