'use client';

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';
import { Switch } from '@infinibay/harbor';

import {
  selectFeatureFlagMeta,
  fetchFeatureFlags,
} from '@/state/slices/featureFlags';
import auth from '@/utils/auth';
import {
  getExperimentalFeaturesEnabled,
  setExperimentalFeaturesEnabled,
  subscribeExperimentalFeatures,
} from '@/utils/experimentalFeatures';

export default function PreviewFeaturesTab() {
  const dispatch = useDispatch();
  const flags = useSelector(selectFeatureFlagMeta);
  const role = useSelector((s) => s.auth.user?.role);
  const canToggle = role === 'SUPER_ADMIN';
  const [pending, setPending] = useState({});
  const [experimentalEnabled, setExperimentalEnabled] = useState(false);

  useEffect(() => {
    setExperimentalEnabled(getExperimentalFeaturesEnabled());
    return subscribeExperimentalFeatures(setExperimentalEnabled);
  }, []);

  useEffect(() => {
    dispatch(fetchFeatureFlags());
  }, [dispatch]);

  const handleExperimentalToggle = (checked) => {
    const next = setExperimentalFeaturesEnabled(checked);
    setExperimentalEnabled(next);
    toast.success(`Experimental features ${next ? 'enabled' : 'disabled'}`);
  };

  const handleToggle = async (flag, checked) => {
    if (pending[flag.key] !== undefined) return;
    setPending((p) => ({ ...p, [flag.key]: checked }));
    try {
      await auth.setFeatureFlag(flag.key, checked);
      await dispatch(fetchFeatureFlags());
      toast.success(`${flag.label} ${checked ? 'enabled' : 'disabled'}`);
    } catch (err) {
      toast.error(`Could not update ${flag.label}: ${err.message || err}`);
    } finally {
      setPending((p) => {
        const next = { ...p };
        delete next[flag.key];
        return next;
      });
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      <div className="studio-card p-5 space-y-4">
        <div className="flex items-start gap-3 pb-3 border-b border-border-subtle">
          <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Sparkles size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-fg m-0">Preview Features</h2>
            <p className="text-xs text-fg-muted mt-0.5 mb-0">
              Enable early-access surfaces and cluster feature flags. Off by default.
            </p>
          </div>
        </div>

        <div className="divide-y divide-border-subtle">
          <div className="py-3 first:pt-0">
            <Switch
              label="Experimental navigation surfaces"
              description="Show preview navigation items (Sessions, Identity, Policies) that are still under active development."
              checked={experimentalEnabled}
              onChange={(e) => handleExperimentalToggle(e.target.checked)}
            />
          </div>

          {!canToggle && flags.length > 0 && (
            <div className="py-2.5 text-fg-subtle text-xs">
              Only a super admin can change cluster-wide feature flags.
            </div>
          )}

          {flags.map((flag) => {
            const isPending = pending[flag.key] !== undefined;
            return (
              <div key={flag.key} className="py-3 last:pb-0">
                <Switch
                  label={flag.label}
                  description={flag.description}
                  checked={isPending ? pending[flag.key] : flag.enabled}
                  disabled={!canToggle || isPending}
                  onChange={(e) => handleToggle(flag, e.target.checked)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
