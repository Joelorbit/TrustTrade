#!/usr/bin/env bash
# Copy each docs/tasks/TT-0N.md file into its GitHub issue and assign its owner.
#
# Owner-only helper. Needs the GitHub CLI, signed in as the repository owner:
#   sudo dnf install gh && gh auth login
# Usage, from the repository root:
#   TT07_OWNER=github-user TT08_OWNER=github-user ./scripts/sync-issues.sh
# TT07_OWNER and TT08_OWNER are optional. Safe to run again after someone
# accepts their invitation: an issue that was synced before keeps its body, so
# ticked checkboxes stay ticked. After editing a task file, run with
# RESYNC_BODY=1 to overwrite the issue bodies (this unticks every box).
set -euo pipefail

repo="${REPO:-Joelorbit/TrustTrade}"
milestone="TrustTrade MVP"
tasks_dir="docs/tasks"
tmp_body="$(mktemp)"
trap 'rm -f "$tmp_body"' EXIT

if ! command -v gh >/dev/null 2>&1; then
	echo "Install the GitHub CLI first: sudo dnf install gh" >&2
	exit 1
fi
if ! gh auth status >/dev/null 2>&1; then
	echo "Sign in first: gh auth login" >&2
	exit 1
fi
if [[ ! -d "$tasks_dir" ]]; then
	echo "Run this from the repository root (cannot find $tasks_dir)." >&2
	exit 1
fi

# Task, existing issue number (empty = find or create), owner.
tasks=(
	"TT-01|1|Joelorbit"
	"TT-02|2|BeteLhem401"
	"TT-03|3|ermi-mu"
	"TT-04|4|FrehiwetZ"
	"TT-05|5|lA12-coder"
	"TT-06|6|Surafel13"
	"TT-07|10|${TT07_OWNER:-robarikita}"
	"TT-08|11|${TT08_OWNER:-Itspomy}"
)

for entry in "${tasks[@]}"; do
	IFS="|" read -r task number owner <<<"$entry"
	file="$tasks_dir/$task.md"
	# "# TT-04 · Deal timeline, ..." becomes "[TT-04] Deal timeline, ..."
	title="[$task] $(head -n 1 "$file" | sed -E 's/^# TT-[0-9]+ · //')"
	{
		echo "> 👋 **This is your task.** New to Git or GitHub? Read the [team guide](https://github.com/$repo/blob/main/docs/TEAM_TASKS.md) first. Stuck? Comment on this issue."
		echo
		# Relative links only work inside the repository; point them at main.
		tail -n +2 "$file" | sed -E "s#\]\(\.\./#](https://github.com/$repo/blob/main/docs/#g"
	} >"$tmp_body"

	if [[ -z "$number" ]]; then
		number="$(gh issue list -R "$repo" --state all --search "$task in:title" \
			--json number,title --jq "map(select(.title | startswith(\"[$task]\"))) | .[0].number // empty")"
	fi
	if [[ -z "$number" ]]; then
		url="$(gh issue create -R "$repo" --title "$title" --body-file "$tmp_body" \
			--label "status: ready" --milestone "$milestone")"
		number="${url##*/}"
		echo "Created #$number $title"
	elif [[ "${RESYNC_BODY:-0}" != "1" ]] &&
		[[ "$(gh issue view "$number" -R "$repo" --json body --jq .body)" == "> 👋"* ]]; then
		gh issue edit "$number" -R "$repo" --title "$title" >/dev/null
		echo "Kept #$number body (already synced; RESYNC_BODY=1 overwrites it)"
	else
		gh issue edit "$number" -R "$repo" --title "$title" --body-file "$tmp_body" >/dev/null
		echo "Updated #$number $title"
	fi

	if [[ -z "$owner" ]]; then
		echo "  No owner yet. Set ${task/-/}_OWNER=github-user and run again."
	elif gh issue edit "$number" -R "$repo" --add-assignee "$owner" >/dev/null 2>&1 &&
		[[ $'\n'"$(gh issue view "$number" -R "$repo" --json assignees --jq '.assignees[].login')"$'\n' == *$'\n'"$owner"$'\n'* ]]; then
		echo "  Assigned @$owner"
	else
		echo "  Could not assign @$owner yet: they must accept the repository invitation first."
	fi
done
