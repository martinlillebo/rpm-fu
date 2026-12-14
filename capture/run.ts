import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { Capture, CaptureFile, CaptureResult, Distro } from "../src/content/types.ts";
import { CAPTURES } from "./commands.ts";

const run = promisify(execFile);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export const PINNED_IMAGES: Record<Distro, string> = {
  fedora: "registry.fedoraproject.org/fedora:45",
  alma: "quay.io/almalinuxorg/almalinux:10.3",
};

// Overrides for the drift alarm (.github/workflows/drift.yml); normal captures use the pinned images.
export const IMAGES: Record<Distro, string> = {
  fedora: process.env.RPMFU_FEDORA_IMAGE || PINNED_IMAGES.fedora,
  alma: process.env.RPMFU_ALMA_IMAGE || PINNED_IMAGES.alma,
};
const OUTPUT = process.env.RPMFU_CAPTURES_OUT ? resolve(process.env.RPMFU_CAPTURES_OUT) : join(root, "src/content/captures.json");

async function sh(args: string[]): Promise<CaptureResult> {
  try {
    const { stdout, stderr } = await run("podman", args, { maxBuffer: 64 * 1024 * 1024 });
    return { stdout, stderr, exitCode: 0 };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; code?: number };
    return { stdout: err.stdout ?? "", stderr: err.stderr ?? "", exitCode: typeof err.code === "number" ? err.code : 1 };
  }
}

function exec(container: string, command: string) {
  return sh(["exec", "-w", "/root", "-e", "LANG=C.UTF-8", "-e", "TZ=UTC", container, "bash", "-c", command]);
}

async function captureDistro(distro: Distro): Promise<{ results: Map<string, CaptureResult>; rpm: string; dnf: string }> {
  const name = `rpmfu-capture-${distro}`;
  await sh(["rm", "-f", "-t", "0", name]);
  const started = await sh(["run", "-d", "--name", name, "-v", `${join(root, "dojo")}:/dojo:ro,z`, IMAGES[distro], "sleep", "infinity"]);
  if (started.exitCode !== 0) throw new Error(`${distro}: could not start container\n${started.stderr}`);
  try {
    console.error(`[${distro}] building the Dojo...`);
    const setup = await exec(name, "bash /dojo/setup.sh");
    if (setup.exitCode !== 0) throw new Error(`${distro}: Dojo setup failed\n${setup.stdout}\n${setup.stderr}`);
    const rpm = (await exec(name, "rpm --version")).stdout.trim();
    const dnf = (await exec(name, "dnf --version | head -n 1")).stdout.trim();
    const results = new Map<string, CaptureResult>();
    for (const { id, command } of CAPTURES) {
      results.set(id, await exec(name, command));
    }
    console.error(`[${distro}] ${results.size} captures (${rpm}, dnf ${dnf})`);
    return { results, rpm, dnf };
  } finally {
    await sh(["rm", "-f", "-t", "0", name]);
  }
}

async function main() {
  const ids = new Set<string>();
  for (const { id } of CAPTURES) {
    if (ids.has(id)) throw new Error(`Duplicate capture id: ${id}`);
    ids.add(id);
  }
  const [fedora, alma] = await Promise.all([captureDistro("fedora"), captureDistro("alma")]);
  const captures: Record<string, Capture> = {};
  for (const { id, command } of CAPTURES) {
    captures[id] = { id, command, fedora: fedora.results.get(id)!, alma: alma.results.get(id)! };
  }
  const file: CaptureFile = {
    generatedAt: new Date().toISOString(),
    images: IMAGES,
    versions: { fedora: { rpm: fedora.rpm, dnf: fedora.dnf }, alma: { rpm: alma.rpm, dnf: alma.dnf } },
    captures,
  };
  writeFileSync(OUTPUT, JSON.stringify(file, null, 2) + "\n");
  console.error(`Wrote ${Object.keys(captures).length} captures to ${OUTPUT} (${IMAGES.fedora}, ${IMAGES.alma})`);
}

await main();
