# Shared code

Login and feedback code, and the links between the daily games, used by the
jeremyy.dev projects. This repo is public, so never put keys, secrets or editor
lists here.

| Import | What it does |
| --- | --- |
| `@jeremyyap/shared/lambda/auth` | Checks an Auth0 token in a Lambda |
| `@jeremyyap/shared/web/request` | Calls a site's own API with the player's token |
| `@jeremyyap/shared/web/useAccess` | React hook: who is logged in, and are they an editor? |
| `@jeremyyap/shared/lambda/feedback` | Saves players' feedback on a puzzle, and totals it for editors |
| `@jeremyyap/shared/lambda/feedbackStore` | Keeps the feedback in a DynamoDB table |
| `@jeremyyap/shared/web/useFeedback` | React hook for a feedback form: remembers the answer and sends it |
| `@jeremyyap/shared/web/useFeedbackResults` | React hook for editors: what players thought, a month at a time |
| `@jeremyyap/shared/web/solvedToday` | Remembers, across the sites, which daily games the player has solved today |
| `@jeremyyap/shared/web/DailySwitch` | Links between the daily games, with a tick on those solved today. Needs `DailySwitch.css` beside it. Showing it loads the other games ahead |

## Use it in a project

npm installs the top of a GitHub repo, which here is the homepage. So each
release has a tag, `shared-vX.Y.Z`, that holds only this folder:

```bash
echo "allow-git=root" >> .npmrc   # npm 12 blocks GitHub installs without it
npm install github:jeremyyap/jeremyyap.github.io#shared-v2.2.0
```

A project stays on its version until its `package.json` names a newer tag.

## Release a version

1. Change `version` in `package.json` and merge it to `main`.
2. Run the **Release shared code** workflow on `main`. It runs the tests and
   makes the tag. It won't replace a tag that exists.

`npm test` runs the tests, after `npm install` in this folder.
