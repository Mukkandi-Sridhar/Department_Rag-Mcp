import os
from neo4j import GraphDatabase
driver = GraphDatabase.driver("bolt://127.0.0.1:7687", auth=("neo4j", os.environ["NEO4J_PASSWORD"]))
with driver.session() as session:
    result = session.run("MATCH (s:Student {reg_no: '23091A3349'}) RETURN s.cgpa, s.backlogs")
    print(result.single().data())
