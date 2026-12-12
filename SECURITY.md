# Security Policy

## Supported versions

Only the latest published version of `opencode-model-catalog` receives fixes.

| Version | Supported |
| --- | --- |
| 0.x (latest) | ✅ |

## Reporting a vulnerability

Please report vulnerabilities **privately** using GitHub's private vulnerability
reporting:

👉 https://github.com/rhiacodr/opencode-model-catalog/security/advisories/new

Do not open a public issue, and do not include exploit details in a public PR.

Please include the affected version, your OpenCode version and OS, and a
minimal reproduction if you can.

## In scope

- Leaking model, provider, account or usage data anywhere except the local TUI
- Sending catalog or usage data to unexpected endpoints
- A plugin option or filter input that can crash the TUI or escape its sandbox

## Out of scope

- Vulnerabilities in OpenCode, the terminal emulator, or the model providers
  (report those upstream)
- Social engineering or issues that require an already-compromised machine

Reports are handled on a best-effort basis. Once a fix is released, you are
credited in the release notes unless you ask otherwise.
