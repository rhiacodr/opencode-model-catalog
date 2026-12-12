import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

describe("package metadata", () => {
  test("publishes the compiled TUI entry", () => {
    expect(pkg.exports["./tui"]).toBe("./dist/tui.js")
    expect(pkg.files).toContain("dist")
    expect(pkg.type).toBe("module")
  })

  test("declares host peer dependencies and engines", () => {
    expect(pkg.peerDependencies["solid-js"]).toBeDefined()
    expect(pkg.peerDependencies["@opentui/solid"]).toBeDefined()
    expect(pkg.engines.opencode).toMatch(/>=\s*2/)
  })

  test("is MIT and named for the catalog", () => {
    expect(pkg.license).toBe("MIT")
    expect(pkg.name).toBe("opencode-model-catalog")
  })

  test("has the scripts CI relies on", () => {
    for (const script of ["check", "build", "test", "typecheck"]) {
      expect(pkg.scripts[script], script).toBeDefined()
    }
  })

  test("repository metadata is complete for npm", () => {
    expect(pkg.repository?.url).toContain("opencode-model-catalog")
    expect(pkg.bugs?.url).toContain("opencode-model-catalog")
    expect(pkg.publishConfig?.access).toBe("public")
  })
})
