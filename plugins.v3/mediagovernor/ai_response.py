"""接受模型的纯 JSON 回复或单个 JSON 代码框，不解析夹杂叙述的文本。"""
import json
import re


def read_json_object(text, *, max_chars: int) -> dict:
    if not isinstance(text, str) or len(text) > max_chars:
        raise ValueError("invalid_model_response")
    value = text.strip()
    if value.startswith("```"):
        match = re.fullmatch(r"```(?:json)?[ \t]*\r?\n(.*?)\r?\n```", value, flags=re.I | re.S)
        if not match:
            raise ValueError("invalid_model_response")
        value = match[1]
    result = json.loads(value)
    if not isinstance(result, dict):
        raise ValueError("invalid_model_response")
    return result
