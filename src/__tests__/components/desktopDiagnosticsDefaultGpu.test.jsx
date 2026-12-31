import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/app/desktops/[id]/components/PrivacyInspectorModal', () => ({
  PrivacyInspectorModal: () => null,
}));

import { DesktopDiagnosticsSection } from '@/app/desktops/[id]/components/DesktopDiagnosticsSection';

function buildDiagnosticResponse({ os, gpuCheck, rootCauses = [] }) {
  const status = gpuCheck.status;
  return {
    bundleId: 'diag-test-bundle-1',
    vmAlias: 'vm-01',
    nodeAlias: 'node-01',
    overallStatus: status,
    durationMs: 120,
    archiveSizeBytes: 4096,
    counts: {
      total: 1,
      pass: status === 'pass' ? 1 : 0,
      warn: status === 'warn' ? 1 : 0,
      fail: status === 'fail' ? 1 : 0,
      skip: status === 'skip' ? 1 : 0,
    },
    canaryGate: { passed: true, hitsCount: 0, checkedBytes: 1024 },
    rootCauses,
    summaryMarkdown: `# Report\n**Default GPU Acceleration (\`L5-GPU-01\`):** \`${status.toUpperCase()}\``,
    layers: [
      {
        layer: 'L5',
        name: 'Guest Agent & HyperBus',
        status,
        counts: {
          total: 1,
          pass: status === 'pass' ? 1 : 0,
          warn: status === 'warn' ? 1 : 0,
          fail: status === 'fail' ? 1 : 0,
          skip: status === 'skip' ? 1 : 0,
        },
        checks: [gpuCheck],
      },
    ],
    offlineGuestDiagPresent: true,
    subject: { os },
  };
}

