import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildProject, validateBloggerXml } from "../src/builder.js";

const valid = `<?xml version="1.0"?>
<!DOCTYPE html>
<html b:version="2" xmlns="http://www.w3.org/1999/xhtml" xmlns:b="http://www.google.com/2005/gml/b" xmlns:data="http://www.google.com/2005/gml/data" xmlns:expr="http://www.google.com/2005/gml/expr">
  <head><b:skin><![CDATA[body { margin: 0; }]]></b:skin></head>
  <body><b:section id="main"><b:widget id="Blog1" type="Blog" version="2"><b:includable id="main"><data:post.title/></b:includable></b:widget></b:section></body>
</html>`;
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
  it("accepts a realistic Blogger template with nested widgets and includables", () => {
    expect(validateBloggerXml(valid).valid).toBe(true);
  });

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

  it("rejects duplicate section and widget IDs in parsed elements", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body>
      <b:section id="main"/><b:section id='main'/>
      <b:section id="sidebar"><b:widget id="HTML1" type="HTML"/><b:widget id='HTML1' type="HTML"/></b:section>
    </body></html>`;
    const result = validateBloggerXml(xml);
    expect(result.errors).toContain("Duplicate Blogger section id: main");
    expect(result.errors).toContain("Duplicate Blogger widget id: HTML1");
  });

  it("does not treat commented-out Blogger tags as real elements", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body>
      <b:section id="main"/>
      <!-- <b:section id="main"/> <b:widget id="HTML1"/> -->
    </body></html>`;
    expect(validateBloggerXml(xml).valid).toBe(true);
  });

  it("supports single-quoted Blogger attributes", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body><b:section id='main'/></body></html>`;
    expect(validateBloggerXml(xml).valid).toBe(true);
  });

  it("warns when the Blogger namespace is declared below the root", () => {
    const xml = `<html><head><b:skin xmlns:b="urn:blogger"/></head><body><b:section xmlns:b="urn:blogger" id="main"/></body></html>`;
    const result = validateBloggerXml(xml);
    expect(result.valid).toBe(true);
    expect(result.warnings).toContain("The Blogger namespace declaration (xmlns:b) was not found on the <html> element.");
  });

  it("validates required section, widget, and includable attributes", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body>
      <b:section><b:widget><b:includable/></b:widget></b:section>
    </body></html>`;
    const result = validateBloggerXml(xml);
    expect(result.errors).toContain("Every <b:section> must have a non-empty id attribute.");
    expect(result.errors).toContain("Every <b:widget> must have a non-empty id attribute.");
    expect(result.errors).toContain("Every <b:widget> must have a type attribute.");
    expect(result.errors).toContain("Every <b:includable> must have a non-empty id attribute.");
  });

  it("requires widgets to be inside sections and skin to be inside head", () => {
    const xml = `<html xmlns:b="urn:blogger"><head/><body>
      <b:skin/><b:widget id="HTML1" type="HTML"/>
    </body></html>`;
    const result = validateBloggerXml(xml);
    expect(result.errors).toContain("<b:skin> must be placed inside <head>.");
    expect(result.errors).toContain("<b:widget> must be placed inside a <b:section>.");
  });

  it("allows the same includable ID in different widgets", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body>
      <b:section id="main">
        <b:widget id="HTML1" type="HTML"><b:includable id="main"/></b:widget>
        <b:widget id="HTML2" type="HTML"><b:includable id="main"/></b:widget>
      </b:section>
    </body></html>`;
    expect(validateBloggerXml(xml).valid).toBe(true);
  });

  it("rejects duplicate includable IDs within the same widget", () => {
    const xml = `<html xmlns:b="urn:blogger"><head><b:skin/></head><body>
      <b:section id="main">
        <b:widget id="HTML1" type="HTML">
          <b:includable id="main"/><b:includable id="main"/>
        </b:widget>
      </b:section>
    </body></html>`;
    expect(validateBloggerXml(xml).errors).toContain('Duplicate <b:includable> id "main" inside widget "HTML1".');
  });
});

describe("starter template", () => {
  it("includes a Blogger Blog widget so posts and pages have a rendering surface", async () => {
    const template = await readFile(new URL("../templates/starter/src/template.xml", import.meta.url), "utf8");
    const headPartial = await readFile(new URL("../templates/starter/src/components/head.xml", import.meta.url), "utf8");
    const builtTemplate = template.replace('<!-- @include "components/head.xml" -->', headPartial);
    expect(template).toContain("id='Blog1'");
    expect(template).toContain("type='Blog'");
    expect(template).toContain("<data:post.body/>");
    expect(template).toContain("data:olderPageUrl");
    expect(template).toContain("id='Header1'");
    expect(template).toContain("id='BlogSearch1'");
    expect(template).toContain("id='PageList1'");
    expect(template).toContain("id='PopularPosts1'");
    expect(template).toContain("id='Label1'");
    expect(template).toContain("id='Attribution1'");
    expect(template).toContain("property='og:title'");
    expect(headPartial).toContain("<b:template-skin>");
    expect(headPartial).toContain("$(main.color)");
    expect(validateBloggerXml(builtTemplate).errors).toEqual([]);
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

  it("rejects an assets directory that would copy the project into itself", async () => {
    const root = await makeProject();
    await writeFile(path.join(root, "bangron.config.json"), JSON.stringify({
      source: "src/template.xml",
      output: "dist/template.xml",
      assets: "."
    }));
    await expect(buildProject(root)).rejects.toThrow("cannot contain the build output assets directory");
  });

  it("keeps generated XML outside the source directory", async () => {
    const root = await makeProject();
    await writeFile(path.join(root, "bangron.config.json"), JSON.stringify({
      source: "src/template.xml",
      output: "src/generated.xml"
    }));
    await expect(buildProject(root)).rejects.toThrow("must be outside the source directory");
  });
});
