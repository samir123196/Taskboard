from fastapi import FastAPI, HTTPException
import httpx
import os

app = FastAPI()
TASKS_API_URL = os.getenv("TASKS_API_URL", "http://tasks-api:3000")

@app.get("/healthz")
def healthz():
    return "ok"

@app.get("/api/stats")
async def get_stats():
    async with httpx.AsyncClient(timeout=5.0) as client:
        try:
            r = await client.get(f"{TASKS_API_URL}/api/tasks")
            r.raise_for_status()
        except Exception as e:
            raise HTTPException(status_code=502, detail=f"tasks-api error: {e}")
    tasks = r.json()
    total = len(tasks)
    completed = sum(1 for t in tasks if t.get("done"))
    pending = total - completed
    return {"total": total, "completed": completed, "pending": pending}
