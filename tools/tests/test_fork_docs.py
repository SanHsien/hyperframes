from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import check_links
import check_upstream_updates as checker

ROOT = Path(__file__).resolve().parents[2]


def test_maintainer_markdown_links_resolve() -> None:
    failures = 0
    for path in check_links.iter_documents():
        problems = check_links.check_document(path)
        failures += len(problems)
        for problem in problems:
            print(f"{path}: {problem}")
    assert failures == 0


def test_required_overlay_files_exist() -> None:
    required = (
        "README.md",
        "README.en.md",
        "FORK.md",
        "NOTICE.md",
        "AGENTS.md",
        "CONTRIBUTING.md",
        "SECURITY.md",
        "REVIEW.md",
        "docs/DEVELOPMENT.md",
        "docs/DECISIONS.md",
        "docs/UPSTREAM.md",
        "tools/dev_check.ps1",
        "tools/bootstrap_dev.ps1",
        "tools/test_product.ps1",
        "requirements-dev.txt",
        "LICENSE",
    )
    missing = [name for name in required if not (ROOT / name).is_file()]
    assert missing == []


def test_readme_pair_cross_links_and_names_the_fork() -> None:
    zh = (ROOT / "README.md").read_text(encoding="utf-8")
    en = (ROOT / "README.en.md").read_text(encoding="utf-8")
    assert "README.en.md" in zh
    assert "README.md" in en
    assert "heygen-com/hyperframes" in zh
    assert "heygen-com/hyperframes" in en
    assert "FORK.md" in zh
    assert "Apache" in zh
    assert "tools\\bootstrap_dev.ps1" in zh or "tools/bootstrap_dev.ps1" in zh


