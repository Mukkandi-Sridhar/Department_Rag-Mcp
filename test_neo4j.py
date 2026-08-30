from neo4j import GraphDatabase
import os
from dotenv import load_dotenv

load_dotenv()
uri = os.environ.get("NEO4J_URI")
username = os.environ.get("NEO4J_USERNAME")
password = os.environ.get("NEO4J_PASSWORD")

try:
    driver = GraphDatabase.driver(uri, auth=(username, password))
    driver.verify_connectivity()
    print("Connected successfully!")
except Exception as e:
    print(f"Error: {e}")
