# Getting Started

Bangron Blogger Builder is a Node.js CLI for building Blogger XML templates. It supports reusable XML partials, static asset copying, and structural validation without requiring a CSS framework.

## Requirements

- Node.js 22 or newer
- npm

## Install from source

```bash
git clone https://github.com/herdianrony/bangron-blogger-builder.git
cd bangron-blogger-builder
npm install
npm run build
npm link
```

## Create and build a template

```bash
bangron create my-template
cd my-template
bangron build
bangron validate
```

The generated XML is written to `dist/template.xml`. Review it, then upload it in Blogger under **Theme → Restore**. Always test the theme on a separate Blogger test blog before using it on a live site.

## Development mode

Run `bangron dev` to build once and rebuild when source files change:

```bash
bangron dev
```

Stop the watcher with Ctrl+C.

## Project layout

```text
my-template/
├── bangron.config.json
└── src/
    ├── template.xml
    ├── components/
    │   └── head.xml
    └── assets/
        └── site.css
```

Use an include comment to insert a reusable XML partial:

```xml
<!-- @include "components/head.xml" -->
```

Include paths are relative to the file containing the directive. They must remain inside the configured source directory. Circular includes and path traversal are rejected.

## Configuration

```json
{
  "source": "src/template.xml",
  "output": "dist/template.xml",
  "assets": "src/assets"
}
```

- `source`: Blogger XML entry file, relative to the project directory.
- `output`: generated XML file, relative to the project directory.
- `assets`: optional directory copied to `dist/assets`.

Assets are copied as build artifacts; they are not uploaded or hosted by Blogger automatically. Host them at a URL available to your blog and reference that URL from the template.

Source, output, and assets paths must remain inside the project directory. The generated XML output must be outside the source directory so a build can never overwrite its own template or partial files.

## Commands

| Command | Description |
| --- | --- |
| `bangron create <name>` | Create a starter project in the current directory |
| `bangron build [projectDir]` | Expand XML partials, validate, and write output |
| `bangron validate [file]` | Validate a template XML file |
| `bangron dev [projectDir]` | Watch source files and rebuild |

## Validation scope

The validator checks:

- XML well-formedness.
- The `html` root element and the presence of `head` and `body`.
- At least one `b:skin` and one `b:section`.
- `b:skin` inside `head` and `b:section` inside `body`.
- Required non-empty IDs for sections, widgets, and includables; widgets also require a `type` attribute.
- Widgets nested inside sections and includables nested inside widgets.
- Duplicate section IDs and widget IDs across the template.
- Duplicate includable IDs within the same widget (the same includable ID may be reused in another widget).
- The Blogger namespace declaration on the root element (reported as a warning when absent).

This is static validation, not a complete implementation of Blogger's server-side template runtime. It does not validate every Blogger data tag, expression, widget-setting schema, or rendering behavior. A test blog remains required before production use.