def test_gitignore_covers_user_data_and_reports() -> None:
    text = (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert ".env" in text
    assert ".venv" in text
    assert "upstream-review-report.md" in text
    assert "dependency-freshness-report.md" in text


def test_review_snapshot_has_required_sections() -> None:
    text = (ROOT / "REVIEW.md").read_text(encoding="utf-8")
    assert "## 結論" in text
    assert "## 已修 findings" in text
    assert "## 接受、不改契約" in text
    assert "## 尚未宣稱範圍" in text


def test_ci_covers_python_314() -> None:
    workflow = (ROOT / ".github" / "workflows" / "ci.yml").read_text(encoding="utf-8")
    assert '"3.14"' in workflow
    assert "windows / py" in workflow
    assert "tools/dev_check.ps1" in workflow or "tools\\dev_check.ps1" in workflow
    assert "ubuntu" not in workflow


def test_ci_typechecks_every_workspace_and_hook_covers_cli() -> None:
    """`bun run --filter '*' typecheck` skips a package that has no `typecheck` script, and
    the lefthook hook only lists some projects. cli was once in neither, so type errors in its
    test files reached main with nothing red."""
    manifests = sorted((ROOT / "packages").glob("*/package.json"))
    assert manifests
    missing = [
        manifest.parent.name
        for manifest in manifests
        if "typecheck" not in json.loads(manifest.read_text(encoding="utf-8")).get("scripts", {})
    ]
    assert missing == [], f"packages without a typecheck script are skipped by CI: {missing}"
    workflow = (ROOT / ".github" / "workflows" / "typecheck.yml").read_text(
        encoding="utf-8"
    )
    assert "push:" in workflow
    assert "pull_request:" in workflow
    assert "bun run --filter '*' typecheck" in workflow
    assert "bun run typecheck:scripts" in workflow
    hook = (ROOT / "lefthook.yml").read_text(encoding="utf-8")
    assert "-p packages/cli/tsconfig.json" in hook


def test_baseline_file_is_valid_and_complete() -> None:
    baseline = checker.load_baseline()
    assert baseline["repo"] == "https://github.com/heygen-com/hyperframes.git"
    assert baseline["branch"] == "main"
    assert len(baseline["reviewed_through"]) == 40
    assert re.fullmatch(r"[0-9a-f]{40}", baseline["reviewed_through"])
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", baseline["reviewed_date"])
    assert isinstance(baseline["reviewed_pr_through"], int)
    assert isinstance(baseline["reviewed_issue_through"], int)


def test_workflow_is_scheduled_and_fails_on_unreviewed_commits() -> None:
    workflow = (ROOT / ".github" / "workflows" / "upstream-check.yml").read_text(
        encoding="utf-8"
    )
    assert "schedule:" in workflow
    assert "cron:" in workflow
    assert "workflow_dispatch:" in workflow
    assert "tools/check_upstream_updates.py" in workflow
    assert "fetch-depth: 0" in workflow
    assert "exit 1" in workflow


def test_render_markdown_reports_no_new_commits() -> None:
    baseline = {
        "repo": "https://example.invalid/upstream.git",
        "branch": "main",
        "reviewed_through": "a" * 40,
        "reviewed_date": "2026-09-12",
    }
    report = checker.render_markdown(baseline, [])
    assert "No new upstream commits" in report


def test_load_baseline_rejects_missing_file(tmp_path: Path) -> None:
    try:
        checker.load_baseline(tmp_path / "nope.json")
    except checker.UpstreamCheckError:
        return
    raise AssertionError("expected UpstreamCheckError")


def test_baseline_matches_decisions_record() -> None:
    decisions = (ROOT / "docs" / "DECISIONS.md").read_text(encoding="utf-8")
    upstream = (ROOT / "docs" / "UPSTREAM.md").read_text(encoding="utf-8")
    baseline = json.loads((ROOT / "tools" / "upstream_baseline.json").read_text(encoding="utf-8"))
    assert baseline["reviewed_date"] in decisions
    assert "51a88b9" in upstream
    assert "heygen-com/hyperframes" in decisions


UPSTREAM_ONLY_WORKFLOWS = (
    "canary-sunset.yml",
    "catalog-publish.yml",
    "pr-captures.yml",
    "publish.yml",
    "sync-skills-to-clawhub.yml",
)


def test_upstream_only_workflows_stay_gated_and_documented() -> None:
    fork = (ROOT / "FORK.md").read_text(encoding="utf-8")
    for name in UPSTREAM_ONLY_WORKFLOWS:
        workflow = (ROOT / ".github" / "workflows" / name).read_text(encoding="utf-8")
        assert "github.repository == 'heygen-com/hyperframes'" in workflow, name
        assert f"`.github/workflows/{name}`" in fork, name


MANUAL_ONLY_WORKFLOWS = (
    "catalog-previews.yml",
    "lambda-arm64-image.yml",
    "lambda-sam-template.yml",
    "player-perf.yml",
    "player-safari.yml",
    "posix-security-tests.yml",
    "preview-regression.yml",
    "regression.yml",
)


def test_linux_and_macos_suites_do_not_run_automatically() -> None:
    """An upstream sync must not bring back automatic non-Windows suites."""
    fork = (ROOT / "FORK.md").read_text(encoding="utf-8")
    folder = ROOT / ".github" / "workflows"
    automatic = re.compile(
        r"^  (push|pull_request|pull_request_target|schedule|merge_group):", re.MULTILINE
    )
    for name in MANUAL_ONLY_WORKFLOWS:
        workflow = (folder / name).read_text(encoding="utf-8")
        assert not automatic.search(workflow), name
        assert "\n  workflow_dispatch:" in workflow, name
        assert f"`.github/workflows/{name}`" in fork, name
    for path in folder.glob("*.yml"):
        workflow = path.read_text(encoding="utf-8")
        assert "macos-" not in workflow or not automatic.search(workflow), path.name


def test_codeowners_naming_upstream_maintainers_is_absent() -> None:
    assert not (ROOT / ".github" / "CODEOWNERS").exists()


TEST_CORPUS_GLOB = "/skills/remotion-to-hyperframes/assets/test-corpus/**"


def test_dependabot_skips_remotion_test_corpus() -> None:
    config = (ROOT / ".github" / "dependabot.yml").read_text(encoding="utf-8")
    fork = (ROOT / "FORK.md").read_text(encoding="utf-8")
    assert f'- "{TEST_CORPUS_GLOB}"' in config
    assert 'dependency-name: "*"' in config
    assert "open-pull-requests-limit: 0" in config
    assert '- "skills/remotion-to-hyperframes/assets/test-corpus/**"' in config
    assert "`.github/dependabot.yml`" in fork
