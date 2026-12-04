"""发布合同：已上传候选不重建，公开资产与标签不原地替换。"""

import os
import shutil
import subprocess
import textwrap
from pathlib import Path

import pytest


WORKFLOW = Path(__file__).resolve().parents[2] / ".github/workflows/release.yml"


@pytest.mark.parametrize("remote_status", ["missing", "draft", "query_error"])
def test_mediagovernor_always_requires_explicit_release(tmp_path: Path, remote_status: str) -> None:
    """执行真实工作流脚本，用离线桩验证制造、公开和编辑均不会发生。"""
    workflow = WORKFLOW.read_text(encoding="utf-8")
    script = textwrap.dedent(workflow.split('      - name: Build and release changed plugins', 1)[1]
                             .split('        run: |\n', 1)[1])
    (tmp_path / "package.v3.json").touch()
    stubs = r"""
jq() {
  if [[ "$*" == *"to_entries"* ]]; then
    printf '%s\n' 'MediaGovernor|5.1.7' 'OtherPlugin|2.0.0'
  fi
}
bash() { printf '%s\n' "plugins.v3/$3"; }
git() { return 1; }
python() { printf 'BUILD %s\n' "$*"; }
gh() {
  printf 'GITHUB %s\n' "$*" >&2
  if [[ "$2" != "view" ]]; then return 0; fi
  if [[ "$3" == MediaGovernor_* ]]; then
    case "$REMOTE_STATUS" in
      draft) echo true; return 0 ;;
      query_error) return 2 ;;
    esac
  fi
  return 1
}
"""
    # Windows 使用 Git Bash，不误启动 System32 的 WSL bash。
    git_path = shutil.which("git")
    if os.name == "nt" and git_path is not None:
        bash_exe = str(Path(git_path).parent.parent / "bin/bash.exe")
    else:
        bash_exe = "bash"
    result = subprocess.run(
        [bash_exe, "--noprofile", "--norc"], input=stubs + script, cwd=tmp_path,
        env={**os.environ, "REMOTE_STATUS": remote_status, "GITHUB_SHA": "fixture"},
        text=True, encoding="utf-8", capture_output=True, check=False,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert "GITHUB release create OtherPlugin_v2.0.0" in result.stderr
    assert "GITHUB release" in result.stderr and "MediaGovernor" not in result.stderr
    assert "BUILD .github/scripts/build_plugin_release_zip.py plugins.v3/mediagovernor" not in result.stdout


def test_draft_candidate_is_preserved_before_packaging() -> None:
    workflow = WORKFLOW.read_text(encoding="utf-8")
    guard = workflow.index('if [ "$release_is_draft" = true ]; then')
    end = workflow.index('changed=1', guard)
    assert 'continue' in workflow[guard:end]
    assert guard < workflow.index('python .github/scripts/build_plugin_release_zip.py')
    assert 'gh release edit "$tag" --draft=false' not in workflow


def test_published_release_and_tag_cannot_be_replaced() -> None:
    workflow = WORKFLOW.read_text(encoding="utf-8")
    assert 'Refusing to replace existing release' in workflow
    assert 'Refusing to move existing tag' in workflow
    assert workflow.index('Refusing to replace existing release') < workflow.index('echo "Packing')
    assert 'gh release delete' not in workflow
    assert 'git tag -d' not in workflow
    assert 'git push origin :refs/tags/' not in workflow
