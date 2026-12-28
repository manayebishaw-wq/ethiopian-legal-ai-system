"""Optional LangChain and LlamaIndex adapters.

Search itself uses pgvector directly. When the optional libraries are installed,
grounded answers are formatted with a LangChain prompt and the hits are also
exposed as LlamaIndex text nodes for downstream RAG tools.
"""

import logging

from app.models.schemas import SearchHit

logger = logging.getLogger(__name__)

SYSTEM_INSTRUCTIONS = (
    "You answer questions about Ethiopian legal documents using only the passages provided. "
    "Do not invent article numbers, dates, holdings, or institutions. "
    "Quote the relevant lines and cite the citation label in brackets. "
    "If the passages do not contain the answer, say that the indexed collection does not contain it. "
    "This is document retrieval, not legal advice. Tell the reader to verify the signed original."
)


def prompt_messages(query: str, context: str, *, demo: bool) -> list[dict]:
    instructions = SYSTEM_INSTRUCTIONS
    if demo:
        instructions += (
            " At least one passage is a SAMPLE demonstration record and is not official law. "
            "Say that clearly in the first sentence."
        )
    try:
        from langchain_core.prompts import ChatPromptTemplate

        prompt = ChatPromptTemplate.from_messages(
            [
                ("system", "{instructions}"),
                ("human", "Question:\n{question}\n\nPassages:\n{context}"),
            ]
        )
        messages = prompt.format_messages(instructions=instructions, question=query, context=context)
        return [{"role": _role(message.type), "content": message.content} for message in messages]
    except Exception:
        return [
            {"role": "system", "content": instructions},
            {"role": "user", "content": f"Question:\n{query}\n\nPassages:\n{context}"},
        ]


def as_llama_nodes(hits: list[SearchHit]):
    try:
        from llama_index.core.schema import TextNode
    except Exception:
        return None
    return [
        TextNode(
            text=hit.excerpt,
            metadata={
                "citation": hit.citation,
                "document_id": str(hit.document_id),
                "page_number": hit.page_number,
                "article_ref": hit.article_ref,
            },
        )
        for hit in hits
    ]


def _role(message_type: str) -> str:
    return {"system": "system", "human": "user", "ai": "assistant"}.get(message_type, "user")
