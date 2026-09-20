# AI PDF Summarizer

A Next.js app that uploads a PDF, extracts its text on the server, and summarizes it with Gemini.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local`:

   ```bash
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. Run the app:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## Notes

- The app accepts PDF files under 10 MB.
- The Gemini key is only read inside the server route at `app/api/summarize/route.ts`.
- The current summarization model is `gemini-2.5-flash`.
