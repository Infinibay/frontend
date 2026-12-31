import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client';

const { queryMock, mutateMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  mutateMock: vi.fn(),
}));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => queryMock(...args),
    mutate: (...args) => mutateMock(...args),
  },
}));

import vmsReducer, {
  fetchVms,
  createVm,
  deleteVm,
  playVm,
  pauseVm,
  stopVm,
  moveMachine,
  selectMachine,
  deselectMachine,
  clearErrors,
  realTimeVmCreated,
  realTimeVmUpdated,
  realTimeVmDeleted,
  realTimeVmStatusChanged,
  realTimeDepartmentNameUpdated,
  selectVmsState,
} from '@/state/slices/vms';
import departmentsReducer, {
  fetchDepartments,
  fetchDepartment,
  fetchDepartmentByName,
  createDepartment,
  deleteDepartment,
  updateDepartmentName,
  updateDepartmentFirewallPolicy,
  realTimeDepartmentCreated,
  realTimeDepartmentUpdated,
  realTimeDepartmentDeleted,
  selectDepartments,
} from '@/state/slices/departments';
import applicationsReducer, {
  fetchApplications,
  fetchApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
  selectApplication,
  deselectApplication,
} from '@/state/slices/applications';
import usersReducer, {
  fetchUsers,
  createUser,
  updateUser,
  deleteUser,
  selectUsers,
} from '@/state/slices/users';

describe('state/slices/vms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches, creates, power-controls, moves, deletes VMs and handles SuccessType false + partial realtime merge', async () => {
    const store = configureStore({ reducer: { vms: vmsReducer } });

    queryMock.mockResolvedValueOnce({ data: { machines: [{ id: 'v1', name: 'Win11', status: 'off', department: { id: 'd1', name: 'Eng' } }] } });
    await store.dispatch(fetchVms());
    expect(selectVmsState(store.getState()).items).toHaveLength(1);

    // createVm idempotent upsert
    mutateMock.mockResolvedValueOnce({ data: { createMachine: { id: 'v2', name: 'Ubuntu', status: 'off' } } });
    await store.dispatch(createVm({ name: 'Ubuntu' }));
    expect(store.getState().vms.items).toHaveLength(2);

    // playVm rejects when SuccessType returns success:false (must NOT flip status to running)
    mutateMock.mockResolvedValueOnce({ data: { powerOn: { success: false, message: 'Host out of RAM' } } });
    await store.dispatch(playVm({ id: 'v1' }));
    expect(store.getState().vms.items[0].status).toBe('off');
    expect(store.getState().vms.error.play).toBe('Host out of RAM');

    // playVm / pauseVm / stopVm success paths
    mutateMock.mockResolvedValueOnce({ data: { powerOn: { success: true } } });
    await store.dispatch(playVm({ id: 'v1' }));
    expect(store.getState().vms.items[0].status).toBe('running');

    mutateMock.mockResolvedValueOnce({ data: { suspend: { success: true } } });
    await store.dispatch(pauseVm({ id: 'v1' }));
    expect(store.getState().vms.items[0].status).toBe('suspended');

    mutateMock.mockResolvedValueOnce({ data: { powerOff: { success: true } } });
    await store.dispatch(stopVm({ id: 'v1' }));
    expect(store.getState().vms.items[0].status).toBe('off');

    // Realtime partial update merges instead of wiping fields (including nested configuration)
    store.dispatch(
      realTimeVmUpdated({
        id: 'v1',
        configuration: { gpuMode: 'shared', gpuVramMinMb: 2048, gpuVramMaxMb: 8192 },
      }),
    );
    store.dispatch(selectMachine({ id: 'v1', name: 'Win11', status: 'off' }));
    store.dispatch(
      realTimeVmUpdated({
        id: 'v1',
        healthCheckStarted: true,
        configuration: { setupComplete: true },
      }),
    );
    expect(store.getState().vms.items[0]).toMatchObject({
      id: 'v1',
      name: 'Win11',
      healthCheckStarted: true,
      configuration: {
        gpuMode: 'shared',
        gpuVramMinMb: 2048,
        gpuVramMaxMb: 8192,
        setupComplete: true,
      },
    });
    expect(store.getState().vms.selectedMachine.healthCheckStarted).toBe(true);

    // Realtime status & department rename & idempotent create merge & delete
    store.dispatch(realTimeVmStatusChanged({ id: 'v1', action: 'power_on', status: 'running' }));
    expect(store.getState().vms.items[0].status).toBe('running');
    store.dispatch(realTimeDepartmentNameUpdated({ departmentId: 'd1', newName: 'Core' }));
    expect(store.getState().vms.items[0].department.name).toBe('Core');
    store.dispatch(realTimeVmCreated({ id: 'v1', name: 'Win11', status: 'running' }));
    expect(store.getState().vms.items).toHaveLength(2);
    expect(store.getState().vms.items[0].status).toBe('running');
    store.dispatch(realTimeVmDeleted({ id: 'v1' }));
    expect(store.getState().vms.selectedMachine).toBeNull();

    // moveMachine dispatches fetchVms
    mutateMock.mockResolvedValueOnce({ data: { moveMachine: true } });
    queryMock.mockResolvedValueOnce({ data: { machines: [{ id: 'v2', name: 'Ubuntu', status: 'off' }] } });
    await store.dispatch(moveMachine({ id: 'v2', departmentId: 'd2' }));

    // deleteVm removes item
    mutateMock.mockResolvedValueOnce({ data: { destroyMachine: true } });
    await store.dispatch(deleteVm({ id: 'v2' }));
    expect(store.getState().vms.items).toHaveLength(0);

    // Categorizes Apollo v4 errors cleanly
    mutateMock.mockRejectedValueOnce(new CombinedGraphQLErrors({ errors: [{ message: 'Quota exceeded' }] }));
    await store.dispatch(createVm({ name: 'Fail' }));
    expect(store.getState().vms.error.create).toBe('GraphQL error: Quota exceeded');

    mutateMock.mockRejectedValueOnce(new ServerError('HTTP 503', { response: new Response(null, { status: 503 }), bodyText: '' }));
    await store.dispatch(deleteVm({ id: 'v2' }));
    expect(store.getState().vms.error.delete).toContain('Network error');

    store.dispatch(deselectMachine());
    store.dispatch(clearErrors());
    expect(store.getState().vms.error.create).toBeNull();
  });
});

