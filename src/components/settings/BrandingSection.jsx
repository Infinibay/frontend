'use client';

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Building } from 'lucide-react';
import { Button, TextField } from '@infinibay/harbor';

import {
  updateAppSettings,
  selectAppSettings,
  setBrandName,
  setLogoUrl,
} from '@/state/slices/appSettings';

export default function BrandingSection() {
  const dispatch = useDispatch();
  const appSettings = useSelector(selectAppSettings);

  const [saved, setSaved] = useState({
    logoUrl: appSettings?.logoUrl || '',
    brandName: appSettings?.brandName || '',
  });
  const [saving, setSaving] = useState(false);

  const [logo, setLogo] = useState(appSettings?.logoUrl || '');
  const [brand, setBrand] = useState(appSettings?.brandName || '');

  const dirty = (logo || '') !== saved.logoUrl || (brand || '') !== saved.brandName;

  useEffect(() => {
    const incomingLogo = appSettings?.logoUrl || '';
    const incomingBrand = appSettings?.brandName || '';
    if (!dirty && (incomingLogo !== saved.logoUrl || incomingBrand !== saved.brandName)) {
      setSaved({ logoUrl: incomingLogo, brandName: incomingBrand });
      setLogo(incomingLogo);
      setBrand(incomingBrand);
    }
  }, [appSettings?.logoUrl, appSettings?.brandName, dirty, saved.logoUrl, saved.brandName]);

  const handleSave = async () => {
    if (saving) return;
    const next = {
      logoUrl: logo.trim() || null,
      brandName: brand.trim() || null,
    };
    dispatch(setLogoUrl(next.logoUrl));
    dispatch(setBrandName(next.brandName));
    setSaving(true);
    try {
      await dispatch(updateAppSettings(next)).unwrap();
      setSaved({
        logoUrl: next.logoUrl || '',
        brandName: next.brandName || '',
      });
      toast.success('Branding saved');
    } catch (err) {
      toast.error(`Could not save branding: ${err.message || err}`);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setLogo(saved.logoUrl);
    setBrand(saved.brandName);
    dispatch(setLogoUrl(saved.logoUrl || null));
    dispatch(setBrandName(saved.brandName || null));
  };

  return (
    <div className="studio-card p-5 space-y-4">
      <div className="flex items-start gap-3 pb-3 border-b border-border-subtle">
        <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
          <Building size={16} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-fg m-0">Workspace Branding</h3>
          <p className="text-xs text-fg-muted mt-0.5 mb-0">
            Customize the organization logo URL and browser tab title shown across this Infinibay
            console.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          label="Logo URL"
          placeholder="/images/logo.svg or https://cdn.example.com/logo.svg"
          value={logo}
          onChange={(e) => setLogo(e.target.value)}
          hint="Leave blank to use the official Infinibay logo."
        />
        <TextField
          label="Brand name"
          placeholder="Infinibay"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          hint="Shown in browser tab titles and sign-in branding."
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleReset}
          disabled={!dirty || saving}
        >
          Reset
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={handleSave}
          disabled={!dirty || saving}
          loading={saving}
        >
          Save branding
        </Button>
      </div>
    </div>
  );
}
