export interface SkinVariable {
  name: string;
  description: string;
  type: 'color' | 'font' | 'length' | 'string' | 'url';
  defaultValue: string;
  value: string;
}

export interface BloggerIncludable {
  id: string;
  varName?: string;
  content: string;
}

export interface BloggerWidget {
  id: string;
  type: string;
  title: string;
  locked: boolean;
  includables: BloggerIncludable[];
}

export interface BloggerSection {
  id: string;
  className: string;
  showaddelement: 'yes' | 'no';
  maxwidgets?: string;
  widgets: BloggerWidget[];
}

export const DEFAULT_STYLING_HEAD = `<link href='https://cdn.jsdelivr.net/npm/daisyui@5' rel='stylesheet' type='text/css'/>
<script src='https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4'></script>
<link href='https://cdn.jsdelivr.net/npm/daisyui@5/themes.css' rel='stylesheet' type='text/css'/>`;

export interface TemplateProject {
  id: string;
  name: string;
  author: string;
  description: string;
  layoutsVersion: '2' | '3';
  daisyTheme?: string;
  headMarkup: string;
  variables: SkinVariable[];
  skinCss: string;
  sections: BloggerSection[];
}

export interface PackageOptions {
  minifyCss: boolean;
  stripHtmlComments: boolean;
  includeXmlDeclaration: boolean;
}

