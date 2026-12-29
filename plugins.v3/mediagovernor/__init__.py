"""MediaGovernor V3：逐作品保存、可恢复的媒体对账与官方重建。"""
from __future__ import annotations

import asyncio
import json
from typing import Any

from app.plugins import _PluginBase
from fastapi import Request
from pydantic import BaseModel, Field

from .governor import GovernorService, identity_key

try:
    from app.schemas.types import EventType
    from app.sdk.events import eventmanager, snapshot_event_data
except ImportError:  # pragma: no cover - 仅本地轻量测试没有宿主事件总线
    eventmanager = EventType = snapshot_event_data = None


class GovernorResponse(BaseModel):
    success: bool
    message: str = ""
    data: dict[str, Any] = Field(default_factory=dict)


class MediaGovernor(_PluginBase):
    plugin_name = "媒体治理"
    plugin_desc = "逐作品核对当前文件与 MoviePilot 应有结果，找出整理失败和假成功。"
    plugin_icon = "Moviepilot_A.png"
    plugin_version = "5.1.22"
    plugin_author = "MoviePilotMediaGovernor contributors"
    author_url = ""
    plugin_config_prefix = "mediagovernor_"
    plugin_order = 99
    auth_level = 1

    def init_plugin(self, config: dict[str, Any] | None = None) -> None:
        self._enabled = bool((config or {}).get("enabled"))
        self._unregister_transfer_events()
        old_service = getattr(self, "_service", None)
        if old_service and not old_service.stop():
            # MoviePilot 的同步存储/识别调用无法强杀。旧 worker 未退出时复用同一服务，
            # 避免热重载后两个 worker 同时读写媒体状态。
            self._service = old_service
            self._service.ai_enabled = bool((config or {}).get("ai_enabled", False))
            self._service.translate_enabled = (config or {}).get("translate_enabled") is True
            self._service.read_only = (config or {}).get("read_only") is not False
            self._service.task_evidence_enabled = (config or {}).get("task_evidence_enabled") is True
            if self._enabled:
                self._register_transfer_events()
            return
        self._service = GovernorService(self.get_data_path(), ai_enabled=bool((config or {}).get("ai_enabled", False)),
                                        translate_enabled=(config or {}).get("translate_enabled") is True,
                                        read_only=(config or {}).get("read_only") is not False,
                                        task_evidence_enabled=(config or {}).get("task_evidence_enabled") is True)
        if old_service:
            # 同一插件实例重新保存设置，不重置已用预算和正在执行的翻译互斥。
            self._service._translator = old_service._translator
        if self._enabled:
            self._register_transfer_events()

    def get_state(self) -> bool:
        return self._enabled

    @staticmethod
    def get_command() -> list[dict[str, Any]]:
        return []

    @staticmethod
    def get_render_mode() -> tuple[str, str]:
        return "vue", "dist/v5.1.22/assets"

    def get_sidebar_nav(self) -> list[dict[str, Any]]:
        return []

    def get_form(self) -> tuple[list[dict[str, Any]], dict[str, Any]]:
        return [], {"enabled": False, "ai_enabled": False, "translate_enabled": False, "read_only": True, "task_evidence_enabled": False}

    def get_page(self) -> list[dict[str, Any]]:
        return []

    def get_service(self) -> list[dict[str, Any]]:
        return []

    def get_api(self) -> list[dict[str, Any]]:
        return [
            {"path": "/audit/start", "endpoint": self.api_audit_start, "methods": ["POST"], "auth": "bear", "summary": "启动增量检查、完整重建或协作停止", "response_model": GovernorResponse},
            {"path": "/audit/status", "endpoint": self.api_audit_status, "methods": ["GET"], "auth": "bear", "summary": "读取后端检查任务状态", "response_model": GovernorResponse},
            {"path": "/findings", "endpoint": self.api_findings, "methods": ["GET"], "auth": "bear", "summary": "读取问题、待确认项和读取错误", "response_model": GovernorResponse},
            {"path": "/objects/{object_id}", "endpoint": self.api_object, "methods": ["GET"], "auth": "bear", "summary": "读取单项私有证据", "response_model": GovernorResponse},
            {"path": "/objects/{object_id}/disc-probe", "endpoint": self.api_disc_probe, "methods": ["POST"], "auth": "bear", "summary": "只读核对原盘的一个已保存文件对", "response_model": GovernorResponse},
            {"path": "/objects/{object_id}/translate", "endpoint": self.api_source_translation, "methods": ["POST"], "auth": "bear", "summary": "手动翻译本作品原文件标题，保留原名", "response_model": GovernorResponse},
            {"path": "/identity/confirm", "endpoint": self.api_identity_confirm, "methods": ["POST"], "auth": "bear", "summary": "保存一次用户确认的作品身份", "response_model": GovernorResponse},
            {"path": "/identity/search", "endpoint": self.api_identity_search, "methods": ["POST"], "auth": "bear", "summary": "按用户输入回查作品数据库候选，不使用 AI", "response_model": GovernorResponse},
            {"path": "/identity/details", "endpoint": self.api_identity_details, "methods": ["POST"], "auth": "bear", "summary": "查询已登记候选的公开作品资料", "response_model": GovernorResponse},
            {"path": "/identity/preview", "endpoint": self.api_identity_preview, "methods": ["POST"], "auth": "bear", "summary": "只读比较候选作品整理后的文件名，不保存选择", "response_model": GovernorResponse},
            {"path": "/repair/{object_id}", "endpoint": self.api_repair, "methods": ["POST"], "auth": "bear", "summary": "重新预览或执行单项官方重建", "response_model": GovernorResponse},
        ]

    async def api_audit_start(self, request: Request) -> GovernorResponse:
        try:
            body = await request.json()
            mode = str((body or {}).get("mode") or "incremental")
            if mode not in {"incremental", "full", "cancel"}:
                raise ValueError("不支持的检查模式")
            if not self._enabled and mode != "cancel":
                raise ValueError("插件已停用，不能启动检查")
            return GovernorResponse(success=True, data=await asyncio.to_thread(self._service.start, mode))
        except Exception as error:  # noqa: BLE001 - API 边界必须把宿主异常转成可读响应
            return GovernorResponse(success=False, message=str(error))

    async def api_audit_status(self) -> GovernorResponse:
        return GovernorResponse(success=True, data=self._service.status())

    async def api_findings(self) -> GovernorResponse:
        return GovernorResponse(success=True, data=self._service.findings())

    async def api_object(self, object_id: str) -> GovernorResponse:
        detail = self._service.detail(object_id)
        if not detail:
            return GovernorResponse(success=False, message="这部作品已经不存在，请重新检查")
        return GovernorResponse(success=True, data=detail)

    async def api_disc_probe(self, object_id: str) -> GovernorResponse:
        if not self._enabled:
            return GovernorResponse(success=False, message="插件已停用，不能读取文件")
        try:
            result = await asyncio.to_thread(self._service.disc_probe, object_id)
            return GovernorResponse(success=True, data=result)
        except Exception:  # noqa: BLE001 - 不回传存储内部异常和路径
            return GovernorResponse(success=False, message="单项诊断未完成，请核对作品条目和已保存的预览")

    async def api_source_translation(self, object_id: str, request: Request) -> GovernorResponse:
        if not self._enabled:
            return GovernorResponse(success=False, message="媒体治理插件已停用。")
        try:
            body = await request.json()
            if (not isinstance(body, dict) or not {"fingerprint", "file_refs"} <= set(body) <= {"fingerprint", "file_refs", "include_title"}
                    or not isinstance(body.get("include_title", False), bool)):
                return GovernorResponse(success=False, message="只能选择当前作品中已登记的文件。")
            data = await asyncio.to_thread(self._service.translate_source, object_id, body["fingerprint"], body["file_refs"], body.get("include_title", False))
            try:
                from app.sdk.logging import logger
                logger.info("MediaGovernor 中文名查询 " + json.dumps(data["ai_receipt"], ensure_ascii=False))
            except Exception:  # 日志不可用不能丢弃已经取得的查询结果。
                pass
            return GovernorResponse(success=True, data=data)
        except Exception:  # 运行时及宿主错误不得包含私有参数或内部地址
            return GovernorResponse(success=False, message="无法读取中文译注，原文件名不受影响。")

    async def api_identity_confirm(self, request: Request) -> GovernorResponse:
        try:
            if not self._enabled:
                raise ValueError("插件已停用，不能提交身份确认")
            body = await request.json() or {}
            refs = body.get("file_refs")
            if refs is not None and (not isinstance(refs, list) or not all(isinstance(value, str) for value in refs)):
                raise ValueError("文件选择格式错误")
            result = await asyncio.to_thread(self._service.confirm_identity, str(body.get("object_id") or ""), str(body.get("candidate_key") or ""), refs, body.get("mapping"))
            return GovernorResponse(success=True, data=result)
        except Exception as error:  # noqa: BLE001 - API 边界必须把宿主异常转成可读响应
            return GovernorResponse(success=False, message=str(error))

    async def api_identity_search(self, request: Request) -> GovernorResponse:
        try:
            if not self._enabled:
                raise ValueError("插件已停用，不能发起数据库搜索")
            body = await request.json() or {}
            data = await asyncio.to_thread(self._service.search_candidates, str(body.get("object_id") or ""), str(body.get("query") or ""))
            return GovernorResponse(success=True, data=data)
        except Exception as error:  # noqa: BLE001 - 用户搜索错误不改变已确认身份
            return GovernorResponse(success=False, message=str(error))

    async def api_identity_details(self, request: Request) -> GovernorResponse:
        if not self._enabled:
            return GovernorResponse(success=False, message="媒体治理插件已停用。")
        try:
            body = await request.json()
            if not isinstance(body, dict) or set(body) != {"object_id", "fingerprint", "candidate_key"} or not all(
                    isinstance(value, str) and value.strip() for value in body.values()):
                return GovernorResponse(success=False, message="请从当前作品的候选中选择。")
            result = await asyncio.to_thread(self._service.candidate_details, **body)
            return GovernorResponse(success=True, data=result)
        except Exception:
            return GovernorResponse(success=False, message="暂时查不到这条候选的详情，可以重新搜索或稍后重试。")

    async def api_identity_preview(self, request: Request) -> GovernorResponse:
        if not self._enabled:
            return GovernorResponse(success=False, message="插件已停用，不能读取预览")
        try:
            body = await request.json()
            if not isinstance(body, dict) or set(body) - {"object_id", "fingerprint", "candidate_key", "file_refs", "mapping"}:
                raise ValueError("预览选项格式不正确")
            data = await asyncio.to_thread(self._service.candidate_preview, str(body.get("object_id") or ""), str(body.get("fingerprint") or ""), str(body.get("candidate_key") or ""), body.get("file_refs"), body.get("mapping"))
            return GovernorResponse(success=True, data=data)
        except ValueError as error:
            return GovernorResponse(success=False, message=str(error) if type(error) is ValueError else "预览选项格式不正确")
        except Exception:
            return GovernorResponse(success=False, message="暂时无法读取预览，请重新打开作品")

    async def api_repair(self, object_id: str, request: Request) -> GovernorResponse:
        try:
            if not self._enabled:
                raise ValueError("插件已停用，不能预览或执行修复")
            body = await request.json() or {}
            action = str(body.get("action") or "preview")
            if action == "preview":
                data = self._service.request_repair_preview(object_id)
            elif action == "preview_status":
                data = self._service.repair_preview_status(object_id)
            elif action == "execute":
                if self._service.read_only:
                    raise ValueError("当前为只读模式，只能检查和预览，不能执行媒体修复")
                data = await asyncio.to_thread(self._service.repair_execute, object_id, str(body.get("token") or ""), body.get("cleanup_approved") is True)
            else:
                raise ValueError("不支持的修复操作")
            return GovernorResponse(success=True, data=data)
        except Exception as error:  # noqa: BLE001 - API 边界必须把宿主异常转成可读响应
            return GovernorResponse(success=False, message=str(error))

    def _register_transfer_events(self) -> None:
        if self._registered_events or not self._service.task_evidence_enabled or not eventmanager or not EventType or not snapshot_event_data:
            return
        registration = self._registered_events
        kinds = []
        for name, kind in (("DownloadAdded", "download_intent"), ("TransferComplete", "transfer_complete"), ("TransferFailed", "transfer_failed")):
            event_type = getattr(EventType, name, None)
            if event_type is None:
                continue
            def receive(event: Any, event_type=event_type, kind=kind, service=self._service) -> None:
                if registration is not self._registered_events or service is not self._service or not self._enabled or not service.task_evidence_enabled:
                    return
                payload = snapshot_event_data(event_type, event.event_data).payload
                service.record_task_event(kind, payload, event.event_id)

            eventmanager.add_event_listener(event_type, receive)
            registration.append((event_type, receive))
            kinds.append(kind)
        self._service.task_event_kinds = tuple(kinds)

    def _unregister_transfer_events(self) -> None:
        registered, self._registered_events = getattr(self, "_registered_events", []), []
        if eventmanager:
            for event_type, receive in registered:
                eventmanager.remove_event_listener(event_type, receive)
        if service := getattr(self, "_service", None):
            service.task_event_kinds = ()

    def stop_service(self) -> None:
        self._unregister_transfer_events()
        service = getattr(self, "_service", None)
        if service:
            service.stop()


__all__ = ["GovernorResponse", "MediaGovernor", "identity_key"]
