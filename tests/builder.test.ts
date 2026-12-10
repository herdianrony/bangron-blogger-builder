import { describe, expect, it } from "vitest";
import { validateBloggerXml } from "../src/builder.js";
const valid = `<?xml version="1.0"?><html xmlns:b="http://www.google.com/2005/gml/b"><head><b:skin><![CDATA[body { margin: 0; }]]></b:skin></head><body><b:section id="main"/></body></html>`;
describe("validateBloggerXml", () => {
  it("accepts well-formed Blogger XML with required structures", () => expect(validateBloggerXml(valid).valid).toBe(true));
  it("rejects malformed XML", () => { const result = validateBloggerXml("<html><body></html>"); expect(result.valid).toBe(false); expect(result.errors[0]).toContain("Invalid XML"); });
  it("requires Blogger skin and section", () => { const result = validateBloggerXml("<html><head/><body/></html>"); expect(result.valid).toBe(false); expect(result.errors.join(" ")).toContain("<b:skin>"); expect(result.errors.join(" ")).toContain("<b:section>"); });
});
