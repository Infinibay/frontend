'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';

import { usePageHeader } from '@/hooks/usePageHeader';
import {
  createTemplate,
  selectTemplatesLoading,
} from '@/state/slices/templates';
import { fetchTemplateCategories } from '@/state/slices/templateCategories';
import {
  DEFAULT_BLUEPRINT_FORM,
  formToMutationInput,
  validateBlueprint,
} from '../lib/blueprint-model';
import { BlueprintStudio } from '../components/studio/BlueprintStudio';

export default function NewBlueprintPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const loading = useSelector(selectTemplatesLoading);
  const categories = useSelector((s) => s.templateCategories?.items ?? []);
  const [form, setForm] = useState(() => ({
    ...DEFAULT_BLUEPRINT_FORM,
    categoryId: searchParams?.get('category') ?? '',
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Blueprints', href: '/blueprints' },
        { label: form.name?.trim() || 'New blueprint', isCurrent: true },
      ],
      backButton: { href: '/blueprints', label: 'Back to blueprints' },
      actions: [],
    },
    [form.name]
  );

  useEffect(() => {
    if (categories.length === 0) dispatch(fetchTemplateCategories());
  }, [dispatch, categories.length]);

  const update = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next = { ...prev };
      let changed = false;
      for (const k of Object.keys(patch)) {
        if (k in next) {
          delete next[k];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  const handleCreate = async () => {
    const fieldErrors = validateBlueprint(form);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      update({ _activeTab: 'basics' });
      toast.error(Object.values(fieldErrors)[0]);
      return;
    }
    setErrors({});
    setSubmitError(null);
    try {
      await dispatch(createTemplate(formToMutationInput(form))).unwrap();
      toast.success(`Blueprint "${form.name}" created`);
      router.push('/blueprints');
    } catch (err) {
      const message = err?.message || String(err);
      setSubmitError(message);
      toast.error(`Could not create: ${message}`);
    }
  };

  return (
    <BlueprintStudio
      mode="create"
      form={form}
      onChange={update}
      errors={errors}
      categories={categories}
      submitError={submitError}
      submitting={!!loading?.create}
      onCancel={() => router.push('/blueprints')}
      onSubmit={handleCreate}
    />
  );
}
