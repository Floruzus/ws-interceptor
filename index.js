import { chromium } from 'playwright'
import { WebSocketServer } from 'ws'

if (!process.argv[2]) {
  console.error('Usage: node . <URL> [port]')
  process.exit(1)
}

if (process.argv[3]) {
  const port = parseInt(process.argv[3])
  if (isNaN(port) || port <= 0 || port > 65535) {
    console.error('Invalid port number:', process.argv[3])
    process.exit(1)
  }
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
const wss = new WebSocketServer({ port: process.argv[3] || 8080 })

wss.on('listening', () => console.log('WebSocket server listening on port', wss.options.port))
wss.on('connection', ws => console.log('#${ws._socket.remotePort} client connected'))

page.on('websocket', ws => {
  console.log('WebSocket:', ws.url())
   
  ws.on('framereceived', frame => {
    const json = JSON.parse(frame.payload)

    if (!json.time || !json.strokes || json.strokes.length == 0) return;
	  
    const strokes = json.strokes.map(({ time, lat, lon }) => ({ time, lat, lon }))
    wss.clients.forEach(ws => ws.send(strokes))
  });
});

await page.goto(process.argv[2])

setInterval(() => page.reload(), 60000)
