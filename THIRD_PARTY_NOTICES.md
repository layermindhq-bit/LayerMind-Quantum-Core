# Third-party notices

The MIT license at the repository root applies to LayerMind's original Quantum Core code and documentation in this repository. Third-party materials retain their respective upstream licenses and notices.

- The example ML-DSA-65 public test vector in `website/public/example-proof.json` and derived RPC payloads in `quantum-core/evidence/request-valid.json` and `request-changed.json` are derived from Wycheproof, group 1, test case 1. The altered payload changes the final message byte. The upstream project is [C2SP/Wycheproof](https://github.com/C2SP/wycheproof), licensed under Apache-2.0; a copy is provided in [LICENSES/Wycheproof-Apache-2.0.txt](LICENSES/Wycheproof-Apache-2.0.txt). The fixture was sourced from the [pinned X Layer SDK vector](https://github.com/okx/xlayer-sdk/blob/82c58dda7632e152fcd47093e54093a62cacabfe/pqc/rust/ml-dsa/tests/vectors/wycheproof_mldsa_65_verify_test.json).
- The setup script retrieves the official [X Layer SDK](https://github.com/okx/xlayer-sdk/tree/82c58dda7632e152fcd47093e54093a62cacabfe/pqc/js) and its pinned Noble dependencies; those files are not distributed in this Git repository. Consult their upstream licenses and the generated dependency manifest and notices.
- X Layer, Xeno, and other third-party names identify their respective networks or services. No trademark rights or endorsement are granted.
