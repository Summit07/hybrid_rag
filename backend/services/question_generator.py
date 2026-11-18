import json
import logging
import re
from pathlib import Path
from typing import List, Dict, Optional, Any

try:
    from groq import Groq
except ImportError:
    Groq = None

try:
    from openai import OpenAI
except ImportError:
    OpenAI = None

from backend.config import settings

logger = logging.getLogger("hybrid_rag_backend.question_generator")

DEFAULT_FALLBACK_PRESETS = [
    "What is JWT_SECRET_KEY used for?",
    "Explain how BM25 and semantic search work together.",
    "Which course has the highest number of enrolled students?",
    "What is the price of the Hybrid RAG Workshop?",
    "Hello, what can you do?",
]


class QuestionGeneratorService:
    """
    Dynamically generates and manages up to 5 factual questions per document at indexing time.
    Uses Groq (Primary LLM) -> OpenAI (Fallback LLM) -> NLP Heuristic (Offline Fallback).
    """

    @classmethod
    def _get_store_path(cls) -> Path:
        return Path(settings.CHROMA_PATH) / "suggested_questions.json"

    @classmethod
    def _load_store(cls) -> Dict[str, List[str]]:
        store_path = cls._get_store_path()
        try:
            if store_path.exists():
                with open(store_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, dict):
                        return data
        except Exception as exc:
            logger.warning("Could not read suggested_questions.json: %s", exc)
        return {}

    @classmethod
    def _save_store(cls, data: Dict[str, List[str]]) -> None:
        store_path = cls._get_store_path()
        try:
            store_path.parent.mkdir(parents=True, exist_ok=True)
            with open(store_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
        except Exception as exc:
            logger.warning("Could not write suggested_questions.json: %s", exc)

    @classmethod
    def _clean_and_parse_questions(cls, raw_text: str, max_questions: int = 5) -> List[str]:
        cleaned = []
        for line in raw_text.splitlines():
            line = line.strip()
            # Strip markdown bullets, numbering, quotes
            line = re.sub(r"^[\d\.\-\*\•\)\s]+", "", line).strip()
            line = line.strip('"\'`')
            if line and line.endswith("?") and len(line) > 10:
                if line not in cleaned:
                    cleaned.append(line)
            if len(cleaned) >= max_questions:
                break
        return cleaned[:max_questions]

    @classmethod
    def _extract_heuristic_questions(
        cls, text: str, source_name: str, max_questions: int = 5
    ) -> List[str]:
        """
        Deterministic extraction of up to 5 questions directly from document text.
        Guarantees high-relevance suggested questions even if no LLM API key is configured.
        """
        questions: List[str] = []

        # 1. Existing questions in document text
        for line in text.splitlines():
            line = line.strip()
            if line.endswith("?") and len(line) > 15:
                clean_q = re.sub(r"^[\d\.\-\*\•\s]+", "", line).strip()
                if clean_q not in questions:
                    questions.append(clean_q)
            if len(questions) >= max_questions:
                return questions[:max_questions]

        # 2. Extract specific technical identifiers (e.g. JWT_SECRET_KEY, BM25, ChromaDB)
        tokens = re.findall(r"\b[A-Za-z0-9_]{3,30}\b", text)
        technical_ids = []
        for tok in tokens:
            if ("_" in tok or (tok.isupper() and len(tok) >= 3)) and tok not in technical_ids:
                if tok not in ("THE", "AND", "FOR", "NOT", "PAGE", "DOCX", "PDF", "TXT", "CSV"):
                    technical_ids.append(tok)

        for tid in technical_ids:
            q = f"What is {tid} used for in {source_name}?"
            if q not in questions:
                questions.append(q)
            if len(questions) >= max_questions:
                return questions[:max_questions]

        # 3. Heading / Definition patterns (e.g. 'What is X', 'X is...', 'X combines...')
        sentences = re.split(r"[.\n]+", text)
        for s in sentences:
            s = s.strip()
            m = re.match(r"^([A-Z][A-Za-z0-9\s]{2,30})\s+(is|combines|stores|defines|uses|ranks)\b", s)
            if m:
                subject = m.group(1).strip()
                verb = m.group(2).strip()
                if verb == "is":
                    q = f"What is {subject} and how does it work?"
                elif verb == "combines":
                    q = f"How does {subject} combine search methods?"
                else:
                    q = f"How does {subject} operate according to the document?"
                if q not in questions and len(subject.split()) <= 4:
                    questions.append(q)
            if len(questions) >= max_questions:
                return questions[:max_questions]

        # 4. Tabular / CSV cues
        if "course" in text.lower() or "student" in text.lower() or "price" in text.lower():
            csv_candidates = [
                "Which course has the highest number of enrolled students?",
                "What is the price of the Hybrid RAG Workshop?",
                "What courses are available in the catalog?",
            ]
            for cq in csv_candidates:
                if cq not in questions:
                    questions.append(cq)
                if len(questions) >= max_questions:
                    return questions[:max_questions]

        # 5. Default fallback to document topic question
        clean_name = re.sub(r"\.[a-zA-Z0-9]+$", "", source_name).replace("_", " ")
        if f"What key concepts are covered in {clean_name}?" not in questions:
            questions.append(f"What key concepts are covered in {clean_name}?")

        return questions[:max_questions]

    @classmethod
    def generate_questions_for_text(
        cls, text: str, source_name: str, max_questions: int = 5
    ) -> List[str]:
        """
        Generate up to 5 clear, factual questions strictly based on the text.
        1. Tries Groq (Primary LLM)
        2. Tries OpenAI (Fallback LLM)
        3. Deterministic NLP extraction (Heuristic Fallback) if LLMs are unavailable
        """
        sample_text = text[:3500].strip()
        if not sample_text:
            return []

        prompt = (
            f"You are an expert documentation analyst. Analyze this text excerpt from '{source_name}' "
            f"and generate exactly {max_questions} concise, specific questions that can be directly answered by this text.\n\n"
            f"Requirements:\n"
            f"- Generate at most {max_questions} questions (each 8-15 words).\n"
            f"- Each question must be factual and directly answerable using the text.\n"
            f"- Focus on key concepts, technical identifiers, definitions, or specific facts.\n"
            f"- Output ONLY the questions, one per line, with no numbering, bullets, or commentary.\n\n"
            f"Text excerpt:\n{sample_text}"
        )

        # 1. Try Groq (Primary)
        groq_key = settings.GROQ_API_KEY
        if Groq and groq_key and groq_key != "your_groq_api_key_here":
            try:
                client = Groq(api_key=groq_key)
                resp = client.chat.completions.create(
                    model=settings.GROQ_MODEL,
                    temperature=0.3,
                    max_tokens=300,
                    messages=[
                        {
                            "role": "system",
                            "content": "You generate high-quality user questions based strictly on provided documentation.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                )
                raw_out = resp.choices[0].message.content or ""
                questions = cls._clean_and_parse_questions(raw_out, max_questions)
                if questions:
                    logger.info("Generated %d suggested questions via Groq for '%s'", len(questions), source_name)
                    return questions
            except Exception as e:
                logger.warning("Groq question generation failed for '%s': %s", source_name, e)

        # 2. Try OpenAI (Fallback)
        openai_key = settings.OPENAI_API_KEY
        if OpenAI and openai_key and openai_key != "your_openai_api_key_here":
            try:
                client = OpenAI(api_key=openai_key)
                resp = client.chat.completions.create(
                    model=settings.OPENAI_MODEL,
                    temperature=0.3,
                    max_tokens=300,
                    messages=[
                        {
                            "role": "system",
                            "content": "You generate high-quality user questions based strictly on provided documentation.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                )
                raw_out = resp.choices[0].message.content or ""
                questions = cls._clean_and_parse_questions(raw_out, max_questions)
                if questions:
                    logger.info("Generated %d suggested questions via OpenAI for '%s'", len(questions), source_name)
                    return questions
            except Exception as e:
                logger.warning("OpenAI question generation failed for '%s': %s", source_name, e)

        # 3. Deterministic Heuristic Extraction (Zero API Key Dependency)
        questions = cls._extract_heuristic_questions(sample_text, source_name, max_questions)
        logger.info(
            "Generated %d suggested questions via heuristic extraction for '%s'",
            len(questions),
            source_name,
        )
        return questions

    @classmethod
    def save_questions(cls, source_name: str, questions: List[str]) -> None:
        if not questions:
            return
        store = cls._load_store()
        store[source_name] = questions[:5]
        cls._save_store(store)

    @classmethod
    def get_questions(
        cls,
        source_name: Optional[str] = None,
        limit: int = 5,
        collection: Optional[Any] = None,
    ) -> List[str]:
        """
        Retrieve up to 5 suggested questions. If the store is empty and a collection is provided,
        it automatically indexes existing collection chunks to bootstrap dynamic questions.
        """
        store = cls._load_store()

        if source_name and source_name in store:
            return store[source_name][:limit]

        # If store is empty but collection is provided, sync questions from existing documents
        if not store and collection is not None:
            cls.sync_from_collection(collection)
            store = cls._load_store()

        if source_name and source_name in store:
            return store[source_name][:limit]

        # Aggregate up to limit questions across active documents
        aggregated: List[str] = []
        for src, q_list in store.items():
            for q in q_list:
                if q not in aggregated:
                    aggregated.append(q)
                if len(aggregated) >= limit:
                    break
            if len(aggregated) >= limit:
                break

        if aggregated:
            return aggregated[:limit]

        # If no documents are indexed, return default fallback presets
        return DEFAULT_FALLBACK_PRESETS[:limit]

    @classmethod
    def remove_source(cls, source_name: str) -> None:
        store = cls._load_store()
        if source_name in store:
            del store[source_name]
            cls._save_store(store)

    @classmethod
    def clear_all(cls) -> None:
        cls._save_store({})

    @classmethod
    def sync_from_collection(cls, collection) -> None:
        """
        Populate suggested questions for existing documents currently in ChromaDB.
        """
        try:
            store = cls._load_store()
            data = collection.get(include=["documents", "metadatas"])
            docs = data.get("documents", []) or []
            metas = data.get("metadatas", []) or []

            sources_map: Dict[str, List[str]] = {}
            for doc, meta in zip(docs, metas):
                src = meta.get("source", "default") if isinstance(meta, dict) else "default"
                sources_map.setdefault(src, []).append(doc)

            updated = False
            for src, doc_list in sources_map.items():
                if src not in store or not store[src]:
                    combined = "\n\n".join(doc_list[:3])
                    qs = cls.generate_questions_for_text(combined, src, max_questions=5)
                    if qs:
                        store[src] = qs
                        updated = True

            if updated:
                cls._save_store(store)
                logger.info("Successfully synced suggested questions for %d documents", len(store))
        except Exception as exc:
            logger.warning("Could not sync questions from collection: %s", exc)
