import { describe, expect, it } from "vitest";
import { dedupeTags, tagKey } from "@/lib/tags";

describe("tagKey", () => {
  it("trims, collapses spaces and lowercases", () => {
    expect(tagKey(" Docker ")).toBe("docker");
    expect(tagKey("Next.js   App")).toBe("next.js app");
  });
});

describe("dedupeTags", () => {
  it("merges case and whitespace variants and keeps the first spelling", () => {
    expect(dedupeTags(["Docker", " docker ", "Terraform"])).toEqual([
      { key: "docker", name: "Docker" },
      { key: "terraform", name: "Terraform" },
    ]);
  });

  it("drops empty entries", () => {
    expect(dedupeTags(["  ", ""])).toEqual([]);
  });
});
