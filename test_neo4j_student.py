import asyncio
from backend.database.neo4j_client import db_client
print(db_client.get_student_data("23091A3349"))
