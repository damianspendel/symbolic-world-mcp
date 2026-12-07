// Rewrites release.json for a new release of the atlas.
//
//   npm run release:update -- v3.1.0
//   npm run release:update -- v3.1.0 --version-doi 10.5281/zenodo.NNNNNNNN
//
// It reads CITATION.cff at that tag of the public atlas repository and looks
// up the DOI of the version on Zenodo. The data build that follows records
// the checksum of the dataset file.

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findVersionDoi, parseCitationFile, releaseFrom } from "../src/build/release";
import type { Release } from "../src/types";

const ATLAS_REPOSITORY = "damianspendel/symbolic-world";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const version = args.find((a) => /^v\d+\.\d+\.\d+$/.test(a));
const doiIndex = args.indexOf("--version-doi");
const givenDoi = doiIndex >= 0 ? args[doiIndex + 1] : undefined;

function stop(message: string): never {
  console.error(`\nRelease update stopped. ${message}\n`);
  process.exit(1);
}

async function main(): Promise<void> {
  if (!version) stop("Name the release, for example: npm run release:update -- v3.1.0");
  const releasePath = join(root, "release.json");
  const current = JSON.parse(await readFile(releasePath, "utf8")) as Release;

  const cffUrl = `https://raw.githubusercontent.com/${ATLAS_REPOSITORY}/${version}/CITATION.cff`;
  const cffResponse = await fetch(cffUrl);
  if (!cffResponse.ok) stop(`${cffUrl} answered ${cffResponse.status}. Is the tag ${version} public?`);
  const cff = parseCitationFile(await cffResponse.text());

  let versionDoi = givenDoi;
  if (!versionDoi) {
    const recordId = cff.concept_doi.split("zenodo.")[1];
    const zenodoUrl = `https://zenodo.org/api/records?q=conceptrecid:${recordId}&all_versions=true&size=25&sort=mostrecent`;
    // Zenodo refuses Node's default User-Agent with 403, so the request names a neutral one.
    const zenodo = await fetch(zenodoUrl, { headers: { accept: "application/json", "user-agent": "release-script/1.0" } });
    if (!zenodo.ok) {
      stop(
        `Zenodo answered ${zenodo.status} to the version lookup, so the DOI of ${version} is unknown. ` +
          `Pass it by hand: npm run release:update -- ${version} --version-doi 10.5281/zenodo.NNNNNNNN`,
      );
    }
    versionDoi = findVersionDoi(await zenodo.json(), version, cff.concept_doi) ?? undefined;
    if (!versionDoi) {
      stop(
        `Zenodo lists no version ${version} under ${cff.concept_doi} yet. ` +
          `Pass its DOI by hand: npm run release:update -- ${version} --version-doi 10.5281/zenodo.NNNNNNNN`,
      );
    }
  }

  let next: Release;
  try {
    next = releaseFrom(cff, version, versionDoi, current.dataset_url);
  } catch (error) {
    stop((error as Error).message);
  }
  await writeFile(releasePath, `${JSON.stringify(next, null, 2)}\n`);

  console.log(`release.json now names ${next.version} (was ${current.version}).`);
  for (const key of ["version_doi", "concept_doi", "date_released", "citation"] as const) {
    if (current[key] !== next[key]) console.log(`  ${key}: ${current[key]} -> ${next[key]}`);
  }
  console.log(`Next: npm run build:data, then npm test, then a deploy on Damian's word.`);
}

await main();
