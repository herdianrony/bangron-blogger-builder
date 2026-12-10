# Bangron Blogger Builder

A framework-independent Node.js CLI for building and validating Blogger XML templates.

## Requirements

- Node.js 22+
- npm

## Install from source

```bash
git clone https://github.com/herdianrony/bangron-blogger-builder.git
cd bangron-blogger-builder
npm install
npm run build
npm link
```

## Quick start

```bash
bangron create my-template
cd my-template
bangron build
bangron validate
```

The compiled template is written to `dist/template.xml`. Upload it to a Blogger test blog through **Theme → Restore** before deploying it to a live site.

## CLI commands

| Command | Purpose |
| --- | --- |
| `bangron create <name>` | Generate a starter template project |
| `bangron build [projectDir]` | Expand XML partials, validate, and compile |
| `bangron validate [file]` | Validate a Blogger XML file |
| `bangron dev [projectDir]` | Watch template sources and optional assets |

## Features

- Reusable XML partials with `<!-- @include "components/file.xml" -->`.
- Optional static asset copying to `dist/assets`.
- Circular include and path traversal checks.
- XML syntax and Blogger document structure validation (`html`, `head`, and `body`).
- Blogger namespace warning when `xmlns:b` is missing from the root element.
- Required placement and attributes for `b:skin`, `b:section`, `b:widget`, and `b:includable`.
- Duplicate section IDs, widget IDs, and includable IDs scoped to each widget.
- Development rebuilds when template sources or configured assets change.

No CSS framework is required. Tailwind, DaisyUI, Bootstrap, or plain CSS can be used independently.

## Documentation

- [Getting Started](docs/GETTING-STARTED.md): project setup, configuration, and commands.
- [Blogger Test-Blog Verification](docs/BLOGGER-TESTING.md): upload and runtime validation checklist.

## Important

The validator performs static XML and Blogger structure checks. It does not emulate Blogger's server-side template engine or guarantee that every data tag, expression, widget setting, or theme behavior is accepted by Blogger. Always test generated XML on a separate Blogger test blog.

## License

MIT
