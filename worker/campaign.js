const CAMPAIGNS = new Set([
  "launch-email",
  "footer",
  "welcome-free",
  "welcome-paid",
  "welcome-founding",
  "x",
]);

function campaignTarget(pathname) {
  const match = pathname.match(/^\/c\/([^/]+)(\/.*)?$/);
  if (!match || !CAMPAIGNS.has(match[1])) return null;
  const rest = match[2];
  if (!rest || rest === "/") return "/";
  return rest;
}

function museumPath(path) {
  if (path === "/atlas" || path === "/atlas/" || path === "/atlas.html") return "/museum/";
  if (path.startsWith("/atlas/")) return `/museum/${path.slice("/atlas/".length)}`;
  return path;
}

function atlasRedirect(url) {
  const next = museumPath(url.pathname);
  if (next === url.pathname) return null;
  return Response.redirect(new URL(next + url.search, url.origin), 301);
}

async function pageFor(request, env, path) {
  const origin = new URL(request.url).origin;
  const search = new URL(request.url).search;
  let target = new URL(path + search, origin);

  for (let hop = 0; hop < 4; hop += 1) {
    const response = await env.ASSETS.fetch(new Request(target, request));
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("Location");
    if (!location) return response;
    const next = new URL(location, target);
    if (next.origin !== origin) return response;
    target = next;
  }

  return new Response("Not found", { status: 404 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const redirect = atlasRedirect(url);
    if (redirect) return redirect;

    const target = campaignTarget(url.pathname);
    if (!target) return env.ASSETS.fetch(request);

    const page = await pageFor(request, env, museumPath(target));
    const headers = new Headers(page.headers);
    headers.set("X-Robots-Tag", "noindex");
    return new Response(page.body, {
      status: page.status,
      statusText: page.statusText,
      headers,
    });
  },
};
