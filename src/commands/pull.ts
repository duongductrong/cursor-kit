import { join } from "node:path";
import * as p from "@clack/prompts";
import { defineCommand } from "citty";
import { downloadTemplate } from "giget";
import pc from "picocolors";
import type { InstructionTarget } from "../types/init";
import { highlight, printDivider, printInfo, printSuccess } from "../utils/branding";
import { REPO_REF, REPO_URL } from "../utils/constants";
import { ensureDir, listDirs, listFiles, readFile, writeFile } from "../utils/fs";
import {
  getTargetConfig,
  getTargetDirectories,
  isValidTarget,
  promptTargetSelection,
  resolveTargetAlias,
} from "../utils/target";
import {
  transformCommandToWorkflow,
  transformRuleForAntiGravity,
  transformRuleForGrok,
} from "../utils/templates";

async function convertPulledFilesForTarget(
  target: InstructionTarget,
  directories: ReturnType<typeof getTargetDirectories>,
): Promise<void> {
  const { commandsDir, rulesDir } = directories;

  if (target === "grok-build") {
    const ruleFiles = listFiles(rulesDir, ".md");
    for (const file of ruleFiles) {
      const sourcePath = join(rulesDir, file);
      writeFile(sourcePath, transformRuleForGrok(readFile(sourcePath)));
    }
  } else if (target === "google-antigravity") {
    const ruleFiles = listFiles(rulesDir, ".md");
    for (const file of ruleFiles) {
      const sourcePath = join(rulesDir, file);
      const content = readFile(sourcePath);
      const transformedContent = transformRuleForAntiGravity(content, file);
      writeFile(sourcePath, transformedContent);
    }

    const commandFiles = listFiles(commandsDir, ".md");
    for (const file of commandFiles) {
      const sourcePath = join(commandsDir, file);
      const content = readFile(sourcePath);
      const transformedContent = transformCommandToWorkflow(content, file);
      writeFile(sourcePath, transformedContent);
    }
  }
}

export const pullCommand = defineCommand({
  meta: {
    name: "pull",
    description: "Pull latest updates from grok-build-kit repository",
  },
  args: {
    commands: {
      type: "boolean",
      alias: "c",
      description: "Only pull commands",
      default: false,
    },
    rules: {
      type: "boolean",
      alias: "r",
      description: "Only pull rules",
      default: false,
    },
    skills: {
      type: "boolean",
      alias: "s",
      description: "Only pull skills",
      default: false,
    },
    force: {
      type: "boolean",
      alias: "f",
      description: "Force overwrite without confirmation",
      default: false,
    },
    target: {
      type: "string",
      alias: "t",
      description: "Target IDE: 'grok-build', 'github-copilot', or 'google-antigravity'",
    },
  },
  async run({ args }) {
    const pullAll = !args.commands && !args.rules && !args.skills;
    const shouldPullCommands = pullAll || args.commands;
    const shouldPullRules = pullAll || args.rules;
    const shouldPullSkills = pullAll || args.skills;

    p.intro(pc.bgCyan(pc.black(" grok-build-kit pull ")));

    let target: InstructionTarget;
    const requestedTarget = resolveTargetAlias(args.target);
    if (isValidTarget(requestedTarget)) {
      target = requestedTarget;
    } else {
      const selection = await promptTargetSelection();
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      target = selection;
    }

    const targetConfig = getTargetConfig(target);
    const directories = getTargetDirectories(target);
    const { rootDir, commandsDir, rulesDir, skillsDir } = directories;

    const existingCommands = listFiles(commandsDir, ".md");
    const existingRules = listFiles(rulesDir, ".md");
    const existingSkills = listDirs(skillsDir);
    const hasExisting =
      existingCommands.length > 0 || existingRules.length > 0 || existingSkills.length > 0;

    console.log(pc.dim(`  Target: ${highlight(targetConfig.label)}`));
    console.log();

    if (hasExisting && !args.force) {
      printInfo("Current status:");
      if (existingCommands.length > 0) {
        console.log(pc.dim(`  ${targetConfig.commandsLabel}: ${existingCommands.length} files`));
      }
      if (existingRules.length > 0) {
        console.log(pc.dim(`  ${targetConfig.rulesLabel}: ${existingRules.length} files`));
      }
      if (existingSkills.length > 0) {
        console.log(pc.dim(`  Skills: ${existingSkills.length} directories`));
      }
      console.log();

      const shouldContinue = await p.confirm({
        message: "This will merge with existing files. Continue?",
        initialValue: true,
      });

      if (p.isCancel(shouldContinue) || !shouldContinue) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
    }

    const s = p.spinner();

    try {
      ensureDir(rootDir);

      if (shouldPullCommands) {
        s.start(`Pulling ${targetConfig.commandsLabel}...`);
        await downloadTemplate(`${REPO_URL}/templates/commands#${REPO_REF}`, {
          dir: commandsDir,
          force: true,
        });
        s.stop(
          `${targetConfig.commandsLabel.charAt(0).toUpperCase() + targetConfig.commandsLabel.slice(1)} updated`,
        );
      }

      if (shouldPullRules) {
        s.start(`Pulling ${targetConfig.rulesLabel}...`);
        await downloadTemplate(`${REPO_URL}/templates/rules#${REPO_REF}`, {
          dir: rulesDir,
          force: true,
        });
        s.stop(
          `${targetConfig.rulesLabel.charAt(0).toUpperCase() + targetConfig.rulesLabel.slice(1)} updated`,
        );
      }

      if (shouldPullSkills) {
        s.start("Pulling skills...");
        await downloadTemplate(`${REPO_URL}/templates/skills#${REPO_REF}`, {
          dir: skillsDir,
          force: true,
        });
        s.stop("Skills updated");
      }

      if (target !== "github-copilot") {
        s.start("Converting files for target...");
        await convertPulledFilesForTarget(target, directories);
        s.stop("Files converted");
      }

      printDivider();
      console.log();

      const newCommands = listFiles(commandsDir, ".md");
      const newRules = listFiles(rulesDir, ".md");
      const newSkills = listDirs(skillsDir);

      if (shouldPullCommands) {
        const added = newCommands.length - existingCommands.length;
        printSuccess(
          `${targetConfig.commandsLabel.charAt(0).toUpperCase() + targetConfig.commandsLabel.slice(1)}: ${highlight(newCommands.length.toString())} total${added > 0 ? pc.green(` (+${added} new)`) : ""}`,
        );
      }

      if (shouldPullRules) {
        const added = newRules.length - existingRules.length;
        printSuccess(
          `${targetConfig.rulesLabel.charAt(0).toUpperCase() + targetConfig.rulesLabel.slice(1)}: ${highlight(newRules.length.toString())} total${added > 0 ? pc.green(` (+${added} new)`) : ""}`,
        );
      }

      if (shouldPullSkills) {
        const added = newSkills.length - existingSkills.length;
        printSuccess(
          `Skills: ${highlight(newSkills.length.toString())} total${added > 0 ? pc.green(` (+${added} new)`) : ""}`,
        );
      }

      console.log();
      p.outro(pc.green(`✨ Successfully pulled latest updates for ${targetConfig.label}!`));
    } catch (error) {
      s.stop("Failed");
      p.cancel(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
      process.exit(1);
    }
  },
});
