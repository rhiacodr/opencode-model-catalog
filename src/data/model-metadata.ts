/**
 * Model origin metadata.
 *
 * OpenCode's catalog (models.dev) publishes providers, families, pricing and
 * limits, but no developer or country. This module keeps a curated STATIC
 * table: model family token -> company, and company -> country.
 *
 * There is no inference: the provider name is never used to guess a developer,
 * and an unmatched family stays `Unknown`. Only family tokens listed here (or
 * extended with a `-`, `.`, `_` or digit suffix) are attributed.
 */

export interface CompanyOrigin {
  developer: string
  country: string
  countryCode: string
}

export interface Origin {
  developer: string
  country: string
  countryCode: string
  /** True when the family matched a company in the table. */
  known: boolean
}

export interface OriginInput {
  family?: string
}

/** Company table. Key is an internal slug, never the model name. */
export const COMPANIES: Record<string, CompanyOrigin> = {
  anthropic: { developer: "Anthropic", country: "United States", countryCode: "US" },
  openai: { developer: "OpenAI", country: "United States", countryCode: "US" },
  google: { developer: "Google DeepMind", country: "United Kingdom", countryCode: "GB" },
  meta: { developer: "Meta", country: "United States", countryCode: "US" },
  xai: { developer: "xAI", country: "United States", countryCode: "US" },
  microsoft: { developer: "Microsoft", country: "United States", countryCode: "US" },
  amazon: { developer: "Amazon", country: "United States", countryCode: "US" },
  nvidia: { developer: "NVIDIA", country: "United States", countryCode: "US" },
  ibm: { developer: "IBM", country: "United States", countryCode: "US" },
  perplexity: { developer: "Perplexity", country: "United States", countryCode: "US" },
  nous: { developer: "Nous Research", country: "United States", countryCode: "US" },
  reka: { developer: "Reka AI", country: "United States", countryCode: "US" },
  mistral: { developer: "Mistral AI", country: "France", countryCode: "FR" },
  cohere: { developer: "Cohere", country: "Canada", countryCode: "CA" },
  deepseek: { developer: "DeepSeek", country: "China", countryCode: "CN" },
  alibaba: { developer: "Alibaba (Qwen)", country: "China", countryCode: "CN" },
  zhipu: { developer: "Zhipu AI (GLM)", country: "China", countryCode: "CN" },
  moonshot: { developer: "Moonshot AI (Kimi)", country: "China", countryCode: "CN" },
  minimax: { developer: "MiniMax", country: "China", countryCode: "CN" },
  bytedance: { developer: "ByteDance (Doubao)", country: "China", countryCode: "CN" },
  baidu: { developer: "Baidu (Ernie)", country: "China", countryCode: "CN" },
  tencent: { developer: "Tencent (Hunyuan)", country: "China", countryCode: "CN" },
  stepfun: { developer: "StepFun", country: "China", countryCode: "CN" },
  "01ai": { developer: "01.AI (Yi)", country: "China", countryCode: "CN" },
  upstage: { developer: "Upstage", country: "South Korea", countryCode: "KR" },
  lg: { developer: "LG AI Research", country: "South Korea", countryCode: "KR" },
  sakana: { developer: "Sakana AI", country: "Japan", countryCode: "JP" },
  ai21: { developer: "AI21 Labs", country: "Israel", countryCode: "IL" },
  aleph: { developer: "Aleph Alpha", country: "Germany", countryCode: "DE" },
  tii: { developer: "TII (Falcon)", country: "United Arab Emirates", countryCode: "AE" },
  sarvam: { developer: "Sarvam AI", country: "India", countryCode: "IN" },
  stability: { developer: "Stability AI", country: "United Kingdom", countryCode: "GB" },
}

interface FamilyEntry {
  token: string
  company: string
}

/**
 * Curated family tokens from the models.dev catalog. A token matches the
 * family exactly, or as a prefix followed by `-`, `.`, `_` or a digit
 * (`claude-sonnet`, `qwen3`, `gpt-oss`). Longer, unambiguous tokens only.
 */
