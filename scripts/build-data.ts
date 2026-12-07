// Fetches the dataset file of the release named in release.json, checks it,
// and writes the data files and pages the Worker serves. The output holds the
// quotations, so it goes to build/, which git ignores.
//
//   npm run build:data                      fetch from the site and build
//   npm run build:data -- --accept-changed  record a changed checksum for the same version
//   npm run build:data -- --from <file>     build from a local copy of graph.json

import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderPages } from "../src/build/pages";
import { BuildError, transform } from "../src/build/transform";
import type { Manifest, RawGraph, Release } from "../src/types";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const acceptChanged = args.includes("--accept-changed");
const fromIndex = args.indexOf("--from");
const fromFile = fromIndex >= 0 ? args[fromIndex + 1] : undefined;
const outDir = join(root, "build", "assets");

function stop(message: string): never {
  console.error(`\nBuild stopped. ${message}\n`);
  process.exit(1);
}

async function main(): Promise<void> {
  const releasePath = join(root, "release.json");
  const release = JSON.parse(await readFile(releasePath, "utf8")) as Release;

  let bytes: Buffer;
  if (fromFile) {
    bytes = await readFile(resolve(fromFile));
    console.log(`Dataset file: ${resolve(fromFile)} (local copy)`);
  } else {
    const response = await fetch(release.dataset_url, { headers: { accept: "application/json" } });
    if (!response.ok) stop(`${release.dataset_url} answered ${response.status}.`);
    bytes = Buffer.from(await response.arrayBuffer());
    console.log(`Dataset file: ${release.dataset_url}`);
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  console.log(`SHA-256:      ${sha256} (${bytes.length} bytes)`);

  let graph: RawGraph;
  try {
    graph = JSON.parse(bytes.toString("utf8")) as RawGraph;
  } catch {
    stop("The dataset file is not valid JSON.");
  }

  if (graph._version !== release.version) {
    stop(
      `The dataset file is ${graph._version} and release.json expects ${release.version}. ` +
        `If the atlas has a new release, run: npm run release:update -- ${graph._version}`,
    );
  }
  if (release.sha256 && release.sha256 !== sha256 && !acceptChanged) {
    stop(
      `The dataset file changed while its version stayed ${release.version}.\n` +
        `  recorded: ${release.sha256}\n  fetched:  ${sha256}\n` +
        `This is what a removed or corrected quotation on the site looks like. ` +
        `To build from the new file and record its checksum, run: npm run build:data -- --accept-changed`,
    );
  }

  let files: Map<string, unknown>;
  try {
    files = transform(graph, release, sha256);
  } catch (error) {
    if (error instanceof BuildError) stop(error.message);
    throw error;
  }
  const manifest = files.get("manifest.json") as Manifest;
  const pages = renderPages(
    {
      index: await readFile(join(root, "content", "index.md"), "utf8"),
      privacy: await readFile(join(root, "content", "privacy.md"), "utf8"),
      terms: await readFile(join(root, "content", "terms.md"), "utf8"),
      support: await readFile(join(root, "content", "support.md"), "utf8"),
      favicon: await readFile(join(root, "content", "favicon.svg"), "utf8"),
    },
    manifest,
  );
  files.set("pages.json", pages);

  await rm(outDir, { recursive: true, force: true });
  let total = 0;
  let largest = { path: "", size: 0 };
  for (const [path, value] of files) {
    const target = join(outDir, "data", path);
    const text = JSON.stringify(value);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, text);
    total += text.length;
    if (text.length > largest.size) largest = { path, size: text.length };
  }

  if (release.sha256 !== sha256) {
    await writeFile(releasePath, `${JSON.stringify({ ...release, sha256 }, null, 2)}\n`);
    console.log(`release.json: checksum ${release.sha256 ? "updated" : "recorded"}`);
  }

  const overByNaiveCount = graph.edges
    .flatMap((e) => e.references)
    .filter((r) => r.quote.split(" ").length > 25).length;

  console.log(`Release:      ${manifest.release}, generated ${manifest.generated}`);
  console.log(
    `Counts:       ${manifest.counts.concepts} concepts, ${manifest.counts.relations} relations, ` +
      `${manifest.counts.references} references (equal to the counts the dataset file states)`,
  );
  console.log(`Volumes:      ${manifest.volumes.map((v) => v.volume).join(", ")}`);
  console.log(`Quotes:       passed through unchanged; ${overByNaiveCount} count more than 25 words by a split on spaces`);
  console.log(`Written:      ${files.size} files, ${(total / 1e6).toFixed(1)} MB, to ${outDir}`);
  console.log(`Largest file: ${largest.path} (${(largest.size / 1e3).toFixed(0)} kB)`);
}

await main();
