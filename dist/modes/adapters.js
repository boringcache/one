export { runReapiRestore, execReapiShutdown, cleanupReapiSetup } from './reapi';
import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as fs from 'fs';
import * as path from 'path';
import { startRegistryProxy, } from '../core';
import { resolveWorkingPath } from '../core/input-values';
import { actionProxyOptions, adapterVerificationSpecs, applyAdapterSetupPlan, captureCommand, checkDirectCacheProxyTagStatus, plannedCacheCheck, directCachePreflightEvidence, execBoringCache, exportEnvVars, getModeState, getModeStateBoolean, planningReadOnly, requireAdapterSetupPlan, requireSetupDirectory, requireSetupFilePath, resolveAdapterCliPlan, resolvePreferredPort, plannedProxyEnv, saveModeState, saveProxyModeState, setProxyOutputs, startPortableCacheProxy, } from './shared';
export async function shutdownBazelServer() {
    await exec.exec('bazel', ['shutdown'], {
        ignoreReturnCode: true,
        silent: true,
    });
}
export async function runBazelRestore(plan, inputs) {
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const proxyPlan = await resolveAdapterCliPlan('bazel', plan.workspace, plan.workingDirectory, '', requestedPort, planningReadOnly(inputs), {});
    const workspace = proxyPlan.workspace;
    const cacheTag = proxyPlan.tag;
    const setup = requireAdapterSetupPlan('bazel', proxyPlan.setup);
    saveModeState('proxy-pid', '');
    const proxy = await startRegistryProxy(actionProxyOptions({
        command: 'cache-registry',
        workspace,
        tag: cacheTag,
        host: proxyPlan.proxy.host || '127.0.0.1',
        port: proxyPlan.proxy.port,
        verbose: inputs.verbose,
        readOnly: proxyPlan.proxy.read_only,
    }, proxyPlan.proxy, inputs.failOnCacheError));
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    applyAdapterSetupPlan(setup);
    setProxyOutputs(proxy.port);
    return {
        workspace,
        cacheTag,
        verificationSpecs: adapterVerificationSpecs(proxyPlan),
    };
}
export async function runGoRestore(plan, inputs) {
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const proxyPlan = await resolveAdapterCliPlan('go', plan.workspace, plan.workingDirectory, '', requestedPort, planningReadOnly(inputs), {});
    if (proxyPlan.source_freshness) {
        throw new Error('Go source-freshness requires a wrapped command. Run boringcache go -- go test ./... in a workflow step instead of mode: go.');
    }
    const workspace = proxyPlan.workspace;
    const cacheTag = proxyPlan.tag;
    const preflight = await checkDirectCacheProxyTagStatus(plannedCacheCheck(proxyPlan));
    const setup = proxyPlan.setup ? requireAdapterSetupPlan('go', proxyPlan.setup) : undefined;
    saveModeState('go-setup', setup ? JSON.stringify(setup) : '');
    saveModeState('proxy-pid', '');
    const proxy = await startRegistryProxy(actionProxyOptions({
        command: 'cache-registry',
        workspace,
        tag: cacheTag,
        host: proxyPlan.proxy.host || '127.0.0.1',
        port: proxyPlan.proxy.port,
        verbose: inputs.verbose,
        readOnly: proxyPlan.proxy.read_only,
    }, proxyPlan.proxy, inputs.failOnCacheError));
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    if (setup)
        applyAdapterSetupPlan(setup);
    exportEnvVars(plannedProxyEnv(proxyPlan, proxy.port));
    setProxyOutputs(proxy.port);
    return {
        workspace,
        cacheHit: preflight.kvHit,
        cacheTag,
        evidence: directCachePreflightEvidence(preflight),
        verificationSpecs: adapterVerificationSpecs(proxyPlan),
    };
}
export function cleanupGoSetup() {
    const state = getModeState('go-setup');
    if (!state)
        return;
    const setup = JSON.parse(state);
    for (const directory of setup.cleanup_directories || []) {
        fs.rmSync(directory, { recursive: true, force: true });
    }
}
export async function runGradleRestore(plan, inputs) {
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const gradleHome = inputs.gradleHome.trim()
        ? resolveWorkingPath(inputs.gradleHome.trim(), plan.workingDirectory)
        : '';
    if (gradleHome) {
        exportEnvVars({ GRADLE_USER_HOME: gradleHome });
    }
    const proxyPlan = await resolveAdapterCliPlan('gradle', plan.workspace, plan.workingDirectory, '', requestedPort, planningReadOnly(inputs), {
        gradleHome,
    });
    const workspace = proxyPlan.workspace;
    const cacheTag = proxyPlan.tag;
    const setup = requireAdapterSetupPlan('gradle', proxyPlan.setup);
    const initScript = requireSetupFilePath(setup, path.join('init.d', 'boringcache-gradle-build-cache.init.gradle'), 'Gradle init script');
    setup.env_vars = {
        ...setup.env_vars,
        GRADLE_USER_HOME: path.dirname(path.dirname(initScript)),
    };
    const preflight = await checkDirectCacheProxyTagStatus(plannedCacheCheck(proxyPlan));
    const proxy = await startRegistryProxy(actionProxyOptions({
        command: 'cache-registry',
        workspace,
        tag: cacheTag,
        host: proxyPlan.proxy.host || '127.0.0.1',
        port: proxyPlan.proxy.port,
        verbose: inputs.verbose,
        readOnly: proxyPlan.proxy.read_only,
    }, proxyPlan.proxy, inputs.failOnCacheError));
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    applyAdapterSetupPlan(setup);
    setProxyOutputs(proxy.port);
    return {
        workspace,
        cacheHit: preflight.kvHit,
        cacheTag,
        evidence: directCachePreflightEvidence(preflight),
        verificationSpecs: adapterVerificationSpecs(proxyPlan),
    };
}
export async function runMavenRestore(plan, inputs) {
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const proxyPlan = await resolveAdapterCliPlan('maven', plan.workspace, plan.workingDirectory, '', requestedPort, planningReadOnly(inputs), {});
    const workspace = proxyPlan.workspace;
    const cacheTag = proxyPlan.tag;
    const setup = requireAdapterSetupPlan('maven', proxyPlan.setup);
    const preflight = await checkDirectCacheProxyTagStatus(plannedCacheCheck(proxyPlan));
    const proxy = await startRegistryProxy(actionProxyOptions({
        command: 'cache-registry',
        workspace,
        tag: cacheTag,
        host: proxyPlan.proxy.host || '127.0.0.1',
        port: proxyPlan.proxy.port,
        verbose: inputs.verbose,
        readOnly: proxyPlan.proxy.read_only,
    }, proxyPlan.proxy, inputs.failOnCacheError));
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    applyAdapterSetupPlan(setup);
    requireSetupFilePath(setup, 'extensions.xml', 'maven extensions.xml');
    requireSetupFilePath(setup, 'maven-build-cache-config.xml', 'maven build-cache config');
    requireSetupDirectory(setup, 'maven local repository directory');
    setProxyOutputs(proxy.port);
    return {
        workspace,
        cacheHit: preflight.kvHit,
        cacheTag,
        evidence: directCachePreflightEvidence(preflight),
        verificationSpecs: adapterVerificationSpecs(proxyPlan),
    };
}
export async function assertNixTrustedUser() {
    if (process.platform === 'win32') {
        throw new Error('mode=nix requires a Linux or macOS runner with Nix installed.');
    }
    const version = await captureCommand('nix', ['--version']);
    if (version.exitCode !== 0) {
        throw new Error(version.stderr || '`nix` was not found on PATH. Install Nix before boringcache/one.');
    }
    try {
        fs.accessSync('/nix/store', fs.constants.W_OK);
        return;
    }
    catch {
        // Multi-user Nix stores are normally daemon-owned. Check daemon trust.
    }
    const userResult = await captureCommand('id', ['-un']);
    const groupsResult = await captureCommand('id', ['-Gn']);
    const trustedResult = await captureCommand('nix', [
        '--extra-experimental-features',
        'nix-command',
        'config',
        'show',
        'trusted-users',
    ]);
    if (userResult.exitCode !== 0 || groupsResult.exitCode !== 0 || trustedResult.exitCode !== 0) {
        throw new Error(trustedResult.stderr
            || groupsResult.stderr
            || userResult.stderr
            || 'Unable to determine whether the runner is a trusted Nix user.');
    }
    const user = userResult.stdout;
    const groups = new Set(groupsResult.stdout.split(/\s+/).filter(Boolean));
    const trustedSetting = trustedResult.stdout.includes('=')
        ? trustedResult.stdout.slice(trustedResult.stdout.indexOf('=') + 1)
        : trustedResult.stdout;
    const trusted = trustedSetting.split(/\s+/).filter(Boolean).some((entry) => (entry === '*'
        || entry === user
        || (entry.startsWith('@') && groups.has(entry.slice(1)))));
    if (!trusted) {
        throw new Error(`mode=nix requires ${user || 'the runner user'} to be listed in Nix trusted-users so the per-job substituter and post-build hook reach the Nix daemon.`);
    }
}
export async function runNixRestore(plan, inputs) {
    await assertNixTrustedUser();
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const proxyPlan = await resolveAdapterCliPlan('nix', plan.workspace, plan.workingDirectory, '', requestedPort, planningReadOnly(inputs), {
        failOnCacheError: inputs.failOnCacheError,
    });
    const setup = requireAdapterSetupPlan('nix', proxyPlan.setup);
    const socketPath = proxyPlan.proxy.nix_hook_socket?.trim() || '';
    if (!proxyPlan.proxy.read_only && !socketPath) {
        throw new Error('boringcache nix setup plan did not include its upload socket');
    }
    const proxy = await startRegistryProxy(actionProxyOptions({
        command: 'cache-registry',
        workspace: proxyPlan.workspace,
        tag: proxyPlan.tag,
        host: proxyPlan.proxy.host || '127.0.0.1',
        port: proxyPlan.proxy.port,
        verbose: inputs.verbose,
        readOnly: proxyPlan.proxy.read_only,
    }, proxyPlan.proxy, inputs.failOnCacheError));
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    saveModeState('nix-hook-socket', socketPath);
    saveModeState('nix-runtime-directory', setup.directories?.[0] || '');
    saveModeState('nix-fail-on-cache-error', String(inputs.failOnCacheError));
    applyAdapterSetupPlan(setup);
    setProxyOutputs(proxy.port);
    return {
        workspace: proxyPlan.workspace,
        cacheTag: proxyPlan.tag,
        verificationSpecs: adapterVerificationSpecs(proxyPlan),
    };
}
export async function runXcodeRestore(plan, inputs) {
    if (process.platform !== 'darwin') {
        throw new Error('mode=xcode requires a macOS runner with Xcode installed.');
    }
    const requestedPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const proxyPlan = await resolveAdapterCliPlan('xcode', plan.workspace, plan.workingDirectory, '', requestedPort, planningReadOnly(inputs), {});
    if (proxyPlan.xcode?.available === false) {
        throw new Error(`Xcode cache setup is unavailable: ${(proxyPlan.xcode.issues || []).join('; ')}`);
    }
    const setup = requireAdapterSetupPlan('xcode', proxyPlan.setup);
    const env = setup.env_vars || {};
    const socketPath = env.BORINGCACHE_XCODE_PROXY_SOCKET?.trim() || '';
    const upstreamPlugin = env.BORINGCACHE_XCODE_UPSTREAM_PLUGIN?.trim() || '';
    const casPath = env.BORINGCACHE_XCODE_CAS_PATH?.trim() || '';
    const evidencePath = env.BORINGCACHE_XCODE_EVIDENCE_JSON?.trim() || '';
    if (!socketPath || !upstreamPlugin || !casPath) {
        throw new Error('boringcache xcode setup plan did not include its Apple CAS bridge paths');
    }
    applyAdapterSetupPlan(setup);
    const proxy = await startRegistryProxy(actionProxyOptions({
        command: 'cache-registry',
        workspace: proxyPlan.workspace,
        tag: proxyPlan.tag,
        host: proxyPlan.proxy.host || '127.0.0.1',
        port: proxyPlan.proxy.port,
        verbose: inputs.verbose,
        readOnly: proxyPlan.proxy.read_only,
    }, proxyPlan.proxy, inputs.failOnCacheError));
    saveModeState('proxy-pid', String(proxy.pid));
    saveModeState('xcode-evidence-json', evidencePath);
    saveProxyModeState(proxy);
    setProxyOutputs(proxy.port);
    return {
        workspace: proxyPlan.workspace,
        cacheTag: proxyPlan.tag,
        evidence: {
            xcode: {
                version: env.BORINGCACHE_XCODE_VERSION || '',
                build: env.BORINGCACHE_XCODE_BUILD || '',
                plugin_sha256: env.BORINGCACHE_XCODE_PLUGIN_SHA256 || '',
                path_cohort: env.BORINGCACHE_XCODE_PATH_COHORT || '',
                derived_data_path: env.BORINGCACHE_XCODE_DERIVED_DATA_PATH || '',
                evidence_path: evidencePath,
            },
        },
        verificationSpecs: adapterVerificationSpecs(proxyPlan),
    };
}
export async function runTurboProxyRestore(plan, inputs) {
    const preferredPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const turboPlan = await resolveAdapterCliPlan('turbo', plan.workspace, plan.workingDirectory, '', preferredPort, planningReadOnly(inputs), {});
    const workspace = turboPlan.workspace;
    const cacheTag = turboPlan.tag;
    const preflight = await checkDirectCacheProxyTagStatus(plannedCacheCheck(turboPlan));
    const proxy = await startPortableCacheProxy(workspace, turboPlan.proxy.port, cacheTag, turboPlan.proxy.read_only, turboPlan.proxy, inputs.failOnCacheError);
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    exportEnvVars(plannedProxyEnv(turboPlan, proxy.port));
    setProxyOutputs(proxy.port);
    return {
        workspace,
        cacheHit: preflight.kvHit,
        cacheTag,
        evidence: directCachePreflightEvidence(preflight),
        verificationSpecs: adapterVerificationSpecs(turboPlan),
    };
}
export async function runNxProxyRestore(plan, inputs) {
    const preferredPort = await resolvePreferredPort(inputs.proxyPort, 'proxy-port');
    const nxPlan = await resolveAdapterCliPlan('nx', plan.workspace, plan.workingDirectory, '', preferredPort, planningReadOnly(inputs), {});
    const workspace = nxPlan.workspace;
    const cacheTag = nxPlan.tag;
    const preflight = await checkDirectCacheProxyTagStatus(plannedCacheCheck(nxPlan));
    const proxy = await startPortableCacheProxy(workspace, nxPlan.proxy.port, cacheTag, nxPlan.proxy.read_only, nxPlan.proxy, inputs.failOnCacheError);
    saveModeState('proxy-pid', String(proxy.pid));
    saveProxyModeState(proxy);
    exportEnvVars(plannedProxyEnv(nxPlan, proxy.port));
    setProxyOutputs(proxy.port);
    return {
        workspace,
        cacheHit: preflight.kvHit,
        cacheTag,
        evidence: directCachePreflightEvidence(preflight),
        verificationSpecs: adapterVerificationSpecs(nxPlan),
    };
}
export async function drainNixUploads() {
    const socketPath = getModeState('nix-hook-socket');
    if (!socketPath) {
        return;
    }
    const exitCode = await execBoringCache(['nix-hook', '--socket', socketPath, '--drain'], {
        ignoreReturnCode: true,
    });
    if (exitCode === 0) {
        return;
    }
    const message = `Nix cache upload drain failed with exit code ${exitCode}`;
    if (getModeStateBoolean('nix-fail-on-cache-error')) {
        throw new Error(message);
    }
    core.warning(message);
}
export function cleanupNixRuntimeDirectory() {
    const runtimeDirectory = getModeState('nix-runtime-directory');
    if (!runtimeDirectory) {
        return;
    }
    const normalized = path.normalize(runtimeDirectory);
    if (path.dirname(normalized) !== '/tmp' || !/^boringcache-nix-[A-Za-z0-9]{1,64}$/.test(path.basename(normalized))) {
        core.warning(`Refusing to remove unexpected Nix runtime directory ${runtimeDirectory}`);
        return;
    }
    fs.rmSync(normalized, { recursive: true, force: true });
}
