import { createMiddleware } from "@tanstack/react-start";
import { getSupabase } from "./supabase-browser";

/**
 * Browser: sends the fan's session with the request. Server: verifies it with
 * the auth service and hands the handler the fan's id. A request without a valid
 * session never reaches a handler.
 */
export const fanlyAuth = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const sb = await getSupabase();
    const { data } = await sb.auth.getSession();
    const token = data.session?.access_token;
    return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
  })
  .server(async ({ next }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { verifyFanlySession } = await import("./fanly-access.server");
    const { userId } = await verifyFanlySession(getRequest());
    return next({ context: { userId } });
  });
