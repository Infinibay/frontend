import { describe, it, expect } from 'vitest';
import {
  OPERATOR_RESOURCES,
  isOperator,
  isSuperAdmin,
  isEndUser,
  isOperatorView,
  isEndUserView,
  landingRouteForRole,
  formatRoleLabel,
} from '@/lib/roles';
import {
  ROUTE_RESOURCE_BY_ID,
  DEFAULT_ROUTE_BY_RESOURCE,
  resourceForNavId,
  resourceForPath,
  isPathAllowed,
  isHrefAllowed,
  firstAllowedRoute,
} from '@/lib/permissions';

describe('lib/roles', () => {
  it('identifies legacy role enums accurately', () => {
    expect(isOperator({ role: 'ADMIN' })).toBe(true);
    expect(isOperator({ role: 'SUPER_ADMIN' })).toBe(true);
    expect(isOperator({ role: 'USER' })).toBe(false);
    expect(isOperator(null)).toBe(false);
    expect(isOperator(undefined)).toBe(false);

    expect(isSuperAdmin({ role: 'SUPER_ADMIN' })).toBe(true);
    expect(isSuperAdmin({ role: 'ADMIN' })).toBe(false);
    expect(isSuperAdmin(null)).toBe(false);

    expect(isEndUser({ role: 'USER' })).toBe(true);
    expect(isEndUser({ role: 'ADMIN' })).toBe(false);
    expect(isEndUser(undefined)).toBe(false);
  });

  it('derives operator vs end-user views from allowedResources and falls back to role enum', () => {
    // Custom role backed by USER enum, but granted an operator resource -> operator view
    expect(isOperatorView({ role: 'USER' }, ['workspace', 'blueprints'])).toBe(true);
    expect(isEndUserView({ role: 'USER' }, ['workspace', 'blueprints'])).toBe(false);

    // Plain USER with non-exclusive read grants -> still end-user view
    const plainUserGrants = ['workspace', 'departments', 'applications', 'scripts', 'users', 'infrastructure', 'settings'];
    expect(isOperatorView({ role: 'USER' }, plainUserGrants)).toBe(false);
    expect(isEndUserView({ role: 'USER' }, plainUserGrants)).toBe(true);

    // Every OPERATOR_RESOURCES item triggers operator view
    for (const res of OPERATOR_RESOURCES) {
      expect(isOperatorView({ role: 'USER' }, [res])).toBe(true);
      expect(isEndUserView({ role: 'USER' }, [res])).toBe(false);
    }

    // Fallback when allowedResources is missing or empty
    expect(isOperatorView({ role: 'ADMIN' }, null)).toBe(true);
    expect(isOperatorView({ role: 'ADMIN' }, [])).toBe(true);
    expect(isEndUserView({ role: 'USER' }, null)).toBe(true);
    expect(isEndUserView({ role: 'USER' }, [])).toBe(true);
    expect(isEndUserView({ role: 'ADMIN' }, [])).toBe(false);
  });

  it('computes landingRouteForRole', () => {
    expect(landingRouteForRole({ role: 'SUPER_ADMIN' })).toBe('/overview');
    expect(landingRouteForRole({ role: 'ADMIN' })).toBe('/overview');
    expect(landingRouteForRole({ role: 'USER' })).toBe('/workspace');
    expect(landingRouteForRole(null)).toBe('/auth/sign-in');
    expect(landingRouteForRole({ role: 'UNKNOWN' })).toBe('/auth/sign-in');
  });

  it('formats known and custom role labels', () => {
    expect(formatRoleLabel('SUPER_ADMIN')).toBe('Super Admin');
    expect(formatRoleLabel('super_admin')).toBe('Super Admin');
    expect(formatRoleLabel('ADMIN')).toBe('Admin');
    expect(formatRoleLabel('USER')).toBe('User');
    expect(formatRoleLabel('HELP_DESK_OPERATOR')).toBe('Help Desk Operator');
    expect(formatRoleLabel('')).toBe('');
    expect(formatRoleLabel(null)).toBe('');
  });
});

