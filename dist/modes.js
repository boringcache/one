export function normalizeMode(value) {
    const normalized = (value || 'archive').trim().toLowerCase();
    switch (normalized) {
        case 'archive':
        case 'artifact':
        case 'docker':
        case 'buildkit':
        case 'bazel':
        case 'bazel-reapi':
        case 'moon':
        case 'pants':
        case 'buck2':
        case 'sbt':
        case 'cargo':
        case 'ccache':
        case 'go':
        case 'gradle':
        case 'gha':
        case 'maven':
        case 'nix':
        case 'nx':
        case 'sccache':
        case 'turbo':
        case 'xcode':
        case 'ci':
            return normalized;
        default:
            throw new Error(`Unsupported mode "${value}". Expected archive, ci, artifact, docker, buildkit, bazel, bazel-reapi, moon, pants, buck2, sbt, cargo, ccache, gha, go, gradle, maven, nix, nx, sccache, turbo, or xcode.`);
    }
}
export function resolveModeSpec(mode) {
    return { requested: mode, resolved: mode };
}
// These native modes pass cache-profiles to their own CLI adapter, which
// resolves them in place of [adapters.<mode>].profiles. Every other mode
// treats cache-profiles as an archive selection.
export function modeSelectsAdapterProfiles(mode) {
    return mode === 'cargo';
}
const reapiModes = ['bazel-reapi', 'moon', 'pants', 'buck2', 'sbt'];
export function isReapiMode(mode) {
    return reapiModes.some(candidate => candidate === mode);
}
