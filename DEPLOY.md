# Deploy Bridge with Gemini

Bridge is a static Next.js export with one secure Netlify Function for Gemini. The public site remains lightweight; only the server function can access the Gemini key.

## One-time Netlify setup

Netlify Drop cannot deploy serverless functions, so use a Git-connected Netlify project instead:

1. Push this project to a GitHub, GitLab, or Bitbucket repository.
2. In Netlify, select **Add new project** → **Import an existing project**, then select that repository.
3. Netlify reads `netlify.toml` automatically. Confirm the build command is `pnpm run build` and the publish directory is `out`.
4. In Netlify, go to **Project configuration** → **Environment variables** → **Add a variable**.
5. Enter `GEMINI_API_KEY` as the key and paste your Gemini API key as the value. Set its scope to **Functions** (or **All scopes**). Do not add a `NEXT_PUBLIC_` prefix.
6. Save, then choose **Deploys** → **Trigger deploy** → **Deploy site**.

The key is used only by `netlify/functions/generate-story.mjs`; it is never included in browser code or the static `out/` files.

## Rebuild only when the design changes

```bash
PATH=/Users/judithhuang/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH node_modules/.bin/next build
```

Netlify will rebuild and deploy both the website and function automatically whenever you push a change.

## Review story submissions

The root build checks that `public/__forms.html` is copied unchanged to `out/__forms.html` so Netlify can detect `story-submissions`. On the Deploy Preview, open `/submit-your-story/`, enter a sample English story, edit it, and submit it for review. In **Netlify → Forms → story-submissions**, check that the `story` field contains the edited text. If the entry is not in Verified submissions, check Spam. Submissions are for manual review only and do not appear on the public site.

Before approving a story for publication under the current policy, confirm that `storage_consent` and `publication_details_consent` both say `yes` and that the author provided a title, chosen first name or pseudonym, and country of origin. Include all three details alongside the approved story, and never publish the follow-up email address. If details or permission are missing, leave the story unpublished. Older submissions did not give this broader permission; obtain fresh consent before publishing them under the current policy.
