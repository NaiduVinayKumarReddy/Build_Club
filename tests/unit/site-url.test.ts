import { afterEach, expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/utilities/site-url";

afterEach(() => vi.unstubAllEnvs());

it.each([
  ["https://club.example/", "app.azurewebsites.net", "https://club.example"],
  ["", "app.azurewebsites.net", "https://app.azurewebsites.net"],
  ["http://localhost:3000", "app.azurewebsites.net", "https://app.azurewebsites.net"],
  ["http://localhost:4000", "", "http://localhost:4000"],
  ["", "", "http://localhost:3000"],
])("configured %j on host %j gives %s", (configured, host, expected) => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", configured);
  vi.stubEnv("WEBSITE_HOSTNAME", host);
  expect(siteUrl()).toBe(expected);
});
