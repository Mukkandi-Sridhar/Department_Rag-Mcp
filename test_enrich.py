import asyncio
from backend.database.neo4j_client import db_client

async def test():
    try:
        neo4j_data = await asyncio.wait_for(
            asyncio.to_thread(
                db_client.get_student_data, "23091A3349"
            ),
            timeout=2.0,
        )
        print("Enrichment worked:", neo4j_data)
    except Exception as e:
        print("Enrichment failed:", type(e), str(e))

asyncio.run(test())
