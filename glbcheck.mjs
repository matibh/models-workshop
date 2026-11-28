import { readFileSync } from 'node:fs'

function parseGlb(path) {
  const buf = readFileSync(path)
  const magic = buf.readUInt32LE(0)
  if (magic !== 0x46546c67) throw new Error(`not a glb: ${path}`)
  let off = 12
  let json = null
  while (off < buf.length) {
    const len = buf.readUInt32LE(off)
    const type = buf.readUInt32LE(off + 4)
    const data = buf.subarray(off + 8, off + 8 + len)
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'))
    off += 8 + len + ((4 - (len % 4)) % 4)
  }
  return json
}

function report(path) {
  const g = parseGlb(path)
  const nodeName = (i) => g.nodes[i]?.name
  const anims = (g.animations || []).map((a) => {
    const targets = new Set()
    for (const ch of a.channels) targets.add(nodeName(ch.target.node))
    return {
      name: a.name,
      channels: a.channels.length,
      hasPauldrons: targets.has('PauldronL') && targets.has('PauldronR'),
      targets: [...targets].filter((n) => /Pauldron|Weapon|String|Arrow/i.test(n || '')),
    }
  })
  return {
    file: path.split('\\').pop(),
    bytes: readFileSync(path).length,
    nodes: g.nodes.length,
    nodeSample: g.nodes.map((n) => n.name).filter((n) => /Pauldron|Weapon|String|Arrow|ArmL|ElbowL/.test(n || '')),
    clips: anims.length,
    animations: anims,
  }
}

const base = 'C:\\Users\\matia\\.gemini\\antigravity-ide\\scratch\\islesurvivors-models-lab\\preview\\'
for (const f of ['recruit-bow.glb', 'recruit-nobow.glb']) {
  console.log(JSON.stringify(report(base + f), null, 1))
}
