import type { APIRoute } from "astro";
import { execFileSync } from "node:child_process";
import { OPEN_CITIES } from "../lib/cities";

const SITE = "https://thecultureexplorer.com";
const ROOT = process.cwd();
const PHASE_RELEASE = "2026-12-29";
const EXCLUDED_CITIES = new Set(["agra"]);
const WORK_PAGES = import.meta.glob("./works/*.astro");

type SitemapEntry = {
  path: string;
  lastmod: string;
  changefreq: string;
  priority: string;
};

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function gitOutput(args: string[]): string | null {
  try {
    return execFileSync("git", args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function gitHistoryUsable(): boolean {
  const shallow = gitOutput(["rev-parse", "--is-shallow-repository"]);
  if (shallow !== "false") return false;
  const count = Number(gitOutput(["rev-list", "--count", "HEAD"]) || "0");
  return count > 1;
}

const GIT_HISTORY_USABLE = gitHistoryUsable();

function gitLastmod(paths: string[]): string | null {
  if (!GIT_HISTORY_USABLE) return null;
  const iso = gitOutput(["log", "-1", "--format=%cI", "--", ...paths]);
  if (!iso) return null;
  const utc = new Date(iso);
  if (Number.isNaN(utc.getTime())) return null;
  return utc.toISOString().slice(0, 10);
}

function fallbackLastmod(path: string): string {
  if (path === "/compare/") return "2026-12-13";
  if (path === "/cities/") return "2026-12-27";
  if (
    path === "/museum/" ||
    path === "/membership/" ||
    path.startsWith("/works/") ||
    path.endsWith("/tour/")
  ) {
    return PHASE_RELEASE;
  }
  return "2026-12-28";
}

function lastmod(path: string, paths: string[], floor?: string): string {
  const value = gitLastmod(paths) || fallbackLastmod(path) || todayUtc();
  if (floor && value < floor) return floor;
  return value;
}

function liveSources(base: string): string[] {
  return [`${base}.html`, `${base}.json`, `${base}.css`, `${base}.tail.html`];
}

function workSlugs(): string[] {
  return Object.keys(WORK_PAGES)
    .map((path) => path.replace(/^\.\/works\//, "").replace(/\.astro$/, ""))
    .sort();
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function loc(path: string): string {
  if (path === "/") return `${SITE}/`;
  const trimmed = path.endsWith("/") ? path : `${path}/`;
  return `${SITE}${trimmed}`;
}

function entries(): SitemapEntry[] {
  const pages: SitemapEntry[] = [
    {
      path: "/",
      lastmod: lastmod("/", [
        "src/pages/index.astro",
        "src/live/index.html",
        "src/live/index.json",
        "src/live/index.css",
        "src/live/index.tail.html",
      ]),
      changefreq: "daily",
      priority: "1.0",
    },
    {
      path: "/news/",
      lastmod: lastmod("/news/", ["src/pages/news.astro", "src/lib/home-feed.ts", "src/data/news-archive.json"]),
      changefreq: "daily",
      priority: "0.8",
    },
    {
      path: "/membership/",
      lastmod: lastmod("/membership/", ["src/pages/membership.astro", "src/components/MembershipMatrix.astro"], PHASE_RELEASE),
      changefreq: "weekly",
      priority: "0.8",
    },
    {
      path: "/see/",
      lastmod: lastmod("/see/", ["src/pages/see.astro", ...liveSources("src/live/see")]),
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      path: "/museum/",
      lastmod: lastmod(
        "/museum/",
        ["src/pages/museum.astro", ...liveSources("src/live/atlas"), "public/js/atlas-browse.js"],
        PHASE_RELEASE,
      ),
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      path: "/journeys/",
      lastmod: lastmod("/journeys/", ["src/pages/journeys.astro", ...liveSources("src/live/journeys")]),
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      path: "/cities/",
      lastmod: lastmod("/cities/", ["src/pages/cities/index.astro", ...liveSources("src/live/cities")]),
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      path: "/community/",
      lastmod: lastmod("/community/", ["src/pages/community.astro", ...liveSources("src/live/reading")]),
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      path: "/inheritance/",
      lastmod: lastmod("/inheritance/", ["src/pages/inheritance.astro", ...liveSources("src/live/inheritance")]),
      changefreq: "monthly",
      priority: "0.8",
    },
    {
      path: "/compare/",
      lastmod: lastmod("/compare/", ["src/pages/compare.astro", ...liveSources("src/live/compare")]),
      changefreq: "monthly",
      priority: "0.7",
    },
    {
      path: "/about/",
      lastmod: lastmod("/about/", ["src/pages/about.astro", ...liveSources("src/live/about")]),
      changefreq: "monthly",
      priority: "0.7",
    },
    {
      path: "/contact/",
      lastmod: lastmod("/contact/", ["src/pages/contact.astro"]),
      changefreq: "monthly",
      priority: "0.5",
    },
    {
      path: "/privacy/",
      lastmod: lastmod("/privacy/", ["src/pages/privacy.astro"]),
      changefreq: "monthly",
      priority: "0.4",
    },
    {
      path: "/terms/",
      lastmod: lastmod("/terms/", ["src/pages/terms.astro"]),
      changefreq: "monthly",
      priority: "0.4",
    },
  ];

  const cities = OPEN_CITIES.filter((city) => !EXCLUDED_CITIES.has(city.slug)).flatMap((city) => {
    const slug = city.slug;
    return [
      {
        path: `/cities/${slug}/`,
        lastmod: lastmod(`/cities/${slug}/`, [`src/pages/cities/${slug}.astro`, ...liveSources(`src/live/cities/${slug}`)]),
        changefreq: "weekly",
        priority: "0.9",
      },
      {
        path: `/cities/${slug}/tour/`,
        lastmod: lastmod(
          `/cities/${slug}/tour/`,
          [
            `src/pages/cities/${slug}/tour.astro`,
            ...liveSources(`src/live/cities/${slug}/tour`),
            "src/components/CityTourPage.astro",
            "public/data/trip-logistics.json",
          ],
          PHASE_RELEASE,
        ),
        changefreq: "weekly",
        priority: "0.8",
      },
    ];
  });

  const works = workSlugs().map((slug) => ({
    path: `/works/${slug}/`,
    lastmod: lastmod(
      `/works/${slug}/`,
      [`src/pages/works/${slug}.astro`, ...liveSources(`src/live/works/${slug}`)],
      PHASE_RELEASE,
    ),
    changefreq: "monthly",
    priority: "0.8",
  }));

  return [...pages, ...cities, ...works];
}

function renderSitemap(items: SitemapEntry[]): string {
  const urls = items
    .map(
      (item) => `  <url>
    <loc>${escapeXml(loc(item.path))}</loc>
    <lastmod>${escapeXml(item.lastmod)}</lastmod>
    <changefreq>${escapeXml(item.changefreq)}</changefreq>
    <priority>${escapeXml(item.priority)}</priority>
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(renderSitemap(entries()), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
