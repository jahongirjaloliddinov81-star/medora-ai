# medora-ai: notes for Claude

- GitHub repo (private): https://github.com/jahongirjaloliddinov81-star/medora-ai, default branch `main`.
- Vercel project `medora-ai` (team `spetion`) is linked to that repo. Every push to `main` deploys to production at https://medora-ai-theta.vercel.app.
- Keep everything uploaded: after each completed, working change, commit it with a clear message and push to `origin main` so GitHub and Vercel stay in sync. Don't leave finished work uncommitted.
- Never commit secrets (.env files, API keys). Put secrets in Vercel environment variables instead.
- Stack: Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind v4. See PROJECT_PLAN.md for architecture. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` before committing.
