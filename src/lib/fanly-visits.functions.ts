import { createServerFn } from "@tanstack/react-start";
import { touchVisit } from "./fanly-visits.server";
import { visitInput } from "./visit";

// Open to everyone on purpose: a visitor has no session until they search. It only
// adds to the count and returns nothing.
export const visitFn = createServerFn({ method: "POST" })
  .inputValidator((d) => visitInput.parse(d))
  .handler(async ({ data }) => {
    await touchVisit(data.visitorId, data.timeZone);
    return { ok: true };
  });
