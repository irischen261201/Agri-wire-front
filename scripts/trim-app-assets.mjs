// 打包手機 App 前，刪掉 dist 裡網頁沒用到的素材原始檔，安裝檔才不會太大。
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'

const files = readdirSync('dist/assets', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name))
const isCode = (f) => /\.(js|css)$/.test(f)
const code = ['dist/index.html', ...files.filter(isCode)].map((f) => readFileSync(f, 'utf8')).join('\n')
const unused = files.filter((f) => !isCode(f) && !code.includes(basename(f)))
unused.forEach((f) => rmSync(f))
// API 文件只給網站用
rmSync('dist/api-docs.html')
console.log(`刪掉 ${unused.length} 個沒用到的素材`)
