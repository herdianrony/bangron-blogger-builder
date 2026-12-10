import { cp, readFile, mkdir, stat, writeFile } from "node:fs/promises";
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

export async function loadConfig(projectDir: string): Promise<BuilderConfig> {
  const configPath = path.join(projectDir, "bangron.config.json");
  let raw: unknown;
  try { raw = JSON.parse(await readFile(configPath, "utf8")); }
  catch (error) { throw new Error(`Cannot read ${configPath}: ${error instanceof Error ? error.message : String(error)}`); }
  if (!raw || typeof raw !== "object") throw new Error("bangron.config.json must contain an object.");
  const config = raw as Record<string, unknown>;
  if (typeof config.source !== "string" || typeof config.output !== "string") throw new Error('bangron.config.json must define string values for "source" and "output".');
  if (config.assets !== undefined && typeof config.assets !== "string") throw new Error('"assets" must be a directory path when provided.');
  return { source: config.source, output: config.output, ...(typeof config.assets === "string" ? { assets: config.assets } : {}) };
}

function isInside(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

async function expandIncludes(filePath: string, sourceRoot: string, stack: string[] = []): Promise<string> {
  const absoluteFile = path.resolve(filePath);
  if (!isInside(sourceRoot, absoluteFile)) throw new Error(`Include path escapes source directory: ${filePath}`);
  if (stack.includes(absoluteFile)) throw new Error(`Circular include detected: ${[...stack, absoluteFile].map(x => path.relative(sourceRoot, x)).join(" -> ")}`);
  const content = await readFile(absoluteFile, "utf8");
  const pattern = /<!--\\s*@include\\s+["']([^"']+)["']\\s*-->/g;
  let output = content;
  for (const match of content.matchAll(pattern)) {
    const includeName = match[1];
    if (!includeName) continue;
    const includePath = path.resolve(path.dirname(absoluteFile), includeName);
    if (!isInside(sourceRoot, includePath)) throw new Error(`Include path escapes source directory: ${includeName}`);
    output = output.replace(match[0], await expandIncludes(includePath, sourceRoot, [...stack, absoluteFile]));
  }
  return output;
}

function collectBloggerNodes(nodes: unknown[], tagName: string, found: XmlNode[] = []): XmlNode[] {
  for (const value of nodes) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const node = value as XmlNode;
    for (const [key, child] of Object.entries(node)) {
      if (key === ":@") continue;
      if (key === tagName) {
        if (Array.isArray(child)) found.push(node);
      }
      if (Array.isArray(child)) collectBloggerNodes(child, tagName, found);
    }
  }
  return found;
}

function getAttribute(node: XmlNode, name: string): string | undefined {
  const attributes = node[":@"];
  if (!attributes || typeof attributes !== "object") return undefined;
  const value = (attributes as Record<string, unknown>)[`@_${name}`];
  return typeof value === "string" ? value : undefined;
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
  const root = document.find((node: XmlNode) => node && typeof node === "object" && Object.prototype.hasOwnProperty.call(node, "html"));
  if (!root) {
    errors.push('Blogger template must have an <html> root element.');
    return { valid: false, errors, warnings };
  }

  const rootChildren = (root as XmlNode).html;
  const nodes = Array.isArray(rootChildren) ? rootChildren as unknown[] : [];
  const skins = collectBloggerNodes(nodes, "b:skin");
  const sections = collectBloggerNodes(nodes, "b:section");
  const widgets = collectBloggerNodes(nodes, "b:widget");

  if (skins.length === 0) errors.push("Blogger template is missing <b:skin>.");
  if (sections.length === 0) errors.push("Blogger template is missing at least one <b:section>.");
  if (!xml.includes("xmlns:b=")) warnings.push("The Blogger namespace declaration (xmlns:b) was not found.");

  for (const [tag, elements] of [["section", sections], ["widget", widgets]] as const) {
    const ids = elements.map(element => getAttribute(element, "id")).filter((id): id is string => Boolean(id));
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const id of ids) {
      if (seen.has(id) && !reported.has(id)) {
        errors.push(`Duplicate Blogger ${tag} id: ${id}`);
        reported.add(id);
      }
      seen.add(id);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export async function buildProject(projectDir: string): Promise<string> {
  const config = await loadConfig(projectDir);
  const projectRoot = path.resolve(projectDir);
  const sourceRoot = path.resolve(projectRoot, path.dirname(config.source));
  const sourceFile = path.resolve(projectRoot, config.source);
  const outputFile = path.resolve(projectRoot, config.output);
  if (!isInside(projectRoot, sourceFile)) throw new Error("Configured source file must stay inside the project directory.");
  if (!isInside(projectRoot, outputFile)) throw new Error("Configured output file must stay inside the project directory.");
  const xml = await expandIncludes(sourceFile, sourceRoot);
  const result = validateBloggerXml(xml);
  if (!result.valid) throw new Error(`Blogger template validation failed:\\n- ${result.errors.join("\\n- ")}`);

  let assetsSource: string | undefined;
  if (config.assets) {
    assetsSource = path.resolve(projectRoot, config.assets);
    if (!isInside(projectRoot, assetsSource)) throw new Error("Configured assets directory must stay inside the project directory.");
    const info = await stat(assetsSource);
    if (!info.isDirectory()) throw new Error("Configured assets path must point to a directory.");
  }

  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, xml, "utf8");
  if (assetsSource) {
    const assetsTarget = path.join(path.dirname(outputFile), "assets");
    await mkdir(assetsTarget, { recursive: true });
    await cp(assetsSource, assetsTarget, { recursive: true, force: true });
  }
  return outputFile;
}

export async function validateFile(filePath: string): Promise<ValidationResult> {
  return validateBloggerXml(await readFile(filePath, "utf8"));
}
