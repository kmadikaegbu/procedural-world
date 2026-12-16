/** Stamped in by vite.config.ts at build time: which code this build is. */
declare const __RELEASE__: {
  version: string
  commit: string
  dirty: boolean
  builtAt: string
  repo: string
}

export const RELEASE = __RELEASE__

/** "v1.0.0 · ea49bc5", with "+local" when built from uncommitted changes. */
export const releaseLabel = `v${RELEASE.version} · ${RELEASE.commit}${RELEASE.dirty ? '+local' : ''}`

/** The commit on GitHub, or null when it isn't a real commit (no git, or uncommitted changes). */
export const releaseUrl =
  RELEASE.commit !== 'unknown' && !RELEASE.dirty ? `${RELEASE.repo}/commit/${RELEASE.commit}` : null
