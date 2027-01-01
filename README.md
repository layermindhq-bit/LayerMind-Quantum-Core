<div align="center">
  <img src="https://avatars.githubusercontent.com/u/376440610?v=4" width="108" alt="LayerMind logo">
  <h1>MIND SHIELD · Quantum Core</h1>
  <p><strong>Reproducible post-quantum proof verification on X Layer Mainnet.</strong></p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FF9630" alt="MIT license"></a>
    <a href="https://web3.okx.com/explorer/x-layer/evm/post-quantum"><img src="https://img.shields.io/badge/network-X%20Layer%20Mainnet-252525" alt="X Layer Mainnet"></a>
    <img src="https://img.shields.io/badge/scheme-ML--DSA--65-FF9630" alt="ML-DSA-65">
    <img src="https://img.shields.io/badge/node-24.x-252525" alt="Node.js 24">
  </p>
  <p><a href="https://github.com/layermindhq-bit/LayerMind-Quantum-Core/actions/workflows/quantum-core-ci.yml"><img src="https://github.com/layermindhq-bit/LayerMind-Quantum-Core/actions/workflows/quantum-core-ci.yml/badge.svg?branch=main&amp;event=push" alt="Quantum Core CI status"></a></p>
  <p><a href="https://www.layermind.live/#shield/quantum">Live product</a> · <a href="https://www.layermind.live/#docs/quantum">Documentation</a> · <a href="https://x.com/LayerMindAI">LayerMind on X</a></p>
</div>

---

LayerMind brings onchain intelligence and security into one interface. Quantum Core is the post-quantum verification module built for the X Layer x Pump.fun hackathon. It validates ML-DSA-65 signatures using both the pinned X Layer SDK and the native mainnet verifier, and checks the binding between a registered launch proof and its token, creator and launch terms.

## Demo walkthrough

