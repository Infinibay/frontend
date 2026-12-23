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
  IconButton,
  ResponsiveStack,
  TextField,
} from '@infinibay/harbor';
import { Plus, Tag, Trash2 } from 'lucide-react';
import {
  UPDATE_NODE_LABELS_MUTATION,
  extractHaGraphqlError,
} from '@/gql/ha';
import { useToast } from '@/hooks/use-toast';

const PRESET_LABELS = [
  { key: 'gpu', value: 'true' },
  { key: 'zone', value: 'rack-a' },
  { key: 'tier', value: 'compute' },
];

function parseLabelValue(raw) {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  return trimmed;
}

/**
 * Edit labels modal for a cluster node (e.g. `gpu=true`, `zone=rack-a`).
 */
export function EditNodeLabelsDialog({ node, onClose, onSaved }) {
  const { toast } = useToast();
  const [entries, setEntries] = useState([]);
  const [errorMsg, setErrorMsg] = useState(null);

  const [updateLabels, { loading: saving }] = useMutation(UPDATE_NODE_LABELS_MUTATION);

  useEffect(() => {
    if (!node) return;
    const raw = node.labels && typeof node.labels === 'object' ? node.labels : {};
    const list = Object.entries(raw).map(([key, value], idx) => ({
      id: `${idx}-${key}`,
      key,
      value: String(value ?? ''),
    }));
    setEntries(list.length > 0 ? list : [{ id: 'row-0', key: '', value: '' }]);
    setErrorMsg(null);
  }, [node]);

  const handleClose = () => {
    if (saving) return;
    onClose?.();
  };

  const addRow = (key = '', value = '') => {
    setEntries((prev) => [
      ...prev,
      { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, key, value },
    ]);
  };

  const updateRow = (id, field, next) => {
    setEntries((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: next } : row)));
  };

  const removeRow = (id) => {
    setEntries((prev) => prev.filter((row) => row.id !== id));
  };

  const applyPreset = (preset) => {
    setEntries((prev) => {
      const existingIdx = prev.findIndex((r) => r.key.trim() === preset.key);
      if (existingIdx >= 0) {
        return prev.map((r, i) => (i === existingIdx ? { ...r, value: preset.value } : r));
      }
      const cleaned = prev.filter((r) => r.key.trim() !== '' || r.value.trim() !== '');
      return [
        ...cleaned,
        { id: `preset-${preset.key}-${Date.now()}`, key: preset.key, value: preset.value },
      ];
    });
  };

  const handleSave = async () => {
    if (!node || saving) return;
    setErrorMsg(null);

    const labels = {};
    for (const row of entries) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (!k && !v) continue;
      if (!k) {
        setErrorMsg('Each label must have a key (for example, zone or gpu).');
        return;
      }
      if (!/^[a-zA-Z0-9._/-]+$/.test(k)) {
        setErrorMsg(`Invalid label key "${k}". Use only letters, numbers, dots, hyphens, or slashes.`);
        return;
      }
      labels[k] = parseLabelValue(v);
    }

    try {
      await updateLabels({
        variables: { id: node.id, labels },
      });
      toast({
        variant: 'success',
        title: 'Labels updated',
        description: `Saved labels for "${node.name}".`,
      });
      onSaved?.();
      onClose?.();
    } catch (err) {
      const msg = extractHaGraphqlError(err, `Could not save labels for "${node.name}".`);
      if (msg) setErrorMsg(msg);
    }
  };

  return (
    <Dialog open={!!node} onClose={handleClose} size="sm">
      <DialogTitle>
        <ResponsiveStack direction="row" gap={2} align="center">
          <Tag size={16} />
          Edit labels
        </ResponsiveStack>
      </DialogTitle>
      <DialogDescription>
        {node
          ? `Placement and capability labels for "${node.name}" (used by scheduling and failover).`
          : 'Edit node labels'}
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={3}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-fg-subtle">Presets:</span>
            {PRESET_LABELS.map((preset) => (
              <Button
                key={preset.key}
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={() => applyPreset(preset)}
              >
                + {preset.key}={preset.value}
              </Button>
            ))}
          </div>

          <ResponsiveStack direction="col" gap={2}>
            {entries.map((row) => (
              <div key={row.id} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <TextField
                    aria-label="Label key"
                    placeholder="key (e.g. zone)"
                    value={row.key}
                    onChange={(e) => updateRow(row.id, 'key', e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <TextField
                    aria-label="Label value"
                    placeholder="value (e.g. rack-a)"
                    value={row.value}
                    onChange={(e) => updateRow(row.id, 'value', e.target.value)}
                    disabled={saving}
                  />
                </div>
                <IconButton
                  aria-label="Remove label"
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={() => removeRow(row.id)}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            ))}
          </ResponsiveStack>

          <div>
            <Button
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={() => addRow()}
            >
              <Plus size={14} />
              Add label
            </Button>
          </div>

          {errorMsg ? (
            <Alert tone="danger" title="Could not save labels">
              {errorMsg}
            </Alert>
          ) : null}
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" loading={saving} onClick={handleSave}>
          Save labels
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export default EditNodeLabelsDialog;
