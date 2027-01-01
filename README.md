# LayerMind | MIND SHIELD - Quantum Core

**Reproducible post-quantum proof verification for X Layer Mainnet.**

[Live product](https://www.layermind.live/#shield/quantum) · [Documentation](https://www.layermind.live/#docs/quantum) · [LayerMind on X](https://x.com/LayerMindAI)

LayerMind brings onchain intelligence and security into one interface. Quantum Core is the post-quantum verification module built for the X Layer x Pump.fun hackathon. It validates ML-DSA-65 signatures using both the pinned X Layer SDK and the native mainnet verifier, and checks the binding between a registered launch proof and its token, creator and launch terms.

## Architecture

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

Third-party components retain their upstream licenses. LayerMind source is provided for technical review; no additional redistribution license is granted by this draft.
