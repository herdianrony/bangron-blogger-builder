import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Blocks,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FolderTree,
  Info,
  Layers,
  Monitor,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Tablet,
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
import {
  FRAMEWORK_COMPONENTS,
  type FrameworkComponentSnippet,
} from '../lib/componentsCatalog';
import {
  DEFAULT_MOCK_BLOG,
  STORE_MOCK_BLOG,
  renderBloggerPreviewHtml,
  type MockBlogContext,
} from '../lib/previewRenderer';
import { TEMPLATE_PRESETS } from '../lib/presets';

type WorkspaceTab = 'builder' | 'preview' | 'validator' | 'structure' | 'package' | 'guide';
type ViewportSize = 'desktop' | 'tablet' | 'mobile';
type BuilderNode =
  | { kind: 'head' }
  | { kind: 'skin' }
  | { kind: 'components' }
  | { kind: 'section'; sectionIndex: number }
  | { kind: 'widget'; sectionIndex: number; widgetIndex: number };

const STORAGE_PROJECT_KEY = 'bangron_blogger_builder_project_v2';
const STORAGE_MOCK_KEY = 'bangron_blogger_builder_mock_v1';
const STORAGE_UI_THEME_KEY = 'bangron_blogger_ui_theme_v1';

const DAISY_THEMES = [
  'light',
  'corporate',
  'emerald',
  'cupcake',
  'lofi',
  'nord',
  'silk',
  'dark',
  'night',
  'dim',
];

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

function loadInitialProject(): TemplateProject {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TemplateProject;
      if (parsed && Array.isArray(parsed.sections)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default preset
  }
  return structuredClone(TEMPLATE_PRESETS[0]);
}

