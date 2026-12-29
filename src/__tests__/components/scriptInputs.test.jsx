import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ScriptInputRenderer } from '@/components/ScriptInput/ScriptInputRenderer';

describe('components/ScriptInput suite (via ScriptInputRenderer)', () => {
  it('renders text, email, url, path, textarea, password, and fallback input types and propagates onChange', () => {
    const types = [
      { type: 'text', label: 'Hostname', value: 'ws-01', next: 'ws-02' },
      { type: 'email', label: 'Admin Email', value: 'a@b.com', next: 'c@d.com' },
      { type: 'url', label: 'Webhook', value: 'https://a.test', next: 'https://b.test' },
      { type: 'path', label: 'Log Path', value: '/var/log', next: '/tmp/log' },
      { type: 'textarea', label: 'Notes', value: 'hello', next: 'world' },
      { type: 'password', label: 'Secret', value: 'pw', next: 'pw2' },
      { type: 'unknown_type', label: 'Fallback', value: 'x', next: 'y' },
    ];

    for (const t of types) {
      const onChange = vi.fn();
      const { container, unmount } = render(
        <ScriptInputRenderer
          input={{ name: t.type, type: t.type, label: t.label, required: true, description: `Help for ${t.label}` }}
          value={t.value}
          onChange={onChange}
        />,
      );
      expect(screen.getByText(t.label)).toBeInTheDocument();
      const field = container.querySelector('input, textarea');
      expect(field).not.toBeNull();
      fireEvent.change(field, { target: { value: t.next } });
      expect(onChange).toHaveBeenCalled();
      unmount();
    }

    // NumberInput uses Harbor NumberField with min/max range helper
    const onNum = vi.fn();
    render(
      <ScriptInputRenderer
        input={{ name: 'port', type: 'number', label: 'Port', validation: { min: 1, max: 65535, integerOnly: true } }}
        value={8080}
        onChange={onNum}
      />,
    );
    expect(screen.getByText('Port')).toBeInTheDocument();
    expect(screen.getByText('Range: 1 - 65535')).toBeInTheDocument();
  });

  it('renders boolean/checkbox input and emits shell checkedValue ("1")', () => {
    const onChange = vi.fn();
    const { container } = render(
      <ScriptInputRenderer
        input={{ name: 'dryRun', type: 'boolean', label: 'Dry Run', description: 'Preview only' }}
        value="0"
        onChange={onChange}
      />,
    );
    expect(screen.getByText('Dry Run')).toBeInTheDocument();
    const cb = container.querySelector('input[type="checkbox"]') || screen.getByRole('checkbox');
    fireEvent.click(cb);
    expect(onChange).toHaveBeenCalledWith('1');
  });

  it('renders select and multiselect inputs with selection count helper', () => {
    const onSelect = vi.fn();
    const { unmount } = render(
      <ScriptInputRenderer
        input={{
          name: 'env',
          type: 'select',
          label: 'Environment',
          options: [
            { value: 'dev', label: 'Development' },
            { value: 'prod', label: 'Production' },
          ],
        }}
        value="dev"
        onChange={onSelect}
      />,
    );
    expect(screen.getByText('Environment')).toBeInTheDocument();
    unmount();

    const onMulti = vi.fn();
    render(
      <ScriptInputRenderer
        input={{
          name: 'features',
          type: 'multiselect',
          label: 'Features',
          validation: { maxSelections: 2 },
          options: [
            { value: 'gpu', label: 'GPU' },
            { value: 'audio', label: 'Audio' },
          ],
        }}
        value={['gpu']}
        onChange={onMulti}
      />,
    );
    expect(screen.getByText('Features')).toBeInTheDocument();
    expect(screen.getByText('1 selected / 2')).toBeInTheDocument();
  });
});
