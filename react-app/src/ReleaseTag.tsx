import { RELEASE, releaseLabel, releaseUrl } from './release'

const built = new Date(RELEASE.builtAt)
const builtText = built.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** The release version, commit and build date, at the foot of the side panel. */
export function ReleaseTag() {
  const title = `Release v${RELEASE.version}, commit ${RELEASE.commit}${
    RELEASE.dirty ? ' with uncommitted changes' : ''
  }, built ${built.toLocaleString()}`
  return (
    <div className="release-tag" title={title}>
      {releaseUrl ? (
        <a href={releaseUrl} target="_blank" rel="noreferrer">
          {releaseLabel}
        </a>
      ) : (
        <span>{releaseLabel}</span>
      )}
      <span> · built {builtText}</span>
    </div>
  )
}