[Watch the hackathon demo (YouTube)](https://youtu.be/BvuWn8B5Y2w). The video walks through the live verifier, a registered proof and a changed-byte rejection, and the reproducible tests.

## At a glance

| Capability | Implementation |
| --- | --- |
| Signature verification | ML-DSA-65, local SDK plus X Layer native verifier |
| Authentic launch proofs | Creator, token, launch terms and registry binding |
| Tamper detection | Original and modified message verification |
| Wallet readiness | Observable X Layer signing-policy checks |
| Reproducibility | Pinned public test vectors, offline tests and mainnet reads |

## Architecture

```mermaid
flowchart LR
    I["Public proof, token, or wallet address"] --> UI["Quantum Core UI"]
    UI --> V["Verification module"]
    V --> P["Parse public proof / validate address"]
    V --> B["Confirm chain 196 and pin block"]
    P --> S["Pinned X Layer SDK"]
    B --> R["Read-only X Layer RPC"]
    R --> N["ML-DSA-65 native verifier"]
    R --> X["Xeno factory and proof registries"]
    R --> W["Network and signing-policy reads"]
    X --> C["Launch terms and creator binding"]
    S --> O["Compare evidence"]
    N --> O
    C --> O
    W --> O
    O --> E["Result with block, checks and sources"]
```

The proof and launch-term flows compare the SDK result with the native verifier; wallet readiness uses only observable policy information. The launch-term path also reads public transaction receipts and checks the registry binding. The diagram is a module-level overview, not a claim that each input invokes every branch. No funds, credentials or transaction signing are required.

- **Proof parsing and verification:** `website/public/proof.js` — shared production proof formats and SDK verification.
- **Mainnet evidence:** `website/quantum.mjs` — production verification logic, block pinning, launch proof binding and wallet policy reads.
- **UI source:** `website/public/quantum.js` and `quantum.css` contain the production verifier page component; these require the full site shell to render. Use the linked live demo.
- **Transport:** `website/rpc.mjs` — standalone, read-only public RPC adapter for this evidence repository.
- **Tests:** `website/checks-quantum.mjs` — offline fixture checks; `quantum-core/verify.mjs` — real mainnet verification.
- **Evidence:** `quantum-core/evidence/` — public test-vector RPC payloads and recorded results.
- The full LayerMind platform is not included. This repository provides the verification component and reproducible evidence, not the production website or deployment configuration.

## Reproduce

Requires Node.js 24 and internet access for setup. No wallet, wallet key, funds, API key or paid service is needed. Run from the repository root:

```sh
npm run setup
npm test
npm run verify
# Optional: all compatible Wycheproof vectors on mainnet
npm run verify:all
```

Setup fetches the official X Layer SDK at commit `82c58dda7632e152fcd47093e54093a62cacabfe` and pinned Noble package tarballs, validating package integrity. Generated dependencies are excluded from version control. Offline tests use mock network responses; mainnet checks use real public RPC reads. Live checks can temporarily fail if public RPC/indexer services are unavailable.

Use curl independently to check the original public test vector and the altered message at block 80,051,459:

```sh
curl -s https://rpc.xlayer.tech -H "content-type: application/json" --data-binary @quantum-core/evidence/request-valid.json
curl -s https://rpc.xlayer.tech -H "content-type: application/json" --data-binary @quantum-core/evidence/request-changed.json
```

Expected 32-byte results end in 1 (valid) and 0 (invalid), respectively.

### Continuous integration and releases

The [CI workflow](.github/workflows/quantum-core-ci.yml) builds the pinned public dependencies and runs offline verification tests on pushes and pull requests. The linked badge reports the actual GitHub Actions result. The optional live check is manually triggered and performs read-only RPC requests. No secrets or deploy permissions are configured in this workflow.

See the [changelog](CHANGELOG.md) and [versioned releases](https://github.com/layermindhq-bit/LayerMind-Quantum-Core/releases) for reviewable snapshots.

## Recorded mainnet evidence

- Network: X Layer Mainnet (chain ID 196).
- Native ML-DSA-65 verifier: `0x786c617965720000000000000000000000000100`.
- Recorded on January 1, 2027 at block 80,052,857 and nearby blocks: original fixture valid; final-byte mutation invalid. 196 compatible Wycheproof test vectors matched the expected results and SDK. 14 vectors using unsupported context or incorrect lengths were not sent.
- XENO's signed launch terms passed all five binding and verification checks. [Third-party registered proof transaction](https://web3.okx.com/explorer/x-layer/evm/tx/0x598f5bf09740738a5cc94fbaab044ed74254d5c34ed7c809ebdcdc2a6aed5682).
- PONCHO also passed the recorded checks. [Third-party registered proof transaction](https://web3.okx.com/explorer/x-layer/evm/tx/0x505be1a23c556d4ed31e90ee3249bcde3d286834441b88b08f9314f134279866).
- The underlying record includes the LYMIND token's signature status at the recorded block; signature registration and token safety are different questions.
- Full historical results: [results.json](quantum-core/evidence/results.json). These are recorded observations, not guarantees of future network availability.

## Technical boundaries

Verification uses read-only `eth_call`, not a transaction broadcast. Linked proof transactions were registered by third parties; they are not LayerMind-created transactions. A valid signature proves a cryptographic relationship to the message, not token safety, key custody or wallet-wide quantum resistance. Wallet readiness reports unknown when the network cannot prove an account's signing policy. This component has not undergone an independent security audit. No endorsement by OKX, X Layer, Pump.fun or Xeno is implied.

## References

- [X Layer SDK (pinned commit)](https://github.com/okx/xlayer-sdk/tree/82c58dda7632e152fcd47093e54093a62cacabfe/pqc/js)
- [X Layer post-quantum documentation](https://web3.okx.com/explorer/x-layer/evm/post-quantum)
- [Xeno contract references](https://xeno.cash/docs/contracts)
- [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development, review and non-sensitive issue reporting.

## Security and license

- [Security policy](SECURITY.md)
- [MIT License](LICENSE) — LayerMind's original code and documentation in this public Quantum Core repository.
- [Third-party notices](THIRD_PARTY_NOTICES.md) — upstream licenses and fixture attribution.
- The rest of the LayerMind platform is outside the scope of this repository and its license.
