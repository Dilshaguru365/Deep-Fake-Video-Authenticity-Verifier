import sqlite3

con = sqlite3.connect("instance/deepverify.db")
cur = con.cursor()

tables = cur.execute("SELECT name FROM sqlite_master WHERE type='table';").fetchall()

print("Tables in database:")
for table in tables:
    print(table[0])

con.close()