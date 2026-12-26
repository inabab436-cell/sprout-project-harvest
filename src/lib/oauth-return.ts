/**
 * What went wrong when Google sent the fan back, read from the address they
 * returned to. "taken": that Google account already belongs to another saved fan.
 */
export type OAuthFailure = "taken" | "failed";

export function oauthFailure(search: string, hash: string): OAuthFailure | null {
  for (const part of [search.replace(/^\?/, ""), hash.replace(/^#/, "")]) {
    const params = new URLSearchParams(part);
    const code = params.get("error_code");
    if (code === "identity_already_exists") return "taken";
    if (code || params.get("error")) return "failed";
  }
  return null;
}
