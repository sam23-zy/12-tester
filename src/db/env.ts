/** Cleans values pasted into hosting dashboards (spaces, quotes, newlines). */
function clean(value: string | undefined) {
  return value?.trim().replace(/^["']|["']$/g, "").trim() || undefined;
}

export function databaseEnv() {
  return {
    url: clean(process.env.DATABASE_URL) || "file:local.db",
    authToken: clean(process.env.DATABASE_AUTH_TOKEN),
  };
}
