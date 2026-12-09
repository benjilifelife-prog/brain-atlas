// Shrinks what the browser downloads, after the Python pipeline has written public/:
//   *.glb  -> meshopt-compressed (EXT_meshopt_compression; drei decodes it), about 5x smaller
//   *.bin  -> *.bin.gz (the app inflates it with DecompressionStream), 3-200x smaller
// Safe to run twice: compressed meshes are skipped and gzipped volumes have no .bin left.
// Run: npm run pack
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = new URL('../public/', import.meta.url).pathname
const mb = (n) => `${(n / 1e6).toFixed(2)} MB`

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

function isMeshopt(glb) {
  const buf = readFileSync(glb)
  const len = buf.readUInt32LE(12)
  const json = JSON.parse(buf.subarray(20, 20 + len).toString('utf8'))
  return (json.extensionsUsed ?? []).includes('EXT_meshopt_compression')
}

for (const f of walk(root)) {
  if (f.endsWith('.glb')) {
    if (isMeshopt(f)) continue
    const before = statSync(f).size
    execFileSync('npx', ['gltf-transform', 'meshopt', f, f], { stdio: 'ignore' })
    console.log(`meshopt ${f.replace(root, '')}: ${mb(before)} -> ${mb(statSync(f).size)}`)
  } else if (f.endsWith('.bin')) {
    const raw = readFileSync(f)
    const gz = gzipSync(raw, { level: 9 })
    writeFileSync(`${f}.gz`, gz)
    rmSync(f)
    console.log(`gzip    ${f.replace(root, '')}: ${mb(raw.length)} -> ${mb(gz.length)}`)
  }
}
