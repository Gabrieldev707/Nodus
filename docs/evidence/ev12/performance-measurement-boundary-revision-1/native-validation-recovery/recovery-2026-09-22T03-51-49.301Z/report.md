# EV12 Revision 1 Native Validation Recovery

`CURRENT_VALIDITY = PASS`

`HISTORICAL_NATIVE_FAILURE = PRESERVED`

`ROOT_CAUSE_OF_HISTORICAL_0xC0000135 = UNPROVEN`

One of the three authorized new exact-identity controls was executed with zero internal retries. The 30-file harness SHA-256 remained `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780`; product and build identities remained `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b` and `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e`.

The control passed process creation, CDP connection, the composite oracle, controlled fixture, Revision 1 collector and counters, product-default GPU policy, cleanup, fixture removal, host sanity, and zero residual-process checks. Automated harness tests passed 110/110.

The earlier `0xC0000135` execution remains immutable at `../harness-validity-2026-09-21T05-10-20.601Z/`. It is not reclassified and its exact missing DLL/component remains unproven. Revision 1 did not change the canonical launcher, Electron path/version, CDP startup setup, GPU policy, runtime packaging, fixture, or oracle. The recovery control is at `../harness-validity-2026-09-22T03-51-49.301Z/`.

Classification: `NATIVE_VALIDATION_RECOVERED`. No native runtime instability was observed. The two unused control slots were not consumed.

Post-execution reporting note: the required update to `EV12_PERFORMANCE_MEASUREMENT_BOUNDARY_REVISION_1.md` changes one manifest participant after the run. The preserved execution manifest remains `971108...`; the live aggregate after reporting is `a4c0ee...`. No native execution was performed or claimed under the post-report aggregate.