describe('lib/permissions', () => {
  it('maps nav ids and paths to canonical resources', () => {
    expect(resourceForNavId('pools')).toBe('desktops');
    expect(resourceForNavId('images')).toBe('blueprints');
    expect(resourceForNavId('storage')).toBe('infrastructure');
    expect(resourceForNavId('events')).toBe('policies');
    expect(resourceForNavId('notification')).toBe('overview');
    expect(resourceForNavId('departments')).toBe('departments');
    expect(ROUTE_RESOURCE_BY_ID.templates).toBe('blueprints');

    expect(resourceForPath('')).toBeNull();
    expect(resourceForPath('/')).toBeNull();
    expect(resourceForPath('/auth/sign-in')).toBeNull();
    expect(resourceForPath('/profile')).toBeNull();
    expect(resourceForPath('/profile/tokens')).toBeNull();
    expect(resourceForPath('/pools/123')).toBe('desktops');
    expect(resourceForPath('/departments/eng/desktops/vm-1')).toBe('departments');
    expect(resourceForPath('/settings')).toBe('settings');
  });

  it('allows public/unscoped routes and gates operator routes by allowedResources', () => {
    expect(isPathAllowed('/', ['workspace'])).toBe(true);
    expect(isPathAllowed('/auth/sign-in', ['workspace'])).toBe(true);
    expect(isPathAllowed('/profile', ['workspace'])).toBe(true);
    // When allowedResources not yet loaded (null/undefined), allow optimistically
    expect(isPathAllowed('/settings', null)).toBe(true);

    const operatorGrants = ['overview', 'desktops', 'departments', 'blueprints'];
    expect(isPathAllowed('/overview', operatorGrants)).toBe(true);
    expect(isPathAllowed('/pools/p1', operatorGrants)).toBe(true);
    expect(isPathAllowed('/images', operatorGrants)).toBe(true);
    expect(isPathAllowed('/settings', operatorGrants)).toBe(false);
    expect(isPathAllowed('/policies', operatorGrants)).toBe(false);
    expect(isHrefAllowed('/blueprints/new', operatorGrants)).toBe(true);
    expect(isHrefAllowed('/identity', operatorGrants)).toBe(false);
  });

  it('confines end-user view to workspace, profile, and own desktop detail routes', () => {
    const endUserGrants = ['workspace', 'departments', 'users', 'settings', 'infrastructure'];
    expect(isPathAllowed('/workspace', endUserGrants)).toBe(true);
    expect(isPathAllowed('/workspace/foo?tab=1#top', endUserGrants)).toBe(true);
    expect(isPathAllowed('/profile', endUserGrants)).toBe(true);
    expect(isPathAllowed('/departments/eng/desktops/vm-42', endUserGrants)).toBe(true);
    expect(isPathAllowed('/departments/eng/desktops/vm-42?tab=console', endUserGrants)).toBe(true);

    // Operator routes must be denied even though departments/users/settings are in read grants
    expect(isPathAllowed('/departments', endUserGrants)).toBe(false);
    expect(isPathAllowed('/departments/eng', endUserGrants)).toBe(false);
    expect(isPathAllowed('/users', endUserGrants)).toBe(false);
    expect(isPathAllowed('/settings', endUserGrants)).toBe(false);
    expect(isPathAllowed('/infrastructure', endUserGrants)).toBe(false);
  });

  it('computes firstAllowedRoute without redirect-looping end users', () => {
    expect(firstAllowedRoute(null)).toBe('/workspace');
    expect(firstAllowedRoute([])).toBe('/workspace');
    expect(firstAllowedRoute([], '/custom')).toBe('/custom');

    // End-user view always honours fallback even if departments comes first
    expect(firstAllowedRoute(['departments', 'users', 'workspace'])).toBe('/workspace');

    // Operator view resolves first mapped resource
    expect(firstAllowedRoute(['unknown-res', 'blueprints', 'overview'])).toBe(DEFAULT_ROUTE_BY_RESOURCE.blueprints);
    expect(firstAllowedRoute(['overview', 'desktops'])).toBe('/overview');

    // Operator view with only unknown resource names falls back
    expect(firstAllowedRoute(['policies', 'nonexistent'])).toBe('/policies');
  });
});
