<p align="center">
  <img src="./thumbnail.png" alt="Grok Build Kit" width="768" />
</p>

<h1 align="center">✦ Grok Build Kit ✦</h1>

<p align="center">
  <b>Supercharge your AI IDE with rules & commands</b><br/>
  <sub>A CLI toolkit to manage, share, and sync Grok Build, GitHub Copilot, and Google AntiGravity configurations</sub>
</p>

<p align="center">
  <a style="text-decoration: none;" href="https://www.npmjs.com/package/grok-build-kit-cli" target="_blank">
    <img src="https://img.shields.io/npm/v/grok-build-kit-cli?style=flat-square&color=000000" alt="npm version" />
  </a>
  <a style="text-decoration: none;" href="https://www.npmjs.com/package/grok-build-kit-cli" target="_blank">
    <img src="https://img.shields.io/npm/dm/grok-build-kit-cli?style=flat-square&color=000000" alt="npm downloads" />
  </a>
  <!-- <img src="https://img.shields.io/github/license/JoaoVictorLouro/grok-build-kit?style=flat-square&color=0047E1" alt="license" /> -->
</p>

## 🚀 Quick Start

```bash
# Install globally
npm install -g grok-build-kit-cli

# Or use directly with npx
npx grok-build-kit-cli init
```

**CLI Aliases:** `grok-build-kit`, `gbk`, or `ck`

```bash
# All of these work
grok-build-kit init
gbk init
ck init
```

## ✨ Features

- **📜 Commands** - Reusable prompt templates for common tasks
- **📋 Rules** - Project-specific AI behavior guidelines
- **🎓 Skills** - Comprehensive guides with references for specialized domains
- **🔄 Sync** - Keep configurations updated from the community
- **🎯 Multi-Target** - Support for Grok Build, GitHub Copilot, and Google AntiGravity
- **🔗 Share Anywhere** - Share configs over LAN or Internet (via localtunnel/ngrok)
- **🖥️ Multi-Instance** - Run multiple Grok Build accounts simultaneously (macOS)
- **⚡ Instance Aliases** - Create shell commands to quickly open projects in specific instances
- **🎨 Beautiful CLI** - Delightful terminal experience

## 📦 Commands

### `init`

Initialize commands, rules, and skills in your project with curated templates. Supports Grok Build, GitHub Copilot, and Google AntiGravity.

```bash
grok-build-kit init                       # Interactive: choose target IDE
grok-build-kit init -t grok-build         # Initialize for Grok Build (.grok/)
grok-build-kit init -t github-copilot     # Initialize for GitHub Copilot (.github/copilot-instructions/)
grok-build-kit init -t google-antigravity # Initialize for Google AntiGravity (.agent/)
grok-build-kit init -c                    # Only initialize commands
grok-build-kit init -r                    # Only initialize rules
grok-build-kit init -s                    # Only initialize skills
grok-build-kit init -f                    # Force overwrite existing files
grok-build-kit init -a                    # Install all templates without selection prompts
```

**Target options:**
- `grok-build` (default) - Creates `.grok/` directory structure for Grok Build (`cursor` is accepted as a deprecated alias)
- `github-copilot` - Creates `.github/copilot-instructions.md` and related structure for GitHub Copilot
- `google-antigravity` - Creates `.agent/` directory with rules, workflows, and skills for Google AntiGravity

### `add`

Interactively create a new command, rule, or skill with a starter template. Supports targeting different AI IDEs.

```bash
grok-build-kit add                              # Interactive mode (prompts for target)
grok-build-kit add --target grok-build          # Add to Grok Build
grok-build-kit add --target github-copilot      # Add to GitHub Copilot
grok-build-kit add --target google-antigravity  # Add to Google AntiGravity
grok-build-kit add -t command                   # Add a command
grok-build-kit add -t rule                      # Add a rule
grok-build-kit add -t skill                     # Add a skill
grok-build-kit add -t command -n my-command     # Quick create
grok-build-kit add --target grok-build -t rule -n my-rule  # Full example
```

### `pull`

Fetch the latest updates from the grok-build-kit repository. Supports targeting different AI IDEs.