export const FAMILY_COMPANIES: FamilyEntry[] = [
  { token: "claude", company: "anthropic" },
  { token: "gpt", company: "openai" },
  { token: "o", company: "openai" },
  { token: "codex", company: "openai" },
  { token: "text-embedding", company: "openai" },
  { token: "davinci", company: "openai" },
  { token: "whisper", company: "openai" },
  { token: "gemini", company: "google" },
  { token: "gemma", company: "google" },
  { token: "palm", company: "google" },
  { token: "imagen", company: "google" },
  { token: "veo", company: "google" },
  { token: "lyria", company: "google" },
  { token: "llama", company: "meta" },
  { token: "muse", company: "meta" },
  { token: "grok", company: "xai" },
  { token: "mistral", company: "mistral" },
  { token: "mixtral", company: "mistral" },
  { token: "devstral", company: "mistral" },
  { token: "codestral", company: "mistral" },
  { token: "magistral", company: "mistral" },
  { token: "ministral", company: "mistral" },
  { token: "pixtral", company: "mistral" },
  { token: "voxtral", company: "mistral" },
  { token: "command", company: "cohere" },
  { token: "aya", company: "cohere" },
  { token: "north", company: "cohere" },
  { token: "deepseek", company: "deepseek" },
  { token: "qwen", company: "alibaba" },
  { token: "qwq", company: "alibaba" },
  { token: "qvq", company: "alibaba" },
  { token: "glm", company: "zhipu" },
  { token: "chatglm", company: "zhipu" },
  { token: "glmv", company: "zhipu" },
  { token: "kimi", company: "moonshot" },
  { token: "moonshot", company: "moonshot" },
  { token: "minimax", company: "minimax" },
  { token: "abab", company: "minimax" },
  { token: "doubao", company: "bytedance" },
  { token: "seed", company: "bytedance" },
  { token: "ernie", company: "baidu" },
  { token: "hunyuan", company: "tencent" },
  { token: "hy", company: "tencent" },
  { token: "step", company: "stepfun" },
  { token: "yi", company: "01ai" },
  { token: "solar", company: "upstage" },
  { token: "exaone", company: "lg" },
  { token: "fugu", company: "sakana" },
  { token: "sakana", company: "sakana" },
  { token: "tako", company: "sakana" },
  { token: "jamba", company: "ai21" },
  { token: "jurassic", company: "ai21" },
  { token: "luminous", company: "aleph" },
  { token: "pharia", company: "aleph" },
  { token: "phi", company: "microsoft" },
  { token: "nova", company: "amazon" },
  { token: "titan", company: "amazon" },
  { token: "granite", company: "ibm" },
  { token: "hermes", company: "nous" },
  { token: "sonar", company: "perplexity" },
  { token: "reka", company: "reka" },
  { token: "falcon", company: "tii" },
  { token: "sarvam", company: "sarvam" },
  { token: "nemotron", company: "nvidia" },
  { token: "stable", company: "stability" },
]

function matchFamily(family: string | undefined): string | undefined {
  const value = family?.trim().toLowerCase() ?? ""
  if (!value) return undefined
  for (const entry of FAMILY_COMPANIES) {
    if (value === entry.token) return entry.company
    if (!value.startsWith(entry.token)) continue
    const rest = value.slice(entry.token.length)
    if (rest[0] === "-" || rest[0] === "." || rest[0] === "_" || /^\d/.test(rest)) {
      return entry.company
    }
  }
  return undefined
}

/**
 * Resolve a model to its developer and country from the static family table.
 * Unmatched families return `Unknown` for both; nothing is inferred from the
 * provider.
 */
export function resolveModelOrigin(input: OriginInput): Origin {
  const companyKey = matchFamily(input.family)
  const company = companyKey ? COMPANIES[companyKey] : undefined
  if (!company) {
    return { developer: "Unknown", country: "Unknown", countryCode: "", known: false }
  }
  return {
    developer: company.developer,
    country: company.country,
    countryCode: company.countryCode,
    known: true,
  }
}

/**
 * Country code -> flag emoji. Falls back to an empty string for codes that
 * are not two ASCII letters; the UI then shows just the country name.
 */
export function flagEmoji(countryCode: string): string {
  const code = countryCode.toUpperCase()
  if (!/^[A-Z]{2}$/.test(code)) return ""
  return String.fromCodePoint(
    ...[...code].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65),
  )
}