function loadInitialMockBlog(): MockBlogContext {
  try {
    const raw = localStorage.getItem(STORAGE_MOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockBlogContext;
      if (parsed && Array.isArray(parsed.posts)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default mock context
  }
  return structuredClone(DEFAULT_MOCK_BLOG);
}

function loadInitialUiTheme(): string {
  try {
    const saved = localStorage.getItem(STORAGE_UI_THEME_KEY);
    if (saved && DAISY_THEMES.includes(saved)) return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export function BuilderWorkbench() {
  const [project, setProject] = useState<TemplateProject>(loadInitialProject);
  const [mockBlog, setMockBlog] = useState<MockBlogContext>(loadInitialMockBlog);
  const [uiTheme, setUiTheme] = useState<string>(loadInitialUiTheme);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('builder');
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [selectedNode, setSelectedNode] = useState<BuilderNode>({
    kind: 'section',
    sectionIndex: 0,
  });
  const [packageOptions, setPackageOptions] = useState<PackageOptions>({
    minifyCss: false,
    stripHtmlComments: false,
    includeXmlDeclaration: true,
  });

  const [rawOverride, setRawOverride] = useState<string | null>(null);
  const [diagFilter, setDiagFilter] = useState<'all' | DiagnosticSeverity>('all');
  const [copied, setCopied] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', uiTheme);
    try {
      localStorage.setItem(STORAGE_UI_THEME_KEY, uiTheme);
    } catch {
      // Ignore
    }
  }, [uiTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECT_KEY, JSON.stringify(project));
    } catch {
      // Ignore storage quota errors
    }
  }, [project]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MOCK_KEY, JSON.stringify(mockBlog));
    } catch {
      // Ignore storage quota errors
    }
  }, [mockBlog]);

  const compiled = useMemo(
    () => compileBloggerXml(project, packageOptions),
    [project, packageOptions]
  );

  const activeXml = rawOverride ?? compiled.xml;
  const validation = useMemo(() => validateBloggerXml(activeXml), [activeXml]);

  const previewHtml = useMemo(
    () => renderBloggerPreviewHtml(project, mockBlog),
    [project, mockBlog]
  );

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
    setMockBlog(
      structuredClone(found.id === 'toko-online' ? STORE_MOCK_BLOG : DEFAULT_MOCK_BLOG)
    );
    setRawOverride(null);
    setSelectedNode({ kind: 'section', sectionIndex: 0 });
    notify(`Loaded preset "${found.name}".`);
  }

  function handleReset() {
    const preset =
      TEMPLATE_PRESETS.find((p) => p.id === project.id) ?? TEMPLATE_PRESETS[0];
    setProject(structuredClone(preset));
    setMockBlog(
      structuredClone(preset.id === 'toko-online' ? STORE_MOCK_BLOG : DEFAULT_MOCK_BLOG)
    );
    setRawOverride(null);
    setSelectedNode({ kind: 'head' });
    notify('Reset template and mock context to baseline.');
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
    const bundle = {
      schema: 'bangron-blogger-framework/v1',
      project,
      packageOptions,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'blogger-theme';
    a.href = url;
    a.download = `${slug}.bangron.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${slug}.bangron.json`);
  }

  function updateProject(updater: (prev: TemplateProject) => TemplateProject) {
    setRawOverride(null);
    setProject(updater);
  }

  function insertComponent(snippet: FrameworkComponentSnippet) {
    if (snippet.category === 'section' && snippet.section) {
      const existingSecIds = new Set(project.sections.map((s) => s.id));
      const existingWidgetIds = new Set(
        project.sections.flatMap((s) => s.widgets.map((w) => w.id))
      );

      let secId = snippet.section.id;
      let counter = 2;
      while (existingSecIds.has(secId)) {
        secId = `${snippet.section.id}-${counter++}`;
      }

      const clonedWidgets = snippet.section.widgets.map((w) => {
        let wId = w.id;
        let wCounter = 2;
        while (existingWidgetIds.has(wId)) {
          wId = `${w.type}${wCounter++}`;
        }
        existingWidgetIds.add(wId);
        return { ...structuredClone(w), id: wId };
      });

      const nextSecIdx = project.sections.length;
      updateProject((prev) => ({
        ...prev,
        skinCss: snippet.cssSnippet
          ? `${prev.skinCss.trim()}\n\n${snippet.cssSnippet}`
          : prev.skinCss,
        sections: [
          ...prev.sections,
          { ...structuredClone(snippet.section!), id: secId, widgets: clonedWidgets },
        ],
      }));
      setSelectedNode({ kind: 'section', sectionIndex: nextSecIdx });
      notify(`Inserted section "${snippet.name}" as #${secId}.`);
      return;
    }

    if (snippet.category === 'includable' && snippet.includable) {
      let targetSecIdx = project.sections.findIndex((s) =>
        s.widgets.some((w) => w.type === 'Blog')
      );
      let targetWidgetIdx =
        targetSecIdx >= 0
          ? project.sections[targetSecIdx].widgets.findIndex((w) => w.type === 'Blog')
          : -1;

      if (targetSecIdx === -1) {
        targetSecIdx = project.sections.findIndex((s) => s.widgets.length > 0);
        targetWidgetIdx = targetSecIdx >= 0 ? 0 : -1;
      }

      if (targetSecIdx === -1 || targetWidgetIdx === -1) {
        notify('Add at least one section and widget before inserting an includable partial.');
        return;
      }

      const targetWidget = project.sections[targetSecIdx].widgets[targetWidgetIdx];
      const existingIncIds = new Set(targetWidget.includables.map((i) => i.id));
      let incId = snippet.includable.id;
      let c = 2;
      while (existingIncIds.has(incId)) {
        incId = `${snippet.includable.id}${c++}`;
      }

      updateWidget(targetSecIdx, targetWidgetIdx, {
        includables: [
          ...targetWidget.includables,
          {
            id: incId,
            varName: snippet.includable.varName,
            content: snippet.includable.content,
          },
        ],
      });
      setSelectedNode({
        kind: 'widget',
        sectionIndex: targetSecIdx,
        widgetIndex: targetWidgetIdx,
      });
      notify(`Inserted <b:includable id="${incId}"> into ${targetWidget.id}.`);
      return;
    }

    if (snippet.category === 'head' && snippet.headMarkup) {
      updateProject((prev) => ({
        ...prev,
        headMarkup: prev.headMarkup.trim()
          ? `${prev.headMarkup.trim()}\n${snippet.headMarkup}`
          : snippet.headMarkup!,
      }));
      setSelectedNode({ kind: 'head' });
      notify(`Appended "${snippet.name}" to <head> markup.`);
      return;
    }

    if (snippet.category === 'tokens' && snippet.variables) {
      updateProject((prev) => {
        const existing = new Set(prev.variables.map((v) => v.name));
        const additions = snippet.variables!.filter((v) => !existing.has(v.name));
        return {
          ...prev,
          variables: [...prev.variables, ...additions],
        };
      });
      setSelectedNode({ kind: 'skin' });
      notify(`Added design tokens from "${snippet.name}".`);
    }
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
    <div className="min-h-screen flex flex-col bg-base-200/40 text-base-content">
      {/* Top Bar: 3-zone contract using daisyUI 5 navbar & tabs */}
      <header className="sticky top-0 z-20 navbar bg-base-100 border-b border-base-300 px-6 min-h-14 justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('builder');
          }}
          className="font-display text-lg font-bold tracking-tight text-base-content whitespace-nowrap shrink-0"
        >
          Bangron Blogger Builder
        </a>

        <nav className="tabs tabs-border gap-4" aria-label="Workspace sections">
          {(
            [
              { id: 'builder', label: 'Builder' },
              { id: 'preview', label: 'Preview' },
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
                className={`tab font-medium whitespace-nowrap shrink-0 ${
                  isActive ? 'tab-active font-semibold' : ''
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
            className="btn btn-primary btn-sm gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export XML
          </button>
        </div>
      </header>

      {/* Secondary Workspace Toolbar */}
      <div className="bg-base-100 border-b border-base-300 px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="font-medium text-base-content/75 whitespace-nowrap">Preset</span>
            <select
              value={TEMPLATE_PRESETS.some((p) => p.id === project.id) ? project.id : ''}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="select select-bordered select-xs bg-base-100"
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
            className="btn btn-outline btn-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import XML
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="btn btn-outline btn-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === 'guide' ? 'builder' : 'guide')}
            className={`btn btn-xs gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'guide' ? 'btn-neutral' : 'btn-outline'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Panduan
          </button>

          <label className="flex items-center gap-1.5 pl-2 border-l border-base-300">
            <span className="font-medium text-base-content/75 whitespace-nowrap">UI Theme</span>
            <select
              value={uiTheme}
              onChange={(e) => setUiTheme(e.target.value)}
              className="select select-bordered select-xs bg-base-100"
            >
              {DAISY_THEMES.map((theme) => (
                <option key={theme} value={theme}>
                  {theme}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-4 text-xs text-base-content/70 tabular-nums">
          {statusNotice && (
            <span className="text-primary font-medium">{statusNotice}</span>
          )}
          <span className={errorCount > 0 ? 'text-error font-semibold' : 'text-success font-semibold'}>
            {errorCount > 0 ? `${errorCount} XML Errors` : 'Valid Blogger XML'}
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>{validation.structure.stats.sectionCount} Sections</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>{validation.structure.stats.widgetCount} Widgets</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="font-mono">{formatBytes(validation.structure.stats.totalBytes)}</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        {activeTab === 'builder' && (
          <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
            {/* Sidebar Tree */}
            <aside className="card bg-base-100 border border-base-300 p-4 space-y-5">
              {rawOverride !== null && (
                <div className="alert alert-warning text-xs flex-col items-start gap-2 p-3">
                  <p className="font-medium">Raw XML override is active in Validator.</p>
                  <button
                    type="button"
                    onClick={handleParseRawIntoBuilder}
                    className="link font-semibold text-xs"
                  >
                    Sync raw XML into builder
                  </button>
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-base-content/60 mb-2">
                  Template Foundation
                </div>
                <ul className="menu menu-sm p-0 w-full gap-1">
                  <li>
                    <button
                      type="button"
                      onClick={() => setSelectedNode({ kind: 'head' })}
                      className={`justify-between ${
                        selectedNode.kind === 'head' ? 'menu-active font-semibold' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Metadata &amp; Head
                      </span>
                      <span className="font-mono text-[11px] opacity-70">v{project.layoutsVersion}</span>
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSelectedNode({ kind: 'skin' })}
                      className={`justify-between ${
                        selectedNode.kind === 'skin' ? 'menu-active font-semibold' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Skin &amp; Variables
                      </span>
                      <span className="font-mono text-[11px] tabular-nums opacity-70">
                        {project.variables.length}
                      </span>
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSelectedNode({ kind: 'components' })}
                      className={`justify-between ${
                        selectedNode.kind === 'components' ? 'menu-active font-semibold' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Blocks className="w-3.5 h-3.5" aria-hidden="true" />
                        Component Library
                      </span>
                      <span className="font-mono text-[11px] tabular-nums opacity-70">
                        {FRAMEWORK_COMPONENTS.length}
                      </span>
                    </button>
                  </li>
                </ul>
              </div>

              <div className="border-t border-base-300 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-base-content/60">
                    Layout Sections
                  </span>
                  <button
                    type="button"
                    onClick={addSection}
                    className="btn btn-ghost btn-xs text-primary gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>

                {project.sections.length === 0 ? (
                  <p className="text-xs text-base-content/60 py-2">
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
                            className={`btn btn-sm w-full justify-between font-medium ${
                              secSelected ? 'btn-neutral' : 'btn-ghost'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate font-mono">#{section.id}</span>
                            </span>
                            <span className="text-[11px] tabular-nums opacity-70">
                              {section.widgets.length}
                            </span>
                          </button>

                          <div className="pl-3 space-y-0.5">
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
                                  className={`btn btn-xs w-full justify-between ${
                                    wSelected ? 'btn-soft btn-primary font-semibold' : 'btn-ghost'
                                  }`}
                                >
                                  <span className="truncate font-mono">{widget.id}</span>
                                  <span className="text-[11px] opacity-60 ml-2 shrink-0">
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
            <section className="card bg-base-100 border border-base-300 p-6 space-y-6">
              {selectedNode.kind === 'head' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold">
                      Template Metadata &amp; Document Head
                    </h1>
                    <p className="text-sm text-base-content/70 mt-1">
                      Configure template identity, Blogger layout engine version, daisyUI 5 theme, and shared head markup.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold">Template Name</span>
                      <input
                        type="text"
                        value={project.name}
                        onChange={(e) =>
                          updateProject((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="input input-bordered input-sm w-full"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold">Author</span>
                      <input
                        type="text"
                        value={project.author}
                        onChange={(e) =>
                          updateProject((prev) => ({ ...prev, author: e.target.value }))
                        }
                        className="input input-bordered input-sm w-full"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold">Blogger Layouts Version</span>
                      <select
                        value={project.layoutsVersion}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            layoutsVersion: e.target.value === '2' ? '2' : '3',
                          }))
                        }
                        className="select select-bordered select-sm w-full"
                      >
                        <option value="3">Layouts v3 (Modern Responsive)</option>
                        <option value="2">Layouts v2 (Legacy Classic)</option>
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold">
                        Template daisyUI 5 Theme (data-theme)
                      </span>
                      <select
                        value={project.daisyTheme ?? 'light'}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            daisyTheme: e.target.value,
                          }))
                        }
                        className="select select-bordered select-sm w-full"
                      >
                        {DAISY_THEMES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1.5 md:col-span-2">
                      <span className="text-xs font-semibold">Description</span>
                      <input
                        type="text"
                        value={project.description}
                        onChange={(e) =>
                          updateProject((prev) => ({ ...prev, description: e.target.value }))
                        }
                        className="input input-bordered input-sm w-full"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold">
                      Extra &lt;head&gt; XML Markup (daisyUI 5, Tailwind v4, Fonts, OpenGraph)
                    </span>
                    <textarea
                      rows={6}
                      value={project.headMarkup}
                      onChange={(e) =>
                        updateProject((prev) => ({ ...prev, headMarkup: e.target.value }))
                      }
                      spellCheck={false}
                      className="code-editor textarea textarea-bordered w-full text-xs leading-relaxed bg-base-200/40"
                      placeholder="<link href='...' rel='stylesheet'/>"
                    />
                  </label>
                </div>
              )}

              {selectedNode.kind === 'skin' && (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h1 className="font-display text-xl font-bold">
                        Skin CSS &amp; Theme Designer Variables
                      </h1>
                      <p className="text-sm text-base-content/70 mt-1">
                        Declare <code className="font-mono text-xs">&lt;Variable/&gt;</code> tokens and reference them in CSS with <code className="font-mono text-xs">$(variable.name)</code>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addVariable}
                      className="btn btn-neutral btn-sm gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add Variable
                    </button>
                  </div>

                  {project.variables.length === 0 ? (
                    <div className="border border-dashed border-base-300 rounded-box p-6 text-center text-sm text-base-content/60">
                      No skin variables declared yet. Add a variable to expose customizable tokens in Blogger Theme Designer.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-base-300 rounded-box">
                      <table className="table table-sm w-full text-xs">
                        <thead>
                          <tr>
                            <th>Variable Name</th>
                            <th>Label</th>
                            <th>Type</th>
                            <th>Default</th>
                            <th>Value</th>
                            <th className="text-right">Remove</th>
                          </tr>
                        </thead>
                        <tbody>
                          {project.variables.map((v, idx) => (
                            <tr key={idx}>
                              <td>
                                <input
                                  type="text"
                                  value={v.name}
                                  onChange={(e) =>
                                    updateVariable(idx, { name: e.target.value })
                                  }
                                  className="input input-bordered input-xs font-mono w-full"
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  value={v.description}
                                  onChange={(e) =>
                                    updateVariable(idx, { description: e.target.value })
                                  }
                                  className="input input-bordered input-xs w-full"
                                />
                              </td>
                              <td>
                                <select
                                  value={v.type}
                                  onChange={(e) =>
                                    updateVariable(idx, {
                                      type: e.target.value as SkinVariable['type'],
                                    })
                                  }
                                  className="select select-bordered select-xs"
                                >
                                  <option value="color">color</option>
                                  <option value="length">length</option>
                                  <option value="font">font</option>
                                  <option value="string">string</option>
                                  <option value="url">url</option>
                                </select>
                              </td>
                              <td>
                                <input
                                  type="text"
                                  value={v.defaultValue}
                                  onChange={(e) =>
                                    updateVariable(idx, { defaultValue: e.target.value })
                                  }
                                  className="input input-bordered input-xs w-28 font-mono"
                                />
                              </td>
                              <td>
                                <div className="flex items-center gap-1.5">
                                  {v.type === 'color' && /^#[0-9a-fA-F]{6}$/.test(v.value) && (
                                    <input
                                      type="color"
                                      aria-label={`Color picker for ${v.name}`}
                                      value={v.value}
                                      onChange={(e) =>
                                        updateVariable(idx, { value: e.target.value })
                                      }
                                      className="w-6 h-6 border border-base-300 rounded cursor-pointer p-0"
                                    />
                                  )}
                                  <input
                                    type="text"
                                    value={v.value}
                                    onChange={(e) =>
                                      updateVariable(idx, { value: e.target.value })
                                    }
                                    className="input input-bordered input-xs w-28 font-mono"
                                  />
                                </div>
                              </td>
                              <td className="text-right">
                                <button
                                  type="button"
                                  aria-label={`Remove variable ${v.name}`}
                                  onClick={() => removeVariable(idx)}
                                  className="btn btn-ghost btn-xs text-error"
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
                    <span className="text-xs font-semibold">
                      &lt;b:skin&gt; Stylesheet Body
                    </span>
                    <textarea
                      rows={14}
                      value={project.skinCss}
                      onChange={(e) =>
                        updateProject((prev) => ({ ...prev, skinCss: e.target.value }))
                      }
                      spellCheck={false}
                      className="code-editor textarea textarea-bordered w-full text-xs leading-relaxed bg-base-200/40"
                    />
                  </label>
                </div>
              )}

              {selectedNode.kind === 'components' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-xl font-bold">
                      Framework Component Library
                    </h1>
                    <p className="text-sm text-base-content/70 mt-1">
                      Insert pre-validated daisyUI 5 Blogger XML sections, includable partials, and head tags into your theme.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {FRAMEWORK_COMPONENTS.map((comp) => (
                      <div
                        key={comp.id}
                        className="card bg-base-100 border border-base-300 p-4 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="text-xs text-base-content/60 capitalize">
                            {comp.category} component
                          </div>
                          <h2 className="text-sm font-semibold">{comp.name}</h2>
                          <p className="text-xs text-base-content/75 leading-relaxed">
                            {comp.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => insertComponent(comp)}
                            className="btn btn-neutral btn-xs gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Insert into Template
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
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
                          <h1 className="font-display text-xl font-bold">
                            Section: <span className="font-mono">#{section.id}</span>
                          </h1>
                          <p className="text-sm text-base-content/70 mt-1">
                            Defines a <code className="font-mono text-xs">&lt;b:section&gt;</code> region in the Blogger Layout canvas.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => addWidget(sIdx)}
                            className="btn btn-neutral btn-sm gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Add Widget
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSection(sIdx)}
                            className="btn btn-outline btn-error btn-sm gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">Section ID</span>
                          <input
                            type="text"
                            value={section.id}
                            onChange={(e) =>
                              updateSection(sIdx, { id: e.target.value })
                            }
                            className="input input-bordered input-sm w-full font-mono"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">CSS Class</span>
                          <input
                            type="text"
                            value={section.className}
                            onChange={(e) =>
                              updateSection(sIdx, { className: e.target.value })
                            }
                            className="input input-bordered input-sm w-full font-mono"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">Allow Add Gadget</span>
                          <select
                            value={section.showaddelement}
                            onChange={(e) =>
                              updateSection(sIdx, {
                                showaddelement: e.target.value === 'no' ? 'no' : 'yes',
                              })
                            }
                            className="select select-bordered select-sm w-full"
                          >
                            <option value="yes">yes</option>
                            <option value="no">no</option>
                          </select>
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">Max Widgets</span>
                          <input
                            type="text"
                            placeholder="Unlimited"
                            value={section.maxwidgets ?? ''}
                            onChange={(e) =>
                              updateSection(sIdx, {
                                maxwidgets: e.target.value || undefined,
                              })
                            }
                            className="input input-bordered input-sm w-full font-mono"
                          />
                        </label>
                      </div>

                      <div className="border-t border-base-300 pt-5 space-y-3">
                        <h2 className="text-sm font-semibold">
                          Widgets inside #{section.id}
                        </h2>
                        {section.widgets.length === 0 ? (
                          <div className="border border-dashed border-base-300 rounded-box p-6 text-center text-sm text-base-content/60">
                            This section has no widgets yet. Click &ldquo;Add Widget&rdquo; to attach a Blogger gadget.
                          </div>
                        ) : (
                          <div className="divide-y divide-base-300 border border-base-300 rounded-box">
                            {section.widgets.map((widget, wIdx) => (
                              <div
                                key={`${widget.id}-${wIdx}`}
                                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-base-200/40"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 text-sm font-medium">
                                    <span className="font-mono">{widget.id}</span>
                                    <span className="opacity-35">/</span>
                                    <span>{widget.title || widget.type}</span>
                                  </div>
                                  <div className="text-xs text-base-content/60 mt-0.5 tabular-nums">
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
                                  className="btn btn-outline btn-primary btn-xs whitespace-nowrap shrink-0"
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
                          <div className="text-xs text-base-content/60 mb-1">
                            Section #{project.sections[sIdx].id} / Widget
                          </div>
                          <h1 className="font-display text-xl font-bold font-mono">
                            {widget.id}
                          </h1>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => addIncludable(sIdx, wIdx)}
                            className="btn btn-neutral btn-sm gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Add Includable
                          </button>
                          <button
                            type="button"
                            onClick={() => removeWidget(sIdx, wIdx)}
                            className="btn btn-outline btn-error btn-sm gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">Widget ID</span>
                          <input
                            type="text"
                            value={widget.id}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { id: e.target.value })
                            }
                            className="input input-bordered input-sm w-full font-mono"
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">Widget Type</span>
                          <select
                            value={widget.type}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { type: e.target.value })
                            }
                            className="select select-bordered select-sm w-full"
                          >
                            {WIDGET_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold">Title</span>
                          <input
                            type="text"
                            value={widget.title}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { title: e.target.value })
                            }
                            className="input input-bordered input-sm w-full"
                          />
                        </label>
                        <label className="flex items-center gap-2 pt-6 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={widget.locked}
                            onChange={(e) =>
                              updateWidget(sIdx, wIdx, { locked: e.target.checked })
                            }
                            className="checkbox checkbox-sm checkbox-primary"
                          />
                          <span className="text-xs font-semibold">Locked in Layout</span>
                        </label>
                      </div>

                      <div className="space-y-4 border-t border-base-300 pt-5">
                        <h2 className="text-sm font-semibold">
                          &lt;b:includable&gt; Templates
                        </h2>
                        {widget.includables.map((inc, iIdx) => (
                          <div
                            key={`${inc.id}-${iIdx}`}
                            className="border border-base-300 rounded-box p-4 space-y-3 bg-base-200/40"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <label className="flex items-center gap-1.5 text-xs">
                                  <span className="font-semibold">id</span>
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
                                    className="input input-bordered input-xs font-mono w-36 bg-base-100"
                                  />
                                </label>
                                <label className="flex items-center gap-1.5 text-xs">
                                  <span className="font-semibold">var</span>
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
                                    className="input input-bordered input-xs font-mono w-28 bg-base-100"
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
                                  className="btn btn-ghost btn-xs text-error"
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
                              className="code-editor textarea textarea-bordered w-full text-xs leading-relaxed bg-base-100"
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

        {activeTab === 'preview' && (
          <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-6 items-start">
            <aside className="card bg-base-100 border border-base-300 p-5 space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <h1 className="font-display text-base font-bold">
                    Mock Blog Context
                  </h1>
                </div>
                <p className="text-xs text-base-content/70 mt-1">
                  Simulates Blogger data tags, loops, conditionals, daisyUI 5 classes, and skin variables locally.
                </p>
              </div>

              <div className="space-y-3 border-t border-base-300 pt-4 text-xs">
                <div className="space-y-1.5">
                  <span className="font-semibold block">Data Contoh</span>
                  <div className="join w-full">
                    <button
                      type="button"
                      onClick={() =>
                        setMockBlog((m) => ({
                          ...structuredClone(DEFAULT_MOCK_BLOG),
                          pageType: m.pageType,
                        }))
                      }
                      className={`btn btn-xs join-item flex-1 ${
                        mockBlog.posts[0]?.id !== 'prod-1' ? 'btn-neutral' : 'btn-outline'
                      }`}
                    >
                      Artikel Blog
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMockBlog((m) => ({
                          ...structuredClone(STORE_MOCK_BLOG),
                          pageType: m.pageType,
                        }))
                      }
                      className={`btn btn-xs join-item flex-1 ${
                        mockBlog.posts[0]?.id === 'prod-1' ? 'btn-neutral' : 'btn-outline'
                      }`}
                    >
                      Katalog Toko
                    </button>
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="font-semibold">Blog Title</span>
                  <input
                    type="text"
                    value={mockBlog.title}
                    onChange={(e) =>
                      setMockBlog((m) => ({ ...m, title: e.target.value }))
                    }
                    className="input input-bordered input-xs w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold">Tagline</span>
                  <input
                    type="text"
                    value={mockBlog.description}
                    onChange={(e) =>
                      setMockBlog((m) => ({ ...m, description: e.target.value }))
                    }
                    className="input input-bordered input-xs w-full"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="font-semibold block">Page Context</span>
                  <div className="join w-full">
                    {(
                      [
                        { id: 'index', label: 'Index Feed' },
                        { id: 'item', label: 'Single Post' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setMockBlog((m) => ({ ...m, pageType: mode.id }))}
                        className={`btn btn-xs join-item flex-1 ${
                          mockBlog.pageType === mode.id ? 'btn-neutral' : 'btn-outline'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {mockBlog.pageType === 'item' && (
                  <label className="block space-y-1">
                    <span className="font-semibold">Active Post</span>
                    <select
                      value={mockBlog.activePostIndex}
                      onChange={(e) =>
                        setMockBlog((m) => ({
                          ...m,
                          activePostIndex: Number(e.target.value),
                        }))
                      }
                      className="select select-bordered select-xs w-full"
                    >
                      {mockBlog.posts.map((p, idx) => (
                        <option key={p.id} value={idx}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="font-semibold">Template daisyUI Theme</span>
                  <select
                    value={project.daisyTheme ?? 'light'}
                    onChange={(e) =>
                      updateProject((prev) => ({ ...prev, daisyTheme: e.target.value }))
                    }
                    className="select select-bordered select-xs w-full"
                  >
                    {DAISY_THEMES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {project.variables.length > 0 && (
                <div className="space-y-3 border-t border-base-300 pt-4 text-xs">
                  <div className="font-semibold">Quick Skin Tokens</div>
                  <div className="space-y-2.5">
                    {project.variables.map((v, idx) => (
                      <label
                        key={`${v.name}-${idx}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-base-content/75 truncate" title={v.name}>
                          {v.description || v.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {v.type === 'color' && /^#[0-9a-fA-F]{6}$/.test(v.value) && (
                            <input
                              type="color"
                              value={v.value}
                              onChange={(e) =>
                                updateVariable(idx, { value: e.target.value })
                              }
                              className="w-6 h-6 border border-base-300 rounded p-0 cursor-pointer"
                            />
                          )}
                          <input
                            type="text"
                            value={v.value}
                            onChange={(e) =>
                              updateVariable(idx, { value: e.target.value })
                            }
                            className="input input-bordered input-xs w-20 font-mono"
                          />
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            <section className="card bg-base-100 border border-base-300 overflow-hidden flex flex-col">
              <div className="border-b border-base-300 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-base-200/40">
                <div className="text-xs font-medium">
                  Rendered Template Output ({mockBlog.pageType === 'index' ? `${mockBlog.posts.length} posts` : 'single post'})
                </div>
                <div className="join">
                  {(
                    [
                      { id: 'desktop', label: 'Desktop', Icon: Monitor },
                      { id: 'tablet', label: 'Tablet', Icon: Tablet },
                      { id: 'mobile', label: 'Mobile', Icon: Smartphone },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setViewport(id)}
                      className={`btn btn-xs join-item gap-1.5 ${
                        viewport === id ? 'btn-neutral' : 'btn-outline'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-base-200 flex justify-center min-h-[640px]">
                <iframe
                  title="Blogger Template Live Preview"
                  srcDoc={previewHtml}
                  sandbox="allow-scripts allow-same-origin"
                  className={`bg-white border border-base-300 rounded-box h-[620px] transition-all ${
                    viewport === 'desktop'
                      ? 'w-full'
                      : viewport === 'tablet'
                      ? 'w-[768px] max-w-full'
                      : 'w-[390px] max-w-full'
                  }`}
                />
              </div>
            </section>
          </div>
        )}

        {activeTab === 'validator' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <section className="card bg-base-100 border border-base-300 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-xl font-bold">
                    Blogger XML Validator
                  </h1>
                  <p className="text-sm text-base-content/70 mt-1">
                    Checks XML well-formedness, Blogger namespaces, skin variables, expressions, and section/widget rules.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                  {errorCount === 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-success">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      Passed ({warningCount} warnings)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-error">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      {errorCount} Error(s)
                    </span>
                  )}
                </div>
              </div>

              <div className="join w-fit">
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
                    className={`btn btn-xs join-item whitespace-nowrap shrink-0 ${
                      diagFilter === f.id ? 'btn-neutral' : 'btn-outline'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredDiagnostics.length === 0 ? (
                <div className="border border-base-300 rounded-box p-6 text-center space-y-2">
                  <ShieldCheck className="w-7 h-7 text-success mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium">
                    No issues found in this filter view.
                  </p>
                  <p className="text-xs text-base-content/60">
                    The XML passes strict DOM parsing and Blogger template structural checks.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-base-300 border border-base-300 rounded-box">
                  {filteredDiagnostics.map((diag) => (
                    <div key={diag.id} className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            diag.severity === 'error'
                              ? 'text-error'
                              : diag.severity === 'warning'
                              ? 'text-warning'
                              : 'text-info'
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
                        <span className="text-base-content/60 font-mono tabular-nums">
                          {diag.location}
                          {diag.line ? ` · Line ${diag.line}` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-base-content/85 leading-relaxed">{diag.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">Raw XML Source</h2>
                  <p className="text-xs text-base-content/60">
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
                        className="btn btn-primary btn-xs whitespace-nowrap shrink-0"
                      >
                        Apply to Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => setRawOverride(null)}
                        className="btn btn-outline btn-xs whitespace-nowrap shrink-0"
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
                className="code-editor textarea textarea-bordered w-full text-xs leading-relaxed bg-base-200/40"
              />
            </section>
          </div>
        )}

        {activeTab === 'structure' && (
          <div className="space-y-6">
            <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold">
                  Template Structure &amp; Layout Inspector
                </h1>
                <p className="text-sm text-base-content/70 mt-1">
                  Inspect parsed <code className="font-mono text-xs">&lt;b:section&gt;</code> regions, attached gadgets, and skin design tokens.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-base-300 pt-4 text-xs">
                <div>
                  <div className="text-base-content/60">XML Well-Formed</div>
                  <div className="font-semibold mt-1">
                    {validation.structure.wellFormed ? 'Yes' : 'No'}
                  </div>
                </div>
                <div>
                  <div className="text-base-content/60">Blogger Namespaces</div>
                  <div className="font-semibold mt-1">
                    {validation.structure.hasBloggerNamespaces ? 'Complete (b, data, expr)' : 'Incomplete'}
                  </div>
                </div>
                <div>
                  <div className="text-base-content/60">Skin Block</div>
                  <div className="font-semibold mt-1">
                    {validation.structure.hasSkin ? 'Present' : 'Missing'}
                  </div>
                </div>
                <div>
                  <div className="text-base-content/60">Head Content Include</div>
                  <div className="font-semibold mt-1">
                    {validation.structure.hasAllHeadContent ? 'Present' : 'Missing'}
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FolderTree className="w-4 h-4" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold">
                    Section &amp; Widget Hierarchy
                  </h2>
                </div>

                {validation.structure.sections.length === 0 ? (
                  <p className="text-sm text-base-content/60">
                    No valid <code className="font-mono text-xs">&lt;b:section&gt;</code> blocks parsed.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {validation.structure.sections.map((sec) => (
                      <div
                        key={sec.id}
                        className="border border-base-300 rounded-box p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold">
                            &lt;b:section id=&quot;{sec.id}&quot;&gt;
                          </span>
                          <span className="text-base-content/60">
                            class: {sec.className || 'none'} · add: {sec.showaddelement}
                          </span>
                        </div>
                        {sec.widgets.length === 0 ? (
                          <div className="text-xs text-base-content/50 italic">Empty section</div>
                        ) : (
                          <div className="space-y-2 pl-3 border-l border-base-300">
                            {sec.widgets.map((w) => (
                              <div key={w.id} className="text-xs space-y-0.5">
                                <div className="font-medium">
                                  <span className="font-mono">{w.id}</span> · {w.type}
                                  {w.title ? ` — ${w.title}` : ''}
                                </div>
                                <div className="text-base-content/60 font-mono">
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

              <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
                <h2 className="font-display text-base font-bold">
                  Extracted Skin Variables
                </h2>
                {validation.structure.variables.length === 0 ? (
                  <p className="text-sm text-base-content/60">
                    No <code className="font-mono text-xs">&lt;Variable/&gt;</code> definitions found in <code className="font-mono text-xs">&lt;b:skin&gt;</code>.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-base-300 rounded-box">
                    <table className="table table-sm w-full text-xs">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Type</th>
                          <th>Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {validation.structure.variables.map((v, idx) => (
                          <tr key={`${v.name}-${idx}`}>
                            <td className="font-mono">{v.name}</td>
                            <td className="text-base-content/70">{v.type}</td>
                            <td className="font-mono">
                              <span className="inline-flex items-center gap-2">
                                {v.type === 'color' && (
                                  <span
                                    className="w-3 h-3 rounded-sm border border-base-300 inline-block"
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
            <aside className="card bg-base-100 border border-base-300 p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4" aria-hidden="true" />
                  <h1 className="font-display text-lg font-bold">
                    Package &amp; CLI Export
                  </h1>
                </div>
                <p className="text-xs text-base-content/70 mt-1">
                  Assemble modular sections and skin CSS into a Blogger theme XML file or export a project bundle for the Bangron CLI.
                </p>
              </div>

              <div className="space-y-3 border-t border-base-300 pt-4 text-xs">
                <div className="font-semibold">Build Options</div>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={packageOptions.minifyCss}
                    onChange={(e) =>
                      setPackageOptions((o) => ({ ...o, minifyCss: e.target.checked }))
                    }
                    className="checkbox checkbox-xs checkbox-primary"
                  />
                  <span>Minify &lt;b:skin&gt; CSS</span>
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
                    className="checkbox checkbox-xs checkbox-primary"
                  />
                  <span>Strip HTML comments</span>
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
                    className="checkbox checkbox-xs checkbox-primary"
                  />
                  <span>Include XML 1.0 declaration</span>
                </label>
              </div>

              <div className="border-t border-base-300 pt-4 space-y-2 text-xs tabular-nums">
                <div className="font-semibold">Artifact Summary</div>
                <div className="flex justify-between text-base-content/70">
                  <span>Output Size</span>
                  <span className="font-mono text-base-content">
                    {formatBytes(validation.structure.stats.totalBytes)}
                  </span>
                </div>
                <div className="flex justify-between text-base-content/70">
                  <span>Lines</span>
                  <span className="font-mono text-base-content">
                    {validation.structure.stats.lineCount}
                  </span>
                </div>
                <div className="flex justify-between text-base-content/70">
                  <span>Sections / Widgets</span>
                  <span className="font-mono text-base-content">
                    {validation.structure.stats.sectionCount} /{' '}
                    {validation.structure.stats.widgetCount}
                  </span>
                </div>
                <div className="flex justify-between text-base-content/70">
                  <span>Includables</span>
                  <span className="font-mono text-base-content">
                    {validation.structure.stats.includableCount}
                  </span>
                </div>
                <div className="flex justify-between text-base-content/70">
                  <span>Skin Variables</span>
                  <span className="font-mono text-base-content">
                    {validation.structure.stats.variableCount}
                  </span>
                </div>
              </div>

              <div className="border-t border-base-300 pt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={handleDownloadXml}
                  className="btn btn-primary btn-sm w-full gap-2"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download Theme (.xml)
                </button>
                <button
                  type="button"
                  onClick={handleCopyXml}
                  className="btn btn-outline btn-sm w-full gap-2"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied XML' : 'Copy Compiled XML'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBundleJson}
                  className="btn btn-outline btn-sm w-full gap-2"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export CLI Project (.bangron.json)
                </button>
              </div>

              <div className="border-t border-base-300 pt-4 space-y-2 text-xs">
                <div className="font-semibold">CLI Workflow</div>
                <pre className="p-2.5 rounded-box bg-neutral text-neutral-content font-mono text-[11px] overflow-x-auto leading-relaxed">
{`npm run bangron -- init my-theme
npm run bangron -- build
npm run bangron -- validate dist/theme.xml`}
                </pre>
              </div>
            </aside>

            <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold">
                  Packaged Output Preview
                </h2>
                <span className="text-xs text-base-content/60 font-mono tabular-nums">
                  {validation.valid ? 'Ready for Blogger upload' : `${errorCount} validation error(s)`}
                </span>
              </div>
              <pre className="w-full max-h-[640px] overflow-auto border border-base-300 rounded-box p-4 bg-neutral text-neutral-content text-xs leading-relaxed">
                <code>{activeXml}</code>
              </pre>
            </section>
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <section className="card bg-base-100 border border-base-300 p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-xl font-bold">
                    Panduan Penggunaan Bangron Blogger Builder
                  </h1>
                  <p className="text-sm text-base-content/70 mt-1">
                    Alat ini membantu Anda menyusun, mengecek, dan membungkus template Blogger XML memakai daisyUI 5 dan Tailwind CSS v4.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('builder')}
                  className="btn btn-neutral btn-sm whitespace-nowrap shrink-0"
                >
                  Kembali ke Builder
                </button>
              </div>
            </section>

            <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
              <h2 className="font-display text-base font-bold">
                4 Langkah Membuat Template
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="border border-base-300 rounded-box p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-primary">Langkah 1</div>
                  <h3 className="font-semibold">Pilih Preset atau Impor XML</h3>
                  <p className="text-xs text-base-content/75 leading-relaxed">
                    Mulai dari template contoh lewat menu <strong>Preset</strong> di toolbar, atau klik <strong>Import XML</strong> untuk membuka file tema Blogger yang sudah ada.
                  </p>
                </div>
                <div className="border border-base-300 rounded-box p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-primary">Langkah 2</div>
                  <h3 className="font-semibold">Susun Bagian &amp; Gaya</h3>
                  <p className="text-xs text-base-content/75 leading-relaxed">
                    Di tab <strong>Builder</strong>, atur tema daisyUI 5 di <em>Metadata &amp; Head</em>, warna di <em>Skin &amp; Variables</em>, dan komponen lewat <em>Component Library</em>.
                  </p>
                </div>
                <div className="border border-base-300 rounded-box p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-primary">Langkah 3</div>
                  <h3 className="font-semibold">Lihat Tampilan &amp; Cek Error</h3>
                  <p className="text-xs text-base-content/75 leading-relaxed">
                    Buka tab <strong>Preview</strong> untuk melihat hasilnya dengan data artikel atau katalog toko contoh, lalu cek tab <strong>Validator</strong> agar bebas error XML.
                  </p>
                </div>
                <div className="border border-base-300 rounded-box p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-primary">Langkah 4</div>
                  <h3 className="font-semibold">Unduh &amp; Upload ke Blogger</h3>
                  <p className="text-xs text-base-content/75 leading-relaxed">
                    Klik <strong>Export XML</strong> (atau buka tab <strong>Package</strong> untuk mengecilkan ukuran CSS), lalu upload file <code>.xml</code> di menu Tema Blogger.
                  </p>
                </div>
              </div>
            </section>

            <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
              <h2 className="font-display text-base font-bold">
                Fungsi Setiap Tab
              </h2>
              <div className="divide-y divide-base-300 border border-base-300 rounded-box text-xs">
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="font-semibold w-28 shrink-0">Builder</span>
                  <span className="text-base-content/75">Tempat mengedit judul template, tema daisyUI 5, variabel warna/ukuran, CSS skin, komponen siap pakai, section, dan widget.</span>
                </div>
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="font-semibold w-28 shrink-0">Preview</span>
                  <span className="text-base-content/75">Menampilkan simulasi halaman blog atau toko online pada ukuran layar Desktop, Tablet, dan HP dengan runtime Tailwind v4 + daisyUI 5.</span>
                </div>
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="font-semibold w-28 shrink-0">Validator</span>
                  <span className="text-base-content/75">Memeriksa kesalahan penulisan XML, tag yang belum ditutup, ID kembar, serta editor XML mentah jika ingin edit langsung.</span>
                </div>
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="font-semibold w-28 shrink-0">Structure</span>
                  <span className="text-base-content/75">Menampilkan peta susunan section, widget, includable, dan daftar token variabel yang terbaca dari template.</span>
                </div>
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="font-semibold w-28 shrink-0">Package</span>
                  <span className="text-base-content/75">Menggabungkan semua bagian menjadi file <code>.xml</code> final (dengan opsi minify CSS) atau file proyek CLI <code>.bangron.json</code>.</span>
                </div>
              </div>
            </section>

            <section className="card bg-base-100 border border-base-300 p-6 space-y-4">
              <h2 className="font-display text-base font-bold">
                Pemakaian Lewat Terminal (CLI)
              </h2>
              <p className="text-xs text-base-content/75 leading-relaxed">
                Jika Anda ingin menulis kode tema dengan file terpisah di komputer sendiri, jalankan perintah berikut dari folder proyek ini:
              </p>
              <pre className="p-4 rounded-box bg-neutral text-neutral-content font-mono text-xs overflow-x-auto leading-relaxed">
{`# 1. Buat folder proyek tema baru dengan file terpisah
npm run bangron -- init tema-saya

# 2. Gabungkan file di folder proyek menjadi dist/theme.xml
node bin/bangron.mjs build --minify

# 3. Atau gabungkan file hasil ekspor dari web studio
npm run bangron -- build --bundle nama-tema.bangron.json --minify

# 4. Cek apakah file XML sudah valid sebelum upload
npm run bangron -- validate dist/theme.xml`}
              </pre>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
