import asyncio

class LiveManager:
    def __init__(self):
        self.clients = set()
        self.lock = asyncio.Lock()

    async def connect(self, ws):
        await ws.accept()
        async with self.lock:
            self.clients.add(ws)

    async def disconnect(self, ws):
        async with self.lock:
            self.clients.discard(ws)

    async def broadcast(self, payload):
        async with self.lock:
            clients = list(self.clients)
        stale = []
        for ws in clients:
            try:
                await ws.send_json(payload)
            except Exception:
                stale.append(ws)
        for ws in stale:
            await self.disconnect(ws)

live = LiveManager()
