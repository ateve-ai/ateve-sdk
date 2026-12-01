export function readNonProductionOrigin(variable: "ATEVE_TEST_API_URL" | "ATEVE_PREVIEW_API_URL") {
  const configured = process.env[variable]?.trim();
  const url = configured ? URL.parse(configured) : null;
  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    configured?.includes("?") ||
    configured?.includes("#") ||
    url.hostname === "api.ateve.ai"
  ) {
    throw new Error(`Set ${variable} to the HTTPS origin for your non-production environment`);
  }
  return url.origin;
}
