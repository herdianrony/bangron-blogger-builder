#!/usr/bin/env node
import { Command } from "commander";
import chokidar from "chokidar";
import { cp, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildProject, loadConfig, validateFile } from "./builder.js";

const program = new Command();
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
program.name("bangron").description("Build and validate Blogger XML templates.").version("0.1.0");

program.command("create").description("Create a new Blogger template project.")
  .argument("<name>", "project directory name").option("-d, --dir <directory>", "parent directory", process.cwd())
  .action(async (name: string, options: { dir: string }) => {
    const safeName = name.trim();
    if (!safeName || safeName === "." || safeName === ".." || safeName.includes("/") || safeName.includes("\\\\")) throw new Error("Project name must be a simple directory name.");
    const target = path.resolve(options.dir, safeName);
    try {
      await readFile(path.join(target, "bangron.config.json"), "utf8");
      throw new Error(`Target already contains a Bangron project: ${target}`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Target already")) throw error;
    }
    await mkdir(target, { recursive: true });
    await cp(path.join(packageRoot, "templates", "starter"), target, { recursive: true });
    console.log(`Created Blogger project: ${target}`);
    console.log("Next steps:"); console.log(`  cd ${path.relative(process.cwd(), target) || "."}`); console.log("  bangron build");
  });

program.command("build").description("Compile includes and validate the Blogger template.")
  .argument("[projectDir]", "project directory", process.cwd())
  .action(async (projectDir: string) => console.log(`Built: ${await buildProject(path.resolve(projectDir))}`));

program.command("validate").description("Validate a Blogger XML template.")
  .argument("[file]", "XML file to validate")
  .action(async (file?: string) => {
    let target = file;
    if (!target) { const root = process.cwd(); target = path.resolve(root, (await loadConfig(root)).output); }
    const result = await validateFile(path.resolve(target));
    if (result.valid) console.log("Blogger XML is valid.");
    else { console.error("Blogger XML validation failed:"); for (const error of result.errors) console.error(`- ${error}`); process.exitCode = 1; }
    for (const warning of result.warnings) console.warn(`Warning: ${warning}`);
  });

program.command("dev").description("Build once and rebuild when source files change.")
  .argument("[projectDir]", "project directory", process.cwd())
  .action(async (projectDir: string) => {
    const root = path.resolve(projectDir);
    const config = await loadConfig(root);
    const sourceDir = path.resolve(root, path.dirname(config.source));
    const runBuild = async () => {
      try { console.log(`[${new Date().toLocaleTimeString()}] Built: ${await buildProject(root)}`); }
      catch (error) { console.error(error instanceof Error ? error.message : error); }
    };
    await runBuild();
    console.log(`Watching ${sourceDir} (Ctrl+C to stop)...`);
    chokidar.watch(sourceDir, { ignoreInitial: true }).on("all", () => void runBuild());
  });

program.showHelpAfterError();
program.parseAsync(process.argv).catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
