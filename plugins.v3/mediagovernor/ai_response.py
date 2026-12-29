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


def token_usage(response):
    """仅转交宿主实际返回的计数；缺失不等于零，输出预算不是用量。"""
    usage = getattr(response, "usage_metadata", None)
    if not isinstance(usage, dict):
        return None
    return {key: usage[key] for key in ("input_tokens", "output_tokens", "total_tokens")
            if type(usage.get(key)) is int and usage[key] >= 0} or None
