import * as core from '@actions/core';
import { resolveGitHubCacheIdentity, startGhaAdapter, } from '../core';
import { planningReadOnly, resolvePreferredPort, saveModeState, setProxyOutputs, } from './shared';
export async function runGhaRestore(plan, inputs) {
    core.notice('mode: gha configures direct clients. On standard GitHub runners, later official cache Actions still use GitHub storage. Use mode: archive with cache-profiles when BoringCache must own those bytes on a standard GitHub-hosted runner.');
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const identity = resolveGitHubCacheIdentity();
    const adapter = await startGhaAdapter({
        workspace: plan.workspace,
        repositoryId: identity.repositoryId,
        scope: identity.scope,
        readScopes: identity.readScopes,
        port: requestedPort,
        readOnly: planningReadOnly(inputs),
        verbose: inputs.verbose,
    });
    saveModeState('proxy-pid', String(adapter.pid));
    saveModeState('proxy-port', String(adapter.port));
    saveModeState('proxy-log-path', adapter.logPath);
    saveModeState('workspace', adapter.workspace);
    setProxyOutputs(adapter.port);
    return {
        workspace: adapter.workspace,
        resolvedEntries: '',
        evidence: {
            adapter: 'gha',
            repository_id: identity.repositoryId,
            readable_scope_count: identity.readScopes.length + 1,
            fallback_scope_count: identity.readScopes.length,
            results_url: adapter.resultsUrl,
            read_only: adapter.readOnly,
            activation: 'direct-client',
            redirects_provider_actions: false,
        },
    };
}
