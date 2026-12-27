'use client';

export function ConnectionDetailsTable({ provider }) {
  const connectionRows = [
    { id: 'host', label: 'Host', value: provider.host },
    { id: 'port', label: 'Port', value: String(provider.port), mono: true },
    { id: 'tls', label: 'TLS', value: provider.useTls ? 'Enabled' : 'Disabled' },
    ...(provider.useTls
      ? [
          {
            id: 'tlsCa',
            label: 'TLS CA',
            value: provider.tlsCa ? 'Configured' : 'System default',
          },
          {
            id: 'tlsVerify',
            label: 'Certificate validation',
            value: provider.tlsInsecureSkipVerify ? 'Skipped (insecure)' : 'Enabled',
            warn: !!provider.tlsInsecureSkipVerify,
          },
        ]
      : []),
    { id: 'domain', label: 'Domain', value: provider.domain },
    { id: 'baseDn', label: 'Base DN', value: provider.baseDn, mono: true },
    { id: 'bindDn', label: 'Bind DN', value: provider.bindDn, mono: true },
    { id: 'password', label: 'Bind password', value: provider.hasBindPassword ? 'Stored' : 'Not configured' },
    { id: 'userFilter', label: 'User filter', value: provider.userFilter, mono: true },
    { id: 'groupFilter', label: 'Group filter', value: provider.groupFilter, mono: true },
  ];

  return (
    <div className="studio-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border-subtle">
        <h2 className="text-sm font-bold text-fg m-0">Connection Details</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="clean-table">
          <thead>
            <tr>
              <th className="w-48">Setting</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {connectionRows.map((row) => (
              <tr key={row.id}>
                <td className="text-fg-muted font-medium">{row.label}</td>
                <td>
                  <span
                    className={[
                      row.mono ? 'font-mono text-xs break-all text-fg' : 'text-xs text-fg',
                      row.warn ? 'text-warning font-semibold' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {row.value || '—'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
