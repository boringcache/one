function readOutcomes(value) {
    if (!value || typeof value !== 'object') {
        return undefined;
    }
    const fields = value;
    const { requested, completed, superseded, storage_quota_exceeded, skipped, pending, failed } = fields;
    const counts = [requested, completed, superseded, storage_quota_exceeded, skipped, pending, failed];
    if (!counts.every(count => typeof count === 'number' && Number.isSafeInteger(count) && count >= 0)) {
        return undefined;
    }
    const outcomes = { requested, completed, superseded, storage_quota_exceeded, skipped, pending, failed };
    return outcomes.requested === outcomes.completed + outcomes.superseded + outcomes.storage_quota_exceeded
        + outcomes.skipped + outcomes.pending + outcomes.failed ? outcomes : undefined;
}
function countEntries(count) {
    return `${count} ${count === 1 ? 'entry' : 'entries'}`;
}
export function archivePublicationEvidence(document, staged) {
    const phase = document?.schema_version === 'cache_phase_evidence.v1' && document.phase === 'save'
        ? document : null;
    const outcomes = readOutcomes(phase?.publication);
    if (!outcomes) {
        // Earlier CLIs report whether every entry completed, but cannot describe a skip.
        if (phase?.publication === undefined && phase?.published === true) {
            return {};
        }
        return { summary: {
                status: 'save_outcome_unavailable',
                headline: 'Cache save outcome unavailable',
                detail: 'The CLI did not report which archive entries completed.',
                next_step: 'See the post-step CLI output for details.',
            } };
    }
    const { requested, completed, superseded, storage_quota_exceeded: quota, skipped, pending, failed } = outcomes;
    if (requested > 0 && completed === requested) {
        return { outcomes };
    }
    if (requested === 0) {
        return { outcomes, summary: {
                status: 'save_not_run',
                headline: 'Cache save did not run',
                detail: 'The CLI did not attempt an archive save.',
                next_step: 'See the post-step CLI output if you expected a save.',
            } };
    }
    if (quota === requested) {
        return { outcomes, summary: {
                status: 'skipped_storage_full',
                headline: 'Cache save skipped: storage full',
                detail: 'The cache storage allowance had no room for this save. Existing caches stay available.',
                next_step: 'Delete unused caches, shorten retention, or increase the allowance.',
            } };
    }
    if (superseded === requested) {
        return { outcomes, summary: {
                status: 'skipped_superseded',
                headline: 'Cache save skipped: newer snapshot kept',
                detail: 'BoringCache kept the newer cache snapshot available for future runs.',
                next_step: '',
            } };
    }
    const details = [
        completed && `${countEntries(completed)} ${staged ? 'ready as candidates' : 'ready for future restores'}.`,
        superseded && `Kept newer snapshots for ${countEntries(superseded)}.`,
        quota && `Skipped ${countEntries(quota)} because the cache storage allowance was full.`,
        skipped && `Skipped ${countEntries(skipped)}.`,
        pending && `Publication was still pending for ${countEntries(pending)}.`,
        failed && `Save failed for ${countEntries(failed)}.`,
    ].filter(Boolean);
    return { outcomes, summary: {
            status: completed > 0 ? 'save_partial' : 'save_incomplete',
            headline: completed > 0 ? 'Cache save partially completed' : 'Cache save did not complete',
            detail: details.join(' '),
            next_step: quota > 0 ? 'Delete unused caches, shorten retention, or increase the allowance.'
                : 'See the post-step CLI output for details.',
        } };
}