describe('state/slices/departments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('handles full CRUD thunks, error handling, and realtime department actions', async () => {
    const store = configureStore({ reducer: { departments: departmentsReducer } });

    queryMock.mockResolvedValueOnce({ data: { departments: [{ id: 'd1', name: 'Eng' }] } });
    await store.dispatch(fetchDepartments());
    expect(selectDepartments(store.getState())).toHaveLength(1);

    queryMock.mockResolvedValueOnce({ data: { department: { id: 'd2', name: 'Design' } } });
    await store.dispatch(fetchDepartment('d2'));
    expect(selectDepartments(store.getState())).toHaveLength(2);

    queryMock.mockResolvedValueOnce({ data: { findDepartmentByName: { id: 'd1', name: 'Eng', firewall: {} } } });
    await store.dispatch(fetchDepartmentByName('Eng'));
    expect(selectDepartments(store.getState())).toHaveLength(2);

    mutateMock.mockResolvedValueOnce({ data: { createDepartment: { id: 'd3', name: 'Sales' } } });
    await store.dispatch(createDepartment({ name: 'Sales' }));
    expect(selectDepartments(store.getState())).toHaveLength(3);

    mutateMock.mockResolvedValueOnce({ data: { updateDepartmentName: { id: 'd3', name: 'Revenue' } } });
    await store.dispatch(updateDepartmentName({ id: 'd3', name: 'Revenue' }));
    expect(selectDepartments(store.getState()).find((d) => d.id === 'd3').name).toBe('Revenue');

    mutateMock.mockResolvedValueOnce({ data: { updateDepartmentFirewallPolicy: { id: 'd3', name: 'Revenue', defaultPolicy: 'DROP' } } });
    await store.dispatch(updateDepartmentFirewallPolicy({ departmentId: 'd3', input: {} }));
    expect(selectDepartments(store.getState()).find((d) => d.id === 'd3').defaultPolicy).toBe('DROP');

    mutateMock.mockResolvedValueOnce({ data: { destroyDepartment: { id: 'd3' } } });
    await store.dispatch(deleteDepartment({ id: 'd3' }));
    expect(selectDepartments(store.getState())).toHaveLength(2);

    store.dispatch(realTimeDepartmentCreated({ id: 'd4', name: 'HR' }));
    store.dispatch(realTimeDepartmentUpdated({ id: 'd4', name: 'People' }));
    expect(selectDepartments(store.getState()).find((d) => d.id === 'd4').name).toBe('People');
    store.dispatch(realTimeDepartmentDeleted({ id: 'd4' }));
    expect(selectDepartments(store.getState())).toHaveLength(2);

    // Reject path preserves real message from rejectWithValue
    queryMock.mockResolvedValueOnce({ error: new Error('Not found') });
    await store.dispatch(fetchDepartmentByName('Missing'));
    expect(store.getState().departments.error.fetchByName).toBe('Not found');
  });
});

