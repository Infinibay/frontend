'use client';

import { useEffect, useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import { Copy, Download, Upload, CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Badge } from '@infinibay/harbor';
import { formToBlueprintYaml, yamlToBlueprintForm } from '../../lib/blueprint-yaml';

// Self-host Monaco assets from public/monaco/vs (strict CSP / offline safe).
loader.config({ paths: { vs: '/monaco/vs' } });

/**
 * Bidirectional YAML editor synced with Blueprint Studio form state.
 * Always rendered on an explicit dark surface so Light Mode never degrades contrast.
 */
export function YamlEditorView({ form, onChange, catalogs = {}, height = '560px' }) {
  const [text, setText] = useState(() => formToBlueprintYaml(form, catalogs));
  const [parseError, setParseError] = useState(null);
  const [isDirtyFromText, setIsDirtyFromText] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isDirtyFromText) {
      setText(formToBlueprintYaml(form, catalogs));
      setParseError(null);
    }
  }, [form, catalogs, isDirtyFromText]);

  const handleEditorChange = (nextValue) => {
    const val = nextValue ?? '';
    setText(val);
    setIsDirtyFromText(true);
    const res = yamlToBlueprintForm(val, catalogs);
    if (res.ok) {
      setParseError(null);
      onChange(res.patch);
    } else {
      setParseError(res.error);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Blueprint YAML copied to clipboard');
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  const handleDownload = () => {
    const slug = (form.name || 'blueprint')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([text], { type: 'application/x-yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'blueprint'}.yaml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      handleEditorChange(content);
      toast.success(`Imported ${file.name}`);
    } catch (err) {
      toast.error(`Failed to read file: ${err?.message || err}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleFormatFromForm = () => {
    setIsDirtyFromText(false);
    setText(formToBlueprintYaml(form, catalogs));
    setParseError(null);
  };

  return (
    <div className="rounded-lg border border-border-default bg-[#0a0d13] overflow-hidden shadow-md">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-[#1e2636] bg-[#121621] text-[#e2e8f0]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[#e2e8f0]">blueprint.yaml</span>
          {parseError ? (
            <Badge tone="danger" size="sm">
              <AlertCircle size={11} className="mr-1 inline" />
              Invalid YAML
            </Badge>
          ) : (
            <Badge tone="success" size="sm">
              <CheckCircle2 size={11} className="mr-1 inline" />
              Synced with UI
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".yaml,.yml,text/yaml,application/x-yaml"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw size={13} />}
            onClick={handleFormatFromForm}
          >
            Format
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Upload size={13} />}
            onClick={() => fileInputRef.current?.click()}
          >
            Import
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Copy size={13} />}
            onClick={handleCopy}
          >
            Copy
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Download size={13} />}
            onClick={handleDownload}
          >
            Download
          </Button>
        </div>
      </div>

      {parseError ? (
        <div className="px-4 py-2 text-xs bg-rose-500/15 text-rose-300 border-b border-rose-500/25 font-mono">
          {parseError}
        </div>
      ) : null}

      <div style={{ height }} className="w-full bg-[#0a0d13]">
        <Editor
          height="100%"
          defaultLanguage="yaml"
          theme="vs-dark"
          value={text}
          onChange={handleEditorChange}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            tabSize: 2,
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            padding: { top: 14, bottom: 14 },
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
