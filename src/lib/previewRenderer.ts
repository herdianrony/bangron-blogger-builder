import type { TemplateProject } from './bloggerEngine';

export interface MockPost {
  id: string;
  title: string;
  url: string;
  timestamp: string;
  author: string;
  firstImageUrl?: string;
  snippet: string;
  body: string;
  labels: { name: string; url: string }[];
}

export interface MockBlogContext {
  title: string;
  description: string;
  homepageUrl: string;
  languageDirection: 'ltr' | 'rtl';
  pageType: 'index' | 'item';
  activePostIndex: number;
  copyright: string;
  links: { title: string; href: string }[];
  labels: { name: string; url: string; count: number }[];
  posts: MockPost[];
}

function makeProductSvg(label: string, bg: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420" viewBox="0 0 600 420"><rect width="600" height="420" fill="${bg}"/><rect x="170" y="75" width="260" height="220" rx="16" fill="${accent}" opacity="0.16"/><rect x="210" y="105" width="180" height="160" rx="12" fill="${accent}" opacity="0.28"/><text x="300" y="345" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#0f172a" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_MOCK_BLOG: MockBlogContext = {
  title: 'Bangron Engineering Notes',
  description: 'Essays on static publishing, XML template architecture, and fast web typography.',
  homepageUrl: '#home',
  languageDirection: 'ltr',
  pageType: 'index',
  activePostIndex: 0,
  copyright: 'Copyright 2026 Bangron Engineering Notes. Powered by Blogger.',
  links: [
    { title: 'Home', href: '#home' },
    { title: 'Guides', href: '#guides' },
    { title: 'Architecture', href: '#architecture' },
    { title: 'Changelog', href: '#changelog' },
  ],
  labels: [
    { name: 'Blogger XML', url: '#label-xml', count: 8 },
    { name: 'CSS Grid', url: '#label-css', count: 5 },
    { name: 'Performance', url: '#label-perf', count: 4 },
    { name: 'SEO', url: '#label-seo', count: 6 },
  ],
  posts: [
    {
      id: 'post-1',
      title: 'Designing Modular Blogger Layouts Without Bloat',
      url: '#post-1',
      timestamp: 'December 12, 2026',
      author: 'Herdian Rony',
      snippet:
        'How separating skin variables, section layout regions, and reusable includables keeps Blogger themes maintainable.',
      body: `<p>Blogger templates compile down to a single XML document, which often tempts authors into keeping thousands of lines in one monolithic file. By organizing sections and includables into focused modules, you can validate namespaces, skin tokens, and gadget contracts before packaging.</p><p>With layout version 3, clean semantic HTML5 elements work cleanly inside <code>&lt;b:includable&gt;</code> blocks when paired with explicit <code>data:</code> bindings.</p>`,
      labels: [
        { name: 'Blogger XML', url: '#label-xml' },
        { name: 'Architecture', url: '#label-arch' },
      ],
    },
    {
      id: 'post-2',
      title: 'Tokenizing Colors and Spacing Inside b:skin',
      url: '#post-2',
      timestamp: 'December 8, 2026',
      author: 'Herdian Rony',
      snippet:
        'Using Variable declarations and CSS custom properties together for theme designer compatibility and modern styling.',
      body: `<p>Blogger Theme Designer reads <code>&lt;Variable/&gt;</code> tags from the skin CDATA block. Mapping those tokens to clean CSS rules gives readers predictable contrast and fast first-paint performance.</p>`,
      labels: [
        { name: 'CSS Grid', url: '#label-css' },
        { name: 'Performance', url: '#label-perf' },
      ],
    },
    {
      id: 'post-3',
      title: 'Pre-Upload Validation Checklist for Custom Gadgets',
      url: '#post-3',
      timestamp: 'December 2, 2026',
      author: 'Herdian Rony',
      snippet:
        'Catch duplicate widget IDs, missing main includables, and unescaped attributes locally before hitting Blogger Save.',
      body: `<p>One unclosed tag or duplicate gadget ID rejects an entire theme upload. Running automated structural checks locally removes guesswork from theme development.</p>`,
      labels: [
        { name: 'SEO', url: '#label-seo' },
        { name: 'Blogger XML', url: '#label-xml' },
      ],
    },
  ],
};

export const STORE_MOCK_BLOG: MockBlogContext = {
  title: 'Bangron Store',
  description: 'Perlengkapan kerja minimalis dan aksesori meja berkualitas · Pesan langsung via WhatsApp.',
  homepageUrl: '#katalog',
  languageDirection: 'ltr',
  pageType: 'index',
  activePostIndex: 0,
  copyright: 'Copyright 2026 Bangron Store. Pengiriman seluruh Indonesia.',
  links: [
    { title: 'Katalog', href: '#katalog' },
    { title: 'Terlaris', href: '#terlaris' },
    { title: 'Cara Pesan', href: '#cara-pesan' },
    { title: 'Kontak', href: '#kontak' },
  ],
  labels: [
    { name: 'Meja Kerja', url: '#label-meja', count: 6 },
    { name: 'Tas & Pouch', url: '#label-tas', count: 4 },
    { name: 'Ready Stock', url: '#label-ready', count: 9 },
    { name: 'Promo', url: '#label-promo', count: 2 },
  ],
  posts: [
    {
      id: 'prod-1',
      title: 'Desk Mat Kulit Sintetis — Rp 185.000',
      url: '#prod-1',
      timestamp: 'Ready Stock',
      author: 'Bangron Store',
      firstImageUrl: makeProductSvg('Desk Mat 80x40cm', '#f1f5f9', '#0f766e'),
      snippet: 'Rp 185.000 · Ukuran 80x40 cm, anti air, jahitan tepi rapi untuk setup meja kerja.',
      body: `<p><strong>Harga:</strong> Rp 185.000</p><p>Desk mat berbahan kulit sintetis premium berukuran 80 × 40 cm. Melindungi permukaan meja dari goresan mouse dan laptop dengan lapisan bawah anti-slip.</p><ul><li>Warna: Slate Charcoal / Olive</li><li>Garansi tukar baru 7 hari</li></ul>`,
      labels: [
        { name: 'Meja Kerja', url: '#label-meja' },
        { name: 'Ready Stock', url: '#label-ready' },
      ],
    },
    {
      id: 'prod-2',
      title: 'Stand Laptop Aluminium Lipat — Rp 249.000',
      url: '#prod-2',
      timestamp: 'Ready Stock',
      author: 'Bangron Store',
      firstImageUrl: makeProductSvg('Laptop Stand Alloy', '#eef2ff', '#1d4ed8'),
      snippet: 'Rp 249.000 · 6 tingkat kemiringan ergonomis, kokoh untuk laptop 11–16 inci.',
      body: `<p><strong>Harga:</strong> Rp 249.000</p><p>Stand laptop aluminium CNC ringan yang bisa dilipat rata. Membantu postur leher tetap nyaman dan menjaga sirkulasi udara bawah laptop.</p>`,
      labels: [
        { name: 'Meja Kerja', url: '#label-meja' },
        { name: 'Promo', url: '#label-promo' },
      ],
    },
    {
      id: 'prod-3',
      title: 'Tech Organizer Pouch — Rp 139.000',
      url: '#prod-3',
      timestamp: 'Ready Stock',
      author: 'Bangron Store',
      firstImageUrl: makeProductSvg('Tech Pouch Ripstop', '#ecfdf5', '#15803d'),
      snippet: 'Rp 139.000 · Bahan nylon ripstop tahan percikan air untuk charger, SSD, dan kabel.',
      body: `<p><strong>Harga:</strong> Rp 139.000</p><p>Pouch ringkas dengan sekat elastis agar kabel, adaptor charger, dan powerbank tersimpan rapi saat bepergian.</p>`,
      labels: [
        { name: 'Tas & Pouch', url: '#label-tas' },
        { name: 'Ready Stock', url: '#label-ready' },
      ],
    },
  ],
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveDotPath(scope: Record<string, unknown>, path: string): unknown {
  const parts = path.trim().split('.');
  let current: unknown = scope;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function evaluateCondition(cond: string, scope: Record<string, unknown>): boolean {
  const trimmed = cond.trim();
  if (!trimmed) return false;

  if (trimmed.includes('==')) {
    const [left, right] = trimmed.split('==').map((s) => s.trim());
    const lVal = left.startsWith('data:')
      ? resolveDotPath(scope, left.slice(5))
      : left.replace(/^['"]|['"]$/g, '');
    const rVal = right.startsWith('data:')
      ? resolveDotPath(scope, right.slice(5))
      : right.replace(/^['"]|['"]$/g, '');
    return String(lVal ?? '') === String(rVal ?? '');
  }

  if (trimmed.includes('!=')) {
    const [left, right] = trimmed.split('!=').map((s) => s.trim());
    const lVal = left.startsWith('data:')
      ? resolveDotPath(scope, left.slice(5))
      : left.replace(/^['"]|['"]$/g, '');
    const rVal = right.startsWith('data:')
      ? resolveDotPath(scope, right.slice(5))
      : right.replace(/^['"]|['"]$/g, '');
    return String(lVal ?? '') !== String(rVal ?? '');
  }

  const negated = trimmed.startsWith('!');
  const expr = negated ? trimmed.slice(1).trim() : trimmed;
  const val = expr.startsWith('data:') ? resolveDotPath(scope, expr.slice(5)) : expr;
  const truthy = Array.isArray(val) ? val.length > 0 : Boolean(val);
  return negated ? !truthy : truthy;
}

function evaluateExpression(expr: string, scope: Record<string, unknown>): string {
  const trimmed = expr.trim();
  if (!trimmed) return '';

  // Support simple string concatenation with '+' outside quotes
  const parts: string[] = [];
  let buf = '';
  let quote: string | null = null;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if ((ch === '"' || ch === "'") && trimmed[i - 1] !== '\\') {
      if (quote === ch) quote = null;
      else if (!quote) quote = ch;
      buf += ch;
    } else if (ch === '+' && !quote) {
      parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());

  return parts
    .map((part) => {
      if (part.startsWith('data:')) {
        const val = resolveDotPath(scope, part.slice(5));
        return val !== undefined && val !== null ? String(val) : '';
      }
      if (
        (part.startsWith('"') && part.endsWith('"')) ||
        (part.startsWith("'") && part.endsWith("'"))
      ) {
        return part.slice(1, -1);
      }
      return part;
    })
    .join('');
}

function renderBloggerNodes(
  nodes: NodeListOf<ChildNode> | ChildNode[],
  scope: Record<string, unknown>,
  includablesMap: Map<string, { varName?: string; element: Element }>,
  depth = 0
): string {
  if (depth > 16) return '';
  let out = '';

  const nodeArray = Array.from(nodes);
  for (const node of nodeArray) {
    if (node.nodeType === Node.TEXT_NODE) {
      out += escapeHtml(node.textContent || '');
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      continue;
    }

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (tag === 'data:title' || tag.startsWith('data:')) {
      const path = tag.slice(5);
      const val = resolveDotPath(scope, path);
      if (val !== undefined && val !== null) {
        if (path.endsWith('.body') || path === 'content') {
          out += String(val);
        } else {
          out += escapeHtml(String(val));
        }
      }
      continue;
    }

    if (tag === 'b:if') {
      const cond = el.getAttribute('cond') || '';
      const passed = evaluateCondition(cond, scope);
      const children = Array.from(el.childNodes);
      const elseIdx = children.findIndex(
        (c) => c.nodeType === Node.ELEMENT_NODE && (c as Element).tagName.toLowerCase() === 'b:else'
      );

      if (elseIdx === -1) {
        if (passed) {
          out += renderBloggerNodes(children, scope, includablesMap, depth + 1);
        }
      } else {
        const branchNodes = passed ? children.slice(0, elseIdx) : children.slice(elseIdx + 1);
        out += renderBloggerNodes(branchNodes, scope, includablesMap, depth + 1);
      }
      continue;
    }

    if (tag === 'b:else') {
      continue;
    }

    if (tag === 'b:loop') {
      const valuesAttr = el.getAttribute('values') || '';
      const varAttr = el.getAttribute('var') || 'item';
      const path = valuesAttr.startsWith('data:') ? valuesAttr.slice(5) : valuesAttr;
      const list = resolveDotPath(scope, path);
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          const nextScope = {
            ...scope,
            [varAttr]: list[i],
            i,
          };
          out += renderBloggerNodes(el.childNodes, nextScope, includablesMap, depth + 1);
        }
      }
      continue;
    }

    if (tag === 'b:include') {
      const name = el.getAttribute('name') || '';
      const dataAttr = el.getAttribute('data');
      const target = includablesMap.get(name);
      if (target) {
        const varKey = target.varName || 'data';
        let nextScope = { ...scope };
        if (dataAttr && dataAttr.startsWith('data:')) {
          const val = resolveDotPath(scope, dataAttr.slice(5));
          nextScope = { ...scope, [varKey]: val };
        } else if (dataAttr && dataAttr in scope) {
          nextScope = { ...scope, [varKey]: scope[dataAttr] };
        }
        out += renderBloggerNodes(target.element.childNodes, nextScope, includablesMap, depth + 1);
      }
      continue;
    }

    if (tag === 'b:eval') {
      const expr = el.getAttribute('expr') || '';
      out += escapeHtml(evaluateExpression(expr, scope));
      continue;
    }

    const attrs: string[] = [];
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.startsWith('expr:')) {
        const realName = attr.name.slice(5);
        const evaluated = evaluateExpression(attr.value, scope);
        attrs.push(`${realName}="${escapeHtml(evaluated)}"`);
      } else {
        attrs.push(`${attr.name}="${escapeHtml(attr.value)}"`);
      }
    }

    const attrString = attrs.length > 0 ? ' ' + attrs.join(' ') : '';
    const voidTags = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);
    if (voidTags.has(tag)) {
      out += `<${tag}${attrString} />`;
    } else {
      const inner = renderBloggerNodes(el.childNodes, scope, includablesMap, depth + 1);
      out += `<${tag}${attrString}>${inner}</${tag}>`;
    }
  }

  return out;
}

export function renderBloggerPreviewHtml(
  project: TemplateProject,
  mockBlog: MockBlogContext
): string {
  let resolvedCss = project.skinCss;
  for (const v of project.variables) {
    const token = `$(${v.name})`;
    resolvedCss = resolvedCss.split(token).join(v.value || v.defaultValue || '');
  }

  const activePost = mockBlog.posts[mockBlog.activePostIndex] ?? mockBlog.posts[0];
  const visiblePosts =
    mockBlog.pageType === 'item' && activePost ? [activePost] : mockBlog.posts;

  const baseScope: Record<string, unknown> = {
    blog: {
      title: mockBlog.title,
      pageTitle:
        mockBlog.pageType === 'item' && activePost
          ? `${activePost.title} — ${mockBlog.title}`
          : mockBlog.title,
      description: mockBlog.description,
      homepageUrl: mockBlog.homepageUrl,
      languageDirection: mockBlog.languageDirection,
      pageType: mockBlog.pageType,
    },
    title: mockBlog.title,
    description: mockBlog.description,
    copyright: mockBlog.copyright,
    posts: visiblePosts,
    post: activePost,
    links: mockBlog.links,
    labels: mockBlog.labels,
    content: '<p>Blok konten kustom HTML / pengumuman toko.</p>',
  };

  const parser = new DOMParser();

  const renderedSections = project.sections
    .map((sec) => {
      const renderedWidgets = sec.widgets
        .map((w) => {
          const includablesMap = new Map<string, { varName?: string; element: Element }>();

          for (const inc of w.includables) {
            const wrapped = `<root xmlns:b="http://www.google.com/2005/gml/b" xmlns:data="http://www.google.com/2005/gml/data" xmlns:expr="http://www.google.com/2005/gml/expr">${inc.content}</root>`;
            const doc = parser.parseFromString(wrapped, 'application/xml');
            if (!doc.querySelector('parsererror') && doc.documentElement) {
              includablesMap.set(inc.id, {
                varName: inc.varName,
                element: doc.documentElement,
              });
            }
          }

          const widgetScope: Record<string, unknown> = {
            ...baseScope,
            title: w.title || (w.type === 'Header' ? mockBlog.title : w.type),
            ...(w.type === 'Header'
              ? { title: mockBlog.title, description: mockBlog.description }
              : {}),
          };

          const mainInc = includablesMap.get('main');
          const innerHtml = mainInc
            ? renderBloggerNodes(mainInc.element.childNodes, widgetScope, includablesMap)
            : `<div style="padding:8px;border:1px dashed #cbd5e1;font-size:12px;color:#64748b;">Widget ${escapeHtml(
                w.id
              )} (${escapeHtml(w.type)})</div>`;

          return `<div class="widget ${escapeHtml(w.type)}" id="${escapeHtml(
            w.id
          )}">${innerHtml}</div>`;
        })
        .join('\n');

      return `<div class="section ${escapeHtml(sec.className)}" id="${escapeHtml(
        sec.id
      )}">${renderedWidgets}</div>`;
    })
    .join('\n');

  // Preserve Tailwind v4 / daisyUI CDN scripts & stylesheets while stripping inline scripts
  const safeHead = project.headMarkup
    .replace(/<script(?![^>]*src=["']https:\/\/cdn\.jsdelivr\.net\/npm\/@tailwindcss\/browser@4["'])[\s\S]*?<\/script>/gi, '')
    .replace(/<link([^>]*?)\/>/gi, '<link$1>')
    .replace(/&amp;/g, '&');

  const themeAttr = project.daisyTheme
    ? ` data-theme="${escapeHtml(project.daisyTheme)}"`
    : ' data-theme="light"';

  return `<!doctype html>
<html dir="${mockBlog.languageDirection}"${themeAttr}>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(mockBlog.title)}</title>
  ${safeHead}
  <style>
    ${resolvedCss}
  </style>
</head>
<body class="min-h-screen bg-base-200/40 text-base-content">
  <div class="site-shell max-w-5xl mx-auto px-4 py-6">
    ${renderedSections}
  </div>
</body>
</html>`;
}