describe('state/slices/applications and users', () => {
  beforeEach(() => vi.clearAllMocks());

  it('applications slice handles fetch, fetchById, create, update, delete (including false refusal), and selection', async () => {
    const store = configureStore({
      reducer: { applications: applicationsReducer },
      middleware: (gdm) => gdm({ serializableCheck: false }),
    });

    queryMock.mockResolvedValueOnce({ data: { applications: [{ id: 'a1', name: 'VSCode' }] } });
    await store.dispatch(fetchApplications());
    expect(store.getState().applications.items).toHaveLength(1);

    queryMock.mockResolvedValueOnce({ data: { application: { id: 'a2', name: 'Blender' } } });
    await store.dispatch(fetchApplicationById('a2'));
    expect(store.getState().applications.items).toHaveLength(2);

    mutateMock.mockResolvedValueOnce({ data: { createApplication: { id: 'a3', name: 'Slack' } } });
    await store.dispatch(createApplication({ name: 'Slack' }));
    expect(store.getState().applications.items).toHaveLength(3);

    mutateMock.mockResolvedValueOnce({ data: { updateApplication: { id: 'a3', name: 'Slack Pro' } } });
    await store.dispatch(updateApplication({ id: 'a3', input: { name: 'Slack Pro' } }));
    expect(store.getState().applications.items.find((a) => a.id === 'a3').name).toBe('Slack Pro');

    // Backend refusal (false) rejects instead of deleting
    mutateMock.mockResolvedValueOnce({ data: { deleteApplication: false } });
    await store.dispatch(deleteApplication({ id: 'a3' }));
    expect(store.getState().applications.error.delete).toBe('Failed to delete application');
    expect(store.getState().applications.items).toHaveLength(3);

    mutateMock.mockResolvedValueOnce({ data: { deleteApplication: true } });
    await store.dispatch(deleteApplication({ id: 'a3' }));
    expect(store.getState().applications.items).toHaveLength(2);

    store.dispatch(selectApplication({ id: 'a1', name: 'VSCode' }));
    expect(store.getState().applications.selectedApplication.id).toBe('a1');
    store.dispatch(deselectApplication());
    expect(store.getState().applications.selectedApplication).toBeNull();
  });

  it('users slice handles fetch, create, update, delete (including backend failure), and realtime actions', async () => {
    const store = configureStore({ reducer: { users: usersReducer } });

    queryMock.mockResolvedValueOnce({ data: { users: [{ id: 'u1', email: 'a@b.com' }] } });
    await store.dispatch(fetchUsers());
    expect(selectUsers(store.getState())).toHaveLength(1);

    mutateMock.mockResolvedValueOnce({ data: { createUser: { id: 'u2', email: 'b@b.com' } } });
    await store.dispatch(createUser({ email: 'b@b.com', password: 'secret' }));
    expect(selectUsers(store.getState())).toHaveLength(2);

    mutateMock.mockResolvedValueOnce({ data: { updateUser: { id: 'u2', email: 'b2@b.com' } } });
    await store.dispatch(updateUser({ id: 'u2', input: { email: 'b2@b.com' } }));
    expect(selectUsers(store.getState()).find((u) => u.id === 'u2').email).toBe('b2@b.com');

    mutateMock.mockResolvedValueOnce({ data: { destroyUser: false } });
    await store.dispatch(deleteUser('u2'));
    expect(store.getState().users.error.delete).toBe('Failed to delete user');

    mutateMock.mockResolvedValueOnce({ data: { destroyUser: true } });
    await store.dispatch(deleteUser('u2'));
    expect(selectUsers(store.getState())).toHaveLength(1);
  });
});
