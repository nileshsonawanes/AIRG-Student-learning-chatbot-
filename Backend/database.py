import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "learning_assistant.db"

def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS chats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL DEFAULT 'New conversation',
                grade TEXT NOT NULL DEFAULT '5',
                subject TEXT NOT NULL DEFAULT 'General',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chat_id INTEGER NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
            )
        """)
        conn.commit()

def list_chats():
    with connect() as conn:
        rows = conn.execute("""
            SELECT c.*, (SELECT content FROM messages
                         WHERE chat_id=c.id AND role='user'
                         ORDER BY id LIMIT 1) AS first_message
            FROM chats c ORDER BY updated_at DESC
        """).fetchall()
        return [dict(r) for r in rows]

def create_chat(grade="5", subject="General", title="New conversation"):
    with connect() as conn:
        cur = conn.execute(
            "INSERT INTO chats(title, grade, subject) VALUES(?,?,?)",
            (title, grade, subject)
        )
        conn.commit()
        return cur.lastrowid

def get_chat(chat_id):
    with connect() as conn:
        chat = conn.execute("SELECT * FROM chats WHERE id=?", (chat_id,)).fetchone()
        if not chat:
            return None
        messages = conn.execute(
            "SELECT role, content, created_at FROM messages WHERE chat_id=? ORDER BY id",
            (chat_id,)
        ).fetchall()
        result = dict(chat)
        result["messages"] = [dict(m) for m in messages]
        return result

def add_message(chat_id, role, content):
    with connect() as conn:
        conn.execute(
            "INSERT INTO messages(chat_id, role, content) VALUES(?,?,?)",
            (chat_id, role, content)
        )
        conn.execute(
            "UPDATE chats SET updated_at=CURRENT_TIMESTAMP WHERE id=?", (chat_id,)
        )
        if role == "user":
            chat = conn.execute("SELECT title FROM chats WHERE id=?", (chat_id,)).fetchone()
            if chat and chat["title"] == "New conversation":
                title = content[:40].strip()
                conn.execute("UPDATE chats SET title=? WHERE id=?", (title or "New conversation", chat_id))
        conn.commit()

def delete_chat(chat_id):
    with connect() as conn:
        conn.execute("DELETE FROM messages WHERE chat_id=?", (chat_id,))
        cur = conn.execute("DELETE FROM chats WHERE id=?", (chat_id,))
        conn.commit()
        return cur.rowcount > 0
