import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, EmailStr, Field
from supabase import Client, create_client

load_dotenv(Path(__file__).resolve().parent / ".env")

app = FastAPI(title="雷霆外卖 API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

supabase: Client | None = None
if SUPABASE_URL and SUPABASE_KEY:
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


def require_supabase() -> Client:
    if supabase is None:
        raise HTTPException(
            status_code=503,
            detail="Supabase 未配置，请设置环境变量 SUPABASE_URL 和 SUPABASE_KEY",
        )
    return supabase


def upsert_profile(client: Client, user_id: str, email: str, username: str | None = None) -> None:
    display_name = username or email.split("@")[0]
    client.table("profiles").upsert(
        {
            "id": user_id,
            "email": email,
            "username": display_name,
        }
    ).execute()


# ---------- 用户认证 ----------


class UserSignUp(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    username: str | None = Field(default=None, min_length=3, max_length=20)


class UserSignIn(BaseModel):
    email: EmailStr
    password: str


@app.post("/api/auth/signup")
async def sign_up(user: UserSignUp):
    client = require_supabase()
    try:
        options: dict = {}
        if user.username:
            options["data"] = {"username": user.username}

        response = client.auth.sign_up(
            {
                "email": user.email,
                "password": user.password,
                "options": options,
            }
        )

        if response.user:
            try:
                upsert_profile(client, response.user.id, user.email, user.username)
            except Exception:
                pass

        return {
            "message": "注册成功，请查收验证邮件",
            "user": response.user.model_dump() if response.user else None,
        }
    except Exception as e:
        detail = str(e)
        if "already registered" in detail.lower() or "user already registered" in detail.lower():
            raise HTTPException(status_code=400, detail="User already registered")
        raise HTTPException(status_code=400, detail=detail)


@app.post("/api/auth/signin")
async def sign_in(user: UserSignIn):
    client = require_supabase()
    try:
        response = client.auth.sign_in_with_password(
            {"email": user.email, "password": user.password}
        )
        if not response.session:
            raise HTTPException(status_code=401, detail="邮箱或密码错误")
        return {
            "access_token": response.session.access_token,
            "token_type": "bearer",
        }
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="邮箱或密码错误")


@app.get("/api/auth/me")
async def get_current_user(token: str):
    client = require_supabase()
    try:
        user_response = client.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(status_code=401, detail="无效的认证凭据")

        profile_result = (
            client.table("profiles")
            .select("*")
            .eq("id", user_response.user.id)
            .execute()
        )

        return {
            "user": user_response.user.model_dump(),
            "profile": profile_result.data[0] if profile_result.data else None,
        }
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="无效的认证凭据")


# ---------- 认证依赖（Bearer Token） ----------


async def get_bearer_token(
    authorization: Annotated[str | None, Header()] = None,
) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authentication token")
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Missing authentication token")
    return token


async def get_current_user_id(token: Annotated[str, Depends(get_bearer_token)]) -> str:
    client = require_supabase()
    try:
        user_response = client.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(status_code=401, detail="无效认证")
        return user_response.user.id
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="无效认证")


# ---------- 点菜订单 ----------


class OrderCreate(BaseModel):
    dish_name: str = Field(min_length=1)
    dish_price: float | None = None
    quantity: int = Field(default=1, ge=1)


@app.post("/api/orders", status_code=201)
async def create_order(
    order: OrderCreate,
    user_id: Annotated[str, Depends(get_current_user_id)],
):
    if not order.dish_name.strip():
        raise HTTPException(status_code=400, detail="dish_name 不能为空")

    client = require_supabase()
    data = {
        "user_id": user_id,
        "dish_name": order.dish_name.strip(),
        "dish_price": order.dish_price,
        "quantity": order.quantity,
        "order_time": datetime.now(timezone.utc).isoformat(),
    }
    try:
        result = client.table("user_orders").insert(data).execute()
        if not result.data:
            raise HTTPException(status_code=500, detail="插入失败")
        record = result.data[0]
        return {
            "success": True,
            "message": "点菜记录成功",
            "data": {
                "id": record["id"],
                "dish_name": record["dish_name"],
                "quantity": record["quantity"],
                "order_time": record["order_time"],
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/orders")
async def get_orders(
    user_id: Annotated[str, Depends(get_current_user_id)],
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    client = require_supabase()
    try:
        result = (
            client.table("user_orders")
            .select("*", count="exact")
            .eq("user_id", user_id)
            .order("order_time", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        return {
            "success": True,
            "data": result.data or [],
            "total": result.count if result.count is not None else len(result.data or []),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------- 健康检查 ----------


@app.get("/", response_class=PlainTextResponse)
def root():
    return "Hello World"


@app.get("/ping", response_class=PlainTextResponse)
def ping():
    return "pong"


@app.get("/api/health/supabase")
async def supabase_health():
    client = require_supabase()
    try:
        client.table("profiles").select("id").limit(1).execute()
        orders_note = None
        try:
            client.table("user_orders").select("id").limit(1).execute()
        except Exception as e:
            orders_note = f"user_orders: {e}"
        payload = {"status": "connected", "url": SUPABASE_URL}
        if orders_note:
            payload["note"] = orders_note
        return payload
    except Exception as e:
        return {"status": "connected", "url": SUPABASE_URL, "note": str(e)}
