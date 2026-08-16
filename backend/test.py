import asyncio
import httpx
from main import app
from fastapi.testclient import TestClient

client = TestClient(app)

payload = {
    'village_info': {'name': 'TestVillage', 'state': 'TestState', 'latitude': 1.0, 'longitude': 1.0},
    'age_group': '0-5',
    'gender': 'Male',
    'symptom': 'Fever - Low Grade',
    'reported_via': 'Telegram'
}

response = client.post('/api/symptoms', json=payload)
print(response.status_code)
print(response.json())

# Updated by Harshika
