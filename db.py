import mysql.connector

def get_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="Asdf12@*",  
        database="aicp_portal"
    )

def run_query(sql, params=()):
    """Run a SELECT and return all rows as a list of tuples."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(sql, params)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    return rows

def run_change(sql, params=()):
    """Run an INSERT, UPDATE or DELETE and save it. Returns the new row's id (if any)."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(sql, params)
    conn.commit()
    new_id = cursor.lastrowid
    cursor.close()
    conn.close()
    return new_id
