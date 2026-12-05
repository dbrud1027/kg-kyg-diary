#!/usr/bin/env bash
# Claude 가 한 턴을 끝낼 때마다(Stop 훅) 바뀐 파일이 있으면
# 시각이 적힌 커밋을 남기고 GitHub(origin main)에 올린다.
set -u
cd "$(dirname "$0")/../.." || exit 0

# 바뀐 게 없으면: 지난번에 못 올린 커밋만 다시 올려 본다
if [ -z "$(git status --porcelain)" ]; then
  ahead=$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
  [ "$ahead" -gt 0 ] && git push -q origin main 2>/dev/null && echo '{"systemMessage":"밀려 있던 커밋을 GitHub 에 올렸어요."}'
  exit 0
fi

git add -A

# 혹시라도 비밀 파일이 올라가려 하면 중단 (.gitignore 가 1차로 막고, 여기서 한 번 더 확인)
if git diff --cached --name-only | grep -Eq '(^|/)\.env($|\.)|^references/|^functions/refs/'; then
  git reset -q
  echo '{"systemMessage":"자동 저장 중단: 비밀/원본 파일이 포함돼 있어요. .gitignore 를 확인해 주세요."}'
  exit 0
fi

stamp=$(date '+%Y-%m-%d %H:%M')
files=$(git diff --cached --name-status | sed 's/^/  /')
count=$(git diff --cached --name-only | wc -l | tr -d ' ')

git commit -q -F - <<EOF
자동 저장: $stamp (파일 ${count}개)

바뀐 파일:
$files

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF

if git push -q origin main 2>/dev/null; then
  echo "{\"systemMessage\":\"GitHub 자동 저장 완료: $stamp (파일 ${count}개)\"}"
else
  echo "{\"systemMessage\":\"커밋은 남겼지만 GitHub 업로드에 실패했어요 ($stamp). 다음 턴에 다시 올립니다.\"}"
fi
exit 0