```bash
grok-build-kit pull                         # Interactive mode (prompts for target)
grok-build-kit pull -t grok-build           # Pull to Grok Build
grok-build-kit pull -t github-copilot       # Pull to GitHub Copilot
grok-build-kit pull -t google-antigravity   # Pull to Google AntiGravity
grok-build-kit pull -c                      # Only pull commands
grok-build-kit pull -r                      # Only pull rules
grok-build-kit pull -s                      # Only pull skills
grok-build-kit pull -f                      # Force overwrite without confirmation
grok-build-kit pull -t grok-build -r -f     # Pull rules to Grok Build with force
```

### `list`

Display all available commands, rules, and skills in your project.

```bash
grok-build-kit list           # List everything
grok-build-kit list -c        # Only list commands
grok-build-kit list -r        # Only list rules
grok-build-kit list -s        # Only list skills
grok-build-kit list -v        # Verbose mode with file paths
```

### `remove`

Remove a command, rule, or skill from your project. Supports targeting different AI IDEs.

```bash
grok-build-kit remove                        # Interactive mode (prompts for target)
grok-build-kit remove --target grok-build    # Remove from Grok Build
grok-build-kit remove --target github-copilot       # Remove from GitHub Copilot
grok-build-kit remove --target google-antigravity   # Remove from Google AntiGravity
grok-build-kit remove -t command -n my-command      # Quick remove
grok-build-kit remove -f                     # Skip confirmation
grok-build-kit remove --target grok-build -t rule -n my-rule -f  # Full example
```

### `share`

Share AI IDE configs over LAN or Internet via HTTP. Perfect for transferring your configuration to another machine.

```bash
grok-build-kit share                    # Interactive mode (choose LAN or Internet)
grok-build-kit share -p 9000            # Use a specific port
grok-build-kit share -n lan             # Share over local network only
grok-build-kit share -n internet        # Share via public tunnel URL
grok-build-kit share -n internet -t localtunnel   # Use localtunnel (default, free)
grok-build-kit share -n internet -t ngrok         # Use ngrok (more reliable)
```

**Network modes:**

| Mode | Description | Use Case |
|------|-------------|----------|
| `lan` | Local network only | Same WiFi/network, faster |
| `internet` | Public tunnel URL | Different networks, anywhere |

**Tunnel providers:**

