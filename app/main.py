import os
import json
from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="IfBest Analytics API")

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(CURRENT_DIR)

JSON_PATH = os.path.join(CURRENT_DIR, "data.json")

STATIC_DIR = os.path.join(BASE_DIR, "static")
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def load_data():
    with open(JSON_PATH, "r", encoding="utf-8") as file:
        return json.load(file)


@app.get("/", response_class=HTMLResponse)
def get_dashboard():
    index_path = os.path.join(TEMPLATES_DIR, "index.html")
    with open(index_path, "r", encoding="utf-8") as file:
        return HTMLResponse(content=file.read())


@app.get("/api/videos")  # Получение списка всех видео автора
def get_videos():
    data = load_data()
    return data["videos"]


@app.get("/api/statistics/{video_id}")  # Получение статистики по конкретного video_id
def get_statistics(video_id: int):
    data = load_data()
    video_id_str = str(video_id)

    if video_id_str in data["statistics"]:
        return data["statistics"][video_id_str]
    else:
        # Если видео не найдено — ошибка 404
        raise HTTPException(
            status_code=404,
            detail={"error": "Video not found"}
        )