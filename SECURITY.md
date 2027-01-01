# Security

Quantum Core is a read-only verification component. It does not require a wallet or funds. The public repository includes reproducible test fixtures and mainnet verification scripts.

## Reporting a concern

For non-sensitive bugs or documentation issues, use this repository's Issues tab. If you identify a security vulnerability, please do not post exploit details publicly. Use GitHub's private vulnerability reporting feature if it is available; otherwise contact [LayerMind on X](https://x.com/LayerMindAI) to request a private disclosure channel. Never send seed phrases, private keys or account credentials.

For a useful report, include the affected version or commit, reproducible steps using public fixtures, and the expected versus observed result.

## Verification boundaries

A valid ML-DSA-65 signature verifies a cryptographic relationship to the supplied message; it is not a guarantee of token quality, key custody, or wallet-wide quantum resistance. This component has not undergone an independent security audit. See the [README](README.md) for implementation details and limitations.
