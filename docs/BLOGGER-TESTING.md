# Blogger Test-Blog Verification

This checklist verifies the generated XML in Blogger itself. The local validator cannot emulate Blogger's server-side template engine, so this step is required before using a theme on a production blog.

## 1. Prepare a safe test blog

1. Create a separate Blogger test blog. Do not use the production blog for first-time validation.
2. Keep the test blog private or restrict its audience while testing.
3. If the test blog already has a theme you want to preserve, download a backup before replacing it.

## 2. Build the template

From the template project directory:

```bash
bangron build
bangron validate
```

Confirm that:

- The build completes without validation errors.
- The generated file exists at the configured output path (the starter uses `dist/template.xml`).
- The generated XML no longer contains `@include` directives.
- Any copied files under `dist/assets` are treated as local build artifacts. They are not automatically hosted by Blogger; upload them to a suitable public asset host if the theme references them by URL.

## 3. Install on the test blog

1. Open the test blog's Blogger dashboard.
2. Open **Theme**.
3. Back up the current theme.
4. Either use the theme restore/upload action or open **Edit HTML**, replace the editor contents with the generated XML, and save.
5. If Blogger reports an error, keep the exact error message and the generated XML. Do not patch the generated file manually; fix the source template and rebuild.

## 4. Verify Blogger rendering and Layout

The bundled starter uses Blogger-native `Header`, `BlogSearch`, `PageList`, `Blog1`, `PopularPosts`, `Label`, and `Attribution` widgets. Its main content supports post listings, full post/page content, snippets, featured images, labels, comments, sharing links, and pagination. The sidebar and footer remain editable in Blogger Layout. Confirm that Blogger renders and recognizes these widgets rather than merely accepting the XML.

Check at least these routes and behaviors:

- [ ] Homepage loads without a Blogger template error.
- [ ] Existing posts appear on the homepage.
- [ ] A post page renders title, body, labels, and images.
- [ ] A static page renders.
- [ ] Label/archive pages render.
- [ ] Search results render.
- [ ] Mobile layout is usable.
- [ ] Header, navigation, and footer appear as expected.
- [ ] The Layout editor opens and recognizes the intended sections.
- [ ] Existing widgets can be edited and saved.
- [ ] Browser console has no critical JavaScript errors.
- [ ] Internal links, canonical URLs, and metadata behave as expected.

For templates with custom JavaScript, forms, checkout, payment, or external APIs, test those flows separately with test data and non-production credentials.

## 5. Release gate

Do not publish or install the template on a production blog until all applicable checks above pass.

Record the following with the test result:

- Builder commit or release version.
- Blogger test blog URL.
- Whether Blogger accepted the XML.
- Whether homepage posts, post details, static pages, archives, and Layout widgets render.
- Exact error messages, if any.

## What this test does not replace

The local validator checks XML well-formedness and selected Blogger structural conventions. It does not prove that every `data:` expression, `b:if` condition, widget setting, Blogger data field, or runtime behavior is supported. Only Blogger's own parser and rendering environment can verify those behaviors.
