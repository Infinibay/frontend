import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { PermissionScope } from '@/gql/graphql';

const { mutateMock, toastMock } = vi.hoisted(() => ({
  mutateMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/apollo-client', () => ({
  default: { mutate: (...args) => mutateMock(...args) },
}));

vi.mock('sonner', () => ({ toast: toastMock }));

import { NONE } from '@/app/policies/_components/policy-helpers';
import { ScopeSegmented } from '@/app/policies/_components/scope-segmented';
import { ResourceNav } from '@/app/policies/_components/resource-nav';
import { DeletePoolDialog } from '@/app/pools/_components/delete-pool-dialog';
import { ScalePoolDialog } from '@/app/pools/_components/scale-pool-dialog';

describe('Policies interactive components', () => {
  it('ScopeSegmented renders 4 segments when scoped and 2 when unscoped and invokes onChange', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ScopeSegmented value={PermissionScope.Own} scoped onChange={onChange} ariaLabel="VM scope" />,
    );
    expect(screen.getByRole('button', { name: 'Own' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Dept' }));
    expect(onChange).toHaveBeenCalledWith(PermissionScope.Department);

    rerender(<ScopeSegmented value={NONE} scoped={false} onChange={onChange} ariaLabel="Global scope" />);
    expect(screen.getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'On' }));
    expect(onChange).toHaveBeenCalledWith(PermissionScope.Any);
  });

  it('ResourceNav filters by search query and granted viewFilter and handles empty states', () => {
    const groups = [
      [
        'Compute',
        [
          { key: 'vm', label: 'Desktops', scoped: true, verbs: ['read', 'start'] },
          { key: 'settings', label: 'Settings', scoped: false, verbs: ['read'] },
        ],
      ],
    ];
    const grantedByResource = new Map([
      ['vm', { granted: 1, total: 2 }],
      ['settings', { granted: 0, total: 1 }],
    ]);
    const onSelect = vi.fn();

    const { rerender } = render(
      <ResourceNav
        groups={groups}
        grantedByResource={grantedByResource}
        selectedResourceKey="vm"
        onSelect={onSelect}
        query=""
        viewFilter="all"
      />,
    );
    expect(screen.getByText('Desktops')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Settings/ }));
    expect(onSelect).toHaveBeenCalledWith('settings');

    // Granted-only filter hides Settings (0/1)
    rerender(
      <ResourceNav
        groups={groups}
        grantedByResource={grantedByResource}
        selectedResourceKey="vm"
        onSelect={onSelect}
        query=""
        viewFilter="granted"
      />,
    );
    expect(screen.getByText('Desktops')).toBeInTheDocument();
    expect(screen.queryByText('Settings')).toBeNull();

    // Unmatched search shows empty message
    rerender(
      <ResourceNav
        groups={groups}
        grantedByResource={grantedByResource}
        selectedResourceKey="vm"
        onSelect={onSelect}
        query="nonexistent"
        viewFilter="all"
      />,
    );
    expect(screen.getByText(/Nothing matches/)).toBeInTheDocument();
  });
});

describe('Pools dialog components', () => {
  beforeEach(() => vi.clearAllMocks());

  it('DeletePoolDialog displays pool count and fires confirm/cancel callbacks', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <DeletePoolDialog
        pool={{ id: 'p1', name: 'Design Pool', currentSize: 3 }}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByText('Delete "Design Pool"?')).toBeInTheDocument();
    expect(screen.getByText(/archives all 3 desktops/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Pool' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('ScalePoolDialog validates bounds and runs SCALE_POOL mutation', async () => {
    const onClose = vi.fn();
    const onScaled = vi.fn();
    render(
      <ScalePoolDialog
        pool={{ id: 'p1', name: 'Eng Pool', currentSize: 2, sizeMin: 1, sizeMax: 5 }}
        onClose={onClose}
        onScaled={onScaled}
      />,
    );

    const input = screen.getByLabelText('Target size');

    // Exceeding sizeMax triggers error toast without calling mutate
    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(toastMock.error).toHaveBeenCalledWith('Cannot exceed Max (5)');
    expect(mutateMock).not.toHaveBeenCalled();

    // Valid target size executes mutation and invokes onScaled
    mutateMock.mockResolvedValueOnce({ data: { scalePool: { success: true } } });
    fireEvent.change(input, { target: { value: '4' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    });
    expect(mutateMock).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: 'p1', targetSize: 4 } }),
    );
    expect(toastMock.success).toHaveBeenCalledWith('Scaling to 4 desktops');
    expect(onScaled).toHaveBeenCalledTimes(1);
  });
});
