import sharp from 'sharp'
import fs from 'node:fs'

const dir = 'public/icons'
const any = fs.readFileSync(dir + '/icon.svg')
const mask = fs.readFileSync(dir + '/maskable.svg')
const jobs = [
  ['icon-192.png', any, 192],
  ['icon-512.png', any, 512],
  ['maskable-512.png', mask, 512],
  ['apple-touch-icon.png', mask, 180]
]

for (const [name, src, size] of jobs) {
  try {
    await sharp(src, { density: 384 }).resize(size, size).png().toFile(dir + '/' + name)
    console.log('ok', name)
  } catch (err) {
    console.log('failed', name, err.message)
  }
}
