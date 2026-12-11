import os
import sqlite3
from fastapi import FastAPI, HTTPException, Request, Response, Depends
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field
from itsdangerous import URLSafeTimedSerializer, BadSignature

from app.database import get_connection, init_db, pwd_context

SECRET_KEY = os.getenv("SECRET_KEY", "dev_secret_key_change_in_prod")
serializer = URLSafeTimedSerializer(SECRET_KEY)

app = FastAPI(title="ScreenSpace API")


@app.on_event("startup")
def startup_event():
    init_db()


class RegisterData(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(min_length=6)


class LoginData(BaseModel):
    email: EmailStr
    password: str


class OrderItem(BaseModel):
    tv_id: int
    quantity: int = Field(gt=0)


class OrderCreate(BaseModel):
    items: list[OrderItem]


def get_current_user(request: Request):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Требуется авторизация")
    try:
        data = serializer.loads(token, max_age=86400)
        return data["user_id"]
    except BadSignature:
        raise HTTPException(status_code=401, detail="Недействительная сессия")


@app.get("/api/tvs")
def list_tvs():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM tvs ORDER BY price ASC;").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.get("/api/tvs/{tv_id}")
def get_tv(tv_id: int):
    conn = get_connection()
    row = conn.execute("SELECT * FROM tvs WHERE id = ?;", (tv_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Телевизор не найден")
    return dict(row)


@app.post("/api/register", status_code=201)
def register(data: RegisterData):
    conn = get_connection()
    hashed = pwd_context.hash(data.password)
    try:
        conn.execute(
            "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?);",
            (data.username, data.email, hashed)
        )
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=400, detail="Пользователь с таким именем или email уже существует")
    conn.close()
    return {"message": "Регистрация прошла успешно"}


@app.post("/api/login")
def login(data: LoginData, response: Response):
    conn = get_connection()
    user = conn.execute("SELECT * FROM users WHERE email = ?;", (data.email,)).fetchone()
    conn.close()
    if not user or not pwd_context.verify(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    token = serializer.dumps({"user_id": user["id"]})
    response.set_cookie(key="session_token", value=token, httponly=True, samesite="lax")
    return {"message": "Вход выполнен", "username": user["username"]}


@app.post("/api/logout")
def logout(response: Response):
    response.delete_cookie("session_token")
    return {"message": "Выход выполнен"}


@app.get("/api/me")
def get_me(user_id: int = Depends(get_current_user)):
    conn = get_connection()
    user = conn.execute("SELECT id, username, email, created_at FROM users WHERE id = ?;", (user_id,)).fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return dict(user)


@app.get("/api/orders")
def get_orders(user_id: int = Depends(get_current_user)):
    conn = get_connection()
    rows = conn.execute("""
        SELECT o.id, o.quantity, o.total_price, o.created_at, t.name AS tv_name, t.diagonal
        FROM orders o
        JOIN tvs t ON o.tv_id = t.id
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC;
    """, (user_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/orders", status_code=201)
def create_order(order: OrderCreate, user_id: int = Depends(get_current_user)):
    if not order.items:
        raise HTTPException(status_code=400, detail="Корзина пуста")
    conn = get_connection()
    for item in order.items:
        tv = conn.execute("SELECT price FROM tvs WHERE id = ?;", (item.tv_id,)).fetchone()
        if not tv:
            conn.close()
            raise HTTPException(status_code=404, detail=f"Товар с id={item.tv_id} не найден")
        total = tv["price"] * item.quantity
        conn.execute(
            "INSERT INTO orders (user_id, tv_id, quantity, total_price) VALUES (?, ?, ?, ?);",
            (user_id, item.tv_id, item.quantity, total)
        )
    conn.commit()
    conn.close()
    return {"message": "Заказ успешно оформлен"}


app.mount("/", StaticFiles(directory="static", html=True), name="static")