import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { once } from "node:events";

const root = fileURLToPath(new URL("../", import.meta.url));
const jar = join(root, "backend/build/libs/dungeon-rush-online.jar");
const windows = process.platform === "win32";
const address = "http://127.0.0.1:8091";
const children = new Set();
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

function launch(command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: "inherit",
    ...options,
  });
  children.add(child);
  child.on("exit", () => children.delete(child));
  child.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  return child;
}

async function build() {
  const web = launch(
    windows ? "npm.cmd" : "npm",
    ["--prefix", "frontend", "run", "build"],
    {
      shell: windows,
      env: {
        ...process.env,
        NEXT_PUBLIC_ONLINE: "true",
        NEXT_PUBLIC_BASE_PATH: "",
        NEXT_PUBLIC_DUNGEON_LAN: "",
      },
    },
  );
  if ((await once(web, "exit"))[0] !== 0 || stopping)
    throw new Error("Falha na compilação do site.");
  const backend = launch(
    windows ? "gradlew.bat" : "./gradlew",
    ["-Ponline", "test", "bootJar"],
    { cwd: join(root, "backend"), shell: windows },
  );
  if ((await once(backend, "exit"))[0] !== 0)
    throw new Error("Falha na compilação do servidor.");
}

function serve() {
  const server = launch(
    "java",
    [
      "-jar",
      jar,
      "--spring.profiles.active=online",
      "--server.address=127.0.0.1",
      "--server.port=8091",
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  server.on("exit", () => stop(1));
  // Only publish after this process successfully binds the private port.
  let started = false;
  const timeout = setTimeout(() => {
    console.error("O servidor não iniciou.");
    stop(1);
  }, 60000);
  timeout.unref();
  createInterface({ input: server.stdout }).on("line", (line) => {
    console.log(line);
    if (started || stopping || !line.includes("Started DungeonRushApplication"))
      return;
    started = true;
    clearTimeout(timeout);
    const tunnel = launch(
      "ngrok",
      ["http", address, "--inspect=false", "--log=stdout", "--log-format=json"],
      { stdio: ["ignore", "pipe", "inherit"] },
    );
    tunnel.on("exit", () => stop(1));
    createInterface({ input: tunnel.stdout }).on("line", (raw) => {
      let event;
      try {
        event = JSON.parse(raw);
      } catch {
        return;
      }
      if (event.url?.startsWith("https://") && event.msg === "started tunnel") {
        console.log(
          `\nDungeon Rush online\n${event.url}/room/\nAbra este endereço para criar a sala. Ctrl+C encerra a sessão.\n`,
        );
      } else if (["eror", "error", "crit"].includes(event.lvl))
        console.error(event.msg);
    });
  });
}

try {
  if (["build","start"].includes(process.argv[2])) await build();
  if (process.argv[2] === "start" && !stopping) serve();
} catch (error) {
  console.error(error.message);
  stop(1);
}
