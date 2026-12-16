import { Badge } from '@infinibay/harbor';
import { Check, X } from 'lucide-react';
import { accentBg, accentBorder, accentText } from './helpers';

export function BackupPresetPicker({ presets, value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label="Backup preset"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 10
      }}>
      {presets.map((preset) => {
        const Icon = preset.icon;
        const isDisabled = Boolean(preset.disabled);
        const selected = !isDisabled && value === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-disabled={isDisabled}
            disabled={isDisabled}
            title={isDisabled ? preset.disabledReason : undefined}
            onClick={() => {
              if (!isDisabled) onChange(preset.id);
            }}
            style={{
              textAlign: 'left',
              padding: 12,
              borderRadius: 12,
              cursor: isDisabled ? 'not-allowed' : 'pointer',
              opacity: isDisabled ? 0.55 : 1,
              background: selected
                ? accentBg(preset.accent)
                : 'rgb(var(--harbor-bg-elev-1))',
              border: `1px solid ${
                selected
                  ? accentBorder(preset.accent)
                  : 'var(--harbor-border-subtle)'
              }`,
              boxShadow: selected
                ? `0 0 0 2px ${accentBorder(preset.accent)} inset`
                : 'none',
              color: 'inherit',
              transition: 'background 120ms, border-color 120ms'
            }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 4
              }}>
              <Icon size={16} color={accentText(preset.accent)} />
              <span style={{ fontWeight: 600 }}>{preset.title}</span>
              {isDisabled ? (
                <Badge tone="neutral">{preset.disabledBadge || 'Unavailable'}</Badge>
              ) : preset.recommended ? (
                <Badge tone="info">Recommended</Badge>
              ) : null}
              {selected ? (
                <Check
                  size={14}
                  color={accentText(preset.accent)}
                  aria-hidden
                  style={{ marginLeft: 'auto', flexShrink: 0 }}
                />
              ) : null}
            </div>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>
              {preset.subtitle}
            </div>
            {isDisabled && preset.disabledReason ? (
              <div
                style={{
                  fontSize: 11.5,
                  marginBottom: 8,
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'rgb(var(--harbor-warning) / 0.10)',
                  border: '1px solid rgb(var(--harbor-warning) / 0.30)',
                  color: 'rgb(var(--harbor-warning))'
                }}>
                {preset.disabledReason}
              </div>
            ) : null}
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
                fontSize: 11.5
              }}>
              {preset.pros.map((p) => (
                <li
                  key={`pro-${p}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 6
                  }}>
                  <Check
                    size={11}
                    color="rgb(var(--harbor-success))"
                    style={{ marginTop: 3, flexShrink: 0 }}
                  />
                  <span>{p}</span>
                </li>
              ))}
              {preset.cons.map((c) => (
                <li
                  key={`con-${c}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 6,
                    opacity: 0.75
                  }}>
                  <X
                    size={11}
                    color="rgb(var(--harbor-danger))"
                    style={{ marginTop: 3, flexShrink: 0 }}
                  />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}
