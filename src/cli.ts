import { createRequire } from "node:module";
import { defineCommand, runMain } from "citty";
import { addCommand } from "./commands/add";
import { initCommand } from "./commands/init";
import { instanceCommand } from "./commands/instance";
import { listCommand } from "./commands/list";
import { pullCommand } from "./commands/pull";
import { receiveCommand } from "./commands/receive";
import { removeCommand } from "./commands/remove";
import { shareCommand } from "./commands/share";
import { printBanner, printVersion } from "./utils/branding";

const require = createRequire(import.meta.url);
const pkg = require("../package.json") as { version: string };

const main = defineCommand({
  meta: {
    name: "grok-build-kit",
    version: pkg.version,
    description: "CLI toolkit to manage Grok Build rules, commands, and skills",
  },
  setup() {
    printBanner();
    printVersion(pkg.version);
  },
  subCommands: {
    init: initCommand,
    add: addCommand,
    pull: pullCommand,
    list: listCommand,
    remove: removeCommand,
    instance: instanceCommand,
    share: shareCommand,
    receive: receiveCommand,
  },
});

runMain(main);
