#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const command = args[0];

function printUsage() {
  console.log(`Bangron Blogger Builder CLI

Usage:
  bangron init [directory]           Scaffold a modular Blogger theme project
  bangron build [--minify] [--bundle file.bangron.json]
                                     Compile modular files or exported bundle to dist/theme.xml
  bangron validate <file.xml>        Validate Blogger XML namespaces, sections, widgets, and tags
`);
}

function escapeXmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function compileFromBundle(bundle, minify) {
  const project = bundle.project || bundle;
  const opts = bundle.packageOptions || {};
  const shouldMinify = minify || Boolean(opts.minifyCss);

  const vars = (project.variables || []).map(
    (v) =>
      `<Variable name="${escapeXmlAttr(v.name)}" description="${escapeXmlAttr(
        v.description || ''
      )}" type="${escapeXmlAttr(v.type || 'string')}" default="${escapeXmlAttr(
        v.defaultValue || ''
      )}" value="${escapeXmlAttr(v.value || '')}"/>`
  );

  const css = shouldMinify ? minifyCss(project.skinCss || '') : (project.skinCss || '').trim();
  const skinBlock = [
    '  <b:skin><![CDATA[',
    vars.length > 0 ? `/* Theme Variables\n${vars.join('\n')}\n*/\n` : '',
    css,
    '  ]]></b:skin>',
  ]
    .filter(Boolean)
    .join('\n');

  const sectionsBlock = (project.sections || [])
    .map((sec) => {
      const maxAttr = sec.maxwidgets ? ` maxwidgets='${escapeXmlAttr(sec.maxwidgets)}'` : '';
      const widgets = (sec.widgets || [])
        .map((w) => {
          const incs = (w.includables || [])
            .map((inc) => {
              const varAttr = inc.varName ? ` var='${escapeXmlAttr(inc.varName)}'` : '';
              return `        <b:includable id='${escapeXmlAttr(inc.id)}'${varAttr}>\n${inc.content
                .trim()
                .split('\n')
                .map((l) => `          ${l}`)
                .join('\n')}\n        </b:includable>`;
            })
            .join('\n');
          return `      <b:widget id='${escapeXmlAttr(w.id)}' locked='${
            w.locked ? 'true' : 'false'
          }' title='${escapeXmlAttr(w.title || '')}' type='${escapeXmlAttr(
            w.type
          )}'>\n${incs}\n      </b:widget>`;
        })
        .join('\n');
      return `    <b:section class='${escapeXmlAttr(sec.className)}' id='${escapeXmlAttr(
        sec.id
      )}' showaddelement='${sec.showaddelement || 'yes'}'${maxAttr}>\n${widgets}\n    </b:section>`;
    })
    .join('\n\n');

  const headExtra = (project.headMarkup || '')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => `  ${l}`)
    .join('\n');

  const themeAttr = project.daisyTheme
    ? ` data-theme='${escapeXmlAttr(project.daisyTheme)}'`
    : ` data-theme='light'`;

  return [
    '<?xml version="1.0" encoding="UTF-8" ?>',
    '<!DOCTYPE html>',
    `<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='${
      project.layoutsVersion || '3'
    }' b:responsive='true' b:templateVersion='1.3.0'${themeAttr} expr:dir='data:blog.languageDirection' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>`,
    '<head>',
    "  <meta charset='utf-8'/>",
    "  <meta content='width=device-width, initial-scale=1' name='viewport'/>",
    "  <b:include data='blog' name='all-head-content'/>",
    '  <title><data:blog.pageTitle/></title>',
    headExtra,
    skinBlock,
    '</head>',
    '<body>',
    "  <div class='site-shell max-w-5xl mx-auto px-4 py-6'>",
    sectionsBlock,
    '  </div>',
    '</body>',
    '</html>',
  ]
    .filter(Boolean)
    .join('\n') + '\n';
}

