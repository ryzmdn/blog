import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveSiteUrl, siteConfig } from "../lib/site.ts";
import { resolvePublicAuthor } from "../lib/admin/author-schema.ts";

describe("site identity and env fallback", () => {
  it("resolves site URL from env with safe fallback", () => {
    assert.equal(resolveSiteUrl(undefined), "https://riznotes.vercel.app");
    assert.equal(resolveSiteUrl(""), "https://riznotes.vercel.app");
    assert.equal(resolveSiteUrl("not-a-url"), "https://riznotes.vercel.app");
    assert.equal(
      resolveSiteUrl("https://riznotes.id/custom/path/"),
      "https://riznotes.id"
    );
    assert.equal(
      resolveSiteUrl("http://localhost:3000/"),
      "http://localhost:3000"
    );
  });

  it("exposes single personal identity with local assets", () => {
    assert.equal(siteConfig.name, "Riz Notes");
    assert.equal(siteConfig.author.name, "Rizky Ramadhan");
    assert.equal(siteConfig.author.position, "Content Writer");
    assert.equal(siteConfig.author.avatarUrl, "/authors/rizky-ramadhan.png");
    assert.equal(siteConfig.promoImage, "/riznotes-promo.jpg");

    assert.deepEqual(resolvePublicAuthor(null), {
      name: "Rizky Ramadhan",
      position: "Content Writer",
      avatarUrl: "/authors/rizky-ramadhan.png",
    });
  });
});
