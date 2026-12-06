#!/usr/bin/env bash
# Publishes the current main to npm. Refuses to run from any other state.
set -euo pipefail

branch=$(git rev-parse --abbrev-ref HEAD)
if [[ "$branch" != "main" ]]; then
  echo "publish: run from main (current: $branch)" >&2
  exit 1
fi
if [[ -n "$(git status --porcelain)" ]]; then
  echo "publish: working tree is not clean" >&2
  exit 1
fi
git fetch -q origin main
if [[ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]]; then
  echo "publish: local main differs from origin/main" >&2
  exit 1
fi

version=$(node -p 'require("./package.json").version')
if npm view "van-ui-extended@$version" version >/dev/null 2>&1; then
  echo "publish: $version is already on npm; bump the version first" >&2
  exit 1
fi

yarn install --immutable
yarn test
yarn build
npm publish --access public
echo "publish: van-ui-extended@$version published. Tag it: git tag -a v$version -m v$version && git push origin v$version"
