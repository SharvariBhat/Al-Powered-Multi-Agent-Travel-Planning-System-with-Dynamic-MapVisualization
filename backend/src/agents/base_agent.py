from langchain_core.messages import HumanMessage
from langchain_groq import ChatGroq
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_ollama import ChatOllama

from src.config.index import get_settings
from src.config.logger import logger

import json
import re
import time


class BaseAgent:

    def __init__(self, provider="groq", api_key=None, model_name=None):
        settings = get_settings()
        self.provider = provider
        self.model_name = model_name or (
            settings.ollama_model if provider == "ollama"
            else settings.groq_model if provider == "groq"
            else settings.gemini_model if provider == "gemini"
            else None
        )

        if provider == "ollama":
            self.llm = ChatOllama(
                model=self.model_name,
                base_url=settings.ollama_url,
                temperature=settings.model_temperature,
                num_predict=4096,
                reasoning=False,
                format="json",
            )

        elif provider == "groq":
            self.llm = ChatGroq(
                api_key=api_key or settings.groq_api_key,
                model_name=self.model_name,
                temperature=settings.model_temperature,
                max_tokens=4096,
            )

        elif provider == "gemini":
            self.llm = ChatGoogleGenerativeAI(
                google_api_key=api_key or settings.gemini_api_key,
                model=self.model_name,
                temperature=settings.model_temperature,
            )

        else:
            raise ValueError(
                f"Unsupported LLM provider: {provider}"
            )

    @property
    def name(self):
        return "base"

    def build_prompt(self, data):
        raise NotImplementedError

    def parse_response(self, raw_text, data):
        raise NotImplementedError

    async def execute(self, data, max_retries=2):
        start = time.time()
        last_error = None

        for attempt in range(1, max_retries + 2):
            attempt_start = time.time()
            try:
                prompt = self.build_prompt(data)
                messages = [
                    HumanMessage(content=prompt)
                ]

                response = await self.llm.ainvoke(messages)

                # Extract response metadata & diagnostics (no private reasoning logged)
                resp_meta = getattr(response, "response_metadata", {}) or {}
                usage_meta = getattr(response, "usage_metadata", {}) or {}
                done_reason = resp_meta.get("done_reason") or resp_meta.get("finish_reason", "unknown")
                input_tokens = usage_meta.get("input_tokens") or resp_meta.get("prompt_eval_count", "N/A")
                output_tokens = usage_meta.get("output_tokens") or resp_meta.get("eval_count", "N/A")

                raw_text = response.content if isinstance(response.content, str) else str(response.content or "")
                raw_text = raw_text.strip()

                attempt_ms = int((time.time() - attempt_start) * 1000)

                # Diagnostic logging
                logger.info(
                    f"[{self.name}] Model: {self.model_name} | "
                    f"Done: {done_reason} | In Tokens: {input_tokens} | "
                    f"Out Tokens: {output_tokens} | Time: {attempt_ms}ms"
                )

                # Check if truncated by context/length limit
                if done_reason == "length":
                    logger.warning(
                        f"⚠️ [{self.name}] Output hit token length limit (eval_count: {output_tokens}). "
                        f"Attempting to extract available JSON."
                    )

                if not raw_text:
                    raise ValueError(
                        f"LLM returned empty content (done_reason='{done_reason}', tokens={output_tokens})"
                    )

                result = self.parse_response(raw_text, data)

                elapsed = int((time.time() - start) * 1000)
                logger.info(
                    f"✅ {self.name} agent completed in {elapsed}ms (attempt {attempt})"
                )
                return result

            except Exception as e:
                last_error = e
                elapsed = int((time.time() - start) * 1000)

                if attempt <= max_retries:
                    logger.warning(
                        f"⚠️ {self.name} agent attempt {attempt} failed in {elapsed}ms: {e}. Retrying..."
                    )
                else:
                    logger.error(
                        f"❌ {self.name} agent failed after {attempt} attempts in {elapsed}ms: {e}"
                    )

        raise last_error

    @staticmethod
    def extract_json(text):
        if not text or not text.strip():
            raise ValueError("LLM returned empty response")

        text = text.strip()

        # Remove <think>...</think> blocks if present
        text = re.sub(r'<think>[\s\S]*?</think>', '', text).strip()

        # Remove markdown fences
        if text.startswith("```json"):
            text = text[7:]
        elif text.startswith("```"):
            text = text[3:]

        if text.endswith("```"):
            text = text[:-3]

        text = text.strip()

        # 1. Try direct parse
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass

        # 2. Try object match {...}
        obj_match = re.search(r'\{[\s\S]*\}', text)
        if obj_match:
            try:
                return json.loads(obj_match.group())
            except json.JSONDecodeError:
                pass

        # 3. Try array match [...]
        array_match = re.search(r'\[[\s\S]*\]', text)
        if array_match:
            try:
                return json.loads(array_match.group())
            except json.JSONDecodeError:
                pass

        # 4. Handle TRUNCATED JSON objects or arrays (hit token limit)
        arr_start = text.find('[')
        if arr_start != -1:
            partial = text[arr_start:]
            last_brace = partial.rfind('}')
            if last_brace != -1:
                trimmed = partial[:last_brace + 1].rstrip().rstrip(',') + '\n]'
                try:
                    result = json.loads(trimmed)
                    if isinstance(result, list) and len(result) > 0:
                        return result
                except json.JSONDecodeError:
                    pass

        # Truncated object with "stays": [ ...
        if '"stays"' in text and arr_start != -1:
            partial = text[arr_start:]
            last_brace = partial.rfind('}')
            if last_brace != -1:
                trimmed = '{"stays": ' + partial[:last_brace + 1].rstrip().rstrip(',') + '\n]}'
                try:
                    result = json.loads(trimmed)
                    if isinstance(result, dict) and "stays" in result:
                        return result
                except json.JSONDecodeError:
                    pass

        raise ValueError(
            f"Could not extract valid JSON from LLM response. First 200 chars: {text[:200]}"
        )
