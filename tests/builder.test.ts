import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildProject, validateBloggerXml } from "../src/builder.js";

const valid = `<?xml version="1.0"?><html xmlns:b="http://www.google.com/2005/gml/b"><head><b:skin><![CDATA[body { margin: 0; }]]></b:skin></head><body><b:section id="main"/></body></html>`;
const temporaryDirectories: string[] = [];

async function makeProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "bangron-builder-"));
  temporaryDirectories.push(root);
  await mkdir(path.join(root, "src", "components"), { recursive: true });
  await writeFile(path.join(root, "bangron.config.json"), JSON.stringify({ source: "src/template.xml", output: "dist/template.xml", assets: "src/assets" }));
  await writeFile(path.join(root, "src/template.xml"), `<html xmlns:b="urn:blogger"><head><!-- @include "components/head.xml" --></head><body><b:section id="main"/></body></html>`);
  await writeFile(path.join(root, "src/components/head.xml"), "<b:skin><![CDATA[body { margin: 0; }]]></b:skin>");
  await mkdir(path.join(root, "src/assets"), { recursive: true });
  await writeFile(path.join(root, "src/assets/site.css"), "body { margin: 0; }");
  return root;
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => rm(directory, { recursive: true, force: true })));
});

describe("validateBloggerXml", () => {
  it("accepts well-formed Blogger XML with required structures", () => expect(validateBloggerXml(valid).valid).toBe(true));
  it("rejects malformed XML", () => {
    const result = validateBloggerXml("<html><body></html>");
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("Invalid XML");
  });
  it("requires Blogger skin and section", () => {
    const result = validateBloggerXml("<html><head/><body/></html>");
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("<b:skin>");
    expect(result.errors.join(" ")).toContain("<b:section>");
  });
  it("rejects duplicate section and widget IDs", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body><b:section id="main"/><b:section id="main"/><b:widget id="HTML1"/><b:widget id="HTML1"/></body></html>`;
    const result = validateBloggerXml(xml);
    expect(result.errors).toContain("Duplicate Blogger section id: main");
    expect(result.errors).toContain("Duplicate Blogger widget id: HTML1");
  });
});

describe("buildProject", () => {
  it("expands XML partials, validates output, and copies static assets", async () => {
    const root = await makeProject();
    const output = await buildProject(root);
    const xml = await readFile(output, "utf8");
    const copiedAsset = await readFile(path.join(root, "dist", "assets", "site.css"), "utf8");
    expect(xml).toContain("<b:skin>");
    expect(xml).not.toContain("@include");
    expect(copiedAsset).toContain("margin: 0");
  });

  it("rejects include paths outside the source directory", async () => {
    const root = await makeProject();
    await writeFile(path.join(root, "src/template.xml"), `<html xmlns:b="urn:blogger"><head><!-- @include "../../secret.xml" --></head><body><b:section id="main"/><b:skin/></body></html>`);
    await expect(buildProject(root)).rejects.toThrow("Include path escapes source directory");
  });

  it("rejects circular includes", async () => {
    const root = await makeProject();
    await writeFile(path.join(root, "src/components/head.xml"), `<!-- @include "../template.xml" -->`);
    await expect(buildProject(root)).rejects.toThrow("Circular include detected");
  });
});
