// 連到模擬器裡 App 的 WebView，在畫面上執行程式
const [page] = await (await fetch('http://localhost:9222/json')).json()
const socket = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve) => socket.addEventListener('open', resolve))
let id = 0
export const run = (expression) => new Promise((resolve, reject) => {
  const me = ++id
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id !== me) return
    if (message.result?.exceptionDetails) reject(new Error(JSON.stringify(message.result.exceptionDetails)))
    else resolve(message.result.result.value)
  })
  socket.send(JSON.stringify({ id: me, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } }))
})
export const close = () => socket.close()
