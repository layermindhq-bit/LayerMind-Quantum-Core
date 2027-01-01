# Changelog

## v0.1.0 (2027-01-02)

Initial public technical-review release of MIND SHIELD Quantum Core.

### Included

- ML-DSA-65 proof verification using the pinned official X Layer SDK and native X Layer Mainnet verifier.
- Signed launch-term verification with token, creator, registry key and signature binding.
- Changed-byte tamper rejection and wallet signing-policy readiness.
- Public RPC test payloads, recorded mainnet evidence, and reproducible local tests.
- MIT license for LayerMind's original code in this repository; separate third-party notices.
- Automated offline fixture and SDK integrity checks on GitHub Actions. Optional live mainnet verification is a manually-triggered read-only check.

### Scope

This release contains the verification component and evidence, not the complete private LayerMind platform. Verification does not broadcast transactions or require wallet keys or funds. A valid signature is not a guarantee of token or wallet safety. This release is not a security audit or an endorsement.
