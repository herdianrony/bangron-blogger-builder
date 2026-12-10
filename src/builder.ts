import { cp, readFile, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { XMLParser, XMLValidator } from "fast-xml-parser";

export interface BuilderConfig { source: string; output: string; assets?: string; }
export interface ValidationResult { valid: boolean; errors: string[]; warnings: string[]; }

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", allowBooleanAttributes: true, processEntities: true });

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
  const pattern = /<!--\s*@include\s+["']([^"']+)["']\s*-->/g;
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

export function validateBloggerXml(xml: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const syntax = XMLValidator.validate(xml);
  if (syntax !== true) {
    const detail = "err" in syntax ? syntax.err : { msg: "Unknown XML syntax error", line: 0, col: 0 };
    errors.push(`Invalid XML: ${detail.msg} (line ${detail.line}, column ${detail.col})`);
    return { valid: false, errors, warnings };
  }
  let document: Record<string, unknown>;
  try { document = parser.parse(xml) as Record<string, unknown>; }
  catch (error) { errors.push(`Unable to parse XML: ${error instanceof Error ? error.message : String(error)}`); return { valid: false, errors, warnings }; }
  const root = document.html;
  if (!root || typeof root !== "object") { errors.push('Blogger template must have an <html> root element.'); return { valid: false, errors, warnings }; }
  const serialized = JSON.stringify(root);
  if (!serialized.includes('"b:skin"')) errors.push("Blogger template is missing <b:skin>.");
  if (!serialized.includes('"b:section"')) errors.push("Blogger template is missing at least one <b:section>.");
  if (!xml.includes("xmlns:b=")) warnings.push("The Blogger namespace declaration (xmlns:b) was not found.");

  for (const tag of ["section", "widget"]) {
    const ids = [...xml.matchAll(new RegExp(`<b:${tag}\\b[^>]*\\bid=(["'])(.*?)\\1`, "g"))]
      .map(match => match[2])
      .filter((id): id is string => Boolean(id));
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    for (const id of [...new Set(duplicates)]) errors.push(`Duplicate Blogger ${tag} id: ${id}`);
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
  if (!result.valid) throw new Error(`Blogger template validation failed:\n- ${result.errors.join("\n- ")}`);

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
