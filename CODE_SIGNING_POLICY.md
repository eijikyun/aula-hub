# Code Signing Policy

Windows releases for **AulaHub** (`eijikyun/aula-hub`) are signed to guarantee binary integrity and authenticity.

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

## Team Roles

- **Authors / Committers:** `@eijikyun` (Emanuel Arboleda). Responsible for writing and maintaining source code in the `main` branch.
- **Reviewers:** `@eijikyun` (Emanuel Arboleda) and designated repository maintainers. Responsible for reviewing code changes and pull requests before merge.
- **Signing Approvers:** `@eijikyun` (Emanuel Arboleda). Responsible for reviewing and approving release signing requests in SignPath.

Multi-factor authentication (MFA) is enforced on the GitHub and SignPath accounts with signing or administrative permissions.

## Build and Release Process

1. All official signed Windows installers (`AulaHub-Setup-*.exe`) are built from verified source code on the `main` branch through the public GitHub Actions workflow `.github/workflows/release.yml`.
2. The workflow compiles the web bundle and packages the Windows NSIS installer, uploads the unsigned build artifact so SignPath can verify its provenance, requests signing via `signpath/github-action-submit-signing-request`, and publishes the signed installer together with `SHA256SUMS.txt` to GitHub Releases.
3. Unofficial or local test builds may not carry a signature.

## Privacy Policy

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.

In addition, AulaHub does not collect telemetry, analytics, or user platform credentials. When you open your student platform URL, login happens directly on your institution's website and your board data stays locally on your device.
