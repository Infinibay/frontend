import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  getBackendBaseUrl,
  getGraphqlUrl,
  getGraphqlWsUrl,
  getSocketIoUrl,
} from '@/lib/backendUrl';

const originalLocation = window.location;
const originalEnv = { ...process.env };

function setWindowLocation({ protocol = 'https:', hostname = '10.0.10.50', port = '' }) {
  const host = port ? `${hostname}:${port}` : hostname;
  const origin = `${protocol}//${host}`;
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { protocol, hostname, port, host, origin },
  });
}

describe('backendUrl (Caddy relative URL & HA VIP resolution)', () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_BACKEND_HOST;
    delete process.env.NEXT_PUBLIC_GRAPHQL_API_URL;
    delete process.env.BACKEND_INTERNAL_URL;
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
    process.env = { ...originalEnv };
  });

  it('uses relative /graphql and same-origin Socket.IO behind Caddy HTTPS VIP', () => {
    setWindowLocation({ protocol: 'https:', hostname: '10.0.10.50', port: '' });

    expect(getBackendBaseUrl()).toBe('https://10.0.10.50');
    expect(getGraphqlUrl()).toBe('/graphql');
    expect(getGraphqlWsUrl()).toBe('wss://10.0.10.50/graphql');
    expect(getSocketIoUrl()).toBeUndefined();
  });

  it('ignores legacy baked localhost:4000 env vars when behind Caddy FQDN', () => {
    process.env.NEXT_PUBLIC_BACKEND_HOST = 'http://localhost:4000';
    process.env.NEXT_PUBLIC_GRAPHQL_API_URL = 'http://localhost:4000/graphql';
    setWindowLocation({ protocol: 'https:', hostname: 'vdi.acme.com', port: '' });

    expect(getBackendBaseUrl()).toBe('https://vdi.acme.com');
    expect(getGraphqlUrl()).toBe('/graphql');
    expect(getGraphqlWsUrl()).toBe('wss://vdi.acme.com/graphql');
    expect(getSocketIoUrl()).toBeUndefined();
  });

  it('preserves explicit relative /graphql behind Caddy HTTP :8080', () => {
    process.env.NEXT_PUBLIC_BACKEND_HOST = '';
    process.env.NEXT_PUBLIC_GRAPHQL_API_URL = '/graphql';
    setWindowLocation({ protocol: 'http:', hostname: '192.168.18.5', port: '8080' });

    expect(getBackendBaseUrl()).toBe('http://192.168.18.5:8080');
    expect(getGraphqlUrl()).toBe('/graphql');
    expect(getGraphqlWsUrl()).toBe('ws://192.168.18.5:8080/graphql');
    expect(getSocketIoUrl()).toBeUndefined();
  });

  it('pairs direct Next.js dev server (:3000) with backend :4000', () => {
    process.env.NEXT_PUBLIC_GRAPHQL_API_URL = '/graphql';
    setWindowLocation({ protocol: 'http:', hostname: 'localhost', port: '3000' });

    expect(getBackendBaseUrl()).toBe('http://localhost:4000');
    expect(getGraphqlUrl()).toBe('http://localhost:4000/graphql');
    expect(getGraphqlWsUrl()).toBe('ws://localhost:4000/graphql');
    expect(getSocketIoUrl()).toBe('http://localhost:4000');
  });

  it('honors explicit non-loopback split-domain overrides', () => {
    process.env.NEXT_PUBLIC_BACKEND_HOST = 'https://api.acme.com/';
    process.env.NEXT_PUBLIC_GRAPHQL_API_URL = 'https://api.acme.com/graphql';
    setWindowLocation({ protocol: 'https:', hostname: 'app.acme.com', port: '' });

    expect(getBackendBaseUrl()).toBe('https://api.acme.com');
    expect(getGraphqlUrl()).toBe('https://api.acme.com/graphql');
    expect(getGraphqlWsUrl()).toBe('wss://api.acme.com/graphql');
    expect(getSocketIoUrl()).toBe('https://api.acme.com');
  });
});
