// The Worker in front of the static site (see wrangler.jsonc).
// It runs before every file is served, only to redirect: www and http requests go to
// https://realaiapps.com, and a few removed pages go to their new address (lib/canonical-host.ts).
// Everything else is the files in out/.
import { siteRedirect } from "../lib/canonical-host.ts";

interface Env {
  /** The files in out/, served with _headers and the 404 page applied. */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const redirect = siteRedirect(new URL(request.url));
    if (redirect) return Response.redirect(redirect.location, redirect.status);
    return env.ASSETS.fetch(request);
  },
};
