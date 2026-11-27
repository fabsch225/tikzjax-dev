#!/usr/bin/env bash
# Release @fabsch225/tikzjax and/or @fabsch225/tikzjax-react to npm.
#
# Usage: ./publish.sh [patch|minor|major|<x.y.z>|current] [all|core|react] [--no-push] [--dry-run] [--otp <code>]
#
#   bump      version bump applied to each published package (default: patch);
#             current = publish the versions already in package.json (first release)
#   target    all   = core, then react (react's dependency range is updated to the new core version)
#             core  = only @fabsch225/tikzjax
#             react = only @fabsch225/tikzjax-react
#   --no-push   commit and tag locally, but don't push
#   --dry-run   build and run `npm publish --dry-run`; no version bumps, commits or pushes
#   --otp CODE  npm two-factor code (only for accounts that still have authenticator-app 2FA)
#
# Authentication: with passkey/security-key 2FA, npm prints an "Authenticate your account at: <url>" link at each
# publish; open it and confirm in the browser (run this in a real terminal). Alternatively set a granular access
# token with "bypass 2FA": npm config set //registry.npmjs.org/:_authToken=<token>
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CORE="$ROOT/tikzjax"
REACT="$ROOT/tikzjax-react"

BUMP=patch
TARGET=all
PUSH=1
DRY=0
OTP=()

usage() { sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'; }

while [[ $# -gt 0 ]]; do
	case "$1" in
		current|patch|minor|major|[0-9]*.[0-9]*.[0-9]*) BUMP="$1" ;;
		all|core|react) TARGET="$1" ;;
		--no-push) PUSH=0 ;;
		--dry-run) DRY=1 ;;
		--otp) OTP=(--otp "$2"); shift ;;
		-h|--help) usage; exit 0 ;;
		*) echo "Unknown argument: $1" >&2; usage; exit 1 ;;
	esac
	shift
done

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------------------------------------------------------------
step "Checking prerequisites"
NPM_USER="$(npm whoami 2>/dev/null)" || die "Not logged in to npm. Run 'npm login' first."
echo "npm user: $NPM_USER"

if [[ $DRY -eq 0 ]]; then
	for repo in "$CORE" "$ROOT"; do
		dirty="$(git -C "$repo" status --porcelain --ignore-submodules=dirty -- . ':!tikzjax' ':!tikzjax-react/package-lock.json')"
		[[ -z "$dirty" ]] || { echo "$dirty" >&2; die "Uncommitted changes in $repo. Commit or stash them first."; }
	done
fi

publish() { # dir
	if [[ $DRY -eq 1 ]]; then
		(cd "$1" && npm publish --dry-run ${OTP[@]+"${OTP[@]}"})
	else
		(cd "$1" && npm publish ${OTP[@]+"${OTP[@]}"})
	fi
}

bump() { # dir -> prints new version
	if [[ $DRY -eq 1 || $BUMP == current ]]; then
		node -p "require('$1/package.json').version"
	else
		(cd "$1" && npm version "$BUMP" --no-git-tag-version >/dev/null && node -p "require('./package.json').version")
	fi
}

CORE_VERSION=""
REACT_VERSION=""

# ---------------------------------------------------------------------------------------------------------------------
if [[ $TARGET == all || $TARGET == core ]]; then
	step "Installing @fabsch225/tikzjax dependencies (npm publish runs the build)"
	(cd "$CORE" && npm install --no-audit --no-fund)

	CORE_VERSION="$(bump "$CORE")"
	step "Publishing @fabsch225/tikzjax@$CORE_VERSION"
	publish "$CORE"

	if [[ $DRY -eq 0 ]]; then
		git -C "$CORE" add package.json package-lock.json
		git -C "$CORE" diff --cached --quiet || git -C "$CORE" commit -q -m "Release v$CORE_VERSION"
		git -C "$CORE" tag "v$CORE_VERSION"
	fi
fi

# ---------------------------------------------------------------------------------------------------------------------
if [[ $TARGET == all || $TARGET == react ]]; then
	if [[ -n $CORE_VERSION && $DRY -eq 0 ]]; then
		step "Pointing @fabsch225/tikzjax-react at @fabsch225/tikzjax@^$CORE_VERSION"
		(cd "$REACT" && npm pkg set "dependencies.@fabsch225/tikzjax=^$CORE_VERSION")
		# The registry can take a moment to serve a version that was just published.
		for i in {1..12}; do
			npm view "@fabsch225/tikzjax@$CORE_VERSION" version >/dev/null 2>&1 && break
			echo "waiting for the registry ($i)..."; sleep 5
		done
	fi

	step "Type-checking @fabsch225/tikzjax-react (npm publish runs the build)"
	(cd "$REACT" && npm install --no-audit --no-fund && npm run typecheck)

	REACT_VERSION="$(bump "$REACT")"
	step "Publishing @fabsch225/tikzjax-react@$REACT_VERSION"
	publish "$REACT"
fi

# ---------------------------------------------------------------------------------------------------------------------
if [[ $DRY -eq 1 ]]; then
	step "Dry run finished (nothing was published, bumped or committed)"
	exit 0
fi

step "Committing the release in tikzjax-dev"
git -C "$ROOT" add tikzjax tikzjax-react/package.json tikzjax-react/package-lock.json
msg="Release"
[[ -n $CORE_VERSION ]] && msg="$msg @fabsch225/tikzjax@$CORE_VERSION"
[[ -n $REACT_VERSION ]] && msg="$msg @fabsch225/tikzjax-react@$REACT_VERSION"
git -C "$ROOT" diff --cached --quiet || git -C "$ROOT" commit -q -m "$msg"
[[ -n $REACT_VERSION ]] && git -C "$ROOT" tag "tikzjax-react-v$REACT_VERSION"

if [[ $PUSH -eq 1 ]]; then
	step "Pushing"
	if [[ -n $CORE_VERSION ]]; then
		git -C "$CORE" push origin HEAD:main
		git -C "$CORE" push origin "v$CORE_VERSION"
	fi
	git -C "$ROOT" push origin HEAD:main
	[[ -n $REACT_VERSION ]] && git -C "$ROOT" push origin "tikzjax-react-v$REACT_VERSION"
fi

step "Done: $msg"
