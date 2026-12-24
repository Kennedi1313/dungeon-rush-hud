import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const windows = process.platform === "win32";
if (!existsSync(join(root, "frontend", "node_modules", "next"))) {
  console.error("Instale as dependências primeiro com npm --prefix frontend install");
  process.exit(1);
}
const children = [];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill("SIGTERM");
  setTimeout(() => process.exit(code), 500);
}
function launch(command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: "inherit", shell: windows });
  children.push(child);
  child.on("error", (error) => { console.error(error.message); stop(1); });
  child.on("exit", (code) => { if (!stopping) stop(code ?? 1); });
}
console.log("\nDungeon Rush na rede local");
console.log("Mestre: http://localhost:3000");
const privateHosts = [];
for (const list of Object.values(networkInterfaces())) {
  for (const address of list ?? []) {
    if (address.family === "IPv4" && !address.internal) {
      console.log(`Colegas: http://${address.address}:3000`);
      if (/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(address.address)) privateHosts.push(address.address);
    }
  }
}
console.log("Compartilhe o endereço da rede Wi-Fi e o código da sala. Ctrl+C encerra os serviços.\n");
launch(windows ? "gradlew.bat" : "./gradlew", ["bootRun"], join(root, "backend"));
process.env.NEXT_PUBLIC_DUNGEON_LAN = process.env.DUNGEON_LAN_HOST || privateHosts[0] || "";
launch(windows ? "npm.cmd" : "npm", ["run", "dev", "--", "--hostname", "0.0.0.0", "--port", "3000"], join(root, "frontend"));
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
