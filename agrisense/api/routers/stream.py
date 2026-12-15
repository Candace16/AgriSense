"""AgriSense Realtime Stream Router.

Pushes live detections and outbreak updates to the dashboard via:
- WebSocket connection: /ws/detections
- Server-Sent Events (SSE): /api/v1/stream/events
"""

import asyncio
import json
from typing import List
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse

router = APIRouter(tags=["Realtime Dashboard Stream"])


class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection)


ws_manager = ConnectionManager()


@router.websocket("/ws/detections")
async def websocket_detections_endpoint(websocket: WebSocket):
    """WebSocket stream pushing real-time crop disease detections."""
    await ws_manager.connect(websocket)
    try:
        await websocket.send_json({
            "event": "connected",
            "message": "AgriSense Realtime Stream connected. Listening for edge node detections.",
        })
        while True:
            # Keep-alive ping or client message reception
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)


@router.get("/api/v1/stream/events")
async def sse_detections_endpoint():
    """SSE channel for low-bandwidth environments where WebSocket may be blocked."""
    async def event_generator():
        yield f"data: {json.dumps({'type': 'init', 'status': 'stream_active'})}\n\n"
        while True:
            await asyncio.sleep(15)
            # Periodic heartbeat ping
            yield f"data: {json.dumps({'type': 'heartbeat', 'timestamp': asyncio.get_event_loop().time()})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
