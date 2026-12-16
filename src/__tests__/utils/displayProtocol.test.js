import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  DISPLAY_PROTOCOLS,
  getDisplayProtocol,
  isSupportedGraphicUrl,
  parseInfinigpuUrl,
  buildSpiceVvContent,
  downloadSpiceVvFile,
  openDisplayClient,
} from '@/utils/displayProtocol';
import { openSpiceClient } from '@/utils/spiceConnect';

vi.mock('@/utils/spiceConnect', () => ({
  openSpiceClient: vi.fn(),
}));

describe('displayProtocol', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getDisplayProtocol & isSupportedGraphicUrl', () => {
    it('recognizes spice:// URLs (case-insensitive)', () => {
      expect(getDisplayProtocol('spice://10.0.0.1:5900')).toBe(DISPLAY_PROTOCOLS.SPICE);
      expect(getDisplayProtocol('SPICE://secret@host:5901')).toBe(DISPLAY_PROTOCOLS.SPICE);
      expect(isSupportedGraphicUrl('spice://10.0.0.1:5900')).toBe(true);
    });

    it('recognizes infinigpu:// URLs (case-insensitive)', () => {
      expect(getDisplayProtocol('infinigpu://10.0.0.2:7000')).toBe(DISPLAY_PROTOCOLS.INFINIGPU);
      expect(getDisplayProtocol('InfiniGPU://token@gpu.local:7000/stream')).toBe(
        DISPLAY_PROTOCOLS.INFINIGPU
      );
      expect(isSupportedGraphicUrl('infinigpu://10.0.0.2:7000')).toBe(true);
    });

    it('rejects unsupported or empty URLs', () => {
      expect(getDisplayProtocol('vnc://10.0.0.1:5900')).toBeNull();
      expect(getDisplayProtocol('https://example.com')).toBeNull();
      expect(getDisplayProtocol('')).toBeNull();
      expect(getDisplayProtocol(null)).toBeNull();
      expect(getDisplayProtocol(undefined)).toBeNull();
      expect(isSupportedGraphicUrl('vnc://10.0.0.1:5900')).toBe(false);
      expect(isSupportedGraphicUrl(null)).toBe(false);
    });
  });

  describe('parseInfinigpuUrl', () => {
    it('parses host, port, token, and path', () => {
      expect(parseInfinigpuUrl('infinigpu://my%20tok@gpu.example.com:8443/session/1')).toEqual({
        host: 'gpu.example.com',
        port: 8443,
        token: 'my tok',
        path: '/session/1',
        rawUrl: 'infinigpu://my%20tok@gpu.example.com:8443/session/1',
      });
    });

    it('allows omitting port and token', () => {
      expect(parseInfinigpuUrl('infinigpu://gpu.example.com')).toEqual({
        host: 'gpu.example.com',
        port: undefined,
        token: undefined,
        path: undefined,
        rawUrl: 'infinigpu://gpu.example.com',
      });
    });

    it('returns null for invalid ports or schemes', () => {
      expect(parseInfinigpuUrl('infinigpu://gpu.example.com:99999')).toBeNull();
      expect(parseInfinigpuUrl('spice://10.0.0.1:5900')).toBeNull();
    });
  });

  describe('openDisplayClient', () => {
    it('delegates spice:// connections to openSpiceClient', () => {
      const result = openDisplayClient({
        url: 'spice://pass@10.0.0.1:5900',
        vmName: 'dev-box',
      });

      expect(openSpiceClient).toHaveBeenCalledWith('spice://pass@10.0.0.1:5900', {
        vmName: 'dev-box',
      });
      expect(result.protocol).toBe(DISPLAY_PROTOCOLS.SPICE);
      expect(result.launched).toBe(true);
      expect(result.title).toBe('Opening SPICE client');
    });

    it('opens the in-browser /console viewer in a new tab for infinigpu:// without calling openSpiceClient', () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      try {
        const result = openDisplayClient({
          url: 'infinigpu://tok123@gpu.local/infinigpu/session/tok123',
          vmName: 'gpu-box',
          machineId: 'vm-42',
        });

        expect(openSpiceClient).not.toHaveBeenCalled();
        expect(openSpy).toHaveBeenCalledWith(
          '/console/vm-42?ticket=tok123',
          '_blank',
          'noopener,noreferrer'
        );
        expect(result.protocol).toBe(DISPLAY_PROTOCOLS.INFINIGPU);
        expect(result.launched).toBe(true);
        expect(result.viewerUrl).toBe('/console/vm-42?ticket=tok123');
        expect(result.connection).toMatchObject({ host: 'gpu.local', token: 'tok123' });
        expect(result.title).toContain('InfiniGPU');
      } finally {
        openSpy.mockRestore();
      }
    });

    it('falls back to /console/session when machineId is omitted for infinigpu://', () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      try {
        const result = openDisplayClient({
          url: 'infinigpu://gpu.local:7000',
          vmName: 'gpu-box',
        });

        expect(openSpy).toHaveBeenCalledWith(
          '/console/session',
          '_blank',
          'noopener,noreferrer'
        );
        expect(result.protocol).toBe(DISPLAY_PROTOCOLS.INFINIGPU);
        expect(result.launched).toBe(true);
        expect(result.viewerUrl).toBe('/console/session');
      } finally {
        openSpy.mockRestore();
      }
    });

    it('throws on missing or unsupported URLs', () => {
      expect(() => openDisplayClient({ url: '' })).toThrow(/No console connection/);
      expect(() => openDisplayClient({ url: 'rdp://10.0.0.1:3389' })).toThrow(
        /Unsupported display protocol/
      );
    });
  });

  describe('buildSpiceVvContent & downloadSpiceVvFile', () => {
    it('builds a standard [virt-viewer] .vv file with host, port, password, and title', () => {
      const content = buildSpiceVvContent({
        host: '10.0.0.15',
        port: 5902,
        password: 'secret-token',
        title: 'Engineering Desktop',
      });

      expect(content).toBe(
        [
          '[virt-viewer]',
          'type=spice',
          'host=10.0.0.15',
          'port=5902',
          'password=secret-token',
          'title=Engineering Desktop',
          'fullscreen=0',
          'delete-this-file=1',
          '',
        ].join('\n')
      );
    });

    it('omits optional password and title lines when not provided', () => {
      const content = buildSpiceVvContent({ host: 'spice.local', port: 5900 });
      expect(content).toContain('[virt-viewer]\ntype=spice\nhost=spice.local\nport=5900\n');
      expect(content).not.toContain('password=');
      expect(content).not.toContain('title=');
    });

    it('throws when host or port is missing or invalid', () => {
      expect(() => buildSpiceVvContent({ host: '', port: 5900 })).toThrow(/host is required/i);
      expect(() => buildSpiceVvContent({ host: '10.0.0.1', port: 0 })).toThrow(/valid SPICE port/i);
      expect(() => buildSpiceVvContent({ host: '10.0.0.1', port: 70000 })).toThrow(/valid SPICE port/i);
    });

    it('triggers a browser download with sanitized .vv filename', () => {
      const clickSpy = vi.fn();
      const anchor = { href: '', download: '', click: clickSpy };
      const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(anchor);
      const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => anchor);
      const removeSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => anchor);
      const originalCreateObjectURL = URL.createObjectURL;
      const originalRevokeObjectURL = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn(() => 'blob:mock-vv');
      URL.revokeObjectURL = vi.fn();

      try {
        const res = downloadSpiceVvFile({
          host: '10.0.0.15',
          port: 5902,
          password: 'pw',
          title: 'Dev Box #1',
        });

        expect(res.filename).toBe('Dev-Box-1.vv');
        expect(res.content).toContain('[virt-viewer]');
        expect(anchor.download).toBe('Dev-Box-1.vv');
        expect(anchor.href).toBe('blob:mock-vv');
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(appendSpy).toHaveBeenCalledWith(anchor);
        expect(removeSpy).toHaveBeenCalledWith(anchor);
      } finally {
        createElementSpy.mockRestore();
        appendSpy.mockRestore();
        removeSpy.mockRestore();
        URL.createObjectURL = originalCreateObjectURL;
        URL.revokeObjectURL = originalRevokeObjectURL;
      }
    });
  });
});
