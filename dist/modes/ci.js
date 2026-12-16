import * as core from '@actions/core';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { cacheProfileArgs, cacheProfileNames } from '../core/plan';
import { execBoringCache, getActionState, saveActionState } from '../utils';
const stopVariable = 'BORINGCACHE_CI_STOP_FILE';
export async function stopHostedJob(stop = getActionState('ci-stop-file')) {
    if (!stop)
        return;
    // Managed stop waits for the CLI to drain before the workload broker exits.
    await execBoringCache(['ci', 'stop'], {
        env: { ...process.env, [stopVariable]: stop },
    });
}
export async function startHostedJob(inputs) {
    if (inputs.lookupOnly || inputs.failOnCacheMiss || inputs.proxyPort || inputs.gradleHome) {
        throw new Error('Use a dedicated cache mode for lookup-only, fail-on-cache-miss, proxy-port or gradle-home.');
    }
    const args = ['ci', 'start', '--workspace-root', inputs.workingDirectory, ...cacheProfileArgs(cacheProfileNames(inputs.cacheProfiles))];
    if (inputs.readOnly)
        args.push('--read-only');
    // Isolate the CLI's command files so a disabled start cannot adopt another
    // step's stop handle. The CLI owns all tool settings and path selection.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'boringcache-one-ci-'));
    const envFile = path.join(dir, 'env');
    const pathFile = path.join(dir, 'path');
    let stop = '';
    try {
        fs.writeFileSync(envFile, '');
        fs.writeFileSync(pathFile, '');
        let settings = [];
        try {
            await execBoringCache(args, {
                cwd: inputs.workingDirectory,
                env: { ...process.env, GITHUB_ENV: envFile, GITHUB_PATH: pathFile },
            });
        }
        finally {
            settings = fs.readFileSync(envFile, 'utf8').split(/\r?\n/).filter(Boolean);
            stop = settings.find(line => line.startsWith(stopVariable + '='))?.slice(stopVariable.length + 1) || '';
        }
        const bin = fs.readFileSync(pathFile, 'utf8').trim();
        if (!stop || !bin)
            throw new Error('Hosted caching is unavailable. Check the workspace, credentials and CLI support for ci start.');
        for (const line of settings) {
            const offset = line.indexOf('=');
            const name = line.slice(0, offset);
            if (name !== stopVariable)
                core.exportVariable(name, line.slice(offset + 1));
        }
        core.addPath(bin);
        saveActionState('ci-stop-file', stop);
        saveActionState('ci-strict', String(inputs.failOnCacheError));
        saveActionState('resolved-mode', 'ci');
        return true;
    }
    catch (error) {
        if (stop) {
            try {
                await stopHostedJob(stop);
            }
            catch {
                core.warning('Could not stop the incomplete hosted cache session.');
            }
        }
        if (inputs.failOnCacheError)
            throw error;
        core.warning('Hosted caching did not start. Check the workspace, credentials and CLI support for ci start. The job will continue without caching.');
        return false;
    }
    finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}
