import { describe, expect, it } from "vitest";
import { composeCitation, findVersionDoi, parseCitationFile, releaseFrom } from "../src/build/release";

const CFF = `cff-version: 1.2.0
message: "If you use this dataset, please cite it as below."
title: "An invented graph: a made-up subtitle"
type: dataset
authors:
  - family-names: Tester
    given-names: Ada
    orcid: "https://orcid.org/0000-0000-0000-0000"
doi: 10.0000/fixture.1
version: "9.9.9"
date-released: "2026-01-02"
url: "https://example.test"
references:
  - type: article
    title: "Another title that must not win"
    authors:
      - family-names: Other
        given-names: Person
    doi: 10.0000/other
`;

describe("parseCitationFile", () => {
  it("reads the top-level title, version, date, DOI and first author", () => {
    expect(parseCitationFile(CFF)).toEqual({
      title: "An invented graph: a made-up subtitle",
      version: "9.9.9",
      date_released: "2026-01-02",
      concept_doi: "10.0000/fixture.1",
      author: "Tester, Ada",
    });
  });

  it("stops when a field is missing", () => {
    expect(() => parseCitationFile(CFF.replace(/^version:.*\n/m, ""))).toThrow(/version/);
  });
});

describe("composeCitation and releaseFrom", () => {
  it("builds the citation line and the release file", () => {
    const cff = parseCitationFile(CFF);
    expect(composeCitation(cff, "v9.9.9", "10.0000/fixture.2")).toBe(
      "Tester, Ada (2026). An invented graph: a made-up subtitle (v9.9.9) [Data set]. Zenodo. https://doi.org/10.0000/fixture.2",
    );
    const release = releaseFrom(cff, "v9.9.9", "10.0000/fixture.2", "https://example.test/graph.json");
    expect(release.version).toBe("v9.9.9");
    expect(release.sha256).toBeNull();
    expect(release.concept_doi).toBe("10.0000/fixture.1");
    expect(release.version_doi).toBe("10.0000/fixture.2");
    expect(release.date_released).toBe("2026-01-02");
  });

  it("stops when the citation file is for another version than the tag", () => {
    const cff = parseCitationFile(CFF);
    expect(() => releaseFrom(cff, "v9.9.8", "10.0000/fixture.2", "https://example.test/graph.json")).toThrow(/9\.9\.9/);
  });
});

describe("findVersionDoi", () => {
  const hits = {
    hits: {
      hits: [
        { doi: "10.0000/fixture.3", conceptdoi: "10.0000/fixture.1", metadata: { version: "10.0.0" } },
        { doi: "10.0000/fixture.2", conceptdoi: "10.0000/fixture.1", metadata: { version: "v9.9.9" } },
        { doi: "10.0000/stray", conceptdoi: "10.0000/elsewhere", metadata: { version: "9.9.9" } },
      ],
    },
  };
  it("finds the DOI of one version among the versions of the record", () => {
    expect(findVersionDoi(hits, "v9.9.9", "10.0000/fixture.1")).toBe("10.0000/fixture.2");
    expect(findVersionDoi(hits, "v10.0.0", "10.0000/fixture.1")).toBe("10.0000/fixture.3");
  });
  it("returns null when the version is not there yet", () => {
    expect(findVersionDoi(hits, "v1.0.0", "10.0000/fixture.1")).toBeNull();
    expect(findVersionDoi({}, "v1.0.0", "10.0000/fixture.1")).toBeNull();
  });
});
