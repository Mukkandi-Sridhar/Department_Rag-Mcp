import os
from neo4j import GraphDatabase
try:
    driver = GraphDatabase.driver("bolt://127.0.0.1:7687", auth=("neo4j", os.environ["NEO4J_PASSWORD"]))
    driver.verify_connectivity()
    print("NEO4J_PASSWORD works!")
except Exception as e:
    try:
        driver = GraphDatabase.driver("bolt://127.0.0.1:7687", auth=("neo4j", "neo4j"))
        driver.verify_connectivity()
        print("neo4j/neo4j works!")
    except Exception as e2:
        print(f"Both failed. {e2}")
