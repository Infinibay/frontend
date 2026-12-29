import { describe, it, expect, beforeEach } from 'vitest';
import problemPriorityService from '@/services/ProblemPriorityService';
import problemTransformationService from '@/services/ProblemTransformationService';
import { PriorityLevel, ProblemCategory, ProblemStatus } from '@/types/problems';

describe('services/ProblemPriorityService', () => {
  const makeProblem = (overrides = {}) => ({
    id: 'p1',
    priority: PriorityLevel.IMPORTANT,
    category: 'PERFORMANCE',
    status: ProblemStatus.NEW,
    detectedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    businessImpact: { productivityImpact: 'MEDIUM', securityRisk: 'LOW', systemStabilityRisk: 'LOW' },
    autoResolvable: false,
    requiresRestart: false,
    affectedServices: [],
    ...overrides,
  });

  it('calculates scores with base weight, business impact, recency, category, auto-resolve, restart penalty, and affected services', () => {
    const recentCritical = makeProblem({
      priority: PriorityLevel.CRITICAL,
      category: 'SECURITY',
      detectedAt: new Date().toISOString(),
      businessImpact: { productivityImpact: 'HIGH', securityRisk: 'CRITICAL', systemStabilityRisk: 'MEDIUM' },
      autoResolvable: true,
      requiresRestart: true,
      affectedServices: ['svc1', 'svc2'],
    });
    // 100 + (30+50+15) + 5 + 15 + 3 - 5 + 4 = 217
    expect(problemPriorityService.calculatePriority(recentCritical)).toBe(217);

    // Clamps to >= 0
    const low = makeProblem({
      priority: 'UNKNOWN',
      category: 'OTHER',
      businessImpact: null,
      requiresRestart: true,
    });
    expect(problemPriorityService.calculatePriority(low)).toBe(0);
  });

  it('sorts, groups, filters, summarizes, checks immediate action, and recommends next problem', () => {
    const pCrit = makeProblem({
      id: 'crit',
      priority: PriorityLevel.CRITICAL,
      category: 'SECURITY',
      businessImpact: { securityRisk: 'CRITICAL', productivityImpact: 'HIGH', systemStabilityRisk: 'LOW' },
      status: ProblemStatus.RESOLVED,
    });
    const pImp = makeProblem({ id: 'imp', priority: PriorityLevel.IMPORTANT, status: ProblemStatus.NEW });
    const pInfo = makeProblem({ id: 'info', priority: PriorityLevel.INFORMATIONAL, status: ProblemStatus.SCHEDULED });
    const list = [pInfo, pImp, pCrit];

    const sorted = problemPriorityService.sortProblemsByPriority(list);
    expect(sorted.map((p) => p.id)).toEqual(['crit', 'imp', 'info']);

    const grouped = problemPriorityService.groupProblemsByPriority(list);
    expect(grouped[PriorityLevel.CRITICAL]).toHaveLength(1);
    expect(grouped[PriorityLevel.IMPORTANT]).toHaveLength(1);
    expect(grouped[PriorityLevel.INFORMATIONAL]).toHaveLength(1);

    const summary = problemPriorityService.getPrioritySummary(list);
    expect(summary.total).toBe(3);
    expect(summary.critical).toBe(1);
    expect(summary.important).toBe(1);
    expect(summary.informational).toBe(1);
    expect(summary.highestPriorityProblem.id).toBe('crit');
    expect(summary.avgPriorityScore).toBeGreaterThan(0);

    expect(problemPriorityService.getPrioritySummary([]).avgPriorityScore).toBe(0);
    expect(problemPriorityService.requiresImmediateAction(list)).toBe(true);
    expect(problemPriorityService.requiresImmediateAction([pImp])).toBe(false);

    expect(problemPriorityService.filterByPriority(list, [])).toEqual(list);
    expect(problemPriorityService.filterByPriority(list, [PriorityLevel.IMPORTANT])).toEqual([pImp]);

    // Skips RESOLVED crit and picks NEW imp
    expect(problemPriorityService.getNextRecommendedProblem(list)?.id).toBe('imp');

    expect(problemPriorityService.getPriorityLabel(PriorityLevel.CRITICAL)).toBe('CRITICAL');
    expect(problemPriorityService.getPriorityLabel('X')).toBe('UNKNOWN');
    expect(problemPriorityService.getPriorityDescription(PriorityLevel.IMPORTANT)).toContain('24 hours'.slice(0, 0) || 'resolved soon');
    expect(problemPriorityService.getPriorityDescription('X')).toBe('Priority not defined');
    expect(problemPriorityService.getRecommendedTimeline(PriorityLevel.CRITICAL)).toContain('1 hour');
    expect(problemPriorityService.getRecommendedTimeline('X')).toContain('availability');
  });
});

describe('services/ProblemTransformationService', () => {
  beforeEach(() => {
    problemTransformationService.configure({ language: 'en', technicalLevel: 'basic' });
  });

  it('transforms health checks across categories, generates guided solutions, and supports bilingual output', () => {
    expect(problemTransformationService.transformHealthChecks(null, {})).toEqual([]);

    const healthData = {
      autoChecks: {
        updates: { issues: [{ id: 'u1', type: 'outdated_packages', detectedAt: '2026-01-01T00:00:00Z' }] },
        security: { alerts: [{ type: 'weak_passwords' }, { type: 'open_ports' }] },
        storage: { items: [{ type: 'low_disk_space', severity: 'critical' }] },
        performance: { issues: [{ type: 'high_cpu' }, { type: 'high_memory' }] },
        applications: { issues: [{ type: 'service_down', services: ['nginx'] }] },
        firewall: { issues: [{ type: 'blocked_traffic' }] },
        unknown_cat: { issues: [{ type: 'mystery', description: 'Raw msg' }] },
      },
    };

    const problems = problemTransformationService.transformHealthChecks(healthData, { id: 'vm-1', name: 'Web01' });
    expect(problems).toHaveLength(9);

    const upd = problems.find((p) => p.id === 'vm-1-updates-u1');
    expect(upd.title).toBe('Pending security updates');
    expect(upd.category).toBe(ProblemCategory.UPDATES);
    expect(upd.priority).toBe(PriorityLevel.IMPORTANT);
    expect(upd.autoResolvable).toBe(true);
    expect(upd.solutions).toHaveLength(1);
    expect(upd.solutions[0].totalEstimatedTime).toBe(25);
    expect(upd.solutions[0].warnings).toHaveLength(1);

    const svc = problems.find((p) => p.category === ProblemCategory.APPLICATIONS);
    expect(svc.priority).toBe(PriorityLevel.CRITICAL);
    expect(svc.affectedServices).toEqual(['nginx']);

    const unknown = problems.find((p) => p.category === ProblemCategory.SYSTEM);
    expect(unknown.description).toBe('Raw msg');
    expect(unknown.solutions).toEqual([]);

    // Spanish localization
    problemTransformationService.configure({ language: 'es' });
    const esProblems = problemTransformationService.transformHealthChecks(
      { autoChecks: { updates: { issues: [{ type: 'system_restart' }] } } },
      null,
    );
    expect(esProblems[0].title).toBe('Reinicio del sistema requerido');
    expect(esProblems[0].requiresRestart).toBe(true);
    expect(esProblems[0].vmId).toBe('unknown-vm');
  });
});
