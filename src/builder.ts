import { cp, readFile, mkdir, stat, lstat, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { XMLParser, XMLValidator } from "fast-xml-parser";

export interface BuilderConfig { source: string; output: string; assets?: string; }
export interface ValidationResult { valid: boolean; errors: string[]; warnings: string[]; }

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  allowBooleanAttributes: true,
  processEntities: true,
  preserveOrder: true,
});

type XmlNode = Record<string, unknown>;
type BloggerElement = { node: XmlNode; tag: string; ancestors: string[] };

export async function loadConfig(projectDir: string): Promise<BuilderConfig> {
  const configPath = path.join(projectDir, "bangron.config.json");
  let raw: unknown;
  try { raw = JSON.parse(await readFile(configPath, "utf8")); }
  catch (error) { throw new Error(`Cannot read ${configPath}: ${error instanceof Error ? error.message : String(error)}`); }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bangron.config.json must contain an object.");
  const config = raw as Record<string, unknown>;
  if (typeof config.source !== "string" || !config.source.trim() || typeof config.output !== "string" || !config.output.trim()) {
    throw new Error('bangron.config.json must define non-empty string values for "source" and "output".');
  }
  if (config.assets !== undefined && (typeof config.assets !== "string" || !config.assets.trim())) {
    throw new Error('"assets" must be a non-empty directory path when provided.');
  }
  return { source: config.source, output: config.output, ...(typeof config.assets === "string" ? { assets: config.assets } : {}) };
}

function isInside(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

async function expandIncludes(filePath: string, sourceRoot: string, stack: string[] = []): Promise<string> {
  const absoluteFile = path.resolve(filePath);
  if (!isInside(sourceRoot, absoluteFile)) throw new Error(`Include path escapes source directory: ${filePath}`);
  let actualFile: string;
  try { actualFile = await realpath(absoluteFile); }
  catch (error) { throw new Error(`Cannot resolve include file ${filePath}: ${error instanceof Error ? error.message : String(error)}`); }
  if (!isInside(sourceRoot, actualFile)) throw new Error(`Include path escapes source directory: ${filePath}`);
  if (stack.includes(actualFile)) {
    throw new Error(`Circular include detected: ${[...stack, actualFile].map(x => path.relative(sourceRoot, x)).join(" -> ")}`);
  }
  const content = await readFile(actualFile, "utf8");
  const pattern = /<!--\s*@include\s+["']([^"']+)["']\s*-->/g;
  let output = content;
  for (const match of content.matchAll(pattern)) {
    const includeName = match[1];
    if (!includeName) continue;
    const includePath = path.resolve(path.dirname(actualFile), includeName);
    output = output.replace(match[0], await expandIncludes(includePath, sourceRoot, [...stack, actualFile]));
  }
  return output;
}

function getAttribute(node: XmlNode, name: string): string | undefined {
  const attributes = node[":@"];
  if (!attributes || typeof attributes !== "object") return undefined;
  const value = (attributes as Record<string, unknown>)[`@_${name}`];
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return undefined;
}

function collectElements(nodes: unknown[], ancestors: string[] = [], found: BloggerElement[] = []): BloggerElement[] {
  for (const value of nodes) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const node = value as XmlNode;
    for (const [tag, child] of Object.entries(node)) {
      if (tag === ":@") continue;
      const nextAncestors = [...ancestors, tag];
      if (tag.startsWith("b:") && Array.isArray(child)) found.push({ node, tag, ancestors });
      if (Array.isArray(child)) collectElements(child, nextAncestors, found);
    }
  }
  return found;
}

function collectDescendants(node: XmlNode, childTag: string, targetTag: string): XmlNode[] {
  const children = node[childTag];
  if (!Array.isArray(children)) return [];
  return collectElements(children).filter(item => item.tag === targetTag).map(item => item.node);
}

function findElement(nodes: unknown[], tagName: string): XmlNode | undefined {
  for (const value of nodes) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const node = value as XmlNode;
    if (Array.isArray(node[tagName])) return node;
    for (const [key, child] of Object.entries(node)) {
      if (key !== ":@" && Array.isArray(child)) {
        const nested = findElement(child, tagName);
        if (nested) return nested;
      }
    }
  }
  return undefined;
}

function reportDuplicateIds(elements: BloggerElement[], tag: string, errors: string[]): void {
  const seen = new Set<string>();
  const reported = new Set<string>();
  for (const element of elements.filter(item => item.tag === tag)) {
    const id = getAttribute(element.node, "id");
    if (!id) continue;
    if (seen.has(id) && !reported.has(id)) {
      errors.push(`Duplicate Blogger ${tag.slice(2)} id: ${id}`);
      reported.add(id);
    }
    seen.add(id);
  }
}

