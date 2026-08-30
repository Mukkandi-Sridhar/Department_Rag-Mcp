import sys
import os
from dotenv import load_dotenv

load_dotenv()
from backend.database.neo4j_client import db_client

students = db_client.list_all_students()
if students:
    print(f"Success! Found {len(students)} students.")
else:
    print("No students found or connection failed.")

