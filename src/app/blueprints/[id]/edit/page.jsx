'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { RefreshCw } from 'lucide-react';
import { Page, Button, Alert, ResponsiveStack, Spinner } from '@infinibay/harbor';

import { usePageHeader } from '@/hooks/usePageHeader';
import {
  updateTemplate,
  fetchTemplates,
  selectTemplatesLoading,
  selectTemplatesError,
} from '@/state/slices/templates';
import { fetchTemplateCategories } from '@/state/slices/templateCategories';
import {
  templateToForm,
  formToMutationInput,
  validateBlueprint,
} from '../../lib/blueprint-model';
import { BlueprintStudio } from '../../components/studio/BlueprintStudio';

export default function EditBlueprintPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const dispatch = useDispatch();
  const loading = useSelector(selectTemplatesLoading);
  const error = useSelector(selectTemplatesError);
  const templates = useSelector((s) => s.templates?.items ?? []);
  const categories = useSelector((s) => s.templateCategories?.items ?? []);
  const template = templates.find((t) => t.id === id);
  const [form, setForm] = useState(() => (template ? templateToForm(template) : null));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const ready = form !== null;

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Blueprints', href: '/blueprints' },
        { label: form?.name?.trim() || template?.name || 'Edit blueprint', isCurrent: true },
      ],
      backButton: { href: '/blueprints', label: 'Back to blueprints' },
      actions: [],
    },
    [form?.name, template?.name]
  );

  useEffect(() => {
    if (templates.length === 0) dispatch(fetchTemplates());
  }, [dispatch, templates.length]);

  useEffect(() => {
    if (categories.length === 0) dispatch(fetchTemplateCategories());
  }, [dispatch, categories.length]);

  useEffect(() => {
    if (!template || ready) return;
    setForm(templateToForm(template));
  }, [template, ready]);

  const update = (patch) => {
    setForm((prev) => ({ ...(prev ?? {}), ...patch }));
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

  const handleSave = async () => {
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
      await dispatch(
        updateTemplate({
          id,
          input: formToMutationInput(form),
        })
      ).unwrap();
      toast.success('Blueprint updated');
      router.push('/blueprints');
    } catch (err) {
      const message = err?.message || String(err);
      setSubmitError(message);
      toast.error(`Could not save: ${message}`);
    }
  };

  if (!ready) {
    if (template || loading?.fetch) {
      return (
        <Page size="full">
          <ResponsiveStack direction="row" gap={3} align="center" justify="center" className="py-12">
            <Spinner />
            <span className="text-fg-muted text-sm">Loading blueprint…</span>
          </ResponsiveStack>
        </Page>
      );
    }
    if (error?.fetch) {
      return (
        <Page size="full">
          <Alert
            tone="danger"
            title="Couldn't load blueprint"
            actions={
              <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => dispatch(fetchTemplates())}>
                Retry
              </Button>
            }
          >
            {String(error.fetch)}
          </Alert>
        </Page>
      );
    }
    return (
      <Page size="full">
        <Alert
          tone="warning"
          title="Blueprint not found"
          actions={
            <Button size="sm" variant="secondary" onClick={() => router.push('/blueprints')}>
              Back to blueprints
            </Button>
          }
        >
          This blueprint may have been deleted.
        </Alert>
      </Page>
    );
  }

  return (
    <BlueprintStudio
      mode="edit"
      form={form}
      onChange={update}
      errors={errors}
      categories={categories}
      submitError={submitError}
      submitting={!!loading?.update}
      onCancel={() => router.push('/blueprints')}
      onSubmit={handleSave}
    />
  );
}
