# Offline modern performance acquisition

From the repository root, create a private local directory and run the fictional provider.

```sh
mkdir -p .tmp/modern-performance/demo
node scripts/modern-performance.mjs acquire .tmp/modern-performance/demo fictional-numbered 2026/27 2026-12-02T23:59:59.999Z
node scripts/modern-performance.mjs verify .tmp/modern-performance/demo MANIFEST_SHA256
node scripts/modern-performance.mjs replay .tmp/modern-performance/demo MANIFEST_SHA256 as-of
```

Use the returned manifest ID in the last two commands. Omitting `as-of` returns a retrospective report, including final fixtures with unknown historical availability. Neither mode attempts external access. The fixture inventory and both adapters are fictional. Gate values remain in the [C1 protocol](../../docs/data/V5_MODERN_PERFORMANCE_PROTOCOL.md). The report measures synthetic inputs and makes no claim of cohort readiness.

The ignored output holds immutable raw objects, immutable manifests, replacement lineage and atomic accepted pointers. Replay validates checksums and derives a deterministic report. If a process is interrupted while holding a promotion lock, verify that the process has exited and the accepted pointer still verifies before clearing its abandoned lock directory. Keep this storage local and discard it when no longer needed. No hosted ingestion or publication path is enabled.
