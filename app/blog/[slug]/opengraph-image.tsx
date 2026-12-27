import { ImageResponse } from "next/og";
import { formatDate, getPublishedPostBySlug } from "@/lib/posts";

export const runtime = "nodejs";
export const alt = "Blog Post";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const getAssetData = async (authorAvatar?: string) => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;

    const resolvedAvatarUrl = authorAvatar
      ? authorAvatar.startsWith("http://") || authorAvatar.startsWith("https://")
        ? authorAvatar
        : `${baseUrl}${authorAvatar}`
      : undefined;

    const assetUrls = {
      clashDisplay: `${baseUrl}/fonts/ClashDisplay-Semibold.ttf`,
      cabinetGrotesk: `${baseUrl}/fonts/CabinetGrotesk-Medium.ttf`,
      logo: `${baseUrl}/riznotes-logo.png`,
      ...(resolvedAvatarUrl && { authorAvatar: resolvedAvatarUrl }),
    };

    const fetchPromises = [
      fetch(assetUrls.clashDisplay),
      fetch(assetUrls.cabinetGrotesk),
      fetch(assetUrls.logo),
    ];

    if (assetUrls.authorAvatar) {
      fetchPromises.push(fetch(assetUrls.authorAvatar));
    }

    const responses = await Promise.all(fetchPromises);
    const [clashDisplayRes, cabinetGroteskRes, logoRes, authorAvatarRes] =
      responses;

    if (!clashDisplayRes.ok || !cabinetGroteskRes.ok || !logoRes.ok) {
      return null;
    }

    const assetPromises = [
      clashDisplayRes.arrayBuffer(),
      cabinetGroteskRes.arrayBuffer(),
      logoRes.arrayBuffer(),
    ];

    if (authorAvatarRes && authorAvatarRes.ok) {
      assetPromises.push(authorAvatarRes.arrayBuffer());
    }

    const assetBuffers = await Promise.all(assetPromises);
    const [clashDisplay, cabinetGrotesk, logoImage, authorAvatarImage] =
      assetBuffers;

    const logoBase64 = `data:image/png;base64,${Buffer.from(logoImage).toString(
      "base64"
    )}`;

    let authorAvatarBase64: string | undefined;
    if (authorAvatarImage) {
      authorAvatarBase64 = `data:image/png;base64,${Buffer.from(
        authorAvatarImage
      ).toString("base64")}`;
    }

    return {
      clashDisplay,
      cabinetGrotesk,
      logoBase64,
      authorAvatarBase64,
    };
  } catch (error) {
    console.error("Error loading assets:", error);
    return null;
  }
};

const styles = {
  wrapper: {
    height: "100%",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "white",
    padding: "40px",
  },
  container: {
    display: "flex",
    height: "100%",
    width: "100%",
    border: "4px solid black",
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: "60px",
  },
  titleContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  logo: {
    marginBottom: "20px",
    alignSelf: "flex-start",
  },
  title: {
    fontSize: "40px",
    fontWeight: 700,
    color: "black",
    lineHeight: 1.2,
    marginBottom: "10px",
    letterSpacing: "0.5px",
  },
  summary: {
    fontSize: "25px",
    fontWeight: 500,
    color: "#4A4A4A",
    lineHeight: 1.5,
    letterSpacing: "0.5px",
  },
  metaContainer: {
    display: "flex",
    gap: "15px",
    marginTop: "20px",
    alignItems: "center",
  },
  metaBase: {
    fontSize: "19px",
    fontWeight: 500,
    lineHeight: 1.4,
    padding: "4px 0px",
  },
  authorMeta: {
    color: "black",
    backgroundColor: "white",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  authorAvatar: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    border: "2px solid black",
  },
  dateMeta: {
    color: "black",
  },
  dotSeparator: {
    fontSize: "19px",
    color: "black",
    fontWeight: 500,
  },
} as const;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  try {
    const { slug } = await params;
    const post = await getPublishedPostBySlug(slug);

    if (!post) {
      return new Response("Blog post not found", { status: 404 });
    }

    const authorDetails = post.author;
    const assetData = await getAssetData(authorDetails?.avatarUrl ?? undefined);

    return new ImageResponse(
      (
        <div
          style={{
            ...styles.wrapper,
            fontFamily: assetData ? "Clash Display" : "system-ui",
          }}
        >
          <div style={styles.container}>
            <div style={styles.titleContainer}>
              <img
                src={
                  assetData?.logoBase64 ||
                  `${process.env.NEXT_PUBLIC_SITE_URL}/riznotes-logo.png`
                }
                alt="Riz Notes Logo"
                width={80}
                height={80}
                style={styles.logo}
              />
              <h1 style={styles.title}>{post.title}</h1>
              {post.description && (
                <p style={styles.summary}>{post.description}</p>
              )}
            </div>
            <div style={styles.metaContainer}>
              {authorDetails && (
                <div style={{ ...styles.metaBase, ...styles.authorMeta }}>
                  {(assetData?.authorAvatarBase64 || authorDetails.avatarUrl) && (
                    <img
                      src={
                        assetData?.authorAvatarBase64 ||
                        (authorDetails.avatarUrl?.startsWith("http")
                          ? authorDetails.avatarUrl
                          : `${process.env.NEXT_PUBLIC_SITE_URL}${authorDetails.avatarUrl}`)
                      }
                      alt={authorDetails.name}
                      width={32}
                      height={32}
                      style={styles.authorAvatar}
                    />
                  )}
                  <span>{authorDetails.name}</span>
                </div>
              )}
              {authorDetails && post.publishedAt && (
                <span style={styles.dotSeparator}>•</span>
              )}
              {post.publishedAt && (
                <p style={{ ...styles.metaBase, ...styles.dateMeta }}>
                  {formatDate(post.publishedAt)}
                </p>
              )}
            </div>
          </div>
        </div>
      ),
      {
        width: size.width,
        height: size.height,
        fonts: assetData
          ? [
              {
                name: "Clash Display",
                data: assetData.clashDisplay,
                weight: 500,
                style: "normal",
              },
              {
                name: "Cabinet Grotesk",
                data: assetData.cabinetGrotesk,
                weight: 500,
                style: "normal",
              },
            ]
          : undefined,
      }
    );
  } catch (error) {
    return new Response(
      `Failed to generate image: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      {
        status: 500,
      }
    );
  }
}
