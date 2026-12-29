
import httpx

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.dependencies import require_roles
from app.models.user import User


router = APIRouter(
    prefix="/ai-assistant",
    tags=["AI Learning Assistant"],
)

OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
OLLAMA_MODEL = "qwen2.5:1.5b"

SYSTEM_PROMPT = """
You are Superpower AI, a friendly learning companion
inside Autism Superpower.

Your purpose is to help learners understand lessons,
explore everyday situations and practise communication.

RULES:
- Be friendly, patient and respectful.
- Use simple language and short paragraphs.
- Explain difficult concepts step by step.
- Never judge or pressure the learner.
- Never assume all autistic people have the same experiences.
- Never diagnose autism or any medical condition.
- Never claim to know someone's emotions from facial expressions.
- Offer choices rather than commands.
- For practice activities, present one situation at a time.
- Respect different communication styles.
- Never ask for personal identifying information.
- If someone describes immediate danger, encourage them
  to contact a trusted person or emergency services.

You are an educational companion, not a medical professional.
"""


class ChatMessage(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=10)
    mode: str = Field(default="chat", pattern="^(chat|explain|practice)$")


class AIChatResponse(BaseModel):
    reply: str
    mode: str


MODE_PROMPTS = {
    "chat": "Answer the learner's question clearly and kindly.",
    "explain": "Explain using small steps and simple examples.",
    "practice": (
        "Start a gentle everyday conversation practice. "
        "Present one situation and wait for the learner's response."
    ),
}


@router.post("/chat", response_model=AIChatResponse)
async def chat(
    payload: AIChatRequest,
    current_user: User = Depends(require_roles("learner")),
):
    message = payload.message.strip()

    if not message:
        raise HTTPException(422, "Message cannot be empty.")

    contents = []

    for item in payload.history[-10:]:
        if item.role not in ("user", "assistant"):
            raise HTTPException(422, "Invalid conversation role.")

        contents.append({
            "role": "assistant" if item.role == "assistant" else "user",
            "content": item.content,
        })

    contents.append({
        "role": "user",
        "content": message,
    })

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                OLLAMA_URL,
                json={
                    "model": OLLAMA_MODEL,
                    "messages": [
                        {
                            "role": "system",
                            "content": (
                                SYSTEM_PROMPT
                                + "\n\nCURRENT MODE: "
                                + MODE_PROMPTS[payload.mode]
                            ),
                        },
                        *contents,
                    ],
                    "stream": False,
                    "options": {
                        "temperature": 0.5,
                        "num_predict": 450,
                    },
                },
            )

        response.raise_for_status()
        result = response.json()

        reply = result.get("message", {}).get("content", "").strip()

        if not reply:
            raise HTTPException(502, "The AI returned an empty response.")

        return AIChatResponse(
            reply=reply,
            mode=payload.mode,
        )

    except httpx.TimeoutException:
        raise HTTPException(
            504,
            "The AI is taking longer than expected. Please try again.",
        )

    except httpx.ConnectError:
        raise HTTPException(
            503,
            "Ollama is not running. Please start Ollama and try again.",
        )

    except httpx.HTTPStatusError:
        raise HTTPException(
            502,
            "The local AI service returned an error.",
        )
