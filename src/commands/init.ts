import { join } from "node:path";
import * as p from "@clack/prompts";
import { defineCommand } from "citty";
import pc from "picocolors";
import type { InstructionTarget } from "../types/init";
import { highlight, printDivider, printSuccess } from "../utils/branding";
import { checkCopilotConflicts, installCopilotInstructions } from "../utils/copilot";
import {
  ensureDir,
  getAgentDir,
  getAgentRulesDir,
  getAgentSkillsDir,
  getAgentWorkflowsDir,
  getCommandsDir,
  getConflictingDirs,
  getConflictingFiles,
  getGrokDir,
  getRulesDir,
  getSkillsDir,
  writeFile,
} from "../utils/fs";
import { isValidTarget, resolveTargetAlias } from "../utils/target";
import {
  type TemplateManifest,
  type TemplateType,
  copyLocalSkill,
  copyLocalSkillForAntiGravity,
  fetchMultipleTemplates,
  fetchTemplateManifest,
  getSkillLabel,
  getTemplateLabel,
  transformCommandToWorkflow,
  transformRuleForAntiGravity,
  transformRuleForGrok,
} from "../utils/templates";

type ConflictStrategy = "overwrite" | "merge" | "cancel";

interface InitResult {
  added: string[];
  skipped: string[];
}

async function promptTargetSelection(): Promise<InstructionTarget | symbol> {
  return await p.select({
    message: "Which AI IDE are you using?",
    options: [
      {
        value: "grok-build" as const,
        label: "Grok Build",
        hint: "Generate .grok/ directory structure",
      },
      {
        value: "github-copilot" as const,
        label: "GitHub Copilot",
        hint: "Generate .github/copilot-instructions.md",
      },
      {
        value: "google-antigravity" as const,
        label: "Google AntiGravity",
        hint: "Generate .agent/ directory with rules and workflows",
      },
    ],
    initialValue: "grok-build",
  });
}

