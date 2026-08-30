import requests
import json

url = "http://127.0.0.1:8000/chat"
headers = {
    "Authorization": "Bearer dev:student:23091A3349",
    "Content-Type": "application/json"
}
data = {
    "message": "what is my name"
}

with requests.post(url, headers=headers, json=data, stream=True) as r:
    for chunk in r.iter_content(chunk_size=None):
        if chunk:
            print(chunk.decode('utf-8'))
