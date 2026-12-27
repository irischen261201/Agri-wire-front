// 把 PDF 和文字交給使用者：手機 App 用系統的分享選單，網頁用瀏覽器的分享或下載。
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isNative } from './native'

const toFile = (bytes: Uint8Array<ArrayBuffer>, name: string) => new File([bytes], name, { type: 'application/pdf' })
const cancelled = (error: unknown) => /abort|cancel/i.test(`${(error as Error)?.name} ${(error as Error)?.message}`)

function toBase64(bytes: Uint8Array) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

export const canSharePdf = () => isNative || !!navigator.canShare?.({ files: [toFile(new Uint8Array(1), 'a.pdf')] })

/** 使用者自己關掉分享選單時不算失敗 */
export async function sharePdf(bytes: Uint8Array<ArrayBuffer>, name: string) {
  try {
    if (isNative) {
      const { uri } = await Filesystem.writeFile({ path: name, data: toBase64(bytes), directory: Directory.Cache })
      await Share.share({ files: [uri], dialogTitle: '分享報價單' })
    } else {
      await navigator.share({ files: [toFile(bytes, name)] })
    }
  } catch (error) {
    if (!cancelled(error)) throw error
  }
}

export async function savePdf(bytes: Uint8Array<ArrayBuffer>, name: string) {
  if (isNative) {
    await Filesystem.writeFile({ path: name, data: toBase64(bytes), directory: Directory.Documents })
    return `已存到手機的「文件」（Documents）資料夾：${name}`
  }
  const url = URL.createObjectURL(toFile(bytes, name))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return `已下載：${name}`
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // 有些 App 內建瀏覽器不開放剪貼簿，改用舊的複製方式
    const area = document.createElement('textarea')
    area.value = text
    document.body.append(area)
    area.select()
    const done = document.execCommand('copy')
    area.remove()
    if (!done) throw new Error('copy failed')
  }
}
