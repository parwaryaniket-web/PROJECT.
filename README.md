<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/0ce0db57-eacd-4b40-ad51-b392cdf79434

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

echo "# PROJECT." >> README.md
git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/parwaryaniket-web/PROJECT..git
git push -u origin main

## Supabase Keepsake Storage

The app uses Firebase Google sign-in and Supabase for shared keepsake data and private uploaded media.

1. In Supabase, add Firebase as a third-party auth provider using Firebase project ID `mimetic-epoch-d67s8`.
2. Run [`supabase/migrations/20261218_supabase_keepsake.sql`](./supabase/migrations/20261218_supabase_keepsake.sql) in the Supabase SQL Editor.
3. For the end-of-keepsake question replies, also run [`supabase/migrations/20261227_keepsake_question_answers.sql`](./supabase/migrations/20261227_keepsake_question_answers.sql) to add the visitor answer field.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Vercel project's Production and Preview environment variables. Use the Supabase publishable key, never a secret or service-role key.
5. Redeploy the Vercel project after setting the environment variables.

The migration restricts database changes and media uploads to verified creator accounts from this Firebase project. Published keepsake data and media are readable only by signed-in, verified visitors. The app creates seven-day signed media links when loading a keepsake.
