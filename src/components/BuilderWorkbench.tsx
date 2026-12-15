import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  FolderTree,
  Info,
  Layers,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  compileBloggerXml,
  parseXmlIntoProject,
  validateBloggerXml,
  type BloggerSection,
  type BloggerWidget,
  type DiagnosticSeverity,
  type PackageOptions,
  type SkinVariable,
  type TemplateProject,
} from '../lib/bloggerEngine';
import { TEMPLATE_PRESETS } from '../lib/presets';

type WorkspaceTab = 'builder' | 'validator' | 'structure' | 'package';
type BuilderNode =
  | { kind: 'head' }
  | { kind: 'skin' }
  | { kind: 'section'; sectionIndex: number }
  | { kind: 'widget'; sectionIndex: number; widgetIndex: number };

const WIDGET_TYPES = [
  'Header',
  'Blog',
  'PageList',
  'HTML',
  'Text',
  'Image',
  'Label',
  'BlogArchive',
  'FeaturedPost',
  'PopularPosts',
  'Profile',
  'Attribution',
  'LinkList',
  'BlogSearch',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export function BuilderWorkbench() {
  const [project, setProject] = useState<TemplateProject>(() =>
    structuredClone(TEMPLATE_PRESETS[0])
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('builder');
  const [selectedNode, setSelectedNode] = useState<BuilderNode>({
    kind: 'section',
    sectionIndex: 0,
  });
  const [packageOptions, setPackageOptions] = useState<PackageOptions>({
    minifyCss: false,
    stripHtmlComments: false,
    includeXmlDeclaration: true,
  });

  // Optional raw XML override so users can paste/edit raw XML directly in Validator
  const [rawOverride, setRawOverride] = useState<string | null>(null);
  const [diagFilter, setDiagFilter] = useState<'all' | DiagnosticSeverity>('all');
  const [copied, setCopied] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const compiled = useMemo(
    () => compileBloggerXml(project, packageOptions),
    [project, packageOptions]
  );

  const activeXml = rawOverride ?? compiled.xml;
  const validation = useMemo(() => validateBloggerXml(activeXml), [activeXml]);

  const errorCount = validation.diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = validation.diagnostics.filter((d) => d.severity === 'warning').length;
  const infoCount = validation.diagnostics.filter((d) => d.severity === 'info').length;

  const filteredDiagnostics = useMemo(() => {
    if (diagFilter === 'all') return validation.diagnostics;
    return validation.diagnostics.filter((d) => d.severity === diagFilter);
  }, [validation.diagnostics, diagFilter]);

  function notify(msg: string) {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  }

  function handleSelectPreset(presetId: string) {
    const found = TEMPLATE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setProject(structuredClone(found));
    setRawOverride(null);
    setSelectedNode({ kind: 'section', sectionIndex: 0 });
    notify(`Loaded preset "${found.name}".`);
  }

  function handleReset() {
    const preset =
      TEMPLATE_PRESETS.find((p) => p.id === project.id) ?? TEMPLATE_PRESETS[0];
    setProject(structuredClone(preset));
    setRawOverride(null);
    setSelectedNode({ kind: 'head' });
    notify('Reset template to baseline.');
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const parsed = parseXmlIntoProject(
        content,
        file.name.replace(/\.xml$/i, '')
      );
      if (parsed) {
        setProject(parsed);
        setRawOverride(null);
        setSelectedNode(
          parsed.sections.length > 0
            ? { kind: 'section', sectionIndex: 0 }
            : { kind: 'head' }
        );
        setActiveTab('validator');
        notify(`Imported "${file.name}" into modular workspace.`);
      } else {
        setRawOverride(content);
        setActiveTab('validator');
        notify(`Loaded "${file.name}" into Raw XML validator (fix XML syntax to parse into sections).`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleParseRawIntoBuilder() {
    if (rawOverride === null) return;
    const parsed = parseXmlIntoProject(rawOverride, project.name);
    if (!parsed) {
      notify('Cannot parse XML into modular builder until XML syntax errors are resolved.');
      return;
    }
    setProject(parsed);
    setRawOverride(null);
    setSelectedNode(
      parsed.sections.length > 0
        ? { kind: 'section', sectionIndex: 0 }
        : { kind: 'head' }
    );
    setActiveTab('builder');
    notify('Parsed raw XML into modular sections.');
  }

  async function handleCopyXml() {
    try {
      await navigator.clipboard.writeText(activeXml);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Clipboard copy failed in this browser context.');
    }
  }

  function handleDownloadXml() {
    const blob = new Blob([activeXml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'blogger-theme';
    a.href = url;
    a.download = `${slug}.xml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${slug}.xml`);
  }

  function handleDownloadBundleJson() {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'blogger-theme';
    a.href = url;
    a.download = `${slug}.template.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${slug}.template.json`);
  }

  // Modular mutation helpers
  function updateProject(updater: (prev: TemplateProject) => TemplateProject) {
    setRawOverride(null);
    setProject(updater);
  }

  function addVariable() {
    updateProject((prev) => ({
      ...prev,
      variables: [
        ...prev.variables,
        {
          name: `custom.var.${prev.variables.length + 1}`,
          description: 'Custom Token',
          type: 'color',
          defaultValue: '#334155',
          value: '#334155',
        },
      ],
    }));
  }

  function updateVariable(idx: number, patch: Partial<SkinVariable>) {
    updateProject((prev) => ({
      ...prev,
      variables: prev.variables.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  }

  function removeVariable(idx: number) {
    updateProject((prev) => ({
      ...prev,
      variables: prev.variables.filter((_, i) => i !== idx),
    }));
  }

  function addSection() {
    const nextIdx = project.sections.length;
    const newSection: BloggerSection = {
      id: `section-${nextIdx + 1}`,
      className: 'custom-section',
      showaddelement: 'yes',
      widgets: [],
    };
    updateProject((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection],
    }));
    setSelectedNode({ kind: 'section', sectionIndex: nextIdx });
  }

  function updateSection(sectionIndex: number, patch: Partial<BloggerSection>) {
    updateProject((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === sectionIndex ? { ...s, ...patch } : s)),
    }));
  }

  function removeSection(sectionIndex: number) {
    updateProject((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== sectionIndex),
    }));
    setSelectedNode({ kind: 'head' });
  }

  function addWidget(sectionIndex: number) {
    const existingCount = project.sections.reduce((n, s) => n + s.widgets.length, 0);
    const newWidget: BloggerWidget = {
      id: `HTML${existingCount + 1}`,
      type: 'HTML',
      title: 'Custom Block',
      locked: false,
      includables: [
        {
          id: 'main',
          content: `<div class='widget-content'>\n  <data:content/>\n</div>`,
        },
      ],
    };
    const nextWidgetIndex = project.sections[sectionIndex].widgets.length;
    updateProject((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) =>
        i === sectionIndex ? { ...s, widgets: [...s.widgets, newWidget] } : s
      ),
    }));
    setSelectedNode({ kind: 'widget', sectionIndex, widgetIndex: nextWidgetIndex });
  }

  function updateWidget(
    sectionIndex: number,
    widgetIndex: number,
    patch: Partial<BloggerWidget>
  ) {
    updateProject((prev) => ({
      ...prev,
      sections: prev.sections.map((s, si) =>
        si === sectionIndex
          ? {
              ...s,
              widgets: s.widgets.map((w, wi) =>
                wi === widgetIndex ? { ...w, ...patch } : w
              ),
            }
          : s
      ),
    }));
  }

  function removeWidget(sectionIndex: number, widgetIndex: number) {
    updateProject((prev) => ({
      ...prev,
      sections: prev.sections.map((s, si) =>
        si === sectionIndex
          ? { ...s, widgets: s.widgets.filter((_, wi) => wi !== widgetIndex) }
          : s
      ),
    }));
    setSelectedNode({ kind: 'section', sectionIndex });
  }

  function addIncludable(sectionIndex: number, widgetIndex: number) {
    const widget = project.sections[sectionIndex]?.widgets[widgetIndex];
    if (!widget) return;
    const nextId = `part${widget.includables.length + 1}`;
    updateWidget(sectionIndex, widgetIndex, {
      includables: [
        ...widget.includables,
        { id: nextId, content: `<div class='partial'>\n  <!-- Includable ${nextId} -->\n</div>` },
      ],
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('builder');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Bangron Blogger Builder
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium" aria-label="Workspace sections">
          {(
            [
              { id: 'builder', label: 'Builder' },
              { id: 'validator', label: 'Validator' },
              { id: 'structure', label: 'Structure' },
              { id: 'package', label: 'Package' },
            ] as const
          ).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleDownloadXml}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export XML
          </button>
        </div>
      </header>

      {/* Secondary Workspace Toolbar */}
      <div className="bg-white border-b border-slate-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <label className="flex items-center gap-2">
            <span className="font-medium text-slate-700 whitespace-nowrap">Preset</span>
            <select
              value={TEMPLATE_PRESETS.some((p) => p.id === project.id) ? project.id : ''}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {!TEMPLATE_PRESETS.some((p) => p.id === project.id) && (
                <option value="" disabled>
                  Custom / Imported
                </option>
              )}
              {TEMPLATE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xml,text/xml,application/xml"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-md bg-white hover:bg-slate-50 text-slate-700 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import XML
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-md bg-white hover:bg-slate-50 text-slate-700 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
          {statusNotice && (
            <span className="text-blue-700 font-medium">{statusNotice}</span>
          )}
          <span className={errorCount > 0 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-semibold'}>
            {errorCount > 0 ? `${errorCount} XML Errors` : 'Valid Blogger XML'}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{validation.structure.stats.sectionCount} Sections</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{validation.structure.stats.widgetCount} Widgets</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono">{formatBytes(validation.structure.stats.totalBytes)}</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        {activeTab === 'builder' && (
          <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
            {/* Sidebar Tree */}
            <aside className="bg-white border border-slate-200 rounded-lg p-4 space-y-5">
              {rawOverride !== null && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900 space-y-2">
                  <p className="font-medium">Raw XML override is active in Validator.</p>
                  <button
                    type="button"
                    onClick={handleParseRawIntoBuilder}
                    className="text-xs font-semibold text-amber-900 underline cursor-pointer"
                  >
                    Sync raw XML into builder
                  </button>
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-2">
                  Template Foundation
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedNode({ kind: 'head' })}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      selectedNode.kind === 'head'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Metadata &amp; Head
                    </span>
                    <span className="font-mono text-[11px] opacity-75">v{project.layoutsVersion}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedNode({ kind: 'skin' })}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      selectedNode.kind === 'skin'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Skin &amp; Variables
                    </span>
                    <span className="font-mono text-[11px] tabular-nums opacity-75">
                      {project.variables.length}
                    </span>
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Layout Sections
                  </span>
                  <button
                    type="button"
                    onClick={addSection}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>

                {project.sections.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No sections defined. Add a section to begin.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {project.sections.map((section, sIdx) => {
                      const secSelected =
                        selectedNode.kind === 'section' && selectedNode.sectionIndex === sIdx;
                      return (
                        <div key={`${section.id}-${sIdx}`} className="space-y-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedNode({ kind: 'section', sectionIndex: sIdx })
                            }
                            className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              secSelected
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate font-mono">#{section.id}</span>
                            </span>
                            <span className="text-[11px] tabular-nums opacity-75">
                              {section.widgets.length}
                            </span>
                          </button>

                          <div className="pl-4 space-y-0.5">
                            {section.widgets.map((widget, wIdx) => {
                              const wSelected =
                                selectedNode.kind === 'widget' &&
                                selectedNode.sectionIndex === sIdx &&
                                selectedNode.widgetIndex === wIdx;
                              return (
                                <button
                                  key={`${widget.id}-${wIdx}`}
                                  type="button"
                                  onClick={() =>
                                    setSelectedNode({
                                      kind: 'widget',
                                      sectionIndex: sIdx,
                                      widgetIndex: wIdx,
                                    })
                                  }
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                                    wSelected
                                      ? 'bg-blue-50 text-blue-800 font-semibold'
                                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                                >
                                  <span className="truncate font-mono">{widget.id}</span>
                                  <span className="text-[11px] text-slate-400 ml-2 shrink-0">
                                    {widget.type}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>

            {/* Active Node Editor */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              {selectedNode.kind === 'head' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold text-slate-900">
                      Template Metadata &amp; Document Head
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Configure template identity, Blogger layout engine version, and shared head markup.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Template Name</span>
                      <input
                        type="text"
                        value={project.name}
                        onChange={(e) =>
                          updateProject((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Author</span>
                      <input
                        type="text"
                        value={project.author}
                        onChange={(e) =>
                          updateProject((prev) => ({ ...prev, author: e.target.value }))
                        }
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">
                        Blogger Layouts Version
                      </span>
                      <select
                        value={project.layoutsVersion}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            layoutsVersion: e.target.value === '2' ? '2' : '3',
                          }))
                        }
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="3">Layouts v3 (Modern Responsive)</option>
                        <option value="2">Layouts v2 (Legacy Classic)</option>
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700">Description</span>
                      <input
                        type="text"
                        value={project.description}
                        onChange={(e) =>
                          updateProject((prev) => ({ ...prev, description: e.target.value }))
                        }
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Extra &lt;head&gt; XML Markup (Fonts, OpenGraph, Favicons)
                    </span>
                    <textarea
                      rows={6}
                      value={project.headMarkup}
                      onChange={(e) =>
                        updateProject((prev) => ({ ...prev, headMarkup: e.target.value }))
                      }
                      spellCheck={false}
                      className="code-editor w-full border border-slate-300 rounded-md p-3 text-xs leading-relaxed text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      placeholder="<link href='...' rel='stylesheet'/>"
                    />
                  </label>
                </div>
              )}

              {selectedNode.kind === 'skin' && (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h1 className="font-display text-xl font-bold text-slate-900">
                        Skin CSS &amp; Theme Designer Variables
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        Declare <code className="font-mono text-xs">&lt;Variable/&gt;</code> tokens and reference them in CSS with <code className="font-mono text-xs">$(variable.name)</code>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addVariable}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add Variable
                    </button>
                  </div>

                  {project.variables.length === 0 ? (
                    <div className="border border-dashed border-slate-300 rounded-md p-6 text-center text-sm text-slate-500">
                      No skin variables declared yet. Add a variable to expose customizable tokens in Blogger Theme Designer.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-md">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">Variable Name</th>
                            <th className="px-3 py-2.5 font-semibold">Label</th>
                            <th className="px-3 py-2.5 font-semibold">Type</th>
                            <th className="px-3 py-2.5 font-semibold">Default</th>
                            <th className="px-3 py-2.5 font-semibold">Value</th>
                            <th className="px-3 py-2.5 font-semibold text-right">Remove</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {project.variables.map((v, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="px-3 py-2">
                                <input
                                  type="text"
                                  value={v.name}
                                  onChange={(e) =>
                                    updateVariable(idx, { name: e.target.value })
                                  }
                                  className="w-full font-mono text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="text"
                                  value={v.description}
                                  onChange={(e) =>
                                    updateVariable(idx, { description: e.target.value })
                                  }
                                  className="w-full text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <select
                                  value={v.type}
                                  onChange={(e) =>
                                    updateVariable(idx, {
                                      type: e.target.value as SkinVariable['type'],
                                    })
                                  }
                                  className="text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                                >
                                  <option value="color">color</option>
                                  <option value="length">length</option>
                                  <option value="font">font</option>
                                  <option value="string">string</option>
                                  <option value="url">url</option>
                                </select>
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="text"
                                  value={v.defaultValue}
                                  onChange={(e) =>
                                    updateVariable(idx, { defaultValue: e.target.value })
                                  }
                                  className="w-28 font-mono text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex items-center gap-1.5">
                                  {v.type === 'color' && /^#[0-9a-fA-F]{6}$/.test(v.value) && (
                                    <input
                                      type="color"
                                      aria-label={`Color picker for ${v.name}`}
                                      value={v.value}
                                      onChange={(e) =>
                                        updateVariable(idx, { value: e.target.value })
                                      }
                                      className="w-6 h-6 border border-slate-300 rounded cursor-pointer p-0"
                                    />
                                  )}
                                  <input
                                    type="text"
                                    value={v.value}
                                    onChange={(e) =>
                                      updateVariable(idx, { value: e.target.value })
                                    }
                                    className="w-28 font-mono text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                                  />
                                </div>
                              </td>
                              <td className="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  aria-label={`Remove variable ${v.name}`}
                                  onClick={() => removeVariable(idx)}
                                  className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      &lt;b:skin&gt; Stylesheet Body
                    </span>
                    <textarea
                      rows={14}
                      value={project.skinCss}
                      onChange={(e) =>
                        updateProject((prev) => ({ ...prev, skinCss: e.target.value }))
                      }
                      spellCheck={false}
                      className="code-editor w-full border border-slate-300 rounded-md p-3 text-xs leading-relaxed text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </label>
                </div>
              )}

              {selectedNode.kind === 'section' &&
                project.sections[selectedNode.sectionIndex] && (() => {
                  const sIdx = selectedNode.sectionIndex;
                  const section = project.sections[sIdx];
                  return (
                    <div className="space-y-6">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h1 className="font-display text-xl font-bold text-slate-900">
                            Section: <span className="font-mono">#{section.id}</span>
                          </h1>
                          <p className="text-sm text-slate-600 mt-1">
                            Defines a <code className="font-mono text-xs">&lt;b:section&gt;</code> region in the Blogger Layout canvas.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => addWidget(sIdx)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Add Widget
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSection(sIdx)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Section ID</span>
                          <input
                            type="text"
                            value={section.id}
                            onChange={(e) =>
                              updateSection(sIdx, { id: e.target.value })
                            }
                            className="w-full font-mono text-sm border border-slate-300 rounded-md px-3 py-2"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">CSS Class</span>
                          <input
                            type="text"
                            value={section.className}
                            onChange={(e) =>
                              updateSection(sIdx, { className: e.target.value })
                            }
                            className="w-full font-mono text-sm border border-slate-300 rounded-md px-3 py-2"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">
                            Allow Add Gadget
                          </span>
                          <select
                            value={section.showaddelement}
                            onChange={(e) =>
                              updateSection(sIdx, {
                                showaddelement: e.target.value === 'no' ? 'no' : 'yes',
                              })
                            }
                            className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white"
                          >
                            <option value="yes">yes</option>
                            <option value="no">no</option>
                          </select>
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">
                            Max Widgets
                          </span>
                          <input
                            type="text"
                            placeholder="Unlimited"
                            value={section.maxwidgets ?? ''}
                            onChange={(e) =>
                              updateSection(sIdx, {
                                maxwidgets: e.target.value || undefined,
                              })
                            }
                            className="w-full font-mono text-sm border border-slate-300 rounded-md px-3 py-2"
                          />
                        </label>
                      </div>

                      <div className="border-t border-slate-200 pt-5 space-y-3">
                        <h2 className="text-sm font-semibold text-slate-900">
                          Widgets inside #{section.id}
                        </h2>
                        {section.widgets.length === 0 ? (
                          <div className="border border-dashed border-slate-300 rounded-md p-6 text-center text-sm text-slate-500">
                            This section has no widgets yet. Click &ldquo;Add Widget&rdquo; to attach a Blogger gadget.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                            {section.widgets.map((widget, wIdx) => (
                              <div
                                key={`${widget.id}-${wIdx}`}
                                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                                    <span className="font-mono">{widget.id}</span>
                                    <span className="text-slate-300">/</span>
                                    <span>{widget.title || widget.type}</span>
                                  </div>
                                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                    Type: {widget.type} · {widget.includables.length} includable(s) ·{' '}
                                    {widget.locked ? 'Locked' : 'Unlocked'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedNode({
                                      kind: 'widget',
                                      sectionIndex: sIdx,
                                      widgetIndex: wIdx,
                                    })
                                  }
                                  className="px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 hover:bg-blue-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Edit Widget
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

              {selectedNode.kind === 'widget' &&
                project.sections[selectedNode.sectionIndex]?.widgets[
                  selectedNode.widgetIndex
                ] && (() => {
                  const { sectionIndex: sIdx, widgetIndex: wIdx } = selectedNode;
                  const widget = project.sections[sIdx].widgets[wIdx];
                  return (
                    <div className="space-y-6">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-slate-500 mb-1">
                            Section #{project.sections[sIdx].id} / Widget
                          </div>
                          <h1 className="font-display text-xl font-bold text-slate-900 font-mono">
                            {widget.id}
                          </h1>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => addIncludable(sIdx, wIdx)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Add Includable
                          </button>
                          <button
                            type="button"
                            onClick={() => removeWidget(sIdx, wIdx)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Widget ID</span>
                          <input
                            type="text"
                            value={widget.id}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { id: e.target.value })
                            }
                            className="w-full font-mono text-sm border border-slate-300 rounded-md px-3 py-2"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Widget Type</span>
                          <select
                            value={widget.type}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { type: e.target.value })
                            }
                            className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white"
                          >
                            {WIDGET_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700">Title</span>
                          <input
                            type="text"
                            value={widget.title}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { title: e.target.value })
                            }
                            className="w-full text-sm border border-slate-300 rounded-md px-3 py-2"
                          />
                        </label>
                        <label className="flex items-center gap-2 pt-6 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={widget.locked}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { locked: e.target.checked })
                            }
                            className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                          />
                          <span className="text-xs font-semibold text-slate-700">
                            Locked in Layout
                          </span>
                        </label>
                      </div>

                      <div className="space-y-4 border-t border-slate-200 pt-5">
                        <h2 className="text-sm font-semibold text-slate-900">
                          &lt;b:includable&gt; Templates
                        </h2>
                        {widget.includables.map((inc, iIdx) => (
                          <div
                            key={`${inc.id}-${iIdx}`}
                            className="border border-slate-200 rounded-md p-4 space-y-3 bg-slate-50"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <label className="flex items-center gap-1.5 text-xs">
                                  <span className="font-semibold text-slate-700">id</span>
                                  <input
                                    type="text"
                                    value={inc.id}
                                    onChange={(e) =>
                                      updateWidget(sIdx, wIdx, {
                                        includables: widget.includables.map((item, idx) =>
                                          idx === iIdx ? { ...item, id: e.target.value } : item
                                        ),
                                      })
                                    }
                                    className="font-mono text-xs border border-slate-300 rounded px-2 py-1 bg-white w-36"
                                  />
                                </label>
                                <label className="flex items-center gap-1.5 text-xs">
                                  <span className="font-semibold text-slate-700">var</span>
                                  <input
                                    type="text"
                                    placeholder="optional"
                                    value={inc.varName ?? ''}
                                    onChange={(e) =>
                                      updateWidget(sIdx, wIdx, {
                                        includables: widget.includables.map((item, idx) =>
                                          idx === iIdx
                                            ? { ...item, varName: e.target.value || undefined }
                                            : item
                                        ),
                                      })
                                    }
                                    className="font-mono text-xs border border-slate-300 rounded px-2 py-1 bg-white w-28"
                                  />
                                </label>
                              </div>
                              {widget.includables.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateWidget(sIdx, wIdx, {
                                      includables: widget.includables.filter(
                                        (_, idx) => idx !== iIdx
                                      ),
                                    })
                                  }
                                  className="text-xs text-red-700 hover:underline cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </div>

                            <textarea
                              rows={8}
                              value={inc.content}
                              onChange={(e) =>
                                updateWidget(sIdx, wIdx, {
                                  includables: widget.includables.map((item, idx) =>
                                    idx === iIdx ? { ...item, content: e.target.value } : item
                                  ),
                                })
                              }
                              spellCheck={false}
                              className="code-editor w-full border border-slate-300 rounded-md p-3 text-xs leading-relaxed text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
            </section>
          </div>
        )}

        {activeTab === 'validator' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Diagnostics Panel */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Blogger XML Validator
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Checks XML well-formedness, Blogger namespaces, skin variables, and section/widget rules.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                  {errorCount === 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      Passed ({warningCount} warnings)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-red-700">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      {errorCount} Error(s)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                {(
                  [
                    { id: 'all', label: `All (${validation.diagnostics.length})` },
                    { id: 'error', label: `Errors (${errorCount})` },
                    { id: 'warning', label: `Warnings (${warningCount})` },
                    { id: 'info', label: `Info (${infoCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDiagFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      diagFilter === f.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredDiagnostics.length === 0 ? (
                <div className="border border-slate-200 rounded-md p-6 text-center space-y-2">
                  <ShieldCheck className="w-7 h-7 text-emerald-700 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-900">
                    No issues found in this filter view.
                  </p>
                  <p className="text-xs text-slate-500">
                    The XML passes strict DOM parsing and Blogger template structural checks.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                  {filteredDiagnostics.map((diag) => (
                    <div key={diag.id} className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            diag.severity === 'error'
                              ? 'text-red-700'
                              : diag.severity === 'warning'
                              ? 'text-amber-700'
                              : 'text-blue-700'
                          }`}
                        >
                          {diag.severity === 'error' && (
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {diag.severity === 'warning' && (
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {diag.severity === 'info' && (
                            <Info className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span className="font-mono">{diag.code}</span>
                        </span>
                        <span className="text-slate-500 font-mono tabular-nums">
                          {diag.location}
                          {diag.line ? ` · Line ${diag.line}` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{diag.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Raw XML Editor */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Raw XML Source
                  </h2>
                  <p className="text-xs text-slate-500">
                    {rawOverride === null
                      ? 'Synced from modular builder. Edit directly to test arbitrary Blogger XML.'
                      : 'Editing detached raw XML.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {rawOverride !== null && (
                    <>
                      <button
                        type="button"
                        onClick={handleParseRawIntoBuilder}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Apply to Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => setRawOverride(null)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Discard Edits
                      </button>
                    </>
                  )}
                </div>
              </div>

              <textarea
                rows={24}
                value={activeXml}
                onChange={(e) => setRawOverride(e.target.value)}
                spellCheck={false}
                className="code-editor w-full border border-slate-300 rounded-md p-3.5 text-xs leading-relaxed text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </section>
          </div>
        )}

        {activeTab === 'structure' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">
                  Template Structure &amp; Layout Wireframe
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Inspect parsed <code className="font-mono text-xs">&lt;b:section&gt;</code> regions, attached gadgets, and skin design tokens.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-200 pt-4 text-xs">
                <div>
                  <div className="text-slate-500">XML Well-Formed</div>
                  <div className="font-semibold text-slate-900 mt-1">
                    {validation.structure.wellFormed ? 'Yes' : 'No'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Blogger Namespaces</div>
                  <div className="font-semibold text-slate-900 mt-1">
                    {validation.structure.hasBloggerNamespaces ? 'Complete (b, data, expr)' : 'Incomplete'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Skin Block</div>
                  <div className="font-semibold text-slate-900 mt-1">
                    {validation.structure.hasSkin ? 'Present' : 'Missing'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Head Content Include</div>
                  <div className="font-semibold text-slate-900 mt-1">
                    {validation.structure.hasAllHeadContent ? 'Present' : 'Missing'}
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Layout Tree */}
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FolderTree className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Section &amp; Widget Hierarchy
                  </h2>
                </div>

                {validation.structure.sections.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No valid <code className="font-mono text-xs">&lt;b:section&gt;</code> blocks parsed.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {validation.structure.sections.map((sec) => (
                      <div
                        key={sec.id}
                        className="border border-slate-200 rounded-md p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-slate-900">
                            &lt;b:section id=&quot;{sec.id}&quot;&gt;
                          </span>
                          <span className="text-slate-500">
                            class: {sec.className || 'none'} · add: {sec.showaddelement}
                          </span>
                        </div>
                        {sec.widgets.length === 0 ? (
                          <div className="text-xs text-slate-400 italic">Empty section</div>
                        ) : (
                          <div className="space-y-2 pl-3 border-l border-slate-200">
                            {sec.widgets.map((w) => (
                              <div key={w.id} className="text-xs space-y-0.5">
                                <div className="font-medium text-slate-800">
                                  <span className="font-mono">{w.id}</span> · {w.type}
                                  {w.title ? ` — ${w.title}` : ''}
                                </div>
                                <div className="text-slate-500 font-mono">
                                  Includables: {w.includables.length > 0 ? w.includables.join(', ') : 'none'}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Extracted Variables */}
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Extracted Skin Variables
                </h2>
                {validation.structure.variables.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No <code className="font-mono text-xs">&lt;Variable/&gt;</code> definitions found in <code className="font-mono text-xs">&lt;b:skin&gt;</code>.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-md">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Name</th>
                          <th className="px-3 py-2 font-semibold">Type</th>
                          <th className="px-3 py-2 font-semibold">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {validation.structure.variables.map((v, idx) => (
                          <tr key={`${v.name}-${idx}`}>
                            <td className="px-3 py-2 font-mono text-slate-900">{v.name}</td>
                            <td className="px-3 py-2 text-slate-600">{v.type}</td>
                            <td className="px-3 py-2 font-mono text-slate-800">
                              <span className="inline-flex items-center gap-2">
                                {v.type === 'color' && (
                                  <span
                                    className="w-3 h-3 rounded-sm border border-slate-300 inline-block"
                                    style={{ backgroundColor: v.value || v.defaultValue }}
                                  />
                                )}
                                {v.value || v.defaultValue}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'package' && (
          <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
            {/* Packager Controls */}
            <aside className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  <h1 className="font-display text-lg font-bold text-slate-900">
                    Package &amp; Export
                  </h1>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Assemble modular sections and skin CSS into a ready-to-upload Blogger theme XML file.
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4 text-xs">
                <div className="font-semibold text-slate-700">Build Options</div>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={packageOptions.minifyCss}
                    onChange={(e) =>
                      setPackageOptions((o) => ({ ...o, minifyCss: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-slate-700">Minify &lt;b:skin&gt; CSS</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={packageOptions.stripHtmlComments}
                    onChange={(e) =>
                      setPackageOptions((o) => ({
                        ...o,
                        stripHtmlComments: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-slate-700">Strip HTML comments</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={packageOptions.includeXmlDeclaration}
                    onChange={(e) =>
                      setPackageOptions((o) => ({
                        ...o,
                        includeXmlDeclaration: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-slate-700">Include XML 1.0 declaration</span>
                </label>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2 text-xs tabular-nums">
                <div className="font-semibold text-slate-700">Artifact Summary</div>
                <div className="flex justify-between text-slate-600">
                  <span>Output Size</span>
                  <span className="font-mono text-slate-900">
                    {formatBytes(validation.structure.stats.totalBytes)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Lines</span>
                  <span className="font-mono text-slate-900">
                    {validation.structure.stats.lineCount}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Sections / Widgets</span>
                  <span className="font-mono text-slate-900">
                    {validation.structure.stats.sectionCount} /{' '}
                    {validation.structure.stats.widgetCount}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Includables</span>
                  <span className="font-mono text-slate-900">
                    {validation.structure.stats.includableCount}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Skin Variables</span>
                  <span className="font-mono text-slate-900">
                    {validation.structure.stats.variableCount}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={handleDownloadXml}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download Theme (.xml)
                </button>
                <button
                  type="button"
                  onClick={handleCopyXml}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied XML' : 'Copy Compiled XML'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBundleJson}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export Project JSON
                </button>
              </div>
            </aside>

            {/* Packaged XML Output */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Packaged Output Preview
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {validation.valid ? 'Ready for Blogger upload' : `${errorCount} validation error(s)`}
                </span>
              </div>
              <pre className="w-full max-h-[640px] overflow-auto border border-slate-200 rounded-md p-4 bg-slate-950 text-slate-100 text-xs leading-relaxed">
                <code>{activeXml}</code>
              </pre>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
