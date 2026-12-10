# Getting Started

Bangron Blogger Builder is a Node.js CLI for authoring Blogger XML templates with reusable XML partials and validation.

## Requirements
- Node.js 20.11 or newer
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
The generated XML is written to `dist/template.xml`. Upload it in Blogger under **Theme → Restore**.

## Development mode
Run `bangron dev` to build once and rebuild when source files change.

## Project layout
```text
my-template/
├── bangron.config.json
├── src/
│   ├── template.xml
│   └── components/head.xml
└── dist/template.xml
```

Insert reusable partials with `<!-- @include "components/head.xml" -->`. Paths are relative to the including file and must stay inside the configured source directory. Circular includes are rejected.

## Configuration
```json
{ "source": "src/template.xml", "output": "dist/template.xml" }
```

## Commands
| Command | Description |
| --- | --- |
| `bangron create <name>` | Create a starter project |
| `bangron build [projectDir]` | Expand includes, validate, and write XML |
| `bangron validate [file]` | Validate an XML file |
| `bangron dev [projectDir]` | Watch source files and rebuild |

The validator checks XML well-formedness, the `html` root, and the presence of `b:skin` and `b:section`. It does not replace testing the theme in a Blogger test blog.
