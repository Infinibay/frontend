import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

const { downloadFileMock, toastMock } = vi.hoisted(() => ({
  downloadFileMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => <a href={href} {...rest}>{children}</a>,
}));

vi.mock('sonner', () => ({ toast: toastMock }));

vi.mock('@/utils/displayProtocol', async () => {
  const actual = await vi.importActual('@/utils/displayProtocol');
  return {
    ...actual,
    detectClientOs: () => 'linux',
    downloadInfiniGpuConnectionFile: (...args) => downloadFileMock(...args),
  };
});

import { ConnectHelpDialog } from '@/components/workspace/ConnectHelpDialog';
import { ConnectInfiniGpuDialog } from '@/components/workspace/ConnectInfiniGpuDialog';

describe('components/workspace/ConnectHelpDialog & ConnectInfiniGpuDialog', () => {
  beforeEach(() => vi.clearAllMocks());

  it('ConnectHelpDialog switches between InfiniGPU and SPICE tabs and downloads connection files', async () => {
    downloadFileMock.mockResolvedValueOnce({ filename: 'DevBox.infinibay' });
    const onDownloadVv = vi.fn();
    const onClose = vi.fn();

    render(
      <ConnectHelpDialog
        open
        onClose={onClose}
        machineId="vm-1"
        machineName="DevBox"
        infinigpuMachineName="DevBox"
        onDownloadVv={onDownloadVv}
      />,
    );

    expect(screen.getByText('How to connect to your desktop')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download \.infinibay \(DevBox\)/ }));
    });
    expect(downloadFileMock).toHaveBeenCalledWith('vm-1', { machineName: 'DevBox' });
    expect(toastMock.success).toHaveBeenCalled();

    // Switch to SPICE tab and click Download .vv
    fireEvent.click(screen.getByRole('tab', { name: /SPICE/ }));
    fireEvent.click(screen.getByRole('button', { name: /Download \.vv \(DevBox\)/ }));
    expect(onDownloadVv).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ConnectInfiniGpuDialog shows OS download link, browser fallback link, file download, and retry action', async () => {
    const onRetry = vi.fn().mockResolvedValue(undefined);
    const onDownloadFile = vi.fn().mockResolvedValue({ filename: 'GPU.infinibay' });

    render(
      <ConnectInfiniGpuDialog
        open
        onClose={vi.fn()}
        machineId="vm-gpu-1"
        machineName="Render-01"
        endpoint="10.0.0.5:7000"
        onRetry={onRetry}
        onDownloadFile={onDownloadFile}
      />,
    );

    expect(screen.getByText('Install Infinibay Client')).toBeInTheDocument();
    expect(screen.getByText('Render-01')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open in browser/ })).toHaveAttribute(
      'href',
      '/console/vm-gpu-1?mode=web',
    );
    expect(screen.getByText('10.0.0.5:7000')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download \.infinibay file/ }));
    });
    expect(onDownloadFile).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /I installed it, retry/ }));
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
