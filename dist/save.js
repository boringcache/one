import { stopHostedJob } from './modes/ci';
import { routineInfo } from './core/diagnostics';
import * as core from '@actions/core';
import { checkWorkloadIdentity, restoreWorkloadIdentity, stopWorkloadIdentity, WorkloadIdentityError, } from './core/workload-identity';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { hasStageCredential, hasSaveCredential, missingStageTokenMessage, missingSaveTokenMessage, removeActionStateDocument, } from './core';
import { actionErrorMessage, buildActionTrustState, compilerCacheObservation, ensureBoringCache, ensureXcodePlugin, execBoringCache, getActionState, getInputs, applyTrustEnvPolicy, loadDiagnosticsConfig, readLogTail, normalizeTrustPolicy, parseSavedTrustDecision, resolveCliCapabilityVersion, resolveTrustDecision, runDiagnosticsGroup, saveActionState, postPhaseSummary, prepareCandidateReceiptFile, publishCandidateOutputs, writeActionEvidence, writeActionFailureEvidence, writeCompilerCacheJobSummary, useCandidateReceiptFile, } from './utils';
import { archiveRunArgs } from './core/plan';
import { archivePublicationEvidence } from './core/archive-publication';
import { runModeSave } from './mode-handlers';
import { readBoundedJsonObject } from './modes/shared';
function buildCliSetupOptions(cliVersion, cliPlatform) {
    return {
        version: cliVersion,
        platform: cliPlatform,
    };
}
function readXcodeEvidence(filePath) {
    if (!filePath || !fs.existsSync(filePath)) {
        return null;
    }
    try {
        const stat = fs.statSync(filePath);
        if (!stat.isFile() || stat.size > 1024 * 1024) {
            core.warning(`Ignoring invalid Xcode evidence file: ${filePath}`);
            return null;
        }
        const value = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        return value && typeof value === 'object' && !Array.isArray(value)
            ? value
            : null;
    }
    catch (error) {
        core.warning(`Unable to read Xcode evidence from ${filePath}: ${error instanceof Error ? error.message : error}`);
        return null;
    }
}
function emitProxyLogTail(diagnostics) {
    if (!diagnostics.includeLogs) {
        return;
    }
    const proxyLogPath = getActionState('proxy-log-path') || getActionState('mode-proxy-log-path');
    if (!proxyLogPath) {
        return;
    }
    const logTail = readLogTail(proxyLogPath, diagnostics.logLines);
    core.info(`proxy-log-path: ${proxyLogPath}`);
    if (logTail.length > 0) {
        core.info(`proxy-log-tail (${logTail.length} lines):`);
        for (const line of logTail) {
            core.info(line);
        }
    }
}
async function emitPostStepDiagnostics(inputs, resolvedMode, workingDirectory, genericWorkspace, genericEntries, trustState, saveStatus, archivePublication) {
    const diagnostics = loadDiagnosticsConfig(inputs);
    const proxyLogPath = getActionState('proxy-log-path') || getActionState('mode-proxy-log-path');
    const candidateReceiptFile = getActionState('candidate-receipt-file');
    const stagedCandidates = publishCandidateOutputs(candidateReceiptFile);
    const xcodeEvidencePath = getActionState('mode-xcode-evidence-json');
    const xcodeEvidence = readXcodeEvidence(xcodeEvidencePath);
    const nativeToolEvidence = compilerCacheObservation();
    const phaseSummary = archivePublication?.summary ?? postPhaseSummary(saveStatus, trustState);
    writeActionEvidence('post', {
        phase_status: 'completed',
        phase_summary: phaseSummary,
        native_tool_evidence: nativeToolEvidence || {},
        resolved_mode: resolvedMode || '',
        working_directory: workingDirectory || process.cwd(),
        workspace: genericWorkspace || '',
        generic_entries: genericEntries || '',
        trust_state: trustState,
        diagnostics_level: diagnostics.level,
        save_status: archivePublication?.summary?.status ?? saveStatus,
        archive_publication: archivePublication?.outcomes,
        proxy_log_path: proxyLogPath || '',
        staged_candidates: stagedCandidates,
        xcode_evidence_path: xcodeEvidencePath || '',
        xcode_evidence: xcodeEvidence || {},
    });
    await writeCompilerCacheJobSummary(nativeToolEvidence, phaseSummary, !!archivePublication?.summary);
    await runDiagnosticsGroup(diagnostics, 'BoringCache Post-Step Diagnostics', async () => {
        core.info(`resolved-mode: ${resolvedMode || '(none)'}`);
        core.info(`working-directory: ${workingDirectory || process.cwd()}`);
        core.info(`workspace: ${genericWorkspace || '(none)'}`);
        core.info(`generic-entries: ${genericEntries || '(none)'}`);
        core.info(`trust-state: status=${trustState.status} event=${trustState.event_name || '(none)'} requested=${trustState.requested_policy} resolved=${trustState.resolved_policy}`);
        core.info(`staged-candidates: ${stagedCandidates.map((candidate) => candidate.id).join(',') || '(none)'}`);
        if (xcodeEvidence) {
            core.info(`xcode-evidence: ${JSON.stringify(xcodeEvidence)}`);
        }
        if (nativeToolEvidence) {
            core.info(`native-tool-evidence: ${JSON.stringify(nativeToolEvidence)}`);
        }
        emitProxyLogTail(diagnostics);
    });
}
export async function run() {
    const originalCwd = process.cwd();
    let postFailureContext = {};
    let strictPostFailure = false;
    let identityFailed = false;
    let diagnostics;
    try {
        restoreWorkloadIdentity();
        let resolvedMode = getActionState('resolved-mode');
        if (resolvedMode === 'ci') {
            strictPostFailure = getActionState('ci-strict') === 'true';
            await stopHostedJob();
            writeActionEvidence('post', {
                phase_status: 'completed',
                resolved_mode: 'ci',
                mode_evidence: { stopped: true },
            });
            return;
        }
        await checkWorkloadIdentity();
        if (!resolvedMode) {
            routineInfo('Post step skipped: the main step did not create a lifecycle plan.');
            return;
        }
        if (resolvedMode === 'artifact') {
            routineInfo('Post step skipped: the artifact transfer ran in the main Action step.');
            return;
        }
        const inputs = getInputs();
        strictPostFailure = inputs.failOnCacheError;
        diagnostics = loadDiagnosticsConfig(inputs);
        const cliVersion = getActionState('cli-version');
        let cliCapabilityVersion = getActionState('cli-capability-version');
        const cliPlatform = getActionState('cli-platform') || inputs.cliPlatform || undefined;
        let workingDirectory = getActionState('working-directory');
        let genericEntries = getActionState('generic-cache-entries');
        let genericWorkspace = getActionState('generic-cache-workspace');
        const verbose = getActionState('verbose') === 'true';
        const requestedTrustPolicy = normalizeTrustPolicy(getActionState('trust-policy') || inputs.trustPolicy);
        const savedTrustDecision = getActionState('trust-decision');
        const trustDecision = savedTrustDecision
            ? parseSavedTrustDecision(savedTrustDecision, requestedTrustPolicy)
            : await resolveTrustDecision(requestedTrustPolicy);
        const resolvedTrustPolicy = trustDecision.resolved;
        applyTrustEnvPolicy(trustDecision);
        const trustState = buildActionTrustState(trustDecision);
        if (inputs.savePolicy === 'never') {
            if (resolvedMode && resolvedMode !== 'archive') {
                await runModeSave(resolvedMode, { allowSaves: false });
            }
            routineInfo('Post step published nothing: save is never.');
            await emitPostStepDiagnostics(inputs, resolvedMode, workingDirectory || process.cwd(), genericWorkspace, genericEntries, trustState, resolvedMode && resolvedMode !== 'archive' ? 'mode_post_save_never' : 'save_never');
            return;
        }
        const synchronousLifecycle = ['docker', 'buildkit'].includes(resolvedMode)
            || (resolvedMode === 'cargo' && getActionState('mode-cargo-lifecycle') !== 'job');
        if (synchronousLifecycle) {
            routineInfo(`Post step skipped: mode ${resolvedMode} completed its synchronous CLI lifecycle in the main Action step.`);
            return;
        }
        let candidateReceiptFile = getActionState('candidate-receipt-file');
        if (resolvedTrustPolicy === 'stage' && !candidateReceiptFile) {
            candidateReceiptFile = prepareCandidateReceiptFile();
            saveActionState('candidate-receipt-file', candidateReceiptFile);
        }
        useCandidateReceiptFile(candidateReceiptFile);
        postFailureContext = {
            resolved_mode: resolvedMode || '',
            working_directory: workingDirectory || '',
            workspace: genericWorkspace || '',
            generic_entries: genericEntries || '',
            diagnostics_level: loadDiagnosticsConfig(inputs).level,
            trust_state: trustState,
        };
        let installedCliVersion = cliVersion;
        if (cliVersion.toLowerCase() !== 'skip') {
            installedCliVersion = await ensureBoringCache(buildCliSetupOptions(cliVersion, cliPlatform))
                || cliVersion;
        }
        if (resolvedMode === 'xcode') {
            await ensureXcodePlugin(installedCliVersion);
        }
        if (!cliCapabilityVersion) {
            cliCapabilityVersion = await resolveCliCapabilityVersion(cliVersion);
        }
        postFailureContext = {
            ...postFailureContext,
            resolved_mode: resolvedMode || '',
            working_directory: workingDirectory || process.cwd(),
            workspace: genericWorkspace || '',
            generic_entries: genericEntries || '',
        };
        if (workingDirectory && fs.existsSync(workingDirectory)) {
            process.chdir(workingDirectory);
        }
        else if (workingDirectory) {
            routineInfo(`Post step working directory ${workingDirectory} no longer exists; continuing from ${process.cwd()}.`);
        }
        if (resolvedTrustPolicy === 'restore') {
            if (resolvedMode && resolvedMode !== 'archive') {
                await runModeSave(resolvedMode, { allowSaves: false });
            }
            if (genericEntries || (resolvedMode && resolvedMode !== 'archive')) {
                routineInfo(`Save skipped: trust-policy ${requestedTrustPolicy} resolved to restore.`);
            }
            await emitPostStepDiagnostics(inputs, resolvedMode, workingDirectory || process.cwd(), genericWorkspace, genericEntries, trustState, resolvedMode && resolvedMode !== 'archive' ? 'mode_post_restore_only' : 'restore_only');
            return;
        }
        const requiredCredentialPresent = resolvedTrustPolicy === 'stage'
            ? hasStageCredential()
            : hasSaveCredential();
        if (!requiredCredentialPresent) {
            if (resolvedMode && resolvedMode !== 'archive') {
                await runModeSave(resolvedMode, { allowSaves: false });
            }
            if (genericEntries || (resolvedMode && resolvedMode !== 'archive')) {
                core.notice(`Save skipped: ${resolvedTrustPolicy === 'stage' ? missingStageTokenMessage() : missingSaveTokenMessage()}`);
            }
            await emitPostStepDiagnostics(inputs, resolvedMode, workingDirectory || process.cwd(), genericWorkspace, genericEntries, trustState, resolvedMode && resolvedMode !== 'archive' ? 'mode_post_missing_token' : 'skipped_missing_token');
            return;
        }
        if (resolvedMode && resolvedMode !== 'archive') {
            await runModeSave(resolvedMode);
        }
        if (!genericEntries || !genericWorkspace) {
            await emitPostStepDiagnostics(inputs, resolvedMode, workingDirectory || process.cwd(), genericWorkspace, genericEntries, trustState, resolvedTrustPolicy === 'stage' && resolvedMode && resolvedMode !== 'archive'
                ? 'mode_post_staged'
                : resolvedMode && resolvedMode !== 'archive'
                    ? 'mode_post_no_generic_save'
                    : 'no_generic_save');
            return;
        }
        const archiveProfiles = JSON.parse(getActionState('archive-profiles') || '[]');
        if (archiveProfiles.length === 0) {
            throw new Error('The main step recorded archive entries without the cache-profiles that planned them.');
        }
        const args = [
            ...archiveRunArgs(archiveProfiles, { readOnly: false, stage: resolvedTrustPolicy === 'stage' }),
            '--phase', 'save',
        ];
        if (verbose) {
            args.push('--verbose');
        }
        if (inputs.failOnCacheError) {
            args.push('--fail-on-cache-error');
        }
        const evidenceFile = path.join(os.tmpdir(), `boringcache-one-archive-save-${randomUUID()}.json`);
        let publication;
        try {
            await execBoringCache([...args, '--phase-evidence-json', evidenceFile]);
        }
        finally {
            publication = archivePublicationEvidence(fs.existsSync(evidenceFile) ? readBoundedJsonObject(evidenceFile) : null, resolvedTrustPolicy === 'stage');
            postFailureContext.archive_publication = publication.outcomes;
            try {
                fs.rmSync(evidenceFile, { force: true });
            }
            catch (error) {
                core.debug(`Could not remove archive save evidence: ${actionErrorMessage(error)}`);
            }
        }
        if (publication.outcomes?.storage_quota_exceeded && publication.summary) {
            core.warning(`${publication.summary.headline}. ${publication.summary.detail}`);
        }
        await emitPostStepDiagnostics(inputs, resolvedMode, workingDirectory || process.cwd(), genericWorkspace, genericEntries, trustState, resolvedTrustPolicy === 'stage'
            ? resolvedMode && resolvedMode !== 'archive' ? 'mode_post_and_generic_stage' : 'staged'
            : resolvedMode && resolvedMode !== 'archive' ? 'mode_post_and_generic_save' : 'saved', publication);
    }
    catch (error) {
        identityFailed = error instanceof WorkloadIdentityError;
        const nativeToolEvidence = compilerCacheObservation();
        writeActionFailureEvidence('post', error, {
            ...postFailureContext,
            native_tool_evidence: nativeToolEvidence || {},
        });
        const message = `boringcache/one save failed: ${actionErrorMessage(error)}`;
        await writeCompilerCacheJobSummary(nativeToolEvidence, {
            status: 'failed',
            headline: 'Post step failed',
            detail: actionErrorMessage(error),
            next_step: 'Open the action logs and fix the reported error; the evidence file keeps the redacted failure context.',
        });
        if (strictPostFailure || error instanceof WorkloadIdentityError) {
            core.setFailed(message);
        }
        else {
            core.warning(`${message}. The build remains successful because fail-on-cache-error is false.`);
        }
        if (diagnostics) {
            const failureDiagnostics = diagnostics;
            await runDiagnosticsGroup(failureDiagnostics, 'BoringCache Post-Step Failure Diagnostics', async () => {
                emitProxyLogTail(failureDiagnostics);
            });
        }
    }
    finally {
        process.chdir(originalCwd);
        if (!identityFailed) {
            try {
                await checkWorkloadIdentity();
            }
            catch (error) {
                core.setFailed(`Machine connection failed during post-save: ${actionErrorMessage(error)}`);
            }
        }
        try {
            await stopWorkloadIdentity();
        }
        catch (error) {
            core.setFailed(`Machine connection cleanup failed: ${actionErrorMessage(error)}`);
        }
        finally {
            removeActionStateDocument();
        }
    }
}
