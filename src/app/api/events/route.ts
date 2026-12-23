import { liveEmitter, type LiveEventPayload } from "@/lib/events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
        }
      };

      send("connected", { ok: true, timestamp: new Date().toISOString() });

      const onUpdate = (payload: LiveEventPayload) => {
        send("update", payload);
      };

      liveEmitter.on("update", onUpdate);

      const heartbeat = setInterval(() => {
        send("ping", { t: Date.now() });
      }, 15000);

      cleanup = () => {
        clearInterval(heartbeat);
        liveEmitter.off("update", onUpdate);
      };

      request.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