async function handleCopilotInstallation(
  cwd: string,
  manifest: TemplateManifest,
  args: {
    all?: boolean;
    commands?: boolean;
    rules?: boolean;
    skills?: boolean;
    force?: boolean;
  },
  shouldInitCommands: boolean,
  shouldInitRules: boolean,
  shouldInitSkills: boolean,
): Promise<void> {
  const s = p.spinner();

  const canProceed = await checkCopilotConflicts(cwd, args.force ?? false);
  if (!canProceed) {
    p.cancel("Operation cancelled");
    process.exit(0);
  }

  let selectedCommands: string[] = [];
  let selectedRules: string[] = [];
  let selectedSkills: string[] = [];

  if (shouldInitCommands) {
    if (args.all) {
      selectedCommands = manifest.commands;
    } else {
      const selection = await selectTemplates("commands", manifest.commands);
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      selectedCommands = selection;
    }
  }

  if (shouldInitRules) {
    if (args.all) {
      selectedRules = manifest.rules;
    } else {
      const selection = await selectTemplates("rules", manifest.rules);
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      selectedRules = selection;
    }
  }

  if (shouldInitSkills) {
    if (args.all) {
      selectedSkills = manifest.skills;
    } else {
      const selection = await selectTemplates("skills", manifest.skills);
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      selectedSkills = selection;
    }
  }

  if (selectedCommands.length === 0 && selectedRules.length === 0 && selectedSkills.length === 0) {
    p.cancel("No templates selected");
    process.exit(0);
  }

  try {
    s.start("Installing GitHub Copilot instructions...");
    const result = await installCopilotInstructions(
      cwd,
      selectedCommands,
      selectedRules,
      selectedSkills,
    );
    s.stop("GitHub Copilot instructions installed");

    printDivider();
    console.log();

    if (result.commands.length > 0) {
      printSuccess(`Commands: ${highlight(result.commands.length.toString())} added`);
      for (const cmd of result.commands) {
        console.log(pc.dim(`   └─ ${pc.green("+")} ${cmd}`));
      }
    }

    if (result.rules.length > 0) {
      printSuccess(`Rules: ${highlight(result.rules.length.toString())} added`);
      for (const rule of result.rules) {
        console.log(pc.dim(`   └─ ${pc.green("+")} ${rule}`));
      }
    }

    if (result.skills.length > 0) {
      printSuccess(`Skills: ${highlight(result.skills.length.toString())} added`);
      for (const skill of result.skills) {
        console.log(pc.dim(`   └─ ${pc.green("+")} ${skill}`));
      }
    }

    console.log();
    p.outro(pc.green("✨ GitHub Copilot instructions created successfully!"));
  } catch (error) {
    s.stop("Failed");
    p.cancel(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    process.exit(1);
  }
}

async function handleAntiGravityInstallation(
  cwd: string,
  manifest: TemplateManifest,
  args: {
    all?: boolean;
    commands?: boolean;
    rules?: boolean;
    skills?: boolean;
    force?: boolean;
  },
  shouldInitCommands: boolean,
  shouldInitRules: boolean,
  shouldInitSkills: boolean,
): Promise<void> {
  const s = p.spinner();
  const agentDir = getAgentDir(cwd);
  const rulesDir = getAgentRulesDir(cwd);
  const workflowsDir = getAgentWorkflowsDir(cwd);
  const skillsDir = getAgentSkillsDir(cwd);

  // Check for existing conflicts
  const existingRules = getConflictingFiles(rulesDir, manifest.rules);
  const existingWorkflows = getConflictingFiles(workflowsDir, manifest.commands);
  const existingSkills = getConflictingDirs(skillsDir, manifest.skills);

  if (
    (existingRules.length > 0 || existingWorkflows.length > 0 || existingSkills.length > 0) &&
    !args.force
  ) {
    console.log();
    console.log(pc.yellow("⚠ Existing files found:"));
    for (const file of [...existingRules, ...existingWorkflows, ...existingSkills]) {
      console.log(pc.dim(`   └─ ${file}`));
    }
    console.log();

    const proceed = await p.confirm({
      message: "Overwrite existing files?",
      initialValue: false,
    });

    if (p.isCancel(proceed) || !proceed) {
      p.cancel("Operation cancelled");
      process.exit(0);
    }
  }

  let selectedCommands: string[] = [];
  let selectedRules: string[] = [];
  let selectedSkills: string[] = [];

  // Commands become workflows in AntiGravity
  if (shouldInitCommands) {
    if (args.all) {
      selectedCommands = manifest.commands;
    } else {
      const selection = await selectTemplates("commands", manifest.commands);
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      selectedCommands = selection;
    }
  }

  if (shouldInitRules) {
    if (args.all) {
      selectedRules = manifest.rules;
    } else {
      const selection = await selectTemplates("rules", manifest.rules);
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      selectedRules = selection;
    }
  }

  if (shouldInitSkills) {
    if (args.all) {
      selectedSkills = manifest.skills;
    } else {
      const selection = await selectTemplates("skills", manifest.skills);
      if (p.isCancel(selection)) {
        p.cancel("Operation cancelled");
        process.exit(0);
      }
      selectedSkills = selection;
    }
  }

  if (selectedCommands.length === 0 && selectedRules.length === 0 && selectedSkills.length === 0) {
    p.cancel("No templates selected");
    process.exit(0);
  }

  const results = {
    workflows: [] as string[],
    rules: [] as string[],
    skills: [] as string[],
  };

  try {
    ensureDir(agentDir);
    ensureDir(rulesDir);
    ensureDir(workflowsDir);
    ensureDir(skillsDir);

    // Install commands as workflows
    if (selectedCommands.length > 0) {
      s.start("Installing workflows...");
      const templates = await fetchMultipleTemplates("commands", selectedCommands);

      for (const [filename, content] of templates) {
        const transformedContent = transformCommandToWorkflow(content, filename);
        const filePath = join(workflowsDir, filename);
        writeFile(filePath, transformedContent);
        results.workflows.push(filename);
      }
      s.stop("Workflows installed");
    }

    // Install rules with AntiGravity format
    if (selectedRules.length > 0) {
      s.start("Installing rules...");
      const templates = await fetchMultipleTemplates("rules", selectedRules);

      for (const [filename, content] of templates) {
        const transformedContent = transformRuleForAntiGravity(content, filename);
        const filePath = join(rulesDir, filename);
        writeFile(filePath, transformedContent);
        results.rules.push(filename);
      }
      s.stop("Rules installed");
    }

    // Install skills with AntiGravity format
    if (selectedSkills.length > 0) {
      s.start("Installing skills...");
      for (const skillName of selectedSkills) {
        const success = copyLocalSkillForAntiGravity(skillName, skillsDir);
        if (success) {
          results.skills.push(skillName);
        }
      }
      s.stop("Skills installed");
    }

    printDivider();
    console.log();

    if (results.workflows.length > 0) {
      printSuccess(`Workflows: ${highlight(results.workflows.length.toString())} added`);
      for (const wf of results.workflows) {
        console.log(pc.dim(`   └─ ${pc.green("+")} ${wf}`));
      }
    }

    if (results.rules.length > 0) {
      printSuccess(`Rules: ${highlight(results.rules.length.toString())} added`);
      for (const rule of results.rules) {
        console.log(pc.dim(`   └─ ${pc.green("+")} ${rule}`));
      }
    }

    if (results.skills.length > 0) {
      printSuccess(`Skills: ${highlight(results.skills.length.toString())} added`);
      for (const skill of results.skills) {
        console.log(pc.dim(`   └─ ${pc.green("+")} ${skill}`));
      }
    }

    console.log();
    p.outro(pc.green("✨ Google AntiGravity configuration created successfully!"));
  } catch (error) {
    s.stop("Failed");
    p.cancel(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    process.exit(1);
  }
}

async function selectTemplates(
  type: TemplateType,
  availableTemplates: string[],
): Promise<string[] | symbol> {
  const labelFn = type === "skills" ? getSkillLabel : getTemplateLabel;

  const selectionMode = await p.select({
    message: `How would you like to add ${type}?`,
    options: [
      {
        value: "all",
        label: `Add all ${availableTemplates.length} ${type}`,
        hint: "Install everything",
      },
      {
        value: "select",
        label: "Select specific items",
        hint: "Choose which ones to install",
      },
    ],
  });

  if (p.isCancel(selectionMode)) return selectionMode;

  if (selectionMode === "all") {
    return availableTemplates;
  }

  const selectedTemplates = await p.multiselect({
    message: `Select ${type} to add:`,
    options: availableTemplates.map((template) => ({
      value: template,
      label: labelFn(template),
      hint: template,
    })),
    required: true,
  });

  return selectedTemplates as string[] | symbol;
}

async function handleConflicts(
  type: TemplateType,
  conflictingFiles: string[],
): Promise<ConflictStrategy | symbol> {
  console.log();
  console.log(pc.yellow(`⚠ ${conflictingFiles.length} existing ${type} found:`));
  for (const file of conflictingFiles) {
    console.log(pc.dim(`   └─ ${file}`));
  }
  console.log();

  const strategy = await p.select({
    message: "How would you like to handle conflicts?",
    options: [
      {
        value: "overwrite" as ConflictStrategy,
        label: "Overwrite existing files",
        hint: "Replace all conflicting files",
      },
      {
        value: "merge" as ConflictStrategy,
        label: "Merge (keep existing, add new only)",
        hint: "Skip files that already exist",
      },
      {
        value: "cancel" as ConflictStrategy,
        label: "Cancel",
        hint: "Abort the operation",
      },
    ],
  });

  return strategy as ConflictStrategy | symbol;
}

async function installTemplates(
  type: TemplateType,
  targetDir: string,
  selectedTemplates: string[],
  conflictStrategy: ConflictStrategy,
  target: InstructionTarget,
): Promise<InitResult> {
  const result: InitResult = { added: [], skipped: [] };

  const conflictingFiles = getConflictingFiles(targetDir, selectedTemplates);

  let templatesToInstall: string[];

  if (conflictStrategy === "merge") {
    templatesToInstall = selectedTemplates.filter((t) => !conflictingFiles.includes(t));
    result.skipped = conflictingFiles.filter((f) => selectedTemplates.includes(f));
  } else {
    templatesToInstall = selectedTemplates;
  }

  if (templatesToInstall.length === 0) {
    return result;
  }

  const templates = await fetchMultipleTemplates(type, templatesToInstall);

  ensureDir(targetDir);

  for (const [filename, content] of templates) {
    const transformedContent =
      target === "grok-build" && type === "rules" ? transformRuleForGrok(content) : content;

    writeFile(join(targetDir, filename), transformedContent);
    result.added.push(filename);
  }

  return result;
}

async function installSkills(
  targetDir: string,
  selectedSkills: string[],
  conflictStrategy: ConflictStrategy,
): Promise<InitResult> {
  const result: InitResult = { added: [], skipped: [] };
  const conflictingDirs = getConflictingDirs(targetDir, selectedSkills);

  let skillsToInstall: string[];

  if (conflictStrategy === "merge") {
    skillsToInstall = selectedSkills.filter((s) => !conflictingDirs.includes(s));
    result.skipped = conflictingDirs.filter((d) => selectedSkills.includes(d));
  } else {
    skillsToInstall = selectedSkills;
  }

  if (skillsToInstall.length === 0) {
    return result;
  }

  ensureDir(targetDir);

  for (const skillName of skillsToInstall) {
    const success = copyLocalSkill(skillName, targetDir);
    if (success) {
      result.added.push(skillName);
    }
  }

  return result;
}

export const initCommand = defineCommand({
  meta: {
    name: "init",
    description: "Initialize .grok/commands, .grok/rules, and .grok/skills in your project",
  },
  args: {
    force: {
      type: "boolean",
      alias: "f",
      description: "Overwrite existing files without prompting",
      default: false,
    },
    commands: {
      type: "boolean",
      alias: "c",
      description: "Only initialize commands",
      default: false,
    },
    rules: {
      type: "boolean",
      alias: "r",
      description: "Only initialize rules",
      default: false,
    },
    skills: {
      type: "boolean",
      alias: "s",
      description: "Only initialize skills",
      default: false,
    },
    all: {
      type: "boolean",
      alias: "a",
      description: "Install all templates without selection prompts",
      default: false,
    },
    target: {
      type: "string",
      alias: "t",
      description: "Target AI IDE: 'grok-build', 'github-copilot', or 'google-antigravity'",
      default: undefined,
    },
  },
  async run({ args }) {
    const cwd = process.cwd();
    const grokDir = getGrokDir(cwd);
    const commandsDir = getCommandsDir(cwd);
    const rulesDir = getRulesDir(cwd);
    const skillsDir = getSkillsDir(cwd);

    const initAll = !args.commands && !args.rules && !args.skills;
    const shouldInitCommands = initAll || args.commands;
    const shouldInitRules = initAll || args.rules;
    const shouldInitSkills = initAll || args.skills;

    p.intro(pc.bgCyan(pc.black(" grok-build-kit init ")));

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

    const s = p.spinner();

    let manifest: TemplateManifest;

    try {
      s.start("Fetching template manifest...");
      manifest = await fetchTemplateManifest();
      s.stop("Template manifest loaded");
    } catch (error) {
      s.stop("Failed to fetch manifest");
      p.cancel(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
      process.exit(1);
    }

    if (target === "github-copilot") {
      await handleCopilotInstallation(
        cwd,
        manifest,
        args,
        shouldInitCommands,
        shouldInitRules,
        shouldInitSkills,
      );
      return;
    }

    if (target === "google-antigravity") {
      await handleAntiGravityInstallation(
        cwd,
        manifest,
        args,
        shouldInitCommands,
        shouldInitRules,
        shouldInitSkills,
      );
      return;
    }

    const results: {
      commands?: InitResult;
      rules?: InitResult;
      skills?: InitResult;
    } = {};

    try {
      ensureDir(grokDir);

      if (shouldInitCommands) {
        let selectedCommands: string[];

        if (args.all) {
          selectedCommands = manifest.commands;
        } else {
          const selection = await selectTemplates("commands", manifest.commands);
          if (p.isCancel(selection)) {
            p.cancel("Operation cancelled");
            process.exit(0);
          }
          selectedCommands = selection;
        }

        const conflictingCommands = getConflictingFiles(commandsDir, selectedCommands);
        let commandStrategy: ConflictStrategy = "overwrite";

        if (conflictingCommands.length > 0 && !args.force) {
          const strategy = await handleConflicts("commands", conflictingCommands);
          if (p.isCancel(strategy) || strategy === "cancel") {
            p.cancel("Operation cancelled");
            process.exit(0);
          }
          commandStrategy = strategy;
        }

        s.start("Installing commands...");
        results.commands = await installTemplates(
          "commands",
          commandsDir,
          selectedCommands,
          commandStrategy,
          target,
        );
        s.stop("Commands installed");
      }

      if (shouldInitRules) {
        let selectedRules: string[];

        if (args.all) {
          selectedRules = manifest.rules;
        } else {
          const selection = await selectTemplates("rules", manifest.rules);
          if (p.isCancel(selection)) {
            p.cancel("Operation cancelled");
            process.exit(0);
          }
          selectedRules = selection;
        }

        const conflictingRules = getConflictingFiles(rulesDir, selectedRules);
        let ruleStrategy: ConflictStrategy = "overwrite";

        if (conflictingRules.length > 0 && !args.force) {
          const strategy = await handleConflicts("rules", conflictingRules);
          if (p.isCancel(strategy) || strategy === "cancel") {
            p.cancel("Operation cancelled");
            process.exit(0);
          }
          ruleStrategy = strategy;
        }

        s.start("Installing rules...");
        results.rules = await installTemplates(
          "rules",
          rulesDir,
          selectedRules,
          ruleStrategy,
          target,
        );
        s.stop("Rules installed");
      }

      if (shouldInitSkills) {
        let selectedSkills: string[];

        if (args.all) {
          selectedSkills = manifest.skills;
        } else {
          const selection = await selectTemplates("skills", manifest.skills);
          if (p.isCancel(selection)) {
            p.cancel("Operation cancelled");
            process.exit(0);
          }
          selectedSkills = selection;
        }

        const conflictingSkills = getConflictingDirs(skillsDir, selectedSkills);
        let skillStrategy: ConflictStrategy = "overwrite";

        if (conflictingSkills.length > 0 && !args.force) {
          const strategy = await handleConflicts("skills", conflictingSkills);
          if (p.isCancel(strategy) || strategy === "cancel") {
            p.cancel("Operation cancelled");
            process.exit(0);
          }
          skillStrategy = strategy;
        }

        s.start("Installing skills...");
        results.skills = await installSkills(skillsDir, selectedSkills, skillStrategy);
        s.stop("Skills installed");
      }

      printDivider();
      console.log();

      if (results.commands) {
        const { added, skipped } = results.commands;
        if (added.length > 0 || skipped.length > 0) {
          printSuccess(
            `Commands: ${highlight(added.length.toString())} added${skipped.length > 0 ? `, ${pc.yellow(skipped.length.toString())} skipped` : ""}`,
          );
          for (const f of added) {
            console.log(pc.dim(`   └─ ${pc.green("+")} ${f}`));
          }
          for (const f of skipped) {
            console.log(pc.dim(`   └─ ${pc.yellow("○")} ${f} (kept existing)`));
          }
        }
      }

      if (results.rules) {
        const { added, skipped } = results.rules;
        if (added.length > 0 || skipped.length > 0) {
          printSuccess(
            `Rules: ${highlight(added.length.toString())} added${skipped.length > 0 ? `, ${pc.yellow(skipped.length.toString())} skipped` : ""}`,
          );
          for (const f of added) {
            console.log(pc.dim(`   └─ ${pc.green("+")} ${f}`));
          }
          for (const f of skipped) {
            console.log(pc.dim(`   └─ ${pc.yellow("○")} ${f} (kept existing)`));
          }
        }
      }

      if (results.skills) {
        const { added, skipped } = results.skills;
        if (added.length > 0 || skipped.length > 0) {
          printSuccess(
            `Skills: ${highlight(added.length.toString())} added${skipped.length > 0 ? `, ${pc.yellow(skipped.length.toString())} skipped` : ""}`,
          );
          for (const f of added) {
            console.log(pc.dim(`   └─ ${pc.green("+")} ${f}`));
          }
          for (const f of skipped) {
            console.log(pc.dim(`   └─ ${pc.yellow("○")} ${f} (kept existing)`));
          }
        }
      }

      const totalAdded =
        (results.commands?.added.length ?? 0) +
        (results.rules?.added.length ?? 0) +
        (results.skills?.added.length ?? 0);
      const totalSkipped =
        (results.commands?.skipped.length ?? 0) +
        (results.rules?.skipped.length ?? 0) +
        (results.skills?.skipped.length ?? 0);

      if (totalAdded === 0 && totalSkipped > 0) {
        console.log();
        p.outro(pc.yellow("No new templates added (all selected files already exist)"));
      } else {
        console.log();
        p.outro(pc.green("✨ Grok Build Kit initialized successfully!"));
      }
    } catch (error) {
      s.stop("Failed");
      p.cancel(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
      process.exit(1);
    }
  },
});
