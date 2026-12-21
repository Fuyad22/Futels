import { describe, expect, it } from "vitest";
import { highlight } from "@/lib/docs-highlight";

describe("docs highlighter", () => {
  const samples: [Parameters<typeof highlight>[1], string][] = [
    ["shell", `curl -G https://www.futels.com/api/v1/climate/forecast \\\n  -H "Authorization: Bearer $FUTELS_API_KEY" \\\n  --data-urlencode "district=sylhet"`],
    ["js", "const res = await fetch(`x?${a}`, { method: \"POST\" }); // note"],
    ["python", `import os, requests\nres = requests.get("u", headers={"A": f"B {os.environ['K']}"})`],
    ["json", `{ "a": "বাংলা", "n": -1.5e3, "ok": true, "x": null }`],
    ["html", `<iframe src="/embed?x=1" loading="lazy"></iframe>`],
  ];
  it("never loses or changes a character", () => {
    for (const [lang, code] of samples) expect(highlight(code, lang).map(([, t]) => t).join("")).toBe(code);
  });
  it("marks the obvious parts", () => {
    const json = highlight(`{ "a": "b", "n": 2 }`, "json");
    expect(json).toContainEqual(["key", '"a"']);
    expect(json).toContainEqual(["str", '"b"']);
    expect(json).toContainEqual(["num", "2"]);
    expect(highlight("const x = 1", "js")[0]).toEqual(["kw", "const"]);
  });
});
