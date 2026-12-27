'use client';

import { Suspense, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'next/navigation';
import { LoadingOverlay, Page } from '@infinibay/harbor';
import { fetchDepartmentByName } from '@/state/slices/departments';
import { usePageHeader } from '@/hooks/usePageHeader';
import { PageHeader } from '@/components/common/PageHeader';
import { toast } from '@/hooks/use-toast';
import { createDebugger } from '@/utils/debug';
import CreateMachineWizard from './CreateMachineWizard';

const debug = createDebugger('frontend:components:create-computer-content');

function CreateComputerInner({ departmentSlug = null }) {
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const initialBlueprintId =
    searchParams?.get('blueprint') || searchParams?.get('templateId') || null;

  const [departmentId, setDepartmentId] = useState(null);
  const [loading, setLoading] = useState(Boolean(departmentSlug));

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Desktops', href: '/desktops' },
        { label: 'New Desktop', isCurrent: true },
      ],
      actions: [],
    },
    [],
  );

  useEffect(() => {
    if (!departmentSlug) return;
    let active = true;
    const getDepartment = async () => {
      try {
        const result = await dispatch(fetchDepartmentByName(departmentSlug)).unwrap();
        if (active) setDepartmentId(result?.id ?? null);
      } catch (error) {
        debug.warn('lookup', 'Failed to fetch department by slug:', {
          departmentSlug,
          error: typeof error === 'string' ? error : error?.message,
        });
        toast({
          variant: 'warning',
          title: 'Department not found',
          description: `Couldn't load the department "${departmentSlug}". Please pick one below.`,
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    getDepartment();
    return () => {
      active = false;
    };
  }, [dispatch, departmentSlug]);

  if (loading) {
    return (
      <Page>
        <LoadingOverlay label="Loading department…" size={32} />
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="New Desktop"
        description="Configure operating system, guest login credentials, exact compute resources, and pre-installed apps."
      />
      <CreateMachineWizard
        departmentId={departmentId}
        initialBlueprintId={initialBlueprintId}
      />
    </Page>
  );
}

export default function CreateComputerContent({ departmentSlug = null }) {
  return (
    <Suspense
      fallback={
        <Page>
          <LoadingOverlay label="Loading wizard…" size={32} />
        </Page>
      }
    >
      <CreateComputerInner departmentSlug={departmentSlug} />
    </Suspense>
  );
}
