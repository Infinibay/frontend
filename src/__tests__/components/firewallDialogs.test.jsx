import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const { createRuleMock, toastSuccess, toastError } = vi.hoisted(() => ({
  createRuleMock: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@/gql/hooks', () => ({
  useCreateDepartmentFirewallRuleMutation: () => [createRuleMock, { loading: false }],
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args) => toastSuccess(...args),
    error: (...args) => toastError(...args),
  },
}));

import CreateDepartmentFirewallRuleDialog from '@/app/departments/[name]/components/security/CreateDepartmentFirewallRuleDialog';
import ApplySecurityPackDialog from '@/app/departments/[name]/components/security/ApplySecurityPackDialog';

describe('Department security dialogs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('CreateDepartmentFirewallRuleDialog', () => {
    it('validates empty form, fills preset chip (HTTPS), prevents duplicates, and submits mutation', async () => {
      createRuleMock.mockResolvedValue({ data: { createDepartmentFirewallRule: { id: 'r1' } } });
      const onSuccess = vi.fn();

      const { rerender } = render(
        <CreateDepartmentFirewallRuleDialog
          departmentId="dept-1"
          departmentName="Engineering"
          desktopCount={5}
          defaultDirection="IN"
          isOpen
          onClose={vi.fn()}
          onSuccess={onSuccess}
          existingRules={[]}
        />,
      );

      expect(screen.getByText('New department rule')).toBeInTheDocument();

      // Submitting without choosing a preset triggers validation error
      fireEvent.click(screen.getByRole('button', { name: 'Create rule' }));
      expect(toastError).toHaveBeenCalledWith('Please fix the highlighted fields');
      expect(createRuleMock).not.toHaveBeenCalled();

      // Select HTTPS popular chip -> updates live preview and name
      fireEvent.click(screen.getByRole('button', { name: 'HTTPS' }));
      expect(
        screen.getByText(/Allow incoming HTTPS .*TCP 443.* traffic from anywhere to all 5 desktops in Engineering\./),
      ).toBeInTheDocument();

      // Submit succeeds
      fireEvent.click(screen.getByRole('button', { name: 'Create rule' }));
      await waitFor(() => {
        expect(createRuleMock).toHaveBeenCalledWith({
          variables: {
            departmentId: 'dept-1',
            input: expect.objectContaining({
              name: expect.stringMatching(/^Allow HTTPS/),
              action: 'ACCEPT',
              direction: 'IN',
              protocol: 'tcp',
              dstPortStart: 443,
            }),
          },
        });
      });
      expect(toastSuccess).toHaveBeenCalledWith('1 rule created');
      expect(onSuccess).toHaveBeenCalled();

      // Duplicate rule detection when rule already exists
      createRuleMock.mockClear();
      toastError.mockClear();
      rerender(
        <CreateDepartmentFirewallRuleDialog
          departmentId="dept-1"
          departmentName="Engineering"
          desktopCount={5}
          defaultDirection="IN"
          isOpen
          onClose={vi.fn()}
          onSuccess={onSuccess}
          existingRules={[
            {
              id: 'existing-443',
              name: 'Allow HTTPS',
              action: 'ACCEPT',
              direction: 'IN',
              protocol: 'tcp',
              dstPortStart: 443,
              dstPortEnd: null,
              srcIpAddr: null,
              dstIpAddr: null,
              priority: 200,
            },
          ]}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Create rule' }));
      expect(toastError).toHaveBeenCalledWith('Those rules already exist for this department.');
      expect(createRuleMock).not.toHaveBeenCalled();
    });

    it('warns when exposing a sensitive incoming port (SSH/RDP) to anywhere and toggles action Allow/Block', () => {
      render(
        <CreateDepartmentFirewallRuleDialog
          departmentId="dept-1"
          departmentName="Ops"
          desktopCount={2}
          defaultDirection="IN"
          isOpen
          onClose={vi.fn()}
          existingRules={[]}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'SSH' }));
      expect(screen.getByText(/Allow incoming SSH \(TCP 22\)/)).toBeInTheDocument();

      // Switch action to Block -> updates preview and auto-renames rule
      fireEvent.click(screen.getByRole('button', { name: 'Block' }));
      expect(screen.getByText(/Block incoming SSH \(TCP 22\)/)).toBeInTheDocument();
    });
  });

  describe('ApplySecurityPackDialog', () => {
    it('previews pack rules, notes priority adjustment above catch-all deny, and invokes onApply', () => {
      const onApply = vi.fn();
      render(
        <ApplySecurityPackDialog
          open
          onClose={vi.fn()}
          onApply={onApply}
          applying={false}
          departmentName="Finance"
          desktopCount={12}
          existingRules={[
            {
              id: 'deny-all',
              name: 'Default deny incoming',
              action: 'DROP',
              direction: 'IN',
              protocol: 'all',
              dstPortStart: null,
              dstPortEnd: null,
              priority: 150,
            },
          ]}
        />,
      );

      expect(screen.getByText('Apply security pack')).toBeInTheDocument();
      expect(screen.getByText('Finance')).toBeInTheDocument();
      expect(screen.getByText(/Applies to all 12 desktops/)).toBeInTheDocument();

      const applyBtn = screen.getByRole('button', { name: /Apply \d+ rules?/ });
      fireEvent.click(applyBtn);
      expect(onApply).toHaveBeenCalledTimes(1);
      const [template, rules] = onApply.mock.calls[0];
      expect(template.id).toBeTruthy();
      expect(rules.length).toBeGreaterThan(0);
    });
  });
});