function cmdInit(targetDir) {
  const dir = path.resolve(process.cwd(), targetDir || 'blogger-theme');
  fs.mkdirSync(path.join(dir, 'src', 'sections'), { recursive: true });

  fs.writeFileSync(
    path.join(dir, 'theme.config.json'),
    JSON.stringify(
      {
        name: 'Bangron Starter Theme',
        author: 'Bangron Builder',
        layoutsVersion: '3',
        daisyTheme: 'light',
        sectionsOrder: ['header.xml', 'main.xml', 'footer.xml'],
      },
      null,
      2
    ) + '\n'
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'variables.json'),
    JSON.stringify(
      [
        {
          name: 'content.width',
          description: 'Max Content Width',
          type: 'length',
          defaultValue: '760px',
          value: '760px',
        },
        {
          name: 'accent.color',
          description: 'Primary Accent',
          type: 'color',
          defaultValue: '#1d4ed8',
          value: '#1d4ed8',
        },
      ],
      null,
      2
    ) + '\n'
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'skin.css'),
    `.site-shell { max-width: $(content.width); }\n.accent-link { color: $(accent.color); }\n`
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'head.html'),
    `<link href='https://cdn.jsdelivr.net/npm/daisyui@5' rel='stylesheet' type='text/css'/>\n<script src='https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4'></script>\n<link href='https://cdn.jsdelivr.net/npm/daisyui@5/themes.css' rel='stylesheet' type='text/css'/>\n`
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'sections', 'header.xml'),
    `<b:section class='header-section' id='header' maxwidgets='1' showaddelement='no'>\n  <b:widget id='Header1' locked='true' title='Header' type='Header'>\n    <b:includable id='main'>\n      <header class='border-b border-base-300 pb-4 mb-6'><h1 class='text-2xl font-bold'><a class='link link-hover' expr:href='data:blog.homepageUrl'><data:title/></a></h1></header>\n    </b:includable>\n  </b:widget>\n</b:section>\n`
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'sections', 'main.xml'),
    `<b:section class='main-section' id='main' showaddelement='yes'>\n  <b:widget id='Blog1' locked='true' title='Blog Posts' type='Blog'>\n    <b:includable id='main'>\n      <main class='space-y-4'><b:loop values='data:posts' var='post'><article class='card bg-base-100 border border-base-300'><div class='card-body'><h2 class='card-title'><a class='accent-link hover:underline' expr:href='data:post.url'><data:post.title/></a></h2><p class='text-sm text-base-content/75'><data:post.snippet/></p></div></article></b:loop></main>\n    </b:includable>\n  </b:widget>\n</b:section>\n`
  );

  fs.writeFileSync(
    path.join(dir, 'src', 'sections', 'footer.xml'),
    `<b:section class='footer-section' id='footer' showaddelement='yes'>\n  <b:widget id='Attribution1' locked='false' title='Footer' type='Attribution'>\n    <b:includable id='main'>\n      <footer class='footer footer-center pt-6 mt-8 border-t border-base-300 text-xs text-base-content/60'><p><data:copyright/></p></footer>\n    </b:includable>\n  </b:widget>\n</b:section>\n`
  );

  console.log(`Scaffolded modular Blogger theme at ${dir}`);
}

