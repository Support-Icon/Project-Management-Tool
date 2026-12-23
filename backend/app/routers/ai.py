from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Body, Depends, Query

from ..db import get_db
from ..deps import admin_user, company_id, current_user, fail
from ..encryption import encrypt
from ..serialize import oid
from ..services.agent import run_project_agent
from ..services.llm import PROVIDER_DEFAULTS

router = APIRouter(prefix="/api/ai", tags=["ai"])


def public_ai(settings):
    ai = (settings or {}).get("ai") or {}
    provider = ai.get("provider") or "groq"
    return {
        "enabled": bool(ai.get("enabled")),
        "provider": provider,
        "model": ai.get("model") or PROVIDER_DEFAULTS.get(provider, {}).get("model") or "",
        "temperature": ai.get("temperature", 0.2),
        "hasApiKey": bool(ai.get("apiKeyEncrypted")),
        "providers": [
            {"id": "groq", "label": "Groq", "defaultModel": PROVIDER_DEFAULTS["groq"]["model"]},
            {"id": "openai", "label": "OpenAI", "defaultModel": PROVIDER_DEFAULTS["openai"]["model"]},
            {"id": "gemini", "label": "Gemini", "defaultModel": PROVIDER_DEFAULTS["gemini"]["model"]},
            {"id": "claude", "label": "Claude", "defaultModel": PROVIDER_DEFAULTS["claude"]["model"]},
        ],
    }


def _auto_summary(text: str) -> str:
    clean = " ".join(str(text or "").split()).strip()
    if len(clean) <= 56:
        return clean or "New conversation"
    return clean[:53].rstrip() + "…"


def _serialize_conversation(doc, include_messages: bool = False) -> dict:
    annotations = doc.get("annotations") or {}
    messages = doc.get("messages") or []
    last_msg = messages[-1] if messages else None
    created = doc.get("createdAt")
    updated = doc.get("updatedAt") or created
    payload = {
        "_id": str(doc["_id"]),
        "summary": doc.get("summary") or "New conversation",
        "annotations": {
            "title": annotations.get("title") or "",
            "pinned": bool(annotations.get("pinned")),
            "starred": bool(annotations.get("starred")),
            "archived": bool(annotations.get("archived")),
            "tags": list(annotations.get("tags") or []),
        },
        "title": annotations.get("title") or doc.get("summary") or "New conversation",
        "messageCount": len(messages),
        "lastMessage": (last_msg.get("content") or "")[:120] if last_msg else "",
        "createdAt": created.isoformat() if hasattr(created, "isoformat") else created,
        "updatedAt": updated.isoformat() if hasattr(updated, "isoformat") else updated,
    }
    if include_messages:
        payload["messages"] = messages
    return payload


@router.get("/settings")
async def get_settings(user=Depends(admin_user)):
    settings = await get_db().companysettings.find_one({"company": company_id(user)})
    return public_ai(settings)


