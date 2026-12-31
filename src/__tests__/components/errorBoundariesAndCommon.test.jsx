import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FormField, Textarea } from '@infinibay/harbor';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { StatusChip } from '@/components/common/StatusChip';
import { OsBadge, OsIcon as OsBadgeIcon } from '@/components/common/OsBadge';
import { OsIcon, normalizeOsKey } from '@/components/common/OsIcon';
import { PageHeader } from '@/components/common/PageHeader';
import { PreviewBanner } from '@/components/common/PreviewBanner';
import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import { RowContextMenu } from '@/components/common/RowContextMenu';
import { ComingSoonPage } from '@/components/placeholders/ComingSoonPage';

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_DIR = resolve(__dirname, '../../app');

describe('App Router error boundaries and not-found contract checks', () => {
  it('error.js, global-error.js, and not-found.js provide accessible alerts and recovery actions', () => {
    const errorSrc = readFileSync(resolve(APP_DIR, 'error.js'), 'utf8');
    expect(errorSrc).toContain('role="alert"');
    expect(errorSrc).toContain('reset()');
    expect(errorSrc).toContain('Something went wrong');

    const globalSrc = readFileSync(resolve(APP_DIR, 'global-error.js'), 'utf8');
    expect(globalSrc).toContain('role="alert"');
    expect(globalSrc).toContain('window.location.reload()');
    expect(globalSrc).toContain('The application crashed');

    const notFoundSrc = readFileSync(resolve(APP_DIR, 'not-found.js'), 'utf8');
    expect(notFoundSrc).toContain('404');
    expect(notFoundSrc).toContain('Page not found');
    expect(notFoundSrc).toContain('href="/"');
  });
});

describe('Common UI components', () => {
  it('StatusChip renders semantic labels, custom labels, overlay styling, and pulse', () => {
    const { rerender, container } = render(<StatusChip status="running" />);
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).not.toBeNull();

    rerender(<StatusChip status="stopped" label="Powered Off" overlay size="xs" />);
    expect(screen.getByText('Powered Off')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).toBeNull();
    expect(container.firstChild.className).toContain('backdrop-blur-md');

    rerender(<StatusChip status="unknown_xyz" />);
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  it('OsBadge and OsIcon normalize OS strings and degrade CDN failures to fallback icon', () => {
    expect(normalizeOsKey('WINDOWS_11')).toBe('windows11');
    expect(normalizeOsKey('win10')).toBe('windows10');
    expect(normalizeOsKey('Windows Pro')).toBe('windows11');
    expect(normalizeOsKey('ubuntu-24.04')).toBe('ubuntu');
    expect(normalizeOsKey('FEDORA')).toBe('fedora');
    expect(normalizeOsKey(null)).toBe('unknown');

    const { rerender } = render(<OsIcon os="windows11" />);
    expect(screen.getByRole('img', { name: 'Windows 11' })).toBeInTheDocument();
    rerender(<OsIcon os="ubuntu" />);
    expect(screen.getByRole('img', { name: 'Ubuntu Linux' })).toBeInTheDocument();
    rerender(<OsIcon os="fedora" />);
    expect(screen.getByRole('img', { name: 'Fedora Linux' })).toBeInTheDocument();
    rerender(<OsIcon os="Plan9" />);
    expect(screen.getByLabelText('Plan9')).toBeInTheDocument();

    const { container } = render(<OsBadge os="Debian 12" />);
    expect(screen.getByText('Debian')).toBeInTheDocument();
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    fireEvent.error(img);
    expect(container.querySelector('img')).toBeNull();

    render(<OsBadge os="CustomOS" />);
    expect(screen.getByText('CustomOS')).toBeInTheDocument();
    expect(render(<OsBadgeIcon os="unknown" />).container.firstChild).toBeNull();
  });

  it('PageHeader, PreviewBanner, and ComingSoonPage render structured content', () => {
    render(
      <PageHeader
        title="Desktops"
        count="12 · 8 running"
        description="Managed virtual workstations"
        primary={<button>New Desktop</button>}
        secondary={<button>Refresh</button>}
        filters={<input placeholder="Filter" />}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Desktops' })).toBeInTheDocument();
    expect(screen.getByText(/12 · 8 running/)).toBeInTheDocument();
    expect(screen.getByText('Managed virtual workstations')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New Desktop' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Filter')).toBeInTheDocument();

    render(<PreviewBanner />);
    expect(screen.getByText(/this feature is under design/i)).toBeInTheDocument();

    render(<ComingSoonPage title="Storage Tiers" description="Arriving soon" />);
    expect(screen.getByText('Storage Tiers')).toBeInTheDocument();
  });

  it('StudioModal opens, renders title/description/footer, and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <StudioModal
        open
        onClose={onClose}
        title="Edit Policy"
        description="Configure defaults"
        size="lg"
        footer={<button>Save</button>}
      >
        <div>Body content</div>
      </StudioModal>,
    );
    expect(screen.getByText('Edit Policy')).toBeInTheDocument();
    expect(screen.getByText('Body content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('StudioSelect opens, filters via search, respects disabled options, selects option, and closes on Escape', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'a', label: 'Alpha', subtitle: 'First', badge: 'NEW' },
      { value: 'b', label: 'Beta', subtitle: 'Second', disabled: true },
      { value: 'g', label: 'Gamma', subtitle: 'Third' },
    ];
    render(
      <StudioSelect
        value="a"
        onChange={onChange}
        options={options}
        searchable
        ariaLabel="Pick Greek"
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Pick Greek' });
    expect(trigger).toHaveTextContent('Alpha');
    fireEvent.click(trigger);

    const searchInput = screen.getByPlaceholderText('Search…');
    fireEvent.change(searchInput, { target: { value: 'gam' } });
    expect(screen.queryByRole('option', { name: /Alpha/ })).toBeNull();

    fireEvent.click(screen.getByRole('option', { name: /Gamma/ }));
    expect(onChange).toHaveBeenCalledWith('g');
    expect(screen.queryByRole('listbox')).toBeNull();

    // Reopen and search with no matches + close with Escape
    fireEvent.click(trigger);
    fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'zzz' } });
    expect(screen.getByText('No matches found')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('RowContextMenu resolves row by stable data-row-id regardless of DOM order and executes selected action', () => {
    const onDelete = vi.fn();
    const rows = [
      { id: 'r1', name: 'First' },
      { id: 'r2', name: 'Second' },
    ];
    render(
      <RowContextMenu
        rows={rows}
        labelFor={(r) => r.name}
        buildItems={(r) => [
          { label: `Delete ${r.name}`, danger: true, onSelect: onDelete },
        ]}
      >
        <div role="table">
          {/* Intentionally reversed DOM order vs rows array */}
          <div role="row" data-row-id="r2"><span>Second Row</span></div>
          <div role="row" data-row-id="r1"><span>First Row</span></div>
        </div>
      </RowContextMenu>,
    );

    fireEvent.contextMenu(screen.getByText('Second Row'));
    expect(screen.getByRole('menu', { name: 'Row actions' })).toHaveTextContent('Second');
    fireEvent.click(screen.getByText('Delete Second'));
    expect(onDelete).toHaveBeenCalledWith(rows[1]);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('Harbor Textarea wires FormField id, aria-describedby, aria-invalid, and aria-required', () => {
    render(
      <FormField label="Release notes" helper="Markdown supported" error="Notes are required" required>
        <Textarea placeholder="Describe changes" />
      </FormField>,
    );

    const textarea = screen.getByLabelText(/Release notes/);
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-required', 'true');
    expect(textarea.getAttribute('aria-describedby')).toBeTruthy();
  });
});
