import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Run a git command, or return null outside a repository. */
function git(args: string): string | null {
  try {
    return execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return null
  }
}

/**
 * What is being built, stamped in at build time so the deployed site can say
 * exactly which code it runs: the release version from package.json, the git
 * commit, whether the app had uncommitted changes, and when it was built.
 */
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const RELEASE = {
  version: pkg.version as string,
  commit: git('rev-parse --short HEAD') ?? 'unknown',
  // only changes to the app itself count, not notes elsewhere in the repo
  dirty: (git('status --porcelain -- .') ?? '') !== '',
  builtAt: new Date().toISOString(),
  repo: 'https://github.com/kmadikaegbu/procedural-world',
}

/** Also publish the stamp as /version.json, so the live build can be checked without opening the app. */
function versionFile(): Plugin {
  return {
    name: 'version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(RELEASE, null, 2) + '\n' })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), versionFile()],
  define: { __RELEASE__: JSON.stringify(RELEASE) },
})
