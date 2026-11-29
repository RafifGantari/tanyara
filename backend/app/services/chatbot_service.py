import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from backend.app.core.config import settings
from backend.app.schemas.chatbot import ChatbotCreate, ChatbotUpdate, ChatbotResponse, ChatbotPublicResponse
from backend.app.db.supabase import get_supabase_client

logger = logging.getLogger(__name__)

_DEV_CHATBOTS = [
    {
        "id": "cb-demo-001",
        "organization_id": "org-demo-001",
        "organization_slug": "toko-demo",
        "organization_name": "Toko Demo",
        "name": "Asisten CS Toko",
        "slug": "cs-toko",
        "description": "Asisten virtual untuk info produk, layanan, dan bantuan pelanggan.",
        "welcome_message": "Halo! Ada yang bisa kami bantu seputar produk atau pesanan Anda?",
        "system_prompt": "Anda adalah asisten AI toko yang ramah dan profesional. Jawab pertanyaan seputar produk dan informasi toko secara akurat.",
        "is_active": True,
        "document_count": 0,
        "conversation_count": 0,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
]


class ChatbotService:
    def __init__(self):
        pass

    async def list_chatbots(self, organization_id: Optional[str] = None) -> List[ChatbotResponse]:
        """List all chatbots belonging to an organization."""
        client = get_supabase_client()
        if client:
            try:
                query = client.table("chatbots").select("*, organizations(name, slug), documents(count), conversations(count)")
                if organization_id:
                    query = query.eq("organization_id", organization_id)
                res = query.execute()
                if res.data and len(res.data) > 0:
                    items = []
                    for row in res.data:
                        org_info = row.get("organizations") or {}
                        items.append(ChatbotResponse(
                            id=row["id"],
                            organization_id=row["organization_id"],
                            organization_slug=org_info.get("slug"),
                            organization_name=org_info.get("name"),
                            name=row["name"],
                            slug=row["slug"],
                            description=row.get("description"),
                            welcome_message=row.get("welcome_message", "Halo! Ada yang bisa saya bantu?"),
                            system_prompt=row.get("system_prompt"),
                            is_active=row.get("is_active", True),
                            document_count=row.get("documents", [{}])[0].get("count", 0) if isinstance(row.get("documents"), list) and len(row.get("documents", [])) > 0 else 0,
                            conversation_count=row.get("conversations", [{}])[0].get("count", 0) if isinstance(row.get("conversations"), list) and len(row.get("conversations", [])) > 0 else 0,
                            created_at=row.get("created_at"),
                            updated_at=row.get("updated_at")
                        ))
                    return items
            except Exception as e:
                logger.warning(f"Failed to list chatbots from Supabase: {e}")

        # Fallback to dev chatbots
        return [ChatbotResponse(**cb) for cb in _DEV_CHATBOTS]

    async def get_chatbot_by_id(self, chatbot_id: str) -> Optional[ChatbotResponse]:
        """Get chatbot details by internal ID for owner management."""
        client = get_supabase_client()
        if client:
            try:
                res = client.table("chatbots").select("*, organizations(name, slug), documents(count), conversations(count)").eq("id", chatbot_id).limit(1).execute()
                if res.data and len(res.data) > 0:
                    row = res.data[0]
                    org_info = row.get("organizations") or {}
                    return ChatbotResponse(
                        id=row["id"],
                        organization_id=row["organization_id"],
                        organization_slug=org_info.get("slug"),
                        organization_name=org_info.get("name"),
                        name=row["name"],
                        slug=row["slug"],
                        description=row.get("description"),
                        welcome_message=row.get("welcome_message", "Halo! Ada yang bisa saya bantu?"),
                        system_prompt=row.get("system_prompt"),
                        is_active=row.get("is_active", True),
                        document_count=row.get("documents", [{}])[0].get("count", 0) if isinstance(row.get("documents"), list) and len(row.get("documents", [])) > 0 else 0,
                        conversation_count=row.get("conversations", [{}])[0].get("count", 0) if isinstance(row.get("conversations"), list) and len(row.get("conversations", [])) > 0 else 0,
                        created_at=row.get("created_at"),
                        updated_at=row.get("updated_at")
                    )
            except Exception as e:
                logger.warning(f"Error fetching chatbot {chatbot_id} from Supabase: {e}")
            if not (settings.DEBUG and chatbot_id == "cb-demo-001"):
                return None

        for cb in _DEV_CHATBOTS:
            if cb["id"] == chatbot_id:
                return ChatbotResponse(**cb)
        return None

    async def get_public_chatbot_by_slug(self, slug: str, org_slug: Optional[str] = None) -> Optional[ChatbotPublicResponse]:
        """Get safe public chatbot information by unique slug and optional org slug for visitors."""
        client = get_supabase_client()
        if client:
            try:
                # 1. If org_slug is provided, try scoped lookup
                if org_slug:
                    res = client.table("chatbots").select(
                        "id, name, description, welcome_message, slug, is_active, organizations!inner(name, slug)"
                    ).eq("slug", slug).eq("organizations.slug", org_slug).eq("is_active", True).limit(1).execute()
                    if res.data and len(res.data) > 0:
                        row = res.data[0]
                        org_info = row.get("organizations") or {}
                        return ChatbotPublicResponse(
                            id=row["id"],
                            name=row["name"],
                            description=row.get("description"),
                            welcome_message=row["welcome_message"],
                            slug=row["slug"],
                            organization_slug=org_info.get("slug"),
                            organization_name=org_info.get("name"),
                            is_active=row["is_active"]
                        )

                # 2. Lookup by chatbot slug
                res = client.table("chatbots").select(
                    "id, name, description, welcome_message, slug, is_active, organizations(name, slug)"
                ).eq("slug", slug).eq("is_active", True).limit(1).execute()
                if res.data and len(res.data) > 0:
                    row = res.data[0]
                    org_info = row.get("organizations") or {}
                    return ChatbotPublicResponse(
                        id=row["id"],
                        name=row["name"],
                        description=row.get("description"),
                        welcome_message=row["welcome_message"],
                        slug=row["slug"],
                        organization_slug=org_info.get("slug"),
                        organization_name=org_info.get("name"),
                        is_active=row["is_active"]
                    )
            except Exception as e:
                logger.warning(f"Error fetching public chatbot {slug} from Supabase: {e}")
            return None

        for cb in _DEV_CHATBOTS:
            if cb["slug"] == slug and cb["is_active"]:
                return ChatbotPublicResponse(
                    id=cb["id"],
                    name=cb["name"],
                    description=cb["description"],
                    welcome_message=cb["welcome_message"],
                    slug=cb["slug"],
                    organization_slug=cb.get("organization_slug", "toko-demo"),
                    organization_name=cb.get("organization_name", "Toko Demo"),
                    is_active=cb["is_active"]
                )
        return None

    def _resolve_unique_slug(self, client, base_slug: str) -> str:
        """
        Ensures chatbot slug is globally unique by appending a short numeric
        or random suffix when base_slug is already taken.
        """
        if client:
            res = client.table("chatbots").select("slug").like("slug", f"{base_slug}%").execute()
            existing = {row["slug"] for row in (res.data or []) if row.get("slug")}
        else:
            existing = {cb["slug"] for cb in _DEV_CHATBOTS if cb.get("slug")}

        if base_slug not in existing:
            return base_slug

        for idx in range(2, 50):
            candidate = f"{base_slug}-{idx}"
            if candidate not in existing:
                return candidate

        return f"{base_slug}-{uuid.uuid4().hex[:6]}"

    async def create_chatbot(self, data: ChatbotCreate, organization_id: str) -> ChatbotResponse:
        """Create a new chatbot isolated within the user's organization."""
        now = datetime.now(timezone.utc)
        client = get_supabase_client()
        slug = self._resolve_unique_slug(client, data.slug)

        record = {
            "id": str(uuid.uuid4()),
            "organization_id": organization_id,
            "name": data.name,
            "slug": slug,
            "description": data.description,
            "welcome_message": data.welcome_message,
            "system_prompt": data.system_prompt,
            "is_active": data.is_active,
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        }

        if client:
            last_error: Optional[Exception] = None
            for attempt in range(3):
                try:
                    res = client.table("chatbots").insert(record).execute()
                    if res.data and len(res.data) > 0:
                        return ChatbotResponse(
                            document_count=0,
                            conversation_count=0,
                            **res.data[0]
                        )
                    raise HTTPException(
                        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                        detail="Gagal menyimpan chatbot ke database."
                    )
                except HTTPException:
                    raise
                except Exception as e:
                    err_msg = str(e)
                    last_error = e
                    if "23505" in err_msg or "duplicate" in err_msg.lower() or "unique" in err_msg.lower():
                        record["slug"] = f"{data.slug}-{uuid.uuid4().hex[:6]}"
                        logger.info(f"Slug collision on insert (attempt {attempt + 1}), retrying with {record['slug']}")
                        continue
                    logger.error(f"Failed to insert chatbot into Supabase: {err_msg}")
                    raise HTTPException(
                        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                        detail="Gagal menyimpan chatbot ke database."
                    )

            logger.error(f"Failed to insert chatbot after slug retries: {last_error}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Gagal menyimpan chatbot ke database."
            )

        new_cb = {
            **record,
            "created_at": now,
            "updated_at": now,
            "document_count": 0,
            "conversation_count": 0
        }
        _DEV_CHATBOTS.append(new_cb)
        return ChatbotResponse(**new_cb)

    async def update_chatbot(self, chatbot_id: str, data: ChatbotUpdate, organization_id: str) -> Optional[ChatbotResponse]:
        """Update existing chatbot configuration."""
        client = get_supabase_client()
        update_data = {k: v for k, v in data.model_dump(exclude_unset=True).items()}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()

        if client:
            try:
                res = client.table("chatbots").update(update_data).eq("id", chatbot_id).eq("organization_id", organization_id).execute()
                if res.data and len(res.data) > 0:
                    return await self.get_chatbot_by_id(chatbot_id)
            except Exception as e:
                logger.warning(f"Failed to update chatbot in Supabase: {e}")
            if not (settings.DEBUG and chatbot_id == "cb-demo-001"):
                return None

        for cb in _DEV_CHATBOTS:
            if cb["id"] == chatbot_id and cb["organization_id"] == organization_id:
                cb.update(update_data)
                return ChatbotResponse(**cb)
        return None


chatbot_service = ChatbotService()
