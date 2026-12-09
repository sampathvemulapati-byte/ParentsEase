# ParentsEase Home Safety Audit

A web app for ParentsEase home visits. A field expert captures the home on a tablet, AI screens the photos for fall hazards, an occupational therapist reviews and signs off, and the family gets a private report.

**To put it online, follow [SETUP-GUIDE.md](SETUP-GUIDE.md).**

## Stack

- Next.js (App Router), deployed on Vercel
- Vercel Blob for storage: audit JSON, photos, screenshots, videos. Private by default and served through `/api/file`
- Claude API for vision analysis: `lib/ai.ts`
- Passcode sign-in with two roles, field and OT, through a signed cookie

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Claude API key. Without it the analysis runs in demo mode |
| `FIELD_PASSCODE` | yes | Sign-in for field experts |
| `OT_PASSCODE` | yes | Sign-in for OTs. Also edits prices |
| `BLOB_READ_WRITE_TOKEN` | yes | Added automatically when you connect a Vercel Blob store |
| `BLOB_ACCESS` | no | `private` (default) or `public`, matching the Blob store |
| `CLAUDE_MODEL` | no | Defaults to `claude-sonnet-5-5` |
| `SESSION_SECRET` | no | Cookie signing secret. Derived from the passcodes if not set |

## Local development

```
npm install
npm run dev
```

With no environment variables set, the app stores files in `.data/`, runs the AI in demo mode, and accepts the passcodes `field-demo` and `ot-demo`.

## Where things are

- `lib/domain.ts`: rooms of an Indian home, STEADI mobility scoring, product catalogue, kit recommendation
- `lib/ai.ts`: prompts and Claude calls, one call per room plus one for the summary
- `components/AuditApp.tsx`: field expert flow
- `components/ReviewApp.tsx`: OT review and sign-off
- `app/report/[id]`: family report, print-ready