export interface PackageStats {
  totalBytes: number;
  lineCount: number;
  sectionCount: number;
  widgetCount: number;
  includableCount: number;
  variableCount: number;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface ValidationDiagnostic {
  id: string;
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  location: string;
  line?: number;
}

export interface ParsedStructure {
  wellFormed: boolean;
  hasBloggerNamespaces: boolean;
  hasSkin: boolean;
  hasAllHeadContent: boolean;
  variables: SkinVariable[];
  sections: {
    id: string;
    className: string;
    showaddelement: string;
    widgets: {
      id: string;
      type: string;
      title: string;
      locked: string;
      includables: string[];
    }[];
  }[];
  stats: PackageStats;
}

export interface ValidationResult {
  valid: boolean;
  diagnostics: ValidationDiagnostic[];
  structure: ParsedStructure;
}

const KNOWN_WIDGET_TYPES = new Set([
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
  'FollowByEmail',
  'ContactForm',
  'LinkList',
  'BlogSearch',
  'Subscribe',
  'Feed',
]);

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function minifyCssString(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function compileBloggerXml(
  project: TemplateProject,
  options: PackageOptions
): { xml: string; stats: PackageStats } {
  const variableLines = project.variables.map(
    (v) =>
      `<Variable name="${escapeXmlAttr(v.name)}" description="${escapeXmlAttr(
        v.description
      )}" type="${escapeXmlAttr(v.type)}" default="${escapeXmlAttr(
        v.defaultValue
      )}" value="${escapeXmlAttr(v.value)}"/>`
  );

  const cssBody = options.minifyCss
    ? minifyCssString(project.skinCss)
    : project.skinCss.trim();

  const skinBlock = [
    '  <b:skin><![CDATA[',
    variableLines.length > 0 ? '/* Theme Variables\n' + variableLines.join('\n') + '\n*/\n' : '',
    cssBody,
    '  ]]></b:skin>',
  ]
    .filter(Boolean)
    .join('\n');

  const sectionsBlock = project.sections
    .map((sec) => {
      const maxAttr = sec.maxwidgets ? ` maxwidgets='${escapeXmlAttr(sec.maxwidgets)}'` : '';
      const widgetsXml = sec.widgets
        .map((w) => {
          const includablesXml = w.includables
            .map((inc) => {
              const varAttr = inc.varName ? ` var='${escapeXmlAttr(inc.varName)}'` : '';
              const content = options.stripHtmlComments
                ? inc.content.replace(/<!--[\s\S]*?-->/g, '').trim()
                : inc.content.trim();
              return [
                `        <b:includable id='${escapeXmlAttr(inc.id)}'${varAttr}>`,
                content
                  .split('\n')
                  .map((line) => `          ${line}`)
                  .join('\n'),
                `        </b:includable>`,
              ].join('\n');
            })
            .join('\n');

          return [
            `      <b:widget id='${escapeXmlAttr(w.id)}' locked='${
              w.locked ? 'true' : 'false'
            }' title='${escapeXmlAttr(w.title)}' type='${escapeXmlAttr(w.type)}'>`,
            includablesXml,
            `      </b:widget>`,
          ].join('\n');
        })
        .join('\n');

      return [
        `    <b:section class='${escapeXmlAttr(sec.className)}' id='${escapeXmlAttr(
          sec.id
        )}' showaddelement='${sec.showaddelement}'${maxAttr}>`,
        widgetsXml,
        `    </b:section>`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  const headExtra = project.headMarkup
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => `  ${line}`)
    .join('\n');

  const themeAttr = project.daisyTheme
    ? ` data-theme='${escapeXmlAttr(project.daisyTheme)}'`
    : '';

  const parts: string[] = [];
  if (options.includeXmlDeclaration) {
    parts.push(`<?xml version="1.0" encoding="UTF-8" ?>`);
  }
  parts.push(`<!DOCTYPE html>`);
  parts.push(
    `<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='${project.layoutsVersion}' b:responsive='true' b:templateVersion='1.3.0'${themeAttr} expr:dir='data:blog.languageDirection' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>`
  );
  parts.push(`<head>`);
  parts.push(`  <meta charset='utf-8'/>`);
  parts.push(`  <meta content='width=device-width, initial-scale=1' name='viewport'/>`);
  parts.push(`  <b:include data='blog' name='all-head-content'/>`);
  parts.push(`  <title><data:blog.pageTitle/></title>`);
  if (headExtra) {
    parts.push(headExtra);
  }
  parts.push(skinBlock);
  parts.push(`</head>`);
  parts.push(`<body>`);
  if (!options.stripHtmlComments) {
    parts.push(`  <!-- Built with Bangron Blogger Builder: ${escapeXmlAttr(project.name)} -->`);
  }
  parts.push(`  <div class='site-shell max-w-5xl mx-auto px-4 py-6'>`);
  parts.push(sectionsBlock);
  parts.push(`  </div>`);
  parts.push(`</body>`);
  parts.push(`</html>`);

  const xml = parts.join('\n') + '\n';

  const widgetCount = project.sections.reduce((acc, s) => acc + s.widgets.length, 0);
  const includableCount = project.sections.reduce(
    (acc, s) => acc + s.widgets.reduce((wAcc, w) => wAcc + w.includables.length, 0),
    0
  );

  return {
    xml,
    stats: {
      totalBytes: new TextEncoder().encode(xml).length,
      lineCount: xml.split('\n').length,
      sectionCount: project.sections.length,
      widgetCount,
      includableCount,
      variableCount: project.variables.length,
    },
  };
}

function findLineForSubstring(xml: string, needle: string): number | undefined {
  const idx = xml.indexOf(needle);
  if (idx === -1) return undefined;
  return xml.slice(0, idx).split('\n').length;
}

export function validateBloggerXml(xml: string): ValidationResult {
  const diagnostics: ValidationDiagnostic[] = [];
  const trimmed = xml.trim();

  if (!trimmed) {
    return {
      valid: false,
      diagnostics: [
        {
          id: 'empty',
          severity: 'error',
          code: 'XML_EMPTY',
          message: 'Template XML is empty. Load a preset or enter Blogger XML markup.',
          location: 'Document',
          line: 1,
        },
      ],
      structure: {
        wellFormed: false,
        hasBloggerNamespaces: false,
        hasSkin: false,
        hasAllHeadContent: false,
        variables: [],
        sections: [],
        stats: {
          totalBytes: 0,
          lineCount: 0,
          sectionCount: 0,
          widgetCount: 0,
          includableCount: 0,
          variableCount: 0,
        },
      },
    };
  }

  // Strip <!DOCTYPE html> for strict XML DOMParser compatibility (Blogger XML allows HTML5 doctype before <html>)
  const xmlForParser = xml.replace(/<!DOCTYPE\s+html[^>]*>/i, '');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlForParser, 'application/xml');
  const parserError = doc.querySelector('parsererror');

  if (parserError) {
    const errText = parserError.textContent || 'Malformed XML syntax.';
    const lineMatch = errText.match(/line\s+(\d+)/i);
    const lineNum = lineMatch ? parseInt(lineMatch[1], 10) : undefined;
    diagnostics.push({
      id: 'xml-parse-error',
      severity: 'error',
      code: 'XML_SYNTAX_ERROR',
      message: errText.replace(/\s+/g, ' ').trim(),
      location: lineNum ? `Line ${lineNum}` : 'XML Parser',
      line: lineNum,
    });

    return {
      valid: false,
      diagnostics,
      structure: {
        wellFormed: false,
        hasBloggerNamespaces: false,
        hasSkin: false,
        hasAllHeadContent: false,
        variables: [],
        sections: [],
        stats: {
          totalBytes: new TextEncoder().encode(xml).length,
          lineCount: xml.split('\n').length,
          sectionCount: 0,
          widgetCount: 0,
          includableCount: 0,
          variableCount: 0,
        },
      },
    };
  }

  const root = doc.documentElement;
  if (!root || root.localName.toLowerCase() !== 'html') {
    diagnostics.push({
      id: 'root-html',
      severity: 'error',
      code: 'ROOT_ELEMENT',
      message: 'Root element must be <html>.',
      location: 'Root',
      line: 1,
    });
  }

  const xmlnsB = root?.getAttribute('xmlns:b');
  const xmlnsData = root?.getAttribute('xmlns:data');
  const xmlnsExpr = root?.getAttribute('xmlns:expr');
  const hasBloggerNamespaces = Boolean(xmlnsB && xmlnsData && xmlnsExpr);

  if (!xmlnsB || !xmlnsB.includes('google.com/2005/gml/b')) {
    diagnostics.push({
      id: 'ns-b',
      severity: 'error',
      code: 'MISSING_NS_B',
      message: "Missing or invalid xmlns:b='http://www.google.com/2005/gml/b' namespace on <html>.",
      location: '<html>',
      line: findLineForSubstring(xml, '<html'),
    });
  }
  if (!xmlnsData || !xmlnsData.includes('google.com/2005/gml/data')) {
    diagnostics.push({
      id: 'ns-data',
      severity: 'warning',
      code: 'MISSING_NS_DATA',
      message: "Missing xmlns:data='http://www.google.com/2005/gml/data' namespace on <html>.",
      location: '<html>',
      line: findLineForSubstring(xml, '<html'),
    });
  }
  if (!xmlnsExpr || !xmlnsExpr.includes('google.com/2005/gml/expr')) {
    diagnostics.push({
      id: 'ns-expr',
      severity: 'warning',
      code: 'MISSING_NS_EXPR',
      message: "Missing xmlns:expr='http://www.google.com/2005/gml/expr' namespace on <html>.",
      location: '<html>',
      line: findLineForSubstring(xml, '<html'),
    });
  }

  const head = doc.getElementsByTagName('head')[0];
  const body = doc.getElementsByTagName('body')[0];

  if (!head) {
    diagnostics.push({
      id: 'missing-head',
      severity: 'error',
      code: 'MISSING_HEAD',
      message: 'Template must include a <head> element.',
      location: 'Document',
    });
  }
  if (!body) {
    diagnostics.push({
      id: 'missing-body',
      severity: 'error',
      code: 'MISSING_BODY',
      message: 'Template must include a <body> element.',
      location: 'Document',
    });
  }

  // Head checks
  const titleEl = head?.getElementsByTagName('title')[0];
  if (!titleEl) {
    diagnostics.push({
      id: 'missing-title',
      severity: 'warning',
      code: 'MISSING_TITLE',
      message: 'Missing <title> tag in <head>. Recommended: <title><data:blog.pageTitle/></title>.',
      location: '<head>',
      line: findLineForSubstring(xml, '<head'),
    });
  }

  const includes = Array.from(doc.getElementsByTagName('b:include'));
  const hasAllHeadContent = includes.some((el) => el.getAttribute('name') === 'all-head-content');
  if (!hasAllHeadContent) {
    diagnostics.push({
      id: 'missing-all-head',
      severity: 'warning',
      code: 'MISSING_ALL_HEAD_CONTENT',
      message: "Missing <b:include data='blog' name='all-head-content'/> inside <head>.",
      location: '<head>',
      line: findLineForSubstring(xml, '<head'),
    });
  }

  // Skin & Variable checks
  const skinEl = doc.getElementsByTagName('b:skin')[0];
  const hasSkin = Boolean(skinEl);
  const extractedVariables: SkinVariable[] = [];

  if (!skinEl) {
    diagnostics.push({
      id: 'missing-skin',
      severity: 'error',
      code: 'MISSING_SKIN',
      message: 'Blogger templates require a <b:skin><![CDATA[ ... ]]></b:skin> block in <head>.',
      location: '<head>',
      line: findLineForSubstring(xml, '<head'),
    });
  } else {
    const skinRaw = skinEl.textContent || '';
    if (!/<b:skin[^>]*>\s*<!\[CDATA\[/i.test(xml)) {
      diagnostics.push({
        id: 'skin-cdata',
        severity: 'warning',
        code: 'SKIN_NO_CDATA',
        message: '<b:skin> should wrap CSS and <Variable> declarations inside <![CDATA[ ... ]]>.',
        location: '<b:skin>',
        line: findLineForSubstring(xml, '<b:skin'),
      });
    }

    const varRegex = /<Variable\s+([^>]+?)\/?>/g;
    const seenVars = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = varRegex.exec(skinRaw)) !== null) {
      const attrsStr = match[1];
      const getAttr = (key: string) => {
        const m = attrsStr.match(new RegExp(`${key}=["']([^"']*)["']`));
        return m ? m[1] : '';
      };
      const name = getAttr('name');
      const description = getAttr('description');
      const type = (getAttr('type') || 'string') as SkinVariable['type'];
      const defaultValue = getAttr('default');
      const value = getAttr('value');

      if (!name) {
        diagnostics.push({
          id: `var-noname-${extractedVariables.length}`,
          severity: 'error',
          code: 'VARIABLE_MISSING_NAME',
          message: 'A <Variable> declaration in <b:skin> is missing its name attribute.',
          location: '<b:skin>',
        });
      } else if (seenVars.has(name)) {
        diagnostics.push({
          id: `var-dup-${name}`,
          severity: 'warning',
          code: 'DUPLICATE_VARIABLE',
          message: `Duplicate <Variable name="${name}"/> found in <b:skin>.`,
          location: '<b:skin>',
        });
      } else {
        seenVars.add(name);
      }

      extractedVariables.push({ name, description, type, defaultValue, value });
    }

    // Check $(varName) references inside skin CSS
    const refRegex = /\$\(([a-zA-Z0-9_.-]+)\)/g;
    let refMatch: RegExpExecArray | null;
    const warnedMissingRefs = new Set<string>();
    while ((refMatch = refRegex.exec(skinRaw)) !== null) {
      const token = refMatch[1];
      if (!seenVars.has(token) && !warnedMissingRefs.has(token)) {
        warnedMissingRefs.add(token);
        diagnostics.push({
          id: `var-unref-${token}`,
          severity: 'warning',
          code: 'UNDECLARED_SKIN_VAR',
          message: `Skin CSS references $(${token}) which has no matching <Variable name="${token}"/>.`,
          location: '<b:skin>',
          line: findLineForSubstring(xml, `$(${token})`),
        });
      }
    }
  }

  // Section & Widget checks
  const sectionEls = Array.from(doc.getElementsByTagName('b:section'));
  if (sectionEls.length === 0) {
    diagnostics.push({
      id: 'no-sections',
      severity: 'error',
      code: 'NO_SECTIONS',
      message: 'Template must define at least one <b:section> inside <body>.',
      location: '<body>',
      line: findLineForSubstring(xml, '<body'),
    });
  }

  const seenSectionIds = new Set<string>();
  const seenWidgetIds = new Set<string>();
  const parsedSections: ParsedStructure['sections'] = [];
  let totalWidgets = 0;
  let totalIncludables = 0;

  for (const secEl of sectionEls) {
    const secId = secEl.getAttribute('id') || '';
    const secClass = secEl.getAttribute('class') || '';
    const showAdd = secEl.getAttribute('showaddelement') || 'yes';
    const secLine = secId ? findLineForSubstring(xml, `id='${secId}'`) ?? findLineForSubstring(xml, `id="${secId}"`) : findLineForSubstring(xml, '<b:section');

    if (!secId) {
      diagnostics.push({
        id: `sec-noid-${parsedSections.length}`,
        severity: 'error',
        code: 'SECTION_MISSING_ID',
        message: '<b:section> is missing a required unique id attribute.',
        location: '<b:section>',
        line: secLine,
      });
    } else if (seenSectionIds.has(secId)) {
      diagnostics.push({
        id: `sec-dup-${secId}`,
        severity: 'error',
        code: 'DUPLICATE_SECTION_ID',
        message: `Duplicate <b:section id="${secId}"> detected. Section IDs must be unique.`,
        location: `Section #${secId}`,
        line: secLine,
      });
    } else {
      seenSectionIds.add(secId);
    }

    if (!secClass) {
      diagnostics.push({
        id: `sec-noclass-${secId || parsedSections.length}`,
        severity: 'warning',
        code: 'SECTION_MISSING_CLASS',
        message: `<b:section id="${secId || '?'}"> has no class attribute (Blogger Layout editor expects class).`,
        location: `Section #${secId || '?'}`,
        line: secLine,
      });
    }

    const nestedSection = secEl.getElementsByTagName('b:section');
    if (nestedSection.length > 0) {
      diagnostics.push({
        id: `sec-nested-${secId}`,
        severity: 'error',
        code: 'NESTED_SECTION',
        message: `<b:section id="${secId}"> cannot contain nested <b:section> elements.`,
        location: `Section #${secId}`,
        line: secLine,
      });
    }

    const widgetEls = Array.from(secEl.children).filter(
      (c) => c.tagName.toLowerCase() === 'b:widget'
    );

    const parsedWidgets: ParsedStructure['sections'][number]['widgets'] = [];

    for (const wEl of widgetEls) {
      totalWidgets++;
      const wId = wEl.getAttribute('id') || '';
      const wType = wEl.getAttribute('type') || '';
      const wTitle = wEl.getAttribute('title') || '';
      const wLocked = wEl.getAttribute('locked') || 'false';
      const wLine = wId
        ? findLineForSubstring(xml, `id='${wId}'`) ?? findLineForSubstring(xml, `id="${wId}"`)
        : secLine;

      if (!wId) {
        diagnostics.push({
          id: `w-noid-${totalWidgets}`,
          severity: 'error',
          code: 'WIDGET_MISSING_ID',
          message: `<b:widget> inside section "${secId}" is missing a required id attribute.`,
          location: `Section #${secId}`,
          line: wLine,
        });
      } else if (seenWidgetIds.has(wId)) {
        diagnostics.push({
          id: `w-dup-${wId}`,
          severity: 'error',
          code: 'DUPLICATE_WIDGET_ID',
          message: `Duplicate <b:widget id="${wId}"> detected. Widget IDs must be globally unique.`,
          location: `Widget #${wId}`,
          line: wLine,
        });
      } else {
        seenWidgetIds.add(wId);
      }

      if (!wType) {
        diagnostics.push({
          id: `w-notype-${wId || totalWidgets}`,
          severity: 'error',
          code: 'WIDGET_MISSING_TYPE',
          message: `<b:widget id="${wId || '?'}"> is missing a required type attribute.`,
          location: `Widget #${wId || '?'}`,
          line: wLine,
        });
      } else if (!KNOWN_WIDGET_TYPES.has(wType)) {
        diagnostics.push({
          id: `w-unktype-${wId}`,
          severity: 'info',
          code: 'CUSTOM_WIDGET_TYPE',
          message: `Widget "${wId}" uses non-standard type "${wType}". Verify Blogger supports this gadget type.`,
          location: `Widget #${wId}`,
          line: wLine,
        });
      }

      const incEls = Array.from(wEl.children).filter(
        (c) => c.tagName.toLowerCase() === 'b:includable'
      );
      const incIds: string[] = [];
      const seenIncIds = new Set<string>();

      for (const incEl of incEls) {
        totalIncludables++;
        const incId = incEl.getAttribute('id') || '';
        if (!incId) {
          diagnostics.push({
            id: `inc-noid-${totalIncludables}`,
            severity: 'error',
            code: 'INCLUDABLE_MISSING_ID',
            message: `<b:includable> in widget "${wId}" is missing an id attribute.`,
            location: `Widget #${wId}`,
            line: wLine,
          });
        } else if (seenIncIds.has(incId)) {
          diagnostics.push({
            id: `inc-dup-${wId}-${incId}`,
            severity: 'error',
            code: 'DUPLICATE_INCLUDABLE_ID',
            message: `Duplicate <b:includable id="${incId}"> inside widget "${wId}".`,
            location: `Widget #${wId}`,
            line: wLine,
          });
        } else {
          seenIncIds.add(incId);
          incIds.push(incId);
        }
      }

      if (incEls.length > 0 && !seenIncIds.has('main')) {
        diagnostics.push({
          id: `w-nomain-${wId}`,
          severity: 'warning',
          code: 'WIDGET_MISSING_MAIN_INCLUDABLE',
          message: `Widget "${wId}" defines custom includables without an id='main' entry point.`,
          location: `Widget #${wId}`,
          line: wLine,
        });
      }

      parsedWidgets.push({
        id: wId || `(unnamed-${totalWidgets})`,
        type: wType || 'Unknown',
        title: wTitle,
        locked: wLocked,
        includables: incIds,
      });
    }

    parsedSections.push({
      id: secId || `(unnamed-${parsedSections.length + 1})`,
      className: secClass,
      showaddelement: showAdd,
      widgets: parsedWidgets,
    });
  }

  // Check orphan widgets outside any b:section
  const allWidgets = Array.from(doc.getElementsByTagName('b:widget'));
  for (const wEl of allWidgets) {
    if (!wEl.parentElement || wEl.parentElement.tagName.toLowerCase() !== 'b:section') {
      const wId = wEl.getAttribute('id') || '?';
      diagnostics.push({
        id: `w-orphan-${wId}`,
        severity: 'error',
        code: 'ORPHAN_WIDGET',
        message: `<b:widget id="${wId}"> must be a direct child of a <b:section>.`,
        location: `Widget #${wId}`,
        line: findLineForSubstring(xml, wId),
      });
    }
  }

  // Deep Blogger expression, loop, conditional, and include checks
  const BUILTIN_INCLUDES = new Set([
    'all-head-content',
    'quickedit',
    'super.main',
    'nextprev',
    'postMetadataJSON',
    'iframeComments',
    'mobile-index-post',
  ]);

  const ifEls = Array.from(doc.getElementsByTagName('b:if'));
  ifEls.forEach((el, idx) => {
    const cond = el.getAttribute('cond');
    if (!cond || !cond.trim()) {
      diagnostics.push({
        id: `bif-nocond-${idx}`,
        severity: 'error',
        code: 'B_IF_MISSING_COND',
        message: '<b:if> requires a non-empty cond="..." expression attribute.',
        location: '<b:if>',
        line: findLineForSubstring(xml, '<b:if'),
      });
    }
  });

  const elseEls = Array.from(doc.getElementsByTagName('b:else'));
  elseEls.forEach((el, idx) => {
    const parentTag = el.parentElement?.tagName.toLowerCase();
    if (parentTag !== 'b:if') {
      diagnostics.push({
        id: `belse-orphan-${idx}`,
        severity: 'error',
        code: 'ORPHAN_B_ELSE',
        message: '<b:else/> must be a direct child of <b:if>.',
        location: '<b:else>',
        line: findLineForSubstring(xml, '<b:else'),
      });
    }
  });

  const loopEls = Array.from(doc.getElementsByTagName('b:loop'));
  loopEls.forEach((el, idx) => {
    const values = el.getAttribute('values');
    const varName = el.getAttribute('var');
    if (!values || !values.trim()) {
      diagnostics.push({
        id: `bloop-noval-${idx}`,
        severity: 'error',
        code: 'B_LOOP_MISSING_VALUES',
        message: '<b:loop> requires a values="..." attribute (for example values="data:posts").',
        location: '<b:loop>',
        line: findLineForSubstring(xml, '<b:loop'),
      });
    }
    if (!varName || !varName.trim()) {
      diagnostics.push({
        id: `bloop-novar-${idx}`,
        severity: 'error',
        code: 'B_LOOP_MISSING_VAR',
        message: '<b:loop> requires a var="..." iterator variable name.',
        location: '<b:loop>',
        line: findLineForSubstring(xml, '<b:loop'),
      });
    }
  });

  // Check b:include targets inside each widget
  for (const wEl of allWidgets) {
    const wId = wEl.getAttribute('id') || '?';
    const localIncludables = new Set(
      Array.from(wEl.children)
        .filter((c) => c.tagName.toLowerCase() === 'b:includable')
        .map((c) => c.getAttribute('id') || '')
        .filter(Boolean)
    );
    const widgetIncludes = Array.from(wEl.getElementsByTagName('b:include'));
    widgetIncludes.forEach((inc, idx) => {
      const targetName = inc.getAttribute('name') || '';
      if (!targetName) {
        diagnostics.push({
          id: `binc-noname-${wId}-${idx}`,
          severity: 'error',
          code: 'B_INCLUDE_MISSING_NAME',
          message: `<b:include> inside widget "${wId}" is missing a name attribute.`,
          location: `Widget #${wId}`,
        });
      } else if (!localIncludables.has(targetName) && !BUILTIN_INCLUDES.has(targetName)) {
        diagnostics.push({
          id: `binc-missing-${wId}-${targetName}`,
          severity: 'warning',
          code: 'UNRESOLVED_B_INCLUDE',
          message: `<b:include name="${targetName}"/> in widget "${wId}" has no matching <b:includable id="${targetName}">.`,
          location: `Widget #${wId}`,
          line: findLineForSubstring(xml, `name='${targetName}'`) ?? findLineForSubstring(xml, `name="${targetName}"`),
        });
      }
    });
  }

  // Check empty expr:* attributes
  const allElements = Array.from(doc.getElementsByTagName('*'));
  allElements.forEach((el, idx) => {
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.startsWith('expr:') && !attr.value.trim()) {
        diagnostics.push({
          id: `expr-empty-${idx}-${attr.name}`,
          severity: 'error',
          code: 'EMPTY_EXPR_ATTRIBUTE',
          message: `Attribute ${attr.name} on <${el.tagName}> cannot be empty.`,
          location: `<${el.tagName}>`,
        });
      }
    }
  });

  const hasErrors = diagnostics.some((d) => d.severity === 'error');

  return {
    valid: !hasErrors,
    diagnostics,
    structure: {
      wellFormed: true,
      hasBloggerNamespaces,
      hasSkin,
      hasAllHeadContent,
      variables: extractedVariables,
      sections: parsedSections,
      stats: {
        totalBytes: new TextEncoder().encode(xml).length,
        lineCount: xml.split('\n').length,
        sectionCount: parsedSections.length,
        widgetCount: totalWidgets,
        includableCount: totalIncludables,
        variableCount: extractedVariables.length,
      },
    },
  };
}

export function parseXmlIntoProject(xml: string, fallbackName = 'Imported Template'): TemplateProject | null {
  const xmlForParser = xml.replace(/<!DOCTYPE\s+html[^>]*>/i, '');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlForParser, 'application/xml');
  if (doc.querySelector('parsererror')) return null;

