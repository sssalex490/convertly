import { unzipSync, strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { createZip } from "@/lib/zip";

describe("createZip", () => {
  it("creates a valid archive with the right contents", async () => {
    const zip = await createZip([
      { name: "a.txt", blob: new Blob(["hello"]) },
      { name: "b.txt", blob: new Blob(["world"]) },
    ]);
    expect(zip.type).toBe("application/zip");
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
    expect(Object.keys(files).sort()).toEqual(["a.txt", "b.txt"]);
    expect(strFromU8(files["a.txt"])).toBe("hello");
  });

  it("de-duplicates names so nothing is overwritten", async () => {
    const zip = await createZip([
      { name: "same.png", blob: new Blob(["1"]) },
      { name: "same.png", blob: new Blob(["2"]) },
    ]);
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
    expect(Object.keys(files).sort()).toEqual(["same (2).png", "same.png"]);
  });

  it("sanitizes hostile entry names (no path traversal)", async () => {
    const zip = await createZip([{ name: "../../evil.txt", blob: new Blob(["x"]) }]);
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
    expect(Object.keys(files)).toEqual(["evil.txt"]);
  });
});
