import * as p from "@clack/prompts";
import type { InstructionTarget } from "../types/init";
import {
  getAgentDir,
  getAgentRulesDir,
  getAgentSkillsDir,
  getAgentWorkflowsDir,
  getCommandsDir,
  getCopilotCommandsDir,
  getCopilotInstructionsDir,
  getCopilotRulesDir,
  getCopilotSkillsDir,
  getGrokDir,
  getRulesDir,
  getSkillsDir,
} from "./fs";

interface TargetDirectories {
  rootDir: string;
  commandsDir: string;
  rulesDir: string;
  skillsDir: string;
}

interface TargetConfig {
  label: string;
  hint: string;
  commandsLabel: string;
  rulesLabel: string;
  rulesExtension: string;
  commandsExtension: string;
}

export const TARGET_CONFIGS: Record<InstructionTarget, TargetConfig> = {
  "grok-build": {
    label: "Grok Build",
    hint: ".grok/ directory",
    commandsLabel: "commands",
    rulesLabel: "rules",
    rulesExtension: ".md",
    commandsExtension: ".md",
  },
  "github-copilot": {
    label: "GitHub Copilot",
    hint: ".github/copilot-instructions/ directory",
    commandsLabel: "commands",
    rulesLabel: "rules",
    rulesExtension: ".md",
    commandsExtension: ".md",
  },
  "google-antigravity": {
    label: "Google AntiGravity",
    hint: ".agent/ directory",
    commandsLabel: "workflows",
    rulesLabel: "rules",
    rulesExtension: ".md",
    commandsExtension: ".md",
  },
};

export async function promptTargetSelection(): Promise<InstructionTarget | symbol> {
  return await p.select({
    message: "Which AI IDE are you targeting?",
    options: [
      {
        value: "grok-build" as const,
        label: "Grok Build",
        hint: "Work with .grok/ directory",
      },
      {
        value: "github-copilot" as const,
        label: "GitHub Copilot",
        hint: "Work with .github/copilot-instructions/",
      },
      {
        value: "google-antigravity" as const,
        label: "Google AntiGravity",
        hint: "Work with .agent/ directory",
      },
    ],
    initialValue: "grok-build",
  });
}

export function isValidTarget(value: string | undefined): value is InstructionTarget {
  return value === "grok-build" || value === "github-copilot" || value === "google-antigravity";
}

export function resolveTargetAlias(value: string | undefined): string | undefined {
  if (value !== "cursor") return value;

  console.warn("⚠ Target 'cursor' is deprecated and now maps to 'grok-build' (.grok/).");
  return "grok-build";
}

export function getTargetDirectories(
  target: InstructionTarget,
  cwd: string = process.cwd(),
): TargetDirectories {
  switch (target) {
    case "grok-build":
      return {
        rootDir: getGrokDir(cwd),
        commandsDir: getCommandsDir(cwd),
        rulesDir: getRulesDir(cwd),
        skillsDir: getSkillsDir(cwd),
      };
    case "github-copilot":
      return {
        rootDir: getCopilotInstructionsDir(cwd),
        commandsDir: getCopilotCommandsDir(cwd),
        rulesDir: getCopilotRulesDir(cwd),
        skillsDir: getCopilotSkillsDir(cwd),
      };
    case "google-antigravity":
      return {
        rootDir: getAgentDir(cwd),
        commandsDir: getAgentWorkflowsDir(cwd),
        rulesDir: getAgentRulesDir(cwd),
        skillsDir: getAgentSkillsDir(cwd),
      };
  }
}

export function getTargetConfig(target: InstructionTarget): TargetConfig {
  return TARGET_CONFIGS[target];
}
