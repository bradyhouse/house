// `fiddle publish` runs `npm run build -- --base=./` (a Vite flag). The Angular CLI has no --base, it has --base-href, so this wrapper ignores the extra
// arguments and always builds with a relative base-href — which is what lets the gallery serve the fiddle under /f/angular/<name>/.
import { spawnSync } from 'node:child_process'
const r = spawnSync('npx', ['ng', 'build', '--base-href', './'], { stdio: 'inherit' })
process.exit(r.status ?? 1)
