import { describe, expect, test } from "bun:test"
import { COMPANIES, FAMILY_COMPANIES, flagEmoji, resolveModelOrigin } from "../src/data/model-metadata"

describe("resolveModelOrigin", () => {
  test("exact family match", () => {
    const origin = resolveModelOrigin({ family: "claude" })
    expect(origin.developer).toBe("Anthropic")
    expect(origin.country).toBe("United States")
    expect(origin.countryCode).toBe("US")
    expect(origin.known).toBe(true)
  })

  test("family with a suffix still matches", () => {
    expect(resolveModelOrigin({ family: "claude-sonnet" }).developer).toBe("Anthropic")
    expect(resolveModelOrigin({ family: "qwen3" }).developer).toBe("Alibaba (Qwen)")
    expect(resolveModelOrigin({ family: "gpt-oss" }).developer).toBe("OpenAI")
    expect(resolveModelOrigin({ family: "ministral" }).developer).toBe("Mistral AI")
  })

  test("unknown family stays Unknown instead of guessing from a provider", () => {
    const origin = resolveModelOrigin({ family: "mystery-1" })
    expect(origin.developer).toBe("Unknown")
    expect(origin.country).toBe("Unknown")
    expect(origin.countryCode).toBe("")
    expect(origin.known).toBe(false)
  })

  test("missing family stays Unknown", () => {
    expect(resolveModelOrigin({}).known).toBe(false)
    expect(resolveModelOrigin({ family: "" }).developer).toBe("Unknown")
  })

  test("short tokens do not over-match", () => {
    // The OpenAI "o" token must not swallow unrelated families.
    expect(resolveModelOrigin({ family: "olmo" }).known).toBe(false)
  })

  test("token boundaries: separator or digit only", () => {
    expect(resolveModelOrigin({ family: "claude2" }).known).toBe(true)
    expect(resolveModelOrigin({ family: "claude_opus" }).known).toBe(true)
    expect(resolveModelOrigin({ family: "claudette" }).known).toBe(false)
    expect(resolveModelOrigin({ family: "gptx" }).known).toBe(false)
    expect(resolveModelOrigin({ family: "gpt-oss" }).known).toBe(true)
  })

  test("no duplicate family tokens", () => {
    const tokens = FAMILY_COMPANIES.map((entry) => entry.token)
    expect(new Set(tokens).size).toBe(tokens.length)
  })

  test("every company is referenced by a family token", () => {
    const used = new Set(FAMILY_COMPANIES.map((entry) => entry.company))
    for (const key of Object.keys(COMPANIES)) {
      expect(used.has(key), key).toBe(true)
    }
  })

  test("every company country code renders a flag", () => {
    for (const company of Object.values(COMPANIES)) {
      expect(flagEmoji(company.countryCode), company.developer).not.toBe("")
    }
  })

  test("every company has a developer and a valid country code", () => {
    for (const [key, company] of Object.entries(COMPANIES)) {
      expect(company.developer.length).toBeGreaterThan(0)
      expect(company.country.length).toBeGreaterThan(0)
      expect(company.countryCode, key).toMatch(/^[A-Z]{2}$/)
    }
  })

  test("every family entry points at a known company", () => {
    for (const entry of FAMILY_COMPANIES) {
      expect(COMPANIES[entry.company], entry.token).toBeDefined()
    }
  })
})

describe("flagEmoji", () => {
  test("converts a country code to regional indicators", () => {
    expect(flagEmoji("US")).toBe("🇺🇸")
    expect(flagEmoji("cn")).toBe("🇨🇳")
  })
  test("returns empty for invalid codes", () => {
    expect(flagEmoji("")).toBe("")
    expect(flagEmoji("USA")).toBe("")
    expect(flagEmoji("1X")).toBe("")
  })
})
