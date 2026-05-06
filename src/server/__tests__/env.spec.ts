import { loadEnv } from "../env.js";

describe("loadEnv", () => {
  it("parses a complete env with defaults applied", () => {
    const env = loadEnv({
      PROJECT_ID: "p",
      BIGQUERY_DATASET: "d",
      DWELLY_API_BASE_URL: "https://api.example.com",
      DWELLY_API_TOKEN: "t",
      DATABASE_URL: "postgres://x",
    });
    expect(env.REGION).toBe("europe-west1");
    expect(env.PORT).toBe(8080);
    expect(env.NODE_ENV).toBe("development");
  });

  it("throws on missing required (BIGQUERY_DATASET)", () => {
    expect(() =>
      loadEnv({
        PROJECT_ID: "p",
        DWELLY_API_BASE_URL: "https://api.example.com",
        DWELLY_API_TOKEN: "t",
        DATABASE_URL: "postgres://x",
      }),
    ).toThrow(/BIGQUERY_DATASET/);
  });

  it("uses provided NODE_ENV", () => {
    const env = loadEnv({
      PROJECT_ID: "p",
      BIGQUERY_DATASET: "d",
      DWELLY_API_BASE_URL: "https://api.example.com",
      DWELLY_API_TOKEN: "t",
      DATABASE_URL: "postgres://x",
      NODE_ENV: "production",
    });
    expect(env.NODE_ENV).toBe("production");
  });
});
