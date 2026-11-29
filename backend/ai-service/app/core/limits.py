"""Pure-ASGI request body limit. Rejects oversized bodies by Content-Length up front and counts
streamed (chunked) bodies as they arrive, so no endpoint can be made to buffer unbounded input."""
from __future__ import annotations

import json

from app.core.errors import PayloadTooLargeError

TOO_LARGE = json.dumps(
    {"success": False, "error": {"code": "PAYLOAD_TOO_LARGE", "message": "Request body too large"}}
).encode()


class BodyTooLarge(PayloadTooLargeError):
    """Raised mid-stream; handled as a normal 413 by the service error handler."""

    def __init__(self):
        super().__init__("Request body too large")


async def _reject(send) -> None:
    await send({"type": "http.response.start", "status": 413,
                "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(TOO_LARGE)).encode())]})
    await send({"type": "http.response.body", "body": TOO_LARGE})


class BodySizeLimitMiddleware:
    def __init__(self, app, max_bytes: int):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers") or [])
        declared = headers.get(b"content-length")
        if declared is not None:
            try:
                too_big = int(declared) > self.max_bytes
            except ValueError:
                too_big = True
            if too_big:
                return await _reject(send)

        state = {"received": 0, "exceeded": False, "started": False}

        async def limited_receive():
            message = await receive()
            if message["type"] == "http.request":
                state["received"] += len(message.get("body", b""))
                if state["received"] > self.max_bytes:
                    state["exceeded"] = True
                    raise BodyTooLarge()
            return message

        async def guarded_send(message):
            # Frameworks may turn a body-read error into their own 400; once the limit has been
            # exceeded, whatever the app tries to answer is replaced by a single 413.
            if state["exceeded"]:
                if message["type"] == "http.response.start" and not state["started"]:
                    state["started"] = True
                    await _reject(send)
                return
            state["started"] = state["started"] or message["type"] == "http.response.start"
            await send(message)

        try:
            await self.app(scope, limited_receive, guarded_send)
        except BodyTooLarge:
            if not state["started"]:
                state["started"] = True
                await _reject(send)