| Provider | Pros | Setup |
|----------|------|-------|
| `localtunnel` | Free, no account required | Works out of the box |
| `ngrok` | More reliable, stable URLs | Requires [free account](https://dashboard.ngrok.com) |

**How it works:**

- Detects available configs (`.grok`, `.agent`, `.github`) in current directory
- Starts an HTTP server (LAN) or creates a public tunnel (Internet)
- Displays the `receive` command to run on the target machine
- Automatically shuts down after successful transfer

### `receive`

Receive and extract shared AI IDE configs from a `grok-build-kit share` URL.

```bash
grok-build-kit receive http://192.168.1.15:8080     # Receive from LAN URL
grok-build-kit receive https://abc123.loca.lt       # Receive from tunnel URL
grok-build-kit receive https://abc123.ngrok.io      # Receive from ngrok URL
grok-build-kit receive <url> -f                     # Force overwrite without prompts
```

**Conflict handling:**

When existing configs are detected, you can choose to:
- **Overwrite** - Replace all conflicting files
- **Merge** - Keep existing files, add new ones only
- **Cancel** - Abort the operation

**Example workflow (LAN):**

```bash
# On source machine (has the configs)
cd ~/project-with-configs
grok-build-kit share -n lan
# Output: grok-build-kit receive http://192.168.1.15:8080

# On target machine (same network)
cd ~/new-project
grok-build-kit receive http://192.168.1.15:8080
```

**Example workflow (Internet):**

```bash
# On source machine (has the configs)
cd ~/project-with-configs
grok-build-kit share -n internet
# Output: grok-build-kit receive https://abc123.loca.lt

# On target machine (anywhere in the world)
cd ~/new-project
grok-build-kit receive https://abc123.loca.lt
```

### `instance`

Manage multiple Grok Build instances for multi-account login. **macOS only.**

This command allows you to create separate Grok Build instances, each with its own identity (bundle ID) and data directory. Perfect for users who need to work with multiple Grok Build accounts simultaneously.

```bash
grok-build-kit instance                                  # Interactive mode
grok-build-kit instance -l                               # List existing instances
grok-build-kit instance -a create -n "Grok Work"       # Create instance
grok-build-kit instance -a alias -n "Grok Work"        # Add/update alias for instance
grok-build-kit instance -a reinstall -n "Grok Work"    # Reinstall instance (fix after updates)
grok-build-kit instance -a remove -n "Grok Work"       # Remove instance
```

**How it works:**

- Creates a copy of Grok Build.app in `~/Applications/`
- Assigns a unique bundle identifier (e.g., `com.grok.grokwork`)
- Creates a separate data directory in `~/Library/Application Support/`
- Re-signs the app with an ad-hoc signature
- Each instance can be logged into with a different Grok Build account
- Reinstall refreshes the instance with the latest Grok Build version while preserving your data

**Shell Aliases:**

When creating an instance, you can set up a shell alias to quickly open directories in that instance (similar to the `grok` command):

```bash
# Create instance with interactive alias setup
grok-build-kit instance -a create -n "Grok Work"
# You'll be prompted: "Would you like to create a shell alias?"

# Create instance with alias in one command
grok-build-kit instance -a create -n "Grok Work" -A grok-work

# Specify alias storage location
grok-build-kit instance -a create -n "Grok Work" -A grok-work --aliasLocation shell-config
grok-build-kit instance -a create -n "Grok Work" -A grok-work --aliasLocation home-bin
grok-build-kit instance -a create -n "Grok Work" -A grok-work --aliasLocation usr-local-bin

# Skip alias creation prompt
grok-build-kit instance -a create -n "Grok Work" --skipAlias
```

**Managing aliases for existing instances:**

Use the `alias` action to add, update, or remove aliases for instances that already exist:

```bash
# Interactive alias management
grok-build-kit instance -a alias
# Select an instance, then choose to add/update/remove alias

# Add or update alias for a specific instance
grok-build-kit instance -a alias -n "Grok Work"

# Directly specify the alias name
grok-build-kit instance -a alias -n "Grok Work" -A grok-work

# Specify alias name and storage location
grok-build-kit instance -a alias -n "Grok Work" -A grok-work --aliasLocation home-bin
```

**Alias storage locations:**

| Location | Path | Description |
|----------|------|-------------|
| `shell-config` | `~/.zshrc` or `~/.bashrc` | Adds a shell function (restart terminal or `source` to activate) |
| `home-bin` | `~/bin/` | Creates an executable script (add `~/bin` to PATH if needed) |
| `usr-local-bin` | `/usr/local/bin/` | Creates a system-wide executable (may require sudo) |

**Using aliases:**

After creating an alias, you can open directories in your Grok Build instance:

```bash
# Open current directory
grok-work .

# Open a specific project
grok-work ~/projects/my-app

# The alias works just like the original 'grok' command
```

**Example workflow:**

```bash
# Create an instance for work projects with alias
grok-build-kit instance -a create -n "Grok Enterprise"
# When prompted, set alias to "grok-work"

# Create another for personal use
grok-build-kit instance -a create -n "Grok Personal" -A grok-personal

# List all your instances (shows associated aliases)
grok-build-kit instance --list
# Output:
# ● Grok Enterprise (alias: grok-work)
#   └─ ~/Applications/Grok Enterprise.app
# ● Grok Personal (alias: grok-personal)
#   └─ ~/Applications/Grok Personal.app

# Use the aliases to open projects
grok-work ~/work/project-a
grok-personal ~/personal/side-project

# Add alias to an instance that doesn't have one
grok-build-kit instance -a alias -n "Grok Enterprise" -A grok-enterprise

# Update an existing alias (change name or storage location)
grok-build-kit instance -a alias -n "Grok Enterprise"
# Select "Update alias" to change the alias name

# Fix an instance after Grok Build update (preserves your data and alias)
grok-build-kit instance -a reinstall -n "Grok Enterprise"

# Remove an instance (will prompt to remove associated alias)
grok-build-kit instance -a remove -n "Grok Personal"
```

## 📁 Directory Structure

After running `grok-build-kit init`, your project will have different structures depending on the target:

### Grok Build (default)

```
your-project/
└── .grok/
    ├── commands/              # Prompt templates (.md)
    │   ├── docs.md
    │   ├── explain.md
    │   ├── fix.md
    │   ├── implement.md
    │   ├── refactor.md
    │   ├── review.md
    │   └── test.md
    ├── rules/                 # AI behavior rules (.md)
    │   ├── coding-style.md
    │   ├── git.md
    │   └── toc.md
    └── skills/                # Comprehensive guides with references
        ├── aesthetic/
        │   ├── SKILL.md
        │   ├── assets/
        │   └── references/
        ├── backend-development/
        │   ├── SKILL.md
        │   └── references/
        ├── frontend-design/
        │   ├── SKILL.md
        │   └── references/
        ├── frontend-development/
        │   ├── SKILL.md
        │   └── resources/
        ├── problem-solving/
        │   ├── SKILL.md
        │   └── references/
        ├── research/
        │   └── SKILL.md
        ├── sequential-thinking/
        │   ├── SKILL.md
        │   ├── references/
        │   └── scripts/
        └── ui-styling/
            ├── SKILL.md
            └── references/
```

### GitHub Copilot

```
your-project/
└── .github/
    ├── copilot-instructions.md    # Main instructions file
    └── copilot-instructions/      # Organized instructions
        ├── commands/              # Prompt templates (.md)
        │   ├── docs.md
        │   ├── explain.md
        │   ├── fix.md
        │   ├── implement.md
        │   ├── refactor.md
        │   ├── review.md
        │   └── test.md
        ├── rules/                 # AI behavior rules (.md)
        │   ├── coding-style.md
        │   ├── git.md
        │   └── toc.md
        └── skills/                # Comprehensive guides with references
            ├── aesthetic/
            │   ├── SKILL.md
            │   ├── assets/
            │   └── references/
            ├── backend-development/
            │   ├── SKILL.md
            │   └── references/
            └── ... (other skills)
```

### Google AntiGravity

```
your-project/
└── .agent/
    ├── workflows/                 # Workflow templates (.md)
    │   ├── docs.md
    │   ├── explain.md
    │   ├── fix.md
    │   ├── implement.md
    │   ├── refactor.md
    │   ├── review.md
    │   └── test.md
    ├── rules/                     # AI behavior rules (.md)
    │   ├── coding-style.md
    │   ├── git.md
    │   └── toc.md
    └── skills/                    # Comprehensive guides with references
        ├── aesthetic/
        │   ├── SKILL.md
        │   ├── assets/
        │   └── references/
        ├── backend-development/
        │   ├── SKILL.md
        │   └── references/
        └── ... (other skills)
```

## 🎯 Included Templates

### Commands

| Command     | Description                                    |
| ----------- | ---------------------------------------------- |
| `docs`      | Create or update documentation                 |
| `explain`   | Clear technical explanations                   |
| `fix`       | Diagnose and fix bugs with root cause analysis |
| `implement` | Convert feature ideas into actionable plans    |
| `refactor`  | Improve code quality without changing behavior |
| `review`    | Comprehensive code review checklist            |
| `test`      | Generate comprehensive test suites             |

### Rules

| Rule           | Description                                |
| -------------- | ------------------------------------------ |
| `coding-style` | Core coding conventions and best practices |
| `git`          | Commit and branching conventions           |
| `toc`          | Table of contents for rule selection      |

### Skills

| Skill                  | Description                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `aesthetic`            | Visual design principles, storytelling, and micro-interactions for distinctive interfaces |
| `backend-development`  | API design, architecture, authentication, security, and DevOps patterns           |
| `frontend-design`      | Create distinctive, production-grade interfaces with bold aesthetics (avoid generic AI slop) |
| `frontend-development` | React/TypeScript patterns: Suspense, lazy loading, TanStack Query/Router, MUI v7, file organization |
| `problem-solving`      | Techniques for complexity spirals, innovation blocks, meta-patterns, and scale testing |
| `research`             | Systematic research methodology for technical solutions with report generation     |
| `sequential-thinking`  | Structured problem-solving with revision, branching, and hypothesis verification   |
| `ui-styling`           | shadcn/ui components, Tailwind CSS utilities, theming, accessibility, and canvas-based visual design |

## 🛠️ Development

```bash
# Clone the repo
git clone https://github.com/JoaoVictorLouro/grok-build-kit.git
cd grok-build-kit

# Install dependencies
pnpm install

# Build
pnpm build

# Run locally
node dist/cli.js

# Development mode (watch)
pnpm dev
```

### Requirements

- Node.js >= 18.0.0

## 📄 License

MIT © [duongductrong](https://github.com/duongductrong)

---

<p align="center">
  Made with ♥ for the Grok Build community
</p>