  const root = doc.documentElement;
  const layoutsVersion = root?.getAttribute('b:layoutsVersion') === '2' ? '2' : '3';
  const skinEl = doc.getElementsByTagName('b:skin')[0];
  const skinRaw = skinEl?.textContent || '';

  const variables: SkinVariable[] = [];
  const varRegex = /<Variable\s+([^>]+?)\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = varRegex.exec(skinRaw)) !== null) {
    const attrsStr = match[1];
    const getAttr = (key: string) => {
      const m = attrsStr.match(new RegExp(`${key}=["']([^"']*)["']`));
      return m ? m[1] : '';
    };
    variables.push({
      name: getAttr('name') || `var_${variables.length + 1}`,
      description: getAttr('description'),
      type: (getAttr('type') || 'string') as SkinVariable['type'],
      defaultValue: getAttr('default'),
      value: getAttr('value'),
    });
  }

  // Remove the Variable comment block from skinCss so it doesn't duplicate on recompile
  const cleanedCss = skinRaw
    .replace(/\/\*\s*Theme Variables[\s\S]*?\*\//g, '')
    .replace(/<Variable\s+[^>]+?\/?>/g, '')
    .trim();

  const serializer = new XMLSerializer();
  const sectionEls = Array.from(doc.getElementsByTagName('b:section'));
  const sections: BloggerSection[] = sectionEls.map((secEl, idx) => {
    const widgetEls = Array.from(secEl.children).filter(
      (c) => c.tagName.toLowerCase() === 'b:widget'
    );
    const widgets: BloggerWidget[] = widgetEls.map((wEl, wIdx) => {
      const incEls = Array.from(wEl.children).filter(
        (c) => c.tagName.toLowerCase() === 'b:includable'
      );
      const includables: BloggerIncludable[] = incEls.map((incEl, iIdx) => {
        const inner = Array.from(incEl.childNodes)
          .map((n) => (n.nodeType === Node.TEXT_NODE ? n.textContent || '' : serializer.serializeToString(n)))
          .join('')
          .trim();
        return {
          id: incEl.getAttribute('id') || (iIdx === 0 ? 'main' : `part-${iIdx}`),
          varName: incEl.getAttribute('var') || undefined,
          content: inner,
        };
      });

      return {
        id: wEl.getAttribute('id') || `Widget${wIdx + 1}`,
        type: wEl.getAttribute('type') || 'HTML',
        title: wEl.getAttribute('title') || '',
        locked: wEl.getAttribute('locked') === 'true',
        includables,
      };
    });

    return {
      id: secEl.getAttribute('id') || `section-${idx + 1}`,
      className: secEl.getAttribute('class') || 'section',
      showaddelement: secEl.getAttribute('showaddelement') === 'no' ? 'no' : 'yes',
      maxwidgets: secEl.getAttribute('maxwidgets') || undefined,
      widgets,
    };
  });

  return {
    id: `imported-${Date.now()}`,
    name: fallbackName,
    author: 'Imported XML',
    description: 'Parsed from Blogger XML source.',
    layoutsVersion,
    headMarkup: '',
    variables,
    skinCss: cleanedCss,
    sections,
  };
}
