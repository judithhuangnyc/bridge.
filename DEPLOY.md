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

The root build checks that `public/__forms.html` is copied unchanged to `out/__forms.html` so Netlify can detect `story-submissions`. On the Deploy Preview, open `/submit-your-story/`, enter a sample English story, edit it, and submit it for review. In **Netlify → Forms → story-submissions**, verify the title, chosen name, country, optional email if provided, edited story, and both consent responses. If the entry is not in Verified submissions, check Spam. Submissions are for manual review only and do not appear on the public site.

Before approving a new submission, confirm that the story, title, chosen first name or pseudonym, and country of origin are present and that `storage_consent` and `publication_name_consent` both say `yes`. Publish only the approved story, title, and chosen first name or pseudonym. Keep the country of origin and any follow-up email private, and check the story and title for identifying details that were not meant to be shared. For older submissions, verify the author's actual consent before publishing; never assume they agreed to a named credit.

## Add an approved story to the public mosaic

1. Review the submission in **Netlify → Forms → story-submissions**. Confirm permission for the final story and the exact public credit. Copy only the reviewed text, approved title, and approved attribution. Use `Anonymous` only if the contributor explicitly approved anonymous credit. Never copy an email, a whole submission record, or editorial notes into Git. The country collected by the current form is private; only use `authorizedCountry` if the contributor separately and explicitly authorized publishing it.
2. In `content/published-stories.ts`, add an object inside the `publishedStories` array. Use a new stable ID, `YYYY-MM-DD` for `publishedOn`, and one of `navy`, `blue`, `teal`, `terracotta`, `gold`, or `ivory` for `color`. Separate paragraphs with a blank line (`\n\n`). Example structure, with placeholders to replace:

   ```ts
   {
     id: "unique-story-id",
     title: "Approved title",
     text: "First approved paragraph.\n\nSecond approved paragraph.",
     attribution: "Approved first name or pseudonym",
     publishedOn: "2026-12-19",
     color: "teal",
   },
   ```

3. Review `/stories/` on the Deploy Preview before merging. Check the tile, full text, date, attribution, and any expressly authorized country. Merge and publish the normal site deploy only when the story is ready to be public. The page reads this file only; it does not fetch Netlify Forms submissions.

When the approved file is empty, development and Deploy Previews show a clearly labeled fictional demo. A production build shows an empty state instead. Keep samples in `content/fictional-stories.ts`, not in the published file.
