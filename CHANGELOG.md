# Changelog

All notable changes to BoringCache One are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]


## [1.61.0] - 2027-01-01

### Changed

- One installs CLI v1.61.0 by default.
- The bundled `@isaacs/nonrecursive-glob-match` is updated to 1.1.15, which fixes
  some glob patterns that did not match files they should match.

## [1.60.0] - 2026-12-30

### Changed

- One installs CLI v1.60.0 by default.
- Retire Artifacts and Container Registry Action modes and inputs so One stays
  focused on Build Cache.

### Fixed

- Restore-only brokered runs now report the specific CI event or branch policy
  that limited the job instead of a generic missing-credential message.

## [1.59.0] - 2026-12-28

### Changed

- One installs CLI v1.59.0 by default.

### Security

- Every local cache proxy that One starts requires a credential, including
  `mode: gradle` and jobs that set `proxy-port`.

## [1.58.0] - 2026-12-27

### Added

- Jobs that someone starts from an issue, comment or review can save to an
  isolated agent cache when the Workspace allows isolated cache saves. This needs
  CLI v1.58.0 or newer. Shared caches stay read-only.

### Changed

- One installs CLI v1.58.0 by default.

### Fixed

- `fail-on-cache-error: true` now applies to the cache proxy in the `bazel`,
  `go`, `gradle`, `maven`, `nx` and `turbo` modes. A cache that could not be
  saved in those modes could leave the job green.

### Security

- One checks the release signature on the CLI checksums before it installs CLI
  v1.31.0 or newer, and stops when the signature is missing or wrong. A CLI
  restored from the GitHub Actions cache is checked against the same signed
  checksums. Setup also stops when the CLI reports another version than the one
  requested.
- The cache proxy that One keeps running for later steps needs a credential,
  which is part of the address that One gives to the tools. Another container or
  program on the runner could write to the cache through the port. A step that
  builds the address itself can use `BORINGCACHE_PROXY_ENDPOINT`. A job that sets
  `proxy-port`, and `mode: gradle`, keep a proxy without a credential. This needs
  CLI v1.58.0 or newer.


## [1.57.0] - 2026-12-23

### Changed

- One installs CLI v1.57.0 by default. In `mode: ci`, npm, pnpm, Yarn and Bun
  downloads are saved only when `.boringcache.toml` lists the entry. `npm ci`
  no longer restores `node_modules`, and each project below the checkout root
  has its own tag.

### Fixed

- `mode: ci` works with ccache versions that do not accept the newer remote
  storage setting, including the version in Ubuntu 24.04.

## [1.56.1] - 2026-12-18

### Fixed

- One installs CLI v1.56.1 by default so Windows jobs using `mode: ci` can continue after the cache starts.

## [1.56.0] - 2026-12-18

### Changed

- One installs BoringCache CLI 1.56.0 by default.
- Automatic CI caching can reuse a pull request’s isolated cache when its
  Machine connection and CLI support scoped saves. Static tokens and
  pull request target jobs remain read-only in automatic mode.

## [1.55.1] - 2026-12-17

### Changed

- On macOS, `mode: ci` installs the matching Xcode cache plugin when the
  Action installs the CLI. With `cli-version: skip`, you supply both files.

- `mode: artifact` with `artifact-command: push` works in restore-only jobs
  that use a Machine connection, such as pull requests under `trust-policy:
  auto`. The Artifact is readable only by jobs in the same workflow run, the
  step warns, and the new `artifact-scope` output is `run`. Uploads with scoped
  tokens and after a refused `stage` or `publish` request still fail. A CLI
  that does not report `artifact_upload` keeps the earlier rule.

## [1.55.0] - 2026-12-17

### Changed

- The Action installs BoringCache CLI v1.55.0 by default. With `mode: ci`,
  the CLI detects dependency stores from project files and keeps tool caches
  active when later steps change PATH. The default mode remains `archive`.

## [1.54.0] - 2026-12-15

### Added