export function validateBloggerXml(xml: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const syntax = XMLValidator.validate(xml);
  if (syntax !== true) {
    const detail = "err" in syntax ? syntax.err : { msg: "Unknown XML syntax error", line: 0, col: 0 };
    errors.push(`Invalid XML: ${detail.msg} (line ${detail.line}, column ${detail.col})`);
    return { valid: false, errors, warnings };
  }

  let document: unknown;
  try { document = parser.parse(xml); }
  catch (error) {
    errors.push(`Unable to parse XML: ${error instanceof Error ? error.message : String(error)}`);
    return { valid: false, errors, warnings };
  }
  if (!Array.isArray(document)) {
    errors.push("Unable to read the XML document structure.");
    return { valid: false, errors, warnings };
  }

  const root = document.find((node: XmlNode) => node && typeof node === "object" && Array.isArray(node.html)) as XmlNode | undefined;
  if (!root) {
    errors.push('Blogger template must have an <html> root element.');
    return { valid: false, errors, warnings };
  }

  const rootAttributes = root[":@"] as Record<string, unknown> | undefined;
  if (!rootAttributes || typeof rootAttributes["@_xmlns:b"] !== "string") {
    warnings.push("The Blogger namespace declaration (xmlns:b) was not found on the <html> element.");
  }

  const rootChildren = root.html as unknown[];
  const head = findElement(rootChildren, "head");
  const body = findElement(rootChildren, "body");
  if (!head) errors.push("Blogger template is missing <head>.");
  if (!body) errors.push("Blogger template is missing <body>.");

  const elements = collectElements(rootChildren);
  const skins = elements.filter(item => item.tag === "b:skin");
  const sections = elements.filter(item => item.tag === "b:section");
  const widgets = elements.filter(item => item.tag === "b:widget");
  const includables = elements.filter(item => item.tag === "b:includable");

  if (skins.length === 0) errors.push("Blogger template is missing <b:skin>.");
  if (skins.length > 1) warnings.push("Multiple <b:skin> elements were found; verify that this is intentional.");
  if (sections.length === 0) errors.push("Blogger template is missing at least one <b:section>.");

  for (const section of sections) {
    if (!getAttribute(section.node, "id")) errors.push("Every <b:section> must have a non-empty id attribute.");
    if (!section.ancestors.includes("body")) errors.push("<b:section> must be placed inside <body>.");
  }
  for (const widget of widgets) {
    if (!getAttribute(widget.node, "id")) errors.push("Every <b:widget> must have a non-empty id attribute.");
    if (!getAttribute(widget.node, "type")) errors.push("Every <b:widget> must have a type attribute.");
    if (!widget.ancestors.includes("b:section")) errors.push("<b:widget> must be placed inside a <b:section>.");
  }
  for (const includable of includables) {
    if (!getAttribute(includable.node, "id")) errors.push("Every <b:includable> must have a non-empty id attribute.");
    if (!includable.ancestors.includes("b:widget")) errors.push("<b:includable> must be placed inside a <b:widget>.");
  }
  for (const skin of skins) {
    if (!skin.ancestors.includes("head")) errors.push("<b:skin> must be placed inside <head>.");
  }

  reportDuplicateIds(elements, "b:section", errors);
  reportDuplicateIds(elements, "b:widget", errors);

  for (const widget of widgets) {
    const widgetId = getAttribute(widget.node, "id") || "(unknown widget)";
    const ids = collectDescendants(widget.node, "b:widget", "b:includable")
      .map(node => getAttribute(node, "id"))
      .filter((id): id is string => Boolean(id));
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) {
        errors.push(`Duplicate <b:includable> id "${id}" inside widget "${widgetId}".`);
        break;
      }
      seen.add(id);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export async function buildProject(projectDir: string): Promise<string> {
  const config = await loadConfig(projectDir);
  const projectRoot = await realpath(path.resolve(projectDir));
  const sourceRootPath = path.resolve(projectRoot, path.dirname(config.source));
  const sourceRoot = await realpath(sourceRootPath);
  const sourceFile = path.resolve(projectRoot, config.source);
  const outputFile = path.resolve(projectRoot, config.output);
  if (!isInside(projectRoot, sourceRoot)) throw new Error("Configured source directory must stay inside the project directory.");
  if (!isInside(projectRoot, sourceFile)) throw new Error("Configured source file must stay inside the project directory.");
  if (!isInside(projectRoot, outputFile)) throw new Error("Configured output file must stay inside the project directory.");
  if (isInside(sourceRoot, outputFile)) throw new Error("Configured output file must be outside the source directory.");
  const xml = await expandIncludes(sourceFile, sourceRoot);
  const result = validateBloggerXml(xml);
  if (!result.valid) throw new Error(`Blogger template validation failed:\n- ${result.errors.join("\n- ")}`);

  let assetsSource: string | undefined;
  if (config.assets) {
    const assetsPath = path.resolve(projectRoot, config.assets);
    assetsSource = await realpath(assetsPath);
    if (!isInside(projectRoot, assetsSource)) throw new Error("Configured assets directory must stay inside the project directory.");
    const info = await stat(assetsSource);
    if (!info.isDirectory()) throw new Error("Configured assets path must point to a directory.");
  }

  await mkdir(path.dirname(outputFile), { recursive: true });
  const outputDirectory = await realpath(path.dirname(outputFile));
  if (!isInside(projectRoot, outputDirectory)) throw new Error("Configured output directory must stay inside the project directory.");
  try {
    if ((await lstat(outputFile)).isSymbolicLink()) throw new Error("Configured output file must not be a symbolic link.");
  } catch (error) {
    if (error instanceof Error && error.message.includes("symbolic link")) throw error;
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error;
  }

  let assetsTarget: string | undefined;
  if (assetsSource) {
    assetsTarget = path.join(outputDirectory, "assets");
    if (isInside(assetsSource, assetsTarget)) {
      throw new Error("Configured assets directory cannot contain the build output assets directory.");
    }
    await mkdir(assetsTarget, { recursive: true });
    assetsTarget = await realpath(assetsTarget);
    if (!isInside(projectRoot, assetsTarget)) throw new Error("Build assets output must stay inside the project directory.");
  }

  await writeFile(outputFile, xml, "utf8");
  if (assetsSource && assetsTarget) {
    await cp(assetsSource, assetsTarget, { recursive: true, force: true });
  }
  return outputFile;
}

export async function validateFile(filePath: string): Promise<ValidationResult> {
  return validateBloggerXml(await readFile(filePath, "utf8"));
}