@router.put("/settings")
async def put_settings(body: dict = Body(default={}), user=Depends(admin_user)):
    provider = body.get("provider") or "groq"
    if provider not in PROVIDER_DEFAULTS:
        fail(400, "Invalid AI provider")
    db = get_db()
    existing = await db.companysettings.find_one({"company": company_id(user)})
    encrypted = ((existing or {}).get("ai") or {}).get("apiKeyEncrypted") or ""
    if body.get("apiKey"):
        encrypted = encrypt(str(body["apiKey"]).strip())
    if body.get("enabled") and not encrypted:
        fail(400, "AI API key is required when enabling the assistant.")
    await db.companysettings.update_one(
        {"company": company_id(user)},
        {"$set": {
            "ai.enabled": bool(body.get("enabled")),
            "ai.provider": provider,
            "ai.model": body.get("model") or PROVIDER_DEFAULTS[provider]["model"],
            "ai.temperature": float(body.get("temperature") or 0.2),
            "ai.apiKeyEncrypted": encrypted,
            "updatedAt": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    settings = await db.companysettings.find_one({"company": company_id(user)})
    return public_ai(settings)


@router.delete("/settings")
async def clear_settings(user=Depends(admin_user)):
    await get_db().companysettings.update_one(
        {"company": company_id(user)},
        {"$set": {
            "ai.enabled": False,
            "ai.provider": "groq",
            "ai.model": PROVIDER_DEFAULTS["groq"]["model"],
            "ai.temperature": 0.2,
            "ai.apiKeyEncrypted": "",
            "updatedAt": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    settings = await db.companysettings.find_one({"company": company_id(user)})
    return {"message": "AI configuration cleared", **public_ai(settings)}


# ---------- Persistent AI Conversations (inspired by ConversationService) ----------

@router.get("/conversations")
async def list_conversations(
    includeArchived: bool = Query(default=False),
    starred: bool = Query(default=False),
    pinned: bool = Query(default=False),
    tag: str = Query(default=""),
    q: str = Query(default=""),
    user=Depends(current_user),
):
    db = get_db()
    filt = {
        "company": company_id(user),
        "user": user["_id"],
    }
    if not includeArchived:
        filt["annotations.archived"] = {"$ne": True}
    if starred:
        filt["annotations.starred"] = True
    if pinned:
        filt["annotations.pinned"] = True
    if tag.strip():
        filt["annotations.tags"] = tag.strip().lower()
    if q.strip():
        regex = {"$regex": q.strip(), "$options": "i"}
        filt["$or"] = [
            {"annotations.title": regex},
            {"summary": regex},
            {"annotations.tags": regex},
        ]

    docs = await (
        db.aiconversations.find(filt)
        .sort([("annotations.pinned", -1), ("updatedAt", -1)])
        .to_list(100)
    )
    return [_serialize_conversation(d, include_messages=False) for d in docs]


@router.post("/conversations")
async def create_conversation(body: dict = Body(default={}), user=Depends(current_user)):
    db = get_db()
    now = datetime.now(timezone.utc)
    title = str(body.get("title") or "").strip()[:120]
    raw_tags = body.get("tags") if isinstance(body.get("tags"), list) else []
    tags = list(dict.fromkeys(str(t).strip().lower()[:30] for t in raw_tags if str(t).strip()))

    doc = {
        "company": company_id(user),
        "user": user["_id"],
        "summary": title or "New conversation",
        "annotations": {
            "title": title,
            "pinned": bool(body.get("pinned", False)),
            "starred": bool(body.get("starred", False)),
            "archived": False,
            "tags": tags,
        },
        "messages": [],
        "createdAt": now,
        "updatedAt": now,
    }
    res = await db.aiconversations.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize_conversation(doc, include_messages=True)


@router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str, user=Depends(current_user)):
    db = get_db()
    try:
        cid = oid(conversation_id)
    except Exception:
        fail(400, "Invalid conversation ID")
    doc = await db.aiconversations.find_one({
        "_id": cid,
        "company": company_id(user),
        "user": user["_id"],
    })
    if not doc:
        fail(404, "Conversation not found")
    return _serialize_conversation(doc, include_messages=True)


@router.patch("/conversations/{conversation_id}")
async def update_conversation(
    conversation_id: str,
    body: dict = Body(default={}),
    user=Depends(current_user),
):
    db = get_db()
    try:
        cid = oid(conversation_id)
    except Exception:
        fail(400, "Invalid conversation ID")

    annotations = body.get("annotations") if isinstance(body.get("annotations"), dict) else body
    updates = {}
    if "title" in annotations:
        updates["annotations.title"] = str(annotations.get("title") or "").strip()[:120]
    if "pinned" in annotations:
        updates["annotations.pinned"] = bool(annotations.get("pinned"))
    if "starred" in annotations:
        updates["annotations.starred"] = bool(annotations.get("starred"))
    if "archived" in annotations:
        updates["annotations.archived"] = bool(annotations.get("archived"))
    if "tags" in annotations and isinstance(annotations.get("tags"), list):
        clean_tags = list(
            dict.fromkeys(
                str(t).strip().lower()[:30]
                for t in annotations["tags"]
                if str(t).strip()
            )
        )
        updates["annotations.tags"] = clean_tags[:8]

    if not updates:
        fail(400, "No valid annotation fields provided")

    updates["updatedAt"] = datetime.now(timezone.utc)
    res = await db.aiconversations.update_one(
        {"_id": cid, "company": company_id(user), "user": user["_id"]},
        {"$set": updates},
    )
    if res.matched_count == 0:
        fail(404, "Conversation not found")

    doc = await db.aiconversations.find_one({"_id": cid})
    return _serialize_conversation(doc, include_messages=False)


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str, user=Depends(current_user)):
    db = get_db()
    try:
        cid = oid(conversation_id)
    except Exception:
        fail(400, "Invalid conversation ID")
    res = await db.aiconversations.delete_one({
        "_id": cid,
        "company": company_id(user),
        "user": user["_id"],
    })
    if res.deleted_count == 0:
        fail(404, "Conversation not found")
    return {"deleted": True, "_id": conversation_id}


@router.post("/chat")
async def chat(body: dict = Body(default={}), user=Depends(current_user)):
    message = str(body.get("message") or "").strip()
    if not message:
        fail(400, "Message is required")
    if len(message) > 4000:
        fail(400, "Message is too long")

    db = get_db()
    conv_id_raw = body.get("conversationId")
    persist = bool(body.get("persist", bool(conv_id_raw)))
    conv_doc = None

    if conv_id_raw:
        try:
            cid = oid(conv_id_raw)
        except Exception:
            fail(400, "Invalid conversation ID")
        conv_doc = await db.aiconversations.find_one({
            "_id": cid,
            "company": company_id(user),
            "user": user["_id"],
        })
        if not conv_doc:
            fail(404, "Conversation not found")

    if conv_doc is not None:
        history = [
            {"role": m.get("role"), "content": m.get("content")}
            for m in (conv_doc.get("messages") or [])[-12:]
            if m.get("role") in ("user", "assistant") and m.get("content")
        ]
    else:
        history = body.get("history") if isinstance(body.get("history"), list) else []

    try:
        result = await run_project_agent(user, message, history)
    except Exception as exc:
        fail(400, str(exc) or "AI chat failed")

    if not persist:
        return result

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    user_entry = {
        "id": uuid4().hex[:12],
        "role": "user",
        "content": message,
        "createdAt": now_iso,
    }
    assistant_entry = {
        "id": uuid4().hex[:12],
        "role": "assistant",
        "content": result.get("reply") or "",
        "toolsUsed": result.get("toolsUsed") or [],
        "createdAt": now_iso,
    }

    if conv_doc is None:
        new_doc = {
            "company": company_id(user),
            "user": user["_id"],
            "summary": _auto_summary(message),
            "annotations": {
                "title": "",
                "pinned": False,
                "starred": False,
                "archived": False,
                "tags": [],
            },
            "messages": [user_entry, assistant_entry],
            "createdAt": now,
            "updatedAt": now,
        }
        ins = await db.aiconversations.insert_one(new_doc)
        new_doc["_id"] = ins.inserted_id
        conv_meta = _serialize_conversation(new_doc, include_messages=False)
    else:
        set_fields = {"updatedAt": now}
        if not (conv_doc.get("messages") or []) and not (conv_doc.get("annotations") or {}).get("title"):
            set_fields["summary"] = _auto_summary(message)
        await db.aiconversations.update_one(
            {"_id": conv_doc["_id"]},
            {
                "$push": {"messages": {"$each": [user_entry, assistant_entry]}},
                "$set": set_fields,
            },
        )
        updated_doc = await db.aiconversations.find_one({"_id": conv_doc["_id"]})
        conv_meta = _serialize_conversation(updated_doc, include_messages=False)

    return {
        **result,
        "conversationId": conv_meta["_id"],
        "conversation": conv_meta,
    }
