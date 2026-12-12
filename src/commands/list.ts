import { join } from "node:path";
import * as p from "@clack/prompts";
import { defineCommand } from "citty";
import pc from "picocolors";
import { highlight, printDivider } from "../utils/branding";
import {
  fileExists,
  getCommandsDir,
  getRulesDir,
  getSkillsDir,
  listDirs,
  listFiles,
  readFile,
} from "../utils/fs";

interface ItemInfo {
  name: string;
  path: string;
  description?: string;
}

function extractDescription(content: string, isCommand: boolean): string | undefined {
  if (isCommand) {
    const firstLine = content.trim().split("\n")[0];
    if (firstLine && !firstLine.startsWith("#") && !firstLine.startsWith("---")) {
      return firstLine.slice(0, 60) + (firstLine.length > 60 ? "..." : "");
    }
  } else {
    const match = content.match(/description:\s*(.+)/);
    if (match) {
      return match[1].trim().slice(0, 60) + (match[1].length > 60 ? "..." : "");
    }
  }
  return undefined;
}

function getItems(dir: string, extension: string, isCommand: boolean): ItemInfo[] {
  const files = listFiles(dir, extension);
  return files.map((file) => {
    const filePath = join(dir, file);
    const content = fileExists(filePath) ? readFile(filePath) : "";
    return {
      name: file.replace(extension, ""),
      path: filePath,
      description: extractDescription(content, isCommand),
    };
  });
}

function getSkills(dir: string): ItemInfo[] {
  const skillDirs = listDirs(dir);
  return skillDirs.map((skillName) => {
    const skillPath = join(dir, skillName);
    const skillFile = join(skillPath, "SKILL.md");

    const description = fileExists(skillFile)
      ? extractDescription(readFile(skillFile), false)
      : undefined;

    return {
      name: skillName,
      path: skillPath,
      description,
    };
  });
}

function printItems(items: ItemInfo[], verbose: boolean): void {
  for (const item of items) {
    console.log(`  ${pc.green("●")} ${highlight(item.name)}`);
    if (item.description) {
      console.log(pc.dim(`    ${item.description}`));
    }
    if (verbose) {
      console.log(pc.dim(`    ${item.path}`));
    }
  }
}

export const listCommand = defineCommand({
  meta: {
    name: "list",
    description: "List all commands, rules, and skills",
  },
  args: {
    commands: {
      type: "boolean",
      alias: "c",
      description: "Only list commands",
      default: false,
    },
    rules: {
      type: "boolean",
      alias: "r",
      description: "Only list rules",
      default: false,
    },
    skills: {
      type: "boolean",
      alias: "s",
      description: "Only list skills",
      default: false,
    },
    verbose: {
      type: "boolean",
      alias: "v",
      description: "Show full file paths",
      default: false,
    },
  },
  async run({ args }) {
    const listAll = !args.commands && !args.rules && !args.skills;
    const shouldListCommands = listAll || args.commands;
    const shouldListRules = listAll || args.rules;
    const shouldListSkills = listAll || args.skills;

    p.intro(pc.bgCyan(pc.black(" grok-build-kit list ")));

    const commandsDir = getCommandsDir();
    const rulesDir = getRulesDir();
    const skillsDir = getSkillsDir();

    const commands = shouldListCommands ? getItems(commandsDir, ".md", true) : [];
    const rules = shouldListRules ? getItems(rulesDir, ".md", false) : [];
    const skills = shouldListSkills ? getSkills(skillsDir) : [];

    if (commands.length === 0 && rules.length === 0 && skills.length === 0) {
      console.log();
      console.log(pc.yellow("  No commands, rules, or skills found."));
      console.log(pc.dim("  Run ") + highlight("grok-build-kit init") + pc.dim(" to get started."));
      console.log();
      p.outro(pc.dim("Nothing to show"));
      return;
    }

    printDivider();

    if (shouldListCommands && commands.length > 0) {
      console.log();
      console.log(pc.bold(pc.cyan("  📜 Commands")) + pc.dim(` (${commands.length})`));
      console.log();

      printItems(commands, args.verbose);
    }

    if (shouldListRules && rules.length > 0) {
      console.log();
      console.log(pc.bold(pc.cyan("  📋 Rules")) + pc.dim(` (${rules.length})`));
      console.log();

      printItems(rules, args.verbose);
    }

    if (shouldListSkills && skills.length > 0) {
      console.log();
      console.log(pc.bold(pc.cyan("  🎯 Skills")) + pc.dim(` (${skills.length})`));
      console.log();

      printItems(skills, args.verbose);
    }

    console.log();
    printDivider();

    const total = commands.length + rules.length + skills.length;
    p.outro(pc.dim(`Total: ${total} item${total !== 1 ? "s" : ""}`));
  },
});
