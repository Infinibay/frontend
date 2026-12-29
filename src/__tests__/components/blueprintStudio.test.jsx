import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const { useEstimateDensityMock, toastMock } = vi.hoisted(() => ({
  useEstimateDensityMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/gql/hooks', () => ({
  useEstimateBlueprintDensityQuery: (...args) => useEstimateDensityMock(...args),
}));

vi.mock('sonner', () => ({ toast: toastMock }));

vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange }) => (
    <textarea
      data-testid="monaco-yaml"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  loader: { config: vi.fn() },
}));

import { DEFAULT_BLUEPRINT_FORM } from '@/app/blueprints/lib/blueprint-model';
import { OsCardSelector } from '@/app/blueprints/components/studio/OsCardSelector';
import { LiveSummaryRail } from '@/app/blueprints/components/studio/LiveSummaryRail';
import { YamlEditorView } from '@/app/blueprints/components/studio/YamlEditorView';

describe('Blueprint Studio interactive components', () => {
  beforeEach(() => vi.clearAllMocks());

  it('OsCardSelector renders all OS options, highlights selection, shows error, and calls onChange', () => {
    const onChange = vi.fn();
    render(<OsCardSelector value="ubuntu" onChange={onChange} error="Pick an OS" />);

    expect(screen.getByRole('radio', { name: /Ubuntu/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Pick an OS');

    fireEvent.click(screen.getByRole('radio', { name: /Fedora/ }));
    expect(onChange).toHaveBeenCalledWith('fedora');
  });

  it('LiveSummaryRail renders host density estimate, GPU warning when host has 0 GPUs, security score, and layer stack', () => {
    useEstimateDensityMock.mockReturnValue({
      loading: false,
      data: {
        estimateBlueprintDensity: [
          {
            nodeId: 'n1',
            nodeName: 'compute-01',
            totalCores: 32,
            totalRamGb: 128,
            gpuCount: 0,
            maxVmsFit: 4,
            bottleneck: 'ram',
            cpuUsagePct: 50,
            ramUsagePct: 80,
            vramUsagePct: 0,
            estimatedBootSec: 18,
          },
        ],
      },
    });

    render(
      <LiveSummaryRail
        form={{
          ...DEFAULT_BLUEPRINT_FORM,
          osType: 'windows11',
          gpuEnabled: true,
          gpuMode: 'shared',
          encryptDisk: true,
          goldenImageId: 'gi-1',
          applicationIds: ['a1', 'a2'],
          scriptIds: ['s1'],
        }}
      />,
    );

    expect(screen.getByText('4 VMs')).toBeInTheDocument();
    expect(screen.getByText(/No shared GPU detected on compute-01/)).toBeInTheDocument();
    expect(screen.getByText('Baked')).toBeInTheDocument();
    expect(screen.getByText('85/100')).toBeInTheDocument(); // 55 + 20 (encrypt) + 5 (1 script) + 5 (CoW)
    expect(screen.getByText('Hardening & Policies')).toBeInTheDocument();
    expect(screen.getByText('Apps & Packages')).toBeInTheDocument();
  });

  it('YamlEditorView syncs edits to form patch, shows parse errors on invalid YAML, and resets via Format', () => {
    const onChange = vi.fn();
    render(
      <YamlEditorView
        form={{ ...DEFAULT_BLUEPRINT_FORM, name: 'DevBox', osType: 'ubuntu', cores: 4 }}
        onChange={onChange}
      />,
    );

    expect(screen.getByText('Synced with UI')).toBeInTheDocument();
    const editor = screen.getByTestId('monaco-yaml');
    expect(editor.value).toContain('name: DevBox');

    // Valid YAML edit emits patch
    fireEvent.change(editor, {
      target: { value: 'kind: Blueprint\nmetadata:\n  name: UpdatedBox\nspec:\n  compute:\n    cores: 8\n' },
    });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ name: 'UpdatedBox', cores: 8 }));
    expect(screen.getByText('Synced with UI')).toBeInTheDocument();

    // Invalid YAML edit displays error badge and message
    fireEvent.change(editor, { target: { value: 'spec:\n  compute:\n    cores: 999\n' } });
    expect(screen.getByText('Invalid YAML')).toBeInTheDocument();
    expect(screen.getByText(/cores must be an integer between 1 and 64/)).toBeInTheDocument();

    // Format resets cleanly from form
    fireEvent.click(screen.getByRole('button', { name: 'Format' }));
    expect(screen.getByText('Synced with UI')).toBeInTheDocument();
  });
});
