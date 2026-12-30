import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DISPLAY_PROTOCOLS,
  getDisplayProtocol,
  isSupportedGraphicUrl,
  parseInfinigpuUrl,
  redactConnectionUri,
  detectClientOs,
  openInfiniGpuUri,
  downloadInfiniGpuConnectionFile,
  buildSpiceVvContent,
  downloadSpiceVvFile,
  openDisplayClient,
} from '@/utils/displayProtocol';
import { openSpiceClient } from '@/utils/spiceConnect';

vi.mock('@/utils/spiceConnect', () => ({
  openSpiceClient: vi.fn(),
}));

vi.mock('@/lib/backendUrl', () => ({
  getBackendBaseUrl: vi.fn(() => 'https://api.example.com'),
}));

function mockWindowLocation() {
  const original = window.location;
  const loc = { href: 'https://app.example.com/' };
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: loc,
  });
  return {
    loc,
    restore: () => {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: original,
      });
    },
  };
}

describe('displayProtocol', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('getDisplayProtocol & isSupportedGraphicUrl', () => {
    it('recognizes spice:// URLs (case-insensitive)', () => {
      expect(getDisplayProtocol('spice://10.0.0.1:5900')).toBe(DISPLAY_PROTOCOLS.SPICE);
      expect(getDisplayProtocol('SPICE://secret@host:5901')).toBe(DISPLAY_PROTOCOLS.SPICE);
      expect(isSupportedGraphicUrl('spice://10.0.0.1:5900')).toBe(true);
    });

    it('recognizes infinibay:// and legacy infinigpu:// URLs (case-insensitive)', () => {
      expect(
        getDisplayProtocol('infinibay://connect?host=gpu.local&port=9443&vm=vm-1&ticket=abc')
      ).toBe(DISPLAY_PROTOCOLS.INFINIGPU);
      expect(getDisplayProtocol('INFINIBAY://connect?host=gpu.local')).toBe(
        DISPLAY_PROTOCOLS.INFINIGPU
      );
      expect(isSupportedGraphicUrl('infinibay://connect?host=gpu.local')).toBe(true);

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
    it('parses canonical infinibay://connect query URIs', () => {
      const uri =
        'infinibay://connect?host=gpu.example.com&port=9443&vm=vm_01&ticket=hdr.sig&name=Revit-01';
      expect(parseInfinigpuUrl(uri)).toEqual({
        host: 'gpu.example.com',
        port: 9443,
        token: 'hdr.sig',
        path: undefined,
        vmId: 'vm_01',
        name: 'Revit-01',
        rawUrl: uri,
      });
    });

    it('rejects invalid infinibay:// URIs (wrong host/path, missing host, bad port, control chars)', () => {
      expect(parseInfinigpuUrl('infinibay://other?host=gpu.local')).toBeNull();
      expect(parseInfinigpuUrl('infinibay://connect?port=9443')).toBeNull();
      expect(parseInfinigpuUrl('infinibay://connect?host=gpu.local&port=70000')).toBeNull();
      expect(parseInfinigpuUrl('infinibay://connect?host=gpu.local&port=abc')).toBeNull();
      expect(parseInfinigpuUrl('infinibay://connect?host=gpu.local\n--usb=1:2')).toBeNull();
    });

    it('parses legacy infinigpu:// host, port, token, and path', () => {
      expect(parseInfinigpuUrl('infinigpu://my%20tok@gpu.example.com:8443/session/1')).toEqual({
        host: 'gpu.example.com',
        port: 8443,
        token: 'my tok',
        path: '/session/1',
        rawUrl: 'infinigpu://my%20tok@gpu.example.com:8443/session/1',
      });
    });

    it('allows omitting port and token in legacy URIs', () => {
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

  describe('redactConnectionUri', () => {
    it('redacts tickets and tokens in canonical, stream, and legacy URIs', () => {
      expect(
        redactConnectionUri('infinibay://connect?host=gpu.local&ticket=secret123&vm=1')
      ).toBe('infinibay://connect?host=gpu.local&ticket=[REDACTED]&vm=1');
      expect(
        redactConnectionUri('wss://api.example.com/api/machines/vm-1/stream?width=1280&token=jwt.secret.sig')
      ).toBe('wss://api.example.com/api/machines/vm-1/stream?width=1280&token=[REDACTED]');
      expect(
        redactConnectionUri('https://api.example.com/connect?token=tok_abc&ticket=tkt_xyz#frag')
      ).toBe('https://api.example.com/connect?token=[REDACTED]&ticket=[REDACTED]#frag');
      expect(redactConnectionUri('infinigpu://secret123@gpu.local:9443/vm1')).toBe(
        'infinigpu://[REDACTED]@gpu.local:9443/vm1'
      );
    });
  });

  describe('detectClientOs', () => {
    const originalPlatform = Object.getOwnPropertyDescriptor(navigator, 'platform');
    const originalUserAgent = Object.getOwnPropertyDescriptor(navigator, 'userAgent');
    const originalUaData = Object.getOwnPropertyDescriptor(navigator, 'userAgentData');

    const setNavigator = ({ platform = '', userAgent = '', uaDataPlatform = undefined }) => {
      Object.defineProperty(navigator, 'platform', { configurable: true, value: platform });
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: userAgent });
      Object.defineProperty(navigator, 'userAgentData', {
        configurable: true,
        value: uaDataPlatform ? { platform: uaDataPlatform } : undefined,
      });
    };

    afterEach(() => {
      if (originalPlatform) Object.defineProperty(navigator, 'platform', originalPlatform);
      if (originalUserAgent) Object.defineProperty(navigator, 'userAgent', originalUserAgent);
      if (originalUaData) {
        Object.defineProperty(navigator, 'userAgentData', originalUaData);
      } else {
        delete navigator.userAgentData;
      }
    });

    it('detects Windows, macOS, Linux, and unknown', () => {
      setNavigator({ uaDataPlatform: 'Windows' });
      expect(detectClientOs()).toBe('windows');

      setNavigator({ platform: 'MacIntel', userAgent: 'Mozilla/5.0 (Macintosh)' });
      expect(detectClientOs()).toBe('macos');

      setNavigator({ platform: 'Linux x86_64', userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' });
      expect(detectClientOs()).toBe('linux');

      setNavigator({ userAgent: 'Mozilla/5.0 (Linux; Android 14)' });
      expect(detectClientOs()).toBe('unknown');

      setNavigator({});
      expect(detectClientOs()).toBe('unknown');
    });
  });

  describe('openInfiniGpuUri', () => {
    it('triggers onNotInstalled after timeoutMs when no blur or visibilitychange occurs and cleans up', () => {
      vi.useFakeTimers();
      const { loc, restore } = mockWindowLocation();
      const removeWinSpy = vi.spyOn(window, 'removeEventListener');
      const removeDocSpy = vi.spyOn(document, 'removeEventListener');
      const onOpened = vi.fn();
      const onNotInstalled = vi.fn();

      try {
        const uri = 'infinibay://connect?host=gpu.local&port=9443&vm=1&ticket=t';
        openInfiniGpuUri(uri, { onOpened, onNotInstalled, timeoutMs: 2000 });
        expect(loc.href).toBe(uri);

        vi.advanceTimersByTime(1999);
        expect(onNotInstalled).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(onNotInstalled).toHaveBeenCalledTimes(1);
        expect(onOpened).not.toHaveBeenCalled();
        expect(removeWinSpy).toHaveBeenCalledWith('blur', expect.any(Function));
        expect(removeDocSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
      } finally {
        restore();
      }
    });

    it('triggers onOpened on window blur and cancels the timeout', () => {
      vi.useFakeTimers();
      const { restore } = mockWindowLocation();
      const onOpened = vi.fn();
      const onNotInstalled = vi.fn();

      try {
        openInfiniGpuUri('infinibay://connect?host=gpu.local&ticket=t', {
          onOpened,
          onNotInstalled,
          timeoutMs: 2000,
        });
        window.dispatchEvent(new Event('blur'));
        vi.advanceTimersByTime(3000);

        expect(onOpened).toHaveBeenCalledTimes(1);
        expect(onNotInstalled).not.toHaveBeenCalled();
      } finally {
        restore();
      }
    });

    it('triggers onOpened on document visibilitychange when hidden', () => {
      vi.useFakeTimers();
      const { restore } = mockWindowLocation();
      const onOpened = vi.fn();
      const onNotInstalled = vi.fn();
      const hiddenDesc = Object.getOwnPropertyDescriptor(document, 'hidden');

      try {
        Object.defineProperty(document, 'hidden', { configurable: true, value: false });
        openInfiniGpuUri('infinibay://connect?host=gpu.local&ticket=t', {
          onOpened,
          onNotInstalled,
        });
        document.dispatchEvent(new Event('visibilitychange'));
        expect(onOpened).not.toHaveBeenCalled();

        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
        expect(onOpened).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(3000);
        expect(onNotInstalled).not.toHaveBeenCalled();
      } finally {
        if (hiddenDesc) Object.defineProperty(document, 'hidden', hiddenDesc);
        restore();
      }
    });

    it('supports cancelling before timeout or blur', () => {
      vi.useFakeTimers();
      const { restore } = mockWindowLocation();
      const onOpened = vi.fn();
      const onNotInstalled = vi.fn();

      try {
        const cancel = openInfiniGpuUri('infinibay://connect?host=gpu.local&ticket=t', {
          onOpened,
          onNotInstalled,
        });
        cancel();
        window.dispatchEvent(new Event('blur'));
        vi.advanceTimersByTime(3000);
        expect(onOpened).not.toHaveBeenCalled();
        expect(onNotInstalled).not.toHaveBeenCalled();
      } finally {
        restore();
      }
    });
  });

  describe('downloadInfiniGpuConnectionFile', () => {
    it('fetches /api/machines/:id/connection-file with auth header and triggers download', async () => {
      localStorage.setItem('token', 'jwt-token-123');
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({
          'content-disposition': 'attachment; filename="Workstation-01.infinibay"',
        }),
        blob: async () => new Blob(['{"version":1}'], { type: 'application/x-infinibay-connection' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const clickSpy = vi.fn();
      const anchor = { href: '', download: '', click: clickSpy };
      vi.spyOn(document, 'createElement').mockReturnValue(anchor);
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => anchor);
      vi.spyOn(document.body, 'removeChild').mockImplementation(() => anchor);
      const origCreate = URL.createObjectURL;
      const origRevoke = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn(() => 'blob:mock-infinibay');
      URL.revokeObjectURL = vi.fn();

      try {
        const res = await downloadInfiniGpuConnectionFile('vm-42', { machineName: 'Fallback' });
        expect(fetchMock).toHaveBeenCalledWith(
          'https://api.example.com/api/machines/vm-42/connection-file',
          expect.objectContaining({
            method: 'GET',
            credentials: 'include',
            headers: expect.objectContaining({
              Authorization: 'Bearer jwt-token-123',
            }),
          })
        );
        expect(res.filename).toBe('Workstation-01.infinibay');
        expect(anchor.download).toBe('Workstation-01.infinibay');
        expect(clickSpy).toHaveBeenCalledTimes(1);
      } finally {
        localStorage.removeItem('token');
        vi.unstubAllGlobals();
        URL.createObjectURL = origCreate;
        URL.revokeObjectURL = origRevoke;
      }
    });

    it('throws backend error message on non-OK responses', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ error: 'Forbidden' }),
      });
      vi.stubGlobal('fetch', fetchMock);
      try {
        await expect(downloadInfiniGpuConnectionFile('vm-42')).rejects.toThrow('Forbidden');
      } finally {
        vi.unstubAllGlobals();
      }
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

    it('launches canonical infinibay:// URI with heuristic callbacks without calling openSpiceClient', () => {
      vi.useFakeTimers();
      const { loc, restore } = mockWindowLocation();
      const onNotInstalled = vi.fn();
      const uri = 'infinibay://connect?host=gpu.local&port=9443&vm=vm-42&ticket=tok123&name=GPU';

      try {
        const result = openDisplayClient({
          url: uri,
          vmName: 'gpu-box',
          machineId: 'vm-42',
          onNotInstalled,
        });

        expect(openSpiceClient).not.toHaveBeenCalled();
        expect(loc.href).toBe(uri);
        expect(result.protocol).toBe(DISPLAY_PROTOCOLS.INFINIGPU);
        expect(result.launched).toBe(true);
        expect(result.endpoint).toBe('gpu.local:9443');
        expect(result.viewerUrl).toBe('/console/vm-42');
        expect(result.viewerUrl).not.toContain('tok123');
        expect(result.viewerUrl).not.toContain('ticket=');
        expect(result.connection).toMatchObject({ host: 'gpu.local', token: 'tok123', vmId: 'vm-42' });
        vi.advanceTimersByTime(2000);
        expect(onNotInstalled).toHaveBeenCalledTimes(1);
      } finally {
        restore();
      }
    });

    it('supports legacy infinigpu:// URIs', () => {
      const { loc, restore } = mockWindowLocation();
      try {
        const result = openDisplayClient({
          url: 'infinigpu://gpu.local:7000',
          vmName: 'gpu-box',
        });

        expect(loc.href).toBe('infinigpu://gpu.local:7000');
        expect(result.protocol).toBe(DISPLAY_PROTOCOLS.INFINIGPU);
        expect(result.launched).toBe(true);
        expect(result.viewerUrl).toBe('/console/session');
      } finally {
        restore();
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
