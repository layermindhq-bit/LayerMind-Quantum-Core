# Contributing to Quantum Core

Thank you for helping improve LayerMind's public post-quantum verification module.

## Scope

This repository contains the standalone verification component, public UI source, test fixtures and reproducible evidence for X Layer. The full LayerMind platform, private integrations, credentials and deployment configuration are outside its scope.

## Development workflow

1. Fork the repository and create a focused branch from `main`.
2. Install Node.js 24.x and run the pinned dependency setup:

   ```sh
   npm run setup
   npm test
   ```

3. Add or update tests for behavior changes. Keep read-only RPC access and verification semantics intact.
4. When a change affects network verification, run `npm run verify` against the public X Layer mainnet RPC. It performs read-only checks; it requires no wallet or funds. Public RPC availability can vary.
5. Open a pull request explaining the problem, the change and the test results. Include relevant public evidence and, if applicable, a block number and transaction hash.

Keep changes small and independently reviewable. Do not modify the pinned SDK or fixtures without describing the upstream version, integrity checks and expected result changes. Never report mock fixtures as live network evidence or treat a valid signature as a guarantee of token or wallet safety.

## Issue and security reporting

For ordinary bugs and documentation issues, open a GitHub issue using the available template. Include a minimal reproduction based on public data. Redact unrelated personal data, access tokens and any private configuration from logs or screenshots.

For suspected vulnerabilities, follow [SECURITY.md](SECURITY.md) rather than filing exploit details in a public issue. Never share wallet secrets, recovery phrases, API keys or private signing keys.

## Licensing

By contributing original material that you have the right to submit, you agree that it is provided under this repository's [MIT License](LICENSE). Identify any third-party code or test vectors, and preserve their licenses and attribution. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Verification resources

- [Live Quantum Core](https://www.layermind.live/#shield/quantum)
- [Public technical overview and reproduction steps](README.md)
- [Versioned releases](https://github.com/layermindhq-bit/LayerMind-Quantum-Core/releases)
