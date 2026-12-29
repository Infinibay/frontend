import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { ioMock, createdSockets } = vi.hoisted(() => ({
  ioMock: vi.fn(),
  createdSockets: [],
}));

function makeFakeSocket() {
  const listeners = new Map();
  const managerListeners = new Map();
  const sock = {
    id: 'sock-1',
    connected: false,
    on: vi.fn((ev, cb) => {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev).add(cb);
    }),
    off: vi.fn((ev, cb) => {
      listeners.get(ev)?.delete(cb);
    }),
    emit: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(() => { sock.connected = false; }),
    removeAllListeners: vi.fn(() => { listeners.clear(); }),
    io: {
      on: vi.fn((ev, cb) => {
        if (!managerListeners.has(ev)) managerListeners.set(ev, new Set());
        managerListeners.get(ev).add(cb);
      }),
    },
    _trigger(ev, ...args) {
      if (ev === 'connect') sock.connected = true;
      if (ev === 'disconnect') sock.connected = false;
      listeners.get(ev)?.forEach((cb) => cb(...args));
    },
    _triggerManager(ev, ...args) {
      managerListeners.get(ev)?.forEach((cb) => cb(...args));
    },
  };
  return sock;
}

vi.mock('socket.io-client', () => ({
  io: (...args) => {
    const sock = makeFakeSocket();
    createdSockets.push({ sock, args });
    ioMock(...args);
    return sock;
  },
}));

vi.mock('@/lib/backendUrl', () => ({
  getSocketIoUrl: () => 'http://localhost:4000',
}));

import { SocketService, ConnectionState, createSocketService, getSocketService } from '@/services/socketService';

describe('services/SocketService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createdSockets.length = 0;
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('connects, flushes queued subscriptions, routes resource events, and handles namespace reassignment cleanly', async () => {
    window.localStorage.setItem('token', 'tok-1');
    const svc = new SocketService();

    // Queue subscription BEFORE connect()
    const queuedCb = vi.fn();
    const unsubQueued = svc.subscribeToResource('vms', 'create', queuedCb);

    const connectPromise = svc.connect('tok-1', 'user_old');
    const { sock, args } = createdSockets[0];
    expect(args[0]).toBe('http://localhost:4000');

    // Verify dynamic auth callback reads fresh localStorage token
    const authCb = vi.fn();
    args[1].auth(authCb);
    expect(authCb).toHaveBeenCalledWith({ token: 'tok-1', namespace: 'user_old' });

    sock._trigger('connect');
    await connectPromise;

    expect(svc.isConnected()).toBe(true);
    expect(svc.getConnectionInfo()).toMatchObject({
      state: ConnectionState.CONNECTED,
      isConnected: true,
      namespace: 'user_old',
      socketId: 'sock-1',
    });

    // Queued subscription should have been flushed to user_old:vms:create
    sock._trigger('user_old:vms:create', { id: 'vm-1' });
    expect(queuedCb).toHaveBeenCalledWith({ id: 'vm-1' });

    // Server sends welcome with a NEW namespace -> must re-subscribe handlers
    sock._trigger('connected', { message: 'hi', namespace: 'user_new' });
    expect(svc.getNamespace()).toBe('user_new');
    expect(window.localStorage.getItem('socketNamespace')).toBe('user_new');

    queuedCb.mockClear();
    sock._trigger('user_new:vms:create', { id: 'vm-2' });
    expect(queuedCb).toHaveBeenCalledWith({ id: 'vm-2' });

    // Unsubscribing after namespace change removes the NEW namespace handler
    unsubQueued();
    expect(sock.off).toHaveBeenCalledWith('user_new:vms:create', expect.any(Function));

    // subscribeToAllResourceEvents and emit
    const allCb = vi.fn();
    const unsubAll = svc.subscribeToAllResourceEvents('scripts', allCb, ['run', 'done']);
    sock._trigger('user_new:scripts:run', { ok: true });
    expect(allCb).toHaveBeenCalledWith('run', { ok: true });
    unsubAll();

    expect(svc.emit('ping', { a: 1 })).toBe(true);
    expect(sock.emit).toHaveBeenCalledWith('ping', { a: 1 });

    svc.disconnect();
    expect(svc.isConnected()).toBeFalsy();
    expect(svc.emit('ping', {})).toBe(false);
  });

  it('handles server disconnect exponential backoff and aborts when token is removed', async () => {
    vi.useFakeTimers();
    window.localStorage.setItem('token', 'tok-1');
    const svc = new SocketService();

    const p = svc.connect('tok-1', 'user_1');
    const { sock } = createdSockets[0];
    sock._trigger('connect');
    await p;

    // Manager reconnect events update truthful attempt counter
    sock._triggerManager('reconnect_attempt', 3);
    expect(svc.getConnectionInfo().reconnectAttempts).toBe(3);
    sock._triggerManager('reconnect', 3);
    expect(svc.getConnectionInfo().reconnectAttempts).toBe(0);

    // Server-initiated disconnect schedules backoff reconnect
    sock._trigger('disconnect', 'io server disconnect');
    expect(svc.getConnectionInfo().state).toBe(ConnectionState.DISCONNECTED);
    vi.advanceTimersByTime(1000);
    expect(sock.connect).toHaveBeenCalledTimes(1);

    // If token disappears, server disconnect aborts and disconnects cleanly
    window.localStorage.removeItem('token');
    sock._trigger('disconnect', 'io server disconnect');
    expect(svc.socket).toBeNull();
  });

  it('rejects connect() on connect_error and exposes singleton helpers', async () => {
    const svc = new SocketService();
    const p = svc.connect('tok', 'ns');
    const { sock } = createdSockets[0];
    sock._trigger('connect_error', new Error('Auth denied'));
    await expect(p).rejects.toThrow('Auth denied');
    expect(svc.getConnectionInfo().hasError).toBe(true);

    expect(createSocketService()).toBe(getSocketService());
  });
});