describe('DesktopDiagnosticsSection — Default GPU Acceleration (L5-GPU-01)', () => {
  const origFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = origFetch;
    vi.clearAllMocks();
  });

  it('renders Default GPU Acceleration PASS badge and Linux Zink API chips', async () => {
    const payload = buildDiagnosticResponse({
      os: 'ubuntu',
      gpuCheck: {
        id: 'L5-GPU-01',
        layer: 'L5',
        title: 'Default Guest GPU Acceleration (Zero-Override)',
        status: 'pass',
        severity: 'info',
        summary: 'Linux default zero-override Helios + Mesa Zink GPU acceleration active (mode=helios-zink).',
        evidence: {
          guest_diag_present: true,
          guest_os: 'linux',
          default_gpu_accel_ok: true,
          gpu_accel_mode: 'helios-zink',
          gpu_accel_software_fallback: false,
          gpu_accel_api_vulkan: true,
          gpu_accel_api_opengl: true,
          gpu_accel_egl_ok: true,
          gpu_accel_browser_policy_ok: true,
        },
        durationMs: 2,
      },
    });

    global.fetch.mockImplementation((url) => {
      if (String(url).includes('/debug-mode')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ enabled: false, remainingSeconds: 0, ttlMinutes: 30 }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve(payload) });
    });

    render(
      <DesktopDiagnosticsSection
        vm={{ id: 'vm-1', os: 'ubuntu' }}
        vmId="vm-1"
        isRunning={true}
      />,
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Run Full Diagnostic/i })[0]);

    await waitFor(() => {
      expect(screen.getByText('Default GPU Acceleration')).toBeInTheDocument();
    });
    expect(screen.getByText('L5-GPU-01')).toBeInTheDocument();
    expect(screen.getByText('mode=helios-zink')).toBeInTheDocument();
    expect(screen.getByText('Vulkan: OK')).toBeInTheDocument();
    expect(screen.getByText('OpenGL/Zink: OK')).toBeInTheDocument();
    expect(screen.getByText('EGL: OK')).toBeInTheDocument();
    expect(screen.getByText('Browser Policy: OK')).toBeInTheDocument();
  });

  it('renders Software Fallback badge and RC-13 root cause when Windows WDDM fails', async () => {
    const payload = buildDiagnosticResponse({
      os: 'Windows 11',
      gpuCheck: {
        id: 'L5-GPU-01',
        layer: 'L5',
        title: 'Default Guest GPU Acceleration (Zero-Override)',
        status: 'fail',
        severity: 'critical',
        summary: 'Windows default GPU acceleration failed (mode=software): software fallback (BasicDisplay/WARP).',
        evidence: {
          guest_diag_present: true,
          guest_os: 'windows',
          default_gpu_accel_ok: false,
          gpu_accel_mode: 'software',
          gpu_accel_software_fallback: true,
          wddm_pci_device_ok: false,
          wddm_driver_version_major: 0,
          wddm_allowlist_restricting_defaults: false,
          gpu_accel_api_d3d11: false,
          gpu_accel_api_opengl: false,
          gpu_accel_api_d3d12: false,
          gpu_accel_api_vulkan: false,
        },
        durationMs: 2,
      },
      rootCauses: [
        {
          id: 'RC-13',
          severity: 'critical',
          title: 'Default Guest GPU Acceleration Inactive — Software Fallback (software)',
          summary: 'Windows default GPU acceleration failed (mode=software).',
          affectedLayers: ['L3', 'L5'],
          checkIds: ['L5-GPU-01'],
          evidence: { gpu_accel_mode: 'software', gpu_accel_software_fallback: true },
          recommendedAction: 'Switch the VM to WDDM 2.x mode and run install-helios-guest.ps1 -WddmMode.',
          suppressedCascadeIds: [],
        },
      ],
    });

    global.fetch.mockImplementation((url) => {
      if (String(url).includes('/debug-mode')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ enabled: false, remainingSeconds: 0, ttlMinutes: 30 }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve(payload) });
    });

    render(
      <DesktopDiagnosticsSection
        vm={{ id: 'vm-2', os: 'Windows 11' }}
        vmId="vm-2"
        isRunning={true}
      />,
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Run Full Diagnostic/i })[0]);

    await waitFor(() => {
      expect(screen.getByText('Software Fallback')).toBeInTheDocument();
    });
    expect(screen.getByText('RC-13')).toBeInTheDocument();
    expect(screen.getByText('mode=software')).toBeInTheDocument();
    expect(screen.getByText('D3D11: OFF')).toBeInTheDocument();
    expect(screen.getByText('D3D12: OFF')).toBeInTheDocument();
  });

  it('renders Allowlist Restricted badge when Windows UmdAllowList restricts defaults', async () => {
    const payload = buildDiagnosticResponse({
      os: 'Windows 11',
      gpuCheck: {
        id: 'L5-GPU-01',
        layer: 'L5',
        title: 'Default Guest GPU Acceleration (Zero-Override)',
        status: 'warn',
        severity: 'warning',
        summary: 'Windows default GPU acceleration degraded (mode=helios-wddm2): UmdAllowList restricting default DWM/browser acceleration.',
        evidence: {
          guest_diag_present: true,
          guest_os: 'windows',
          default_gpu_accel_ok: false,
          gpu_accel_mode: 'helios-wddm2',
          gpu_accel_software_fallback: false,
          wddm_pci_device_ok: true,
          wddm_driver_version_major: 2,
          wddm_allowlist_restricting_defaults: true,
          gpu_accel_api_d3d11: true,
          gpu_accel_api_opengl: true,
          gpu_accel_api_d3d12: true,
          gpu_accel_api_vulkan: true,
        },
        durationMs: 2,
      },
    });

    global.fetch.mockImplementation((url) => {
      if (String(url).includes('/debug-mode')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ enabled: false, remainingSeconds: 0, ttlMinutes: 30 }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve(payload) });
    });

    render(
      <DesktopDiagnosticsSection
        vm={{ id: 'vm-3', os: 'Windows 11' }}
        vmId="vm-3"
        isRunning={true}
      />,
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Run Full Diagnostic/i })[0]);

    await waitFor(() => {
      expect(screen.getByText('Allowlist Restricted')).toBeInTheDocument();
    });
    expect(screen.getByText('WDDM 2.x: OK')).toBeInTheDocument();
    expect(screen.getByText('D3D11: OK')).toBeInTheDocument();
  });
});