function cmdBuild() {
  const minify = args.includes('--minify');
  const bundleIdx = args.indexOf('--bundle');
  const outDir = path.resolve(process.cwd(), 'dist');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'theme.xml');

  if (bundleIdx !== -1 && args[bundleIdx + 1]) {
    const bundlePath = path.resolve(process.cwd(), args[bundleIdx + 1]);
    const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
    const xml = compileFromBundle(bundle, minify);
    fs.writeFileSync(outFile, xml, 'utf8');
    console.log(`Built ${outFile} (${Buffer.byteLength(xml, 'utf8')} bytes) from bundle.`);
    return;
  }

  const configPath = path.resolve(process.cwd(), 'theme.config.json');
  if (!fs.existsSync(configPath)) {
    console.error('Error: theme.config.json not found. Run `bangron init` or pass `--bundle <file.bangron.json>`.');
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const varsPath = path.resolve(process.cwd(), 'src', 'variables.json');
  const skinPath = path.resolve(process.cwd(), 'src', 'skin.css');
  const headPath = path.resolve(process.cwd(), 'src', 'head.html');

  const variables = fs.existsSync(varsPath) ? JSON.parse(fs.readFileSync(varsPath, 'utf8')) : [];
  const skinCss = fs.existsSync(skinPath) ? fs.readFileSync(skinPath, 'utf8') : '';
  const headMarkup = fs.existsSync(headPath) ? fs.readFileSync(headPath, 'utf8') : '';

  const sectionFiles = config.sectionsOrder || fs.readdirSync(path.resolve(process.cwd(), 'src', 'sections'));
  const sectionsRaw = sectionFiles
    .map((f) => fs.readFileSync(path.resolve(process.cwd(), 'src', 'sections', f), 'utf8').trim())
    .join('\n\n');

  const varLines = variables.map(
    (v) =>
      `<Variable name="${escapeXmlAttr(v.name)}" description="${escapeXmlAttr(
        v.description || ''
      )}" type="${escapeXmlAttr(v.type || 'string')}" default="${escapeXmlAttr(
        v.defaultValue || ''
      )}" value="${escapeXmlAttr(v.value || '')}"/>`
  );

  const themeAttr = config.daisyTheme
    ? ` data-theme='${escapeXmlAttr(config.daisyTheme)}'`
    : ` data-theme='light'`;

  const cssBody = minify ? minifyCss(skinCss) : skinCss.trim();
  const xml = [
    '<?xml version="1.0" encoding="UTF-8" ?>',
    '<!DOCTYPE html>',
    `<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='${
      config.layoutsVersion || '3'
    }' b:responsive='true' b:templateVersion='1.3.0'${themeAttr} expr:dir='data:blog.languageDirection' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>`,
    '<head>',
    "  <meta charset='utf-8'/>",
    "  <meta content='width=device-width, initial-scale=1' name='viewport'/>",
    "  <b:include data='blog' name='all-head-content'/>",
    '  <title><data:blog.pageTitle/></title>',
    headMarkup.trim(),
    '  <b:skin><![CDATA[',
    varLines.length > 0 ? `/* Theme Variables\n${varLines.join('\n')}\n*/\n` : '',
    cssBody,
    '  ]]></b:skin>',
    '</head>',
    '<body>',
    "  <div class='site-shell max-w-5xl mx-auto px-4 py-6'>",
    sectionsRaw,
    '  </div>',
    '</body>',
    '</html>',
  ]
    .filter(Boolean)
    .join('\n') + '\n';

  fs.writeFileSync(outFile, xml, 'utf8');
  console.log(`Built ${outFile} (${Buffer.byteLength(xml, 'utf8')} bytes).`);
}

function cmdValidate(filePath) {
  if (!filePath) {
    console.error('Error: Please provide an XML file path: bangron validate <file.xml>');
    process.exit(1);
  }
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    console.error(`Error: File not found: ${resolved}`);
    process.exit(1);
  }
  const xml = fs.readFileSync(resolved, 'utf8');
  const errors = [];
  const warnings = [];

  if (!xml.includes('xmlns:b=')) errors.push("Missing xmlns:b namespace on <html>.");
  if (!xml.includes('xmlns:data=')) warnings.push("Missing xmlns:data namespace on <html>.");
  if (!xml.includes('xmlns:expr=')) warnings.push("Missing xmlns:expr namespace on <html>.");
  if (!/<b:skin[\s>]/i.test(xml)) errors.push('Missing <b:skin> block in <head>.');
  if (!/<b:section[\s>]/i.test(xml)) errors.push('Template must define at least one <b:section>.');

  const secIds = new Set();
  for (const m of xml.matchAll(/<b:section\b[^>]*\bid=["']([^"']+)["']/gi)) {
    if (secIds.has(m[1])) errors.push(`Duplicate <b:section id="${m[1]}">.`);
    secIds.add(m[1]);
  }

  const widgetIds = new Set();
  for (const m of xml.matchAll(/<b:widget\b[^>]*\bid=["']([^"']+)["']/gi)) {
    if (widgetIds.has(m[1])) errors.push(`Duplicate <b:widget id="${m[1]}">.`);
    widgetIds.add(m[1]);
  }

  for (const tag of ['b:section', 'b:widget', 'b:includable', 'b:loop']) {
    const opens = (xml.match(new RegExp(`<${tag}\\b(?![^>]*\\/>)`, 'gi')) || []).length;
    const closes = (xml.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
    if (opens !== closes) {
      errors.push(`Mismatched <${tag}> tags (${opens} open, ${closes} close).`);
    }
  }

  warnings.forEach((w) => console.warn(`[WARN] ${w}`));
  errors.forEach((e) => console.error(`[ERR]  ${e}`));

  if (errors.length > 0) {
    console.error(`Validation failed with ${errors.length} error(s).`);
    process.exit(1);
  }
  console.log(`Validation passed (${secIds.size} sections, ${widgetIds.size} widgets, ${warnings.length} warnings).`);
}

if (command === 'init') {
  cmdInit(args[1]);
} else if (command === 'build') {
  cmdBuild();
} else if (command === 'validate') {
  cmdValidate(args[1]);
} else {
  printUsage();
}
