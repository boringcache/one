import { cacheProfileArgs, cacheProfileNames } from '../core/plan';
import { execBoringCache, resolveTrustDecision } from '../utils';
import { resolveAdapterCliPlan } from './shared';
// Only the CLI can tell whether a Cargo or REAPI configuration owns a command.
export async function runWithoutCache(inputs) {
    const { mode, workingDirectory } = inputs;
    if (inputs.lookupOnly)
        return false;
    switch (mode) {
        case 'ci':
        case 'archive':
        case 'bazel':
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
            return false;
        case 'artifact':
            throw new Error('Artifact transfers require a Machine connection or explicit credentials.');
        case 'docker':
        case 'buildkit':
        case 'cargo':
        case 'bazel-reapi':
        case 'moon':
        case 'pants':
        case 'buck2':
        case 'sbt':
            break;
        default: {
            const unknown = mode;
            throw new Error(`Cannot determine whether ${unknown} runs a command without a Machine connection.`);
        }
    }
    const trust = await resolveTrustDecision('restore');
    if (!trust.env_policy.static_credentials_disabled || trust.token_capabilities.restore) {
        throw new Error('The installed CLI cannot confirm that saved credentials are disabled. Update the CLI or restore the Machine connection before running this command.');
    }
    const profiles = mode === 'cargo' ? cacheProfileNames(inputs.cacheProfiles) : [];
    if (mode !== 'docker' && mode !== 'buildkit') {
        const plan = await resolveAdapterCliPlan(mode, '', workingDirectory, '', 0, true, { profiles, preflight: false });
        if (!Array.isArray(plan.command))
            throw new Error(`The CLI plan for ${mode} did not report its command.`);
        if (plan.command.length === 0)
            return false;
    }
    const args = [mode, '--read-only', ...cacheProfileArgs(profiles)];
    if (inputs.proxyPort)
        args.push('--port', inputs.proxyPort);
    const code = await execBoringCache(args, { cwd: workingDirectory, ignoreReturnCode: true });
    if (code !== 0)
        throw new Error(`boringcache ${mode} exited with code ${code}.`);
    return true;
}
