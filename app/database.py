import os
import sqlite3
from passlib.context import CryptContext

DB_PATH = os.getenv("DB_PATH", "screenspace.db")
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS tvs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            brand TEXT NOT NULL,
            diagonal INTEGER NOT NULL,
            resolution TEXT NOT NULL,
            price INTEGER NOT NULL,
            room_area_min INTEGER NOT NULL,
            room_area_max INTEGER NOT NULL,
            description TEXT NOT NULL
        );
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            tv_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL CHECK(quantity > 0),
            total_price INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (tv_id) REFERENCES tvs(id)
        );
    """)

    cur.execute("SELECT COUNT(*) FROM tvs;")
    if cur.fetchone()[0] == 0:
        sample_tvs = [
            ("Samsung UE32T5300AUXRU", "Samsung", 32, "Full HD", 24990, 6, 12, "Компактный Smart TV с поддержкой HDR для кухни или небольшой спальни."),
            ("LG 32LQ63006LA", "LG", 32, "Full HD", 26490, 6, 12, "Чёткая картинка, процессор α5 Gen5 и удобная платформа webOS."),
            ("Xiaomi TV A2 43", "Xiaomi", 43, "4K UHD", 29990, 10, 18, "Безрамочный 4K-экран с Android TV и голосовым управлением."),
            ("Hisense 43E7KQ", "Hisense", 43, "4K UHD", 32990, 10, 18, "Технология QLED и поддержка Dolby Vision для ярких цветов."),
            ("TCL 43P635", "TCL", 43, "4K UHD", 27990, 10, 18, "Доступный 4K-телевизор на Google TV с динамическим улучшением цвета."),
            ("Samsung UE50CU7100UXRU", "Samsung", 50, "4K UHD", 44990, 14, 24, "Процессор Crystal 4K и технология PurColor для естественной цветопередачи."),
            ("LG 50UR78006LK", "LG", 50, "4K UHD", 46990, 14, 24, "Тонкий корпус, режим FILMMAKER MODE и оптимизатор игр."),
            ("Haier 50 Smart TV S3", "Haier", 50, "4K UHD", 38990, 14, 24, "Матрица HQLED, объёмный звук и быстрый отклик интерфейса."),
            ("Samsung QE55Q60CAUXRU", "Samsung", 55, "4K UHD", 69990, 18, 30, "Квантовые точки QLED, 100% цветовой объём и ультратонкий дизайн."),
            ("LG OLED55C3RLA", "LG", 55, "4K UHD", 139990, 18, 30, "Самоподсвечивающиеся пиксели OLED, идеальный чёрный цвет и 120 Гц."),
            ("Sony KD-55X75WL", "Sony", 55, "4K UHD", 79990, 18, 30, "Фирменный процессор X1 и чёткое масштабирование любого контента."),
            ("TCL 55C745", "TCL", 55, "4K UHD", 64990, 18, 30, "Игровой QLED-телевизор с частотой 144 Гц и локальным затемнением."),
            ("Hisense 65U7KQ", "Hisense", 65, "4K UHD", 89990, 24, 45, "Подсветка Mini-LED для высокой контрастности в больших гостиных."),
            ("Samsung QE65QN85CAUXRU", "Samsung", 65, "4K UHD", 149990, 24, 45, "Neo QLED с точным управлением подсветкой и мощным звуком Dolby Atmos."),
            ("LG 75UR81006LJ", "LG", 75, "4K UHD", 109990, 30, 60, "Огромный 75-дюймовый экран для эффекта настоящего домашнего кинотеатра.")
        ]
        cur.executemany("""
            INSERT INTO tvs (name, brand, diagonal, resolution, price, room_area_min, room_area_max, description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, sample_tvs)

    conn.commit()
    conn.close()