- Opt into hosted job caching with `mode: ci` and a CLI that supports
  `ci start` and `ci stop`. The default mode remains `archive`.

### Changed

- The Action installs BoringCache CLI v1.54.0 by default. Private GitHub merge
  queue jobs can save to queue-specific tags when enabled on the repository's
  Machine connection.

## [1.53.1] - 2026-12-14

### Changed

- The Action installs BoringCache CLI v1.53.1 by default. Parallel Cache
  and Artifacts requests can reuse a capability for the same session and grant.
- Builds that use the managed BuildKit image get v0.35.2-bc.1, which fixes
  a race when parallel steps read dependency results and includes the
  [BuildKit 0.35.2 security updates](https://github.com/moby/buildkit/releases/tag/v0.35.2).

## [1.53.0] - 2026-12-10

### Changed

- The Action installs BoringCache CLI v1.53.0 by default.

### Fixed

- CLI tool-cache diagnostics report unsuccessful saves without guessing the
  cause. Trust resolver failures report the CLI exit code.
- Archive summaries report when BoringCache kept a newer cache snapshot. They
  also report partial saves when some entries completed and others skipped.
- CLI setup uses HTTP status to identify missing release assets and checks the
  executable path before choosing how to launch the CLI on Windows.

## [1.52.1] - 2026-12-07

### Changed

- The Action installs BoringCache CLI v1.52.1 by default.

## [1.52.0] - 2026-12-07

### Changed

- The Action installs BoringCache CLI v1.52.0 by default.

## [1.51.0] - 2026-12-06

### Changed

- The Action installs BoringCache CLI v1.51.0 by default.
- The bundled trust provider uses minimatch 11.0.10.

## [1.50.2] - 2026-12-02

### Changed

- The Action installs BoringCache CLI v1.50.2 by default.

## [1.50.1] - 2026-12-01

### Changed

- The Action installs BoringCache CLI v1.50.1 by default.

### Fixed

- Update cache and file-matching dependencies while preserving recursive path matching for the Action cache toolkit.

## [1.50.0] - 2026-11-28

### Added

- `mode: cargo` accepts `cache-profiles`. The Cargo adapter resolves the selected profiles instead of `[adapters.cargo].profiles` for its plan, restore phase, post-step publish and committed wrapped command, so separate jobs in one workflow can each publish their own Cargo target tag. Other modes except `archive` still reject `cache-profiles`.

### Changed

- The Action installs BoringCache CLI v1.50.0 by default.

- When the Machine connection cannot start, the Action skips optional cache setup. Docker and BuildKit builds and configured Cargo or REAPI commands still run if the CLI confirms it has disabled saved credentials. A command failure, a required cache hit, an Artifact transfer, or `fail-on-cache-error: true` fails the step.
- When the CLI's Cargo restore phase reports a restored target, `mode: cargo` starts the compiler-cache proxy serving entries on demand instead of downloading them first. CLI releases that do not report the decision keep the previous startup.

### Fixed

- Report the CLI's redacted startup error when the Machine connection cannot start.

## [1.48.2] - 2026-11-15

### Changed

- Install BoringCache CLI `v1.48.2` by default, including BuildKit 0.35.0-bc.1, managed ccache 4.14.3 and the Docker Nx cache-directory correction.

## [1.48.1] - 2026-11-15

### Changed

- Install BoringCache CLI `v1.48.1` by default, including compact Bazel execution logs, corrected adapter session evidence, deterministic Cargo source timestamps, compressed archive metadata reads and adaptive on-demand cache reads.

## [1.48.0] - 2026-11-13

### Changed

- Install BoringCache CLI `v1.48.0` by default, including remote readiness checks, verified source transfers, stable remote workspace paths, Gradle task reporting across build commands, per-session unit and cache lookup evidence for every adapter, run receipt issuers and reason codes, profile outputs and archive saves with up to 512 MiB of restore metadata.
- The publisher trust provider embeds Sigstore TUF root version 16 instead of version 15, which expires on 20 November 2026, and uses sigstore 5.0.1.

### Fixed

- Go mode applies export-directory setup from the CLI and removes those directories in post, after workflow steps finish. This requires a CLI that supplies the export-directory setup plan.

## [1.47.0] - 2026-11-04

### Changed

- Install BoringCache CLI `v1.47.0` by default, including `run --remote` on named Linux remotes, Daytona remote workers, the warning for Cargo targets built under another Cargo home, and downloads of large cache objects that continue instead of restarting on slow storage connections.

### Fixed

- Install the selected CLI release when a different version is already on `PATH`. A CLI that already matches the selected binary stays in place, and a different one is replaced without writing into a running executable, so a cache proxy started by the Action keeps running through the post-step save.

## [1.46.0] - 2026-10-29

### Changed

- Install BoringCache CLI `v1.46.0` by default, including archive chunk uploads during encoding with an adaptive upload width, Gradle task evidence, concurrent local Cargo snapshot restores and upload-plan refresh after a rejected tool-cache receipt.

## [1.45.0] - 2026-10-27

### Changed

- Install BoringCache CLI `v1.45.0` by default, including immutable tool-cache versions on enabled servers, archive save request reductions and remote Docker and BuildKit builds.

### Security

- Update undici to 6.29.1 for the published response-decoding security fixes.

## [1.44.0] - 2026-10-23

### Changed

- Install BoringCache CLI `v1.44.0` by default, including split archive phases and native Linux BuildKit.

- Proxy cache checks use the CLI-planned signed check without an unsigned retry. The CLI keeps the dedicated sccache daemon alive until cleanup with `SCCACHE_IDLE_TIMEOUT=0`.

- Native adapter modes consume CLI-planned proxy commands, cache checks and environment values. Cargo cache-hit comes from CLI evidence.
- Archive mode runs `boringcache run --profile <name> --phase restore` in the main step and `boringcache run --profile <name> --phase save` in the post step. The CLI resolves entries, exclusions and tag scope for both steps and reports `cache-hit`. The Action fails with an upgrade message when the installed CLI does not support archive phases.

### Fixed

- Archive entries with `exclude` patterns are no longer re-encoded and re-uploaded in full by every save on a new runner; the restore now uses the same exclusions as the save.

### Security

- Update the transitive IPv6 address parser to fix excessive CPU use when parsing malformed zone identifiers.

## [1.43.3] - 2026-10-22

### Changed

- Install BoringCache CLI `v1.43.3` by default, with compromised eMudhra certificate paths rejected, archive reuse and staging fixes, and corrected Windows missing-path diagnostics.

## [1.43.2] - 2026-10-19

### Changed

- Install BoringCache CLI `v1.43.2` by default, with Docker startup and cache-mount archive reuse fixes.

## [1.43.1] - 2026-10-19

### Changed

- Install BoringCache CLI `v1.43.1` by default, including the rustls TLS security updates.

## [1.43.0] - 2026-10-18

### Changed

- Install BoringCache CLI `v1.43.0` by default, with parallel archive extraction, verified reuse of unchanged restored archives, and compiler-cache warming for new keys.

## [1.42.2] - 2026-10-16

### Changed

- Install BoringCache CLI `v1.42.2` by default, fixing Docker cache blob reuse and alias publication when producer tracking is enabled.

## [1.42.1] - 2026-10-15

### Changed

- Install BoringCache CLI `v1.42.1` by default.

- Routine setup, readiness, and skip messages require verbose diagnostics. `diagnostics: auto` forwards CLI verbosity when GitHub step debugging is enabled; post-save keeps the main step's resolved setting.
- Proxy cache warnings remain visible when routine diagnostics are off. Requested summaries, evidence, outputs, and failure annotations remain available.

## [1.42.0] - 2026-10-14

### Changed

- Install BoringCache CLI `v1.42.0` by default.

### Security

- Remove `sprintf-js` (CVE-2026-97058) from the Action's development dependencies.

## [1.41.0] - 2026-10-09

### Changed

- Install BoringCache CLI `v1.41.0` by default.

### Fixed

- Reject Go source freshness in setup-only Go mode, with an instruction to run
  the wrapped CLI command that owns source restore and publication.

## [1.40.2] - 2026-10-08

### Added

- Add the `target-restore` output for `mode: cargo`: `restored`, `not-found`,
  `failed`, `skipped`, `not-configured` or `unknown`. It covers the job
  lifecycle and wrapped Cargo commands; a restore from a fallback tag such as
  the default branch counts as `restored`.

### Changed

- Install BoringCache CLI `v1.40.2` by default.
- For `mode: cargo`, `cache-hit` is `true` only when `target-restore` is
  `restored`, empty when it is `unknown`, and `false` otherwise. Wrapped Cargo
  commands previously reported whether a target cache entry existed, and plans
  without a target entry reported whether the compiler cache had entries.
  Lookup-only runs still report availability.

### Fixed

- Report Cargo cache availability separately from completed target restoration.
- Retry the Sigstore and BoringBuild publisher OIDC token requests when they
  fail to connect, time out, or return HTTP 408, 429 or a retryable 5xx
  response, up to five attempts with bounded backoff. Other responses still
  fail on the first attempt.

## [1.40.1] - 2026-10-07

### Changed

- Install BoringCache CLI `v1.40.1` by default, including CI session retry fixes
  and pnpm 11/12 store selection.

## [1.40.0] - 2026-10-06

### Added

- Add managed native `bazel-reapi`, `moon`, `pants`, `buck2`, and `sbt` caching with shared REAPI setup, typed repo options, and cleanup. Keep `bazel` on HTTP and download top-level Bazel outputs by default.

### Changed

- When the CLI skips a cache save because the cache storage allowance is full,
  the post step adds one warning annotation, records the save as
  `skipped_storage_full` in the evidence file and job summary, and leaves the
  job successful with `fail-on-cache-error`.

- Install BoringCache CLI `v1.40.0` by default.

- Update bundled HTTP and glob dependencies to patched versions for denial-of-service advisories.

- `mode: xcode` honors `BORINGCACHE_XCODE_PLUGIN_PATH` only with
  `cli-version: skip`. With a released CLI version, the Action installs the
  checksum-verified Xcode adapter and warns that the variable is ignored.

- The Action stops with an error when the installed CLI does not provide
  `boringcache ci trust`. Set `cli-version` to v1.19.4 or later. Earlier
  versions decided restore or publish access with a copy of the CLI trust
  policy for those older CLIs.

## [1.33.0] - 2026-09-25

### Added

- Bundle the Sigstore provider used by customer-controlled cache publisher
  trust. The new `trust-policy-sha256` input supplies an external policy pin.
  During publication, the CI supervisor passes GitHub's OIDC request capability
  only to the provider invocation. The provider requests and holds the identity
  token; the cache CLI and build process receive no raw identity token. The
  provider matches the certificate identity against the workflow that contains
  the publishing job, so a policy can trust a reusable workflow. It reads the
  repository, workflow, ref, event, and workflow digest from the authenticated
  certificate's DER-encoded extensions.
- Bundle a BoringBuild OIDC provider that signs an exact product subject with
  the job issuer and checks it against a pinned issuer public key and publisher
  policy. BoringBuild evidence does not include a Rekor transparency record.

### Changed

- Install BoringCache CLI `v1.33.0` by default.

## [1.32.0] - 2026-09-22

### Changed

- Install BoringCache CLI `v1.32.0` by default.

### Fixed

- Use the approved Machine connection workspace through CLI plans for archive and adapter modes. Reject older brokered plans that still select a repository workspace; static credentials retain repository configuration.

## [1.31.0] - 2026-09-18

### Added

- `cli-version: runner` installs whichever BoringCache CLI the runner image
  preinstalled and fails when it has none. It is for workflows that only run on
  runners that carry the CLI.
- `save` selects the post-step publication policy: `on-success` (default),
  `always`, or `never`. `save-always: true` remains a supported alias for
  `always`; when both are set the stricter one wins.
- `mode: cargo` reports each phase separately through new outputs:
  `restore-duration-seconds`, `restore-transferred-bytes`,
  `publish-duration-seconds`,
  `publish-transferred-bytes`, `publish-logical-bytes`, and
  `snapshot-duration-seconds`. A slow step is now attributable without reading
  timestamps. A CLI that predates the accounting leaves them unset.
- Export one BoringCache run start timestamp during the main step so CLI
  sessions and the post step share an explicit wall-clock origin. A timestamp
  already supplied by the workflow remains unchanged.

### Changed

- Download stable CLI binaries, checksums, and the Xcode companion from
  `artifacts.boringcache.com` first, with the exact GitHub release as a
  same-version fallback.
- Look in the runner's own tool cache before making any network call, and
  verify a hit against the `boringcache.sha256` digest the image recorded
  beside the binary instead of downloading `SHA256SUMS` again. An image with no
  sidecar is verified against `SHA256SUMS` as before.
- Do not save the CLI to the Actions cache after a restore that failed in the
  same job. Reserving a key through a cache service that is already refusing
  calls cannot succeed and hides the original fault.
- Run `mode: cargo` as a job lifecycle when the repo plan commits no
  `[adapters.cargo].command`: the main step restores the Cargo caches and
  exports the CLI-planned environment, the job's own Cargo steps run, and the
  post step publishes. One step then covers every Cargo command in the job. A
  plan that commits a command keeps the released single-step behavior. Requires
  a CLI with `boringcache cargo --phase`.
- `save-always: true` now publishes the Cargo state a job lifecycle reached,
  including after a failed Cargo build. The earlier wrapped-command lifecycle never
  published after its own command failed. Without `save-always`, a failed step
  still skips the post step and publishes nothing.
- Report Cargo compiler-cache results from `sccache --show-stats` in the post
  step, the same source `mode: sccache` uses, instead of a CLI native-tool
  evidence file. `fail-on-cache-error` still fails the post step on sccache read
  errors, timeouts, and writable-mode write errors. It does not cover the
  proxy's own counters, which the post step cannot read.
- Refuse a second `mode: cargo` step in one job. The lifecycle owns a single
  sccache daemon and proxy, so a second step would take over the daemon and
  strand the first step's proxy.
- Install BoringCache CLI `v1.31.0` by default.

### Fixed

- Save the cache after a failed workflow step when `save: always` or
  `save-always` is set. The post condition read an input value that is not
  available to it, so it behaved as if the default `save: on-success` applied
  and published nothing.
- Restore `gradle-home` for Gradle mode and export the effective
  `GRADLE_USER_HOME` so later Gradle steps use the generated init script.
- Finish proxy cleanup in Linux container jobs when the exited proxy remains
  as an unreaped zombie process.
- Verify the installed macOS CLI code signature and apply a local ad hoc
  signature when macOS rejects the release artifact's embedded signature.

## [1.30.4] - 2026-09-11

### Changed

- Install BoringCache CLI `v1.30.4` by default.

## [1.30.3] - 2026-09-10

### Fixed

- Align the Action's BuildKit smoke and end-to-end test defaults with the
  managed `v0.33.0-bc.2` image.

## [1.30.2] - 2026-09-10

### Changed

- Install BoringCache CLI `v1.30.2` by default, including archive download and
  extraction repairs, Cargo target reuse, and the updated managed BuildKit.
- Use the shared BoringCache logo in the README and a layers icon for the
  Action badge. Describe the Action's shared build cache in Marketplace metadata.

### Fixed

- Include bounded, redacted proxy logs when post-save fails and verbose
  diagnostics are enabled.

## [1.30.1] - 2026-09-09

### Added

- Upload and download immutable build outputs with `mode: artifact` and
  `artifact-command: push|pull`. Return artifact IDs and content digests, and
  resolve names only within the exact workflow run and attempt.

### Changed

- Install BoringCache CLI `v1.30.1` by default, including native BuildKit
  configuration and managed-worker CPU controls.
- Report that `mode: gha` configures direct clients and does not redirect
  later official Actions on standard GitHub runners.

## [1.30.0] - 2026-09-09

### Changed

- Install BoringCache CLI `v1.30.0` by default, with managed BuildKit 0.33.0.

## [1.21.0] - 2026-09-08

### Changed

- Install BoringCache CLI `v1.21.0` by default.

### Fixed

- Preserve each archive entry's CLI-planned exclusions during post-step saves.
- Check Cargo target hits using the CLI-resolved archive tag when compiler
  and target caches use different Git or platform scopes.

## [1.20.4] - 2026-09-07

### Added

- Start and renew a Machine connection automatically on GitHub Actions when
  the connected job has `id-token: write` and no explicit scoped credentials.
  Keep ordinary build and test steps, share the session across One steps, and
  close it after post-save.

## [1.20.3] - 2026-09-07

### Changed

- Install BoringCache CLI `v1.20.5` by default.

### Fixed

- Use a runner-provided Machine connection for archive, proxy, and Actions
  cache lifecycles without requiring a static BoringCache token.

## [1.20.2] - 2026-09-04

### Changed

- Install BoringCache CLI `v1.20.3` by default.

## [1.20.1] - 2026-09-03

### Changed

- Install BoringCache CLI `v1.20.2` by default.

### Fixed

- Install the matching checksum-verified Xcode CAS companion automatically for
  `mode: xcode`.
- Bound sccache server startup, verify its runner-local listener independently,
  and fail with recovery guidance instead of leaving the setup step waiting
  indefinitely.

## [1.20.0] - 2026-09-02

### Added

- Publish customer-facing Action release notes from this changelog as part of every release.

### Changed

- Install BoringCache CLI `v1.20.0` by default.
- Reduce the Action to twelve GitHub lifecycle inputs and five workflow-control
  outputs; portable cache behavior and observations stay with the CLI and its
  evidence.
- Run Docker and BuildKit as one synchronous CLI lifecycle from the committed
  repo plan. Workflows use the CLI directly when the command is dynamic.
- Store main/post lifecycle data in one bounded private document while GitHub
  state carries only its opaque id.
- Require archive profiles and native adapters to use separate Action steps so
  each invocation has one primary lifecycle.
- Use the named CLI adapter plan as the workspace source for ordinary adapter
  modes and launch its planned proxy port without an Action-side retry.
- Ask the CLI to fail fast on planned runner prerequisites before starting
  cache infrastructure; the Action does not install a missing helper.

### Removed

- Remove mise, project runtime, package manager, compiler-cache, Maven, and
  other third-party tool installation from the Action. Workflows now use their
  existing wrappers, setup actions, or runner images.
- Remove the associated setup/version inputs and installation-only outputs.
- Remove Action-owned Docker/BuildKit build requests, builders, QEMU, buildctl
  connections, portable verification polling, and observation-only outputs.

## [1.19.7] - 2026-08-28

### Changed

- Install BoringCache CLI `v1.19.6` by default.

[Unreleased]: https://github.com/boringcache/one/compare/v1.61.0...HEAD
[1.61.0]: https://github.com/boringcache/one/compare/v1.60.0...v1.61.0
[1.60.0]: https://github.com/boringcache/one/compare/v1.59.0...v1.60.0
[1.59.0]: https://github.com/boringcache/one/compare/v1.58.0...v1.59.0
[1.58.0]: https://github.com/boringcache/one/compare/v1.57.0...v1.58.0
[1.57.0]: https://github.com/boringcache/one/compare/v1.56.1...v1.57.0
[1.56.1]: https://github.com/boringcache/one/compare/v1.56.0...v1.56.1
[1.56.0]: https://github.com/boringcache/one/compare/v1.55.1...v1.56.0
[1.55.1]: https://github.com/boringcache/one/compare/v1.55.0...v1.55.1
[1.55.0]: https://github.com/boringcache/one/compare/v1.54.0...v1.55.0
[1.54.0]: https://github.com/boringcache/one/compare/v1.53.1...v1.54.0
[1.53.1]: https://github.com/boringcache/one/compare/v1.53.0...v1.53.1
[1.53.0]: https://github.com/boringcache/one/compare/v1.52.1...v1.53.0
[1.52.1]: https://github.com/boringcache/one/compare/v1.52.0...v1.52.1
[1.52.0]: https://github.com/boringcache/one/compare/v1.51.0...v1.52.0
[1.51.0]: https://github.com/boringcache/one/compare/v1.50.2...v1.51.0
[1.50.2]: https://github.com/boringcache/one/compare/v1.50.1...v1.50.2
[1.50.1]: https://github.com/boringcache/one/compare/v1.50.0...v1.50.1
[1.50.0]: https://github.com/boringcache/one/compare/v1.48.2...v1.50.0
[1.48.2]: https://github.com/boringcache/one/compare/v1.48.1...v1.48.2
[1.48.1]: https://github.com/boringcache/one/compare/v1.48.0...v1.48.1
[1.48.0]: https://github.com/boringcache/one/compare/v1.47.0...v1.48.0
[1.47.0]: https://github.com/boringcache/one/compare/v1.46.0...v1.47.0
[1.46.0]: https://github.com/boringcache/one/compare/v1.45.0...v1.46.0
[1.45.0]: https://github.com/boringcache/one/compare/v1.44.0...v1.45.0
[1.44.0]: https://github.com/boringcache/one/compare/v1.43.3...v1.44.0
[1.43.3]: https://github.com/boringcache/one/compare/v1.43.2...v1.43.3
[1.43.2]: https://github.com/boringcache/one/compare/v1.43.1...v1.43.2
[1.43.1]: https://github.com/boringcache/one/compare/v1.43.0...v1.43.1
[1.43.0]: https://github.com/boringcache/one/compare/v1.42.2...v1.43.0
[1.42.2]: https://github.com/boringcache/one/compare/v1.42.1...v1.42.2
[1.42.1]: https://github.com/boringcache/one/compare/v1.42.0...v1.42.1
[1.42.0]: https://github.com/boringcache/one/compare/v1.41.0...v1.42.0
[1.41.0]: https://github.com/boringcache/one/compare/v1.40.2...v1.41.0
[1.40.2]: https://github.com/boringcache/one/compare/v1.40.1...v1.40.2
[1.40.1]: https://github.com/boringcache/one/compare/v1.40.0...v1.40.1
[1.40.0]: https://github.com/boringcache/one/compare/v1.33.0...v1.40.0
[1.33.0]: https://github.com/boringcache/one/compare/v1.32.0...v1.33.0
[1.32.0]: https://github.com/boringcache/one/compare/v1.31.0...v1.32.0
[1.31.0]: https://github.com/boringcache/one/compare/v1.30.4...v1.31.0
[1.30.4]: https://github.com/boringcache/one/compare/v1.30.3...v1.30.4
[1.30.3]: https://github.com/boringcache/one/compare/v1.30.2...v1.30.3
[1.30.2]: https://github.com/boringcache/one/compare/v1.30.1...v1.30.2
[1.30.1]: https://github.com/boringcache/one/compare/v1.30.0...v1.30.1
[1.30.0]: https://github.com/boringcache/one/compare/v1.21.0...v1.30.0
[1.21.0]: https://github.com/boringcache/one/compare/v1.20.4...v1.21.0
[1.20.4]: https://github.com/boringcache/one/compare/v1.20.3...v1.20.4
[1.20.3]: https://github.com/boringcache/one/compare/v1.20.2...v1.20.3
[1.20.2]: https://github.com/boringcache/one/compare/v1.20.1...v1.20.2
[1.20.1]: https://github.com/boringcache/one/compare/v1.20.0...v1.20.1
[1.20.0]: https://github.com/boringcache/one/compare/v1.19.7...v1.20.0
[1.19.7]: https://github.com/boringcache/one/releases/tag/v1.19.7
