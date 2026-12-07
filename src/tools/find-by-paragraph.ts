import { PARAGRAPHS_PER_FILE } from "../build/transform";
import { conceptsBlock, familyName, referenceFull, volumeList } from "../render";
import { answer, invalid, loadManifest, paginate, plural, readPage, span, type ToolResult } from "../result";
import type { Store } from "../store";
import { PAGE_SIZE, type ParagraphBucketFile, type ParagraphVolumeFile } from "../types";
import { parseVolume } from "../volumes";

export interface FindByParagraphArgs {
  volume: string;
  paragraph: number;
  page?: number;
}

export async function findByParagraph(store: Store, args: FindByParagraphArgs): Promise<ToolResult> {
  const manifest = await loadManifest(store);
  const page = readPage(args.page);
  if (page === null) return invalid(manifest, `"page" must be a whole number from 1 up.`);
  const covered = manifest.volumes.map((v) => v.volume);
  const coveredText = `This release covers ${volumeList(covered)}.`;
  if (typeof args.volume !== "string" && typeof args.volume !== "number") {
    return invalid(manifest, `"volume" needs a volume of the Collected Works, such as "14" or "9ii". ${coveredText}`);
  }
  const { paragraph } = args;
  if (typeof paragraph !== "number" || !Number.isInteger(paragraph) || paragraph < 1) {
    return invalid(manifest, `"paragraph" must be a paragraph number, a whole number from 1 up.`);
  }

  const parsed = parseVolume(String(args.volume), covered);
  if (parsed.kind === "invalid") {
    return invalid(
      manifest,
      `"${String(args.volume).trim()}" is no volume of the Collected Works. ` +
        `"volume" takes a number from 1 to 20, with 9i and 9ii for the two parts of volume 9. ${coveredText}`,
    );
  }
  if (parsed.kind === "ambiguous") {
    return invalid(manifest, `volume 9 of the Collected Works has two parts. "volume" takes 9i or 9ii.`);
  }
  if (parsed.kind === "not_covered") {
    return answer("not_in_graph", manifest, [
      `Release ${manifest.release} does not cover CW ${parsed.volume}, so the graph holds nothing for any paragraph of that volume. ${coveredText}`,
    ]);
  }

  const volume = parsed.volume;
  const where = `CW ${volume}, par. ${paragraph}`;
  const file = await store.get<ParagraphVolumeFile>(`paragraphs/${volume}.json`);
  if (!file) throw new Error(`The paragraph index of CW ${volume} is missing from the data files.`);

  if (!file.cited.includes(paragraph)) {
    const before = file.cited.filter((p) => p < paragraph).pop();
    const after = file.cited.find((p) => p > paragraph);
    const near = [
      before !== undefined ? `par. ${before} (before)` : null,
      after !== undefined ? `par. ${after} (after)` : null,
    ].filter(Boolean);
    const stat = manifest.volumes.find((v) => v.volume === volume)!;
    return answer("not_in_graph", manifest, [
      `Nothing in the graph cites ${where} in release ${manifest.release}.`,
      `CW ${volume} is covered: ${plural(stat.references, "reference")} cite ${plural(stat.paragraphs, "paragraph")} of it, ` +
        `from par. ${stat.first} to par. ${stat.last}. Nearest cited: ${near.join(", ")}.`,
    ]);
  }

  const bucket = await store.get<ParagraphBucketFile>(
    `paragraphs/${volume}/${Math.floor(paragraph / PARAGRAPHS_PER_FILE)}.json`,
  );
  const entries = bucket?.[String(paragraph)];
  if (!entries?.length) throw new Error(`The references at ${where} are missing from the data files.`);
  const paged = paginate(entries, page, PAGE_SIZE);
  if (!paged) {
    const pages = Math.ceil(entries.length / PAGE_SIZE);
    return invalid(
      manifest,
      `page ${page} does not exist. The ${plural(entries.length, "reference")} at ${where} fill ${plural(pages, "page")}.`,
    );
  }

  const named = new Set<string>();
  const blocks = paged.items.map((e, i) => {
    named.add(e.subject).add(e.object);
    return [
      `${paged.from + i}. ${e.subject_label} [${e.subject}] ${e.relation} ${e.object_label} [${e.object}]`,
      `   Relation family: ${familyName(e.family)}.`,
      `   ${referenceFull(e.reference)}`,
    ].join("\n");
  });

  return answer("ok", manifest, [
    `${plural(paged.total, "reference cites", "references cite")} ${where} in release ${manifest.release}. ` +
      `${span(paged.from, paged.to, "Reference")} (page ${paged.page} of ${paged.pages}), ${paged.from === paged.to ? "with" : "each with"} its relation.`,
    blocks.join("\n"),
    conceptsBlock(named),
  ]);
}
