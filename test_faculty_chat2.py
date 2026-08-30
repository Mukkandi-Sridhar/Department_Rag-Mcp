import requests

url = "http://127.0.0.1:8000/chat"
headers = {
    "Authorization": "Bearer dev:faculty:F001",
    "Content-Type": "application/json"
}
data = {
    "message": "in cseaiml who has more backlogs"
}
response = requests.post(url, headers=headers, json=data)
print(response.status_code)
print(response.text)
