// Records visits for the owner's panel. The IP address is never stored.
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/integrations/supabase/client.server";
import { cleanCity, cleanCountry } from "./visit";

const edgeSchema = z.object({ country: z.unknown(), city: z.unknown() }).partial().catch({});

/** Where the hosting network says the request came from; null for what it does not say. */
function requestPlace(): { country: string | null; city: string | null } {
  const edge = edgeSchema.parse(Reflect.get(getRequest(), "cf"));
  return {
    country: cleanCountry(getRequestHeader("cf-ipcountry")) ?? cleanCountry(edge.country),
    city: cleanCity(getRequestHeader("cf-ipcity")) ?? cleanCity(edge.city),
  };
}

/** Never fails a visitor's request: a visit that cannot be counted is only logged. */
export async function touchVisit(visitorId: string, timeZone: string | null): Promise<void> {
  const { country, city } = requestPlace();
  const { error } = await getSupabaseAdmin().rpc("fanly_touch_visit", {
    p_visitor_id: visitorId,
    p_country: country,
    p_city: city,
    p_time_zone: timeZone,
  });
  if (error) console.warn(`[fanly] visit not counted: ${error.code}`);
}
