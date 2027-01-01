import type { Metadata } from "next";
import Link from "next/link";
import { FlickeringGrid } from "@/components/ui/flickering-grid";
import { getPrimaryAuthorProfile } from "@/lib/posts";
import { buildCanonicalUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About",
  description: `About ${siteConfig.author.name} and ${siteConfig.name}.`,
  alternates: {
    canonical: buildCanonicalUrl(siteConfig.url, "/about"),
  },
};

export default async function AboutPage() {
  const profile = await getPrimaryAuthorProfile();
  const paragraphs = profile.bio
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-background relative">
      <div className="absolute top-0 left-0 z-0 w-full h-[200px] [mask-image:linear-gradient(to_top,transparent_25%,black_95%)]">
        <FlickeringGrid
          className="absolute top-0 left-0 size-full"
          squareSize={4}
          gridGap={6}
          color="#6B7280"
          maxOpacity={0.2}
          flickerChance={0.05}
        />
      </div>

      <section className="p-6 border-b border-border flex flex-col justify-center min-h-[220px] relative z-10">
        <div className="max-w-3xl mx-auto w-full flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            About
          </p>
          <h1 className="font-medium text-4xl md:text-5xl tracking-tighter">
            {profile.name}
          </h1>
          <p className="text-muted-foreground text-sm md:text-base">
            {profile.position} · {siteConfig.name}
          </p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto w-full px-6 py-12">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="size-16 rounded-full object-cover border border-border shrink-0"
              />
            ) : null}
            <div className="flex flex-col gap-0.5">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                {profile.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {profile.position}
              </p>
            </div>
          </div>

          <div className="space-y-4 text-base leading-relaxed text-foreground/90">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {profile.links.length > 0 ? (
            <div className="pt-6 border-t border-border flex flex-col gap-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Links
              </h3>
              <ul className="flex flex-wrap gap-3">
                {profile.links.map((item) => (
                  <li key={`${item.label}-${item.url}`}>
                    <a
                      href={item.url}
                      target={item.url.startsWith("mailto:") ? undefined : "_blank"}
                      rel={
                        item.url.startsWith("mailto:")
                          ? undefined
                          : "noopener noreferrer"
                      }
                      className="inline-flex items-center h-8 px-3 rounded-md border border-border bg-card text-sm text-foreground hover:bg-muted transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="pt-6 border-t border-border flex items-center gap-6 text-sm">
            <Link
              href="/"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Read articles
            </Link>
            <Link
              href="/rss.xml"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              RSS Feed
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
