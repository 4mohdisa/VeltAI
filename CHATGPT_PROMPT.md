# UI review prompt for ChatGPT (Row 33)

## How to use

1. Open a new ChatGPT chat with a model that reads PDFs and images.
2. Attach two files from the repo root: `SCREEN_PACK.pdf` and `DESIGN_REFERENCES.md`.
3. Paste the prompt below and send it.
4. Save the answer as a note for the next Phase 4 round. Do not paste keys, emails or account details into the chat.

## Prompt

You are reviewing Lume, an iOS calorie, food and gym tracking app that launches soon.

`SCREEN_PACK.pdf` holds every screen, grouped by workflow. Page 1 lists the workflows in order. Each thumbnail label reads "workflow.step screen name, state". The screens come from a local test build: the dark "Open debugger" bar and any "Couldn't load" banners are test-build artefacts, not design choices.

`DESIGN_REFERENCES.md` describes patterns from comparable apps on Mobbin. Use it as the benchmark. Do not suggest copying any real app.

Compare each workflow with those references and list fixes that:
- keep the current look (colours, fonts, spacing, components);
- are small: copy, order, hierarchy, empty and error states, missing back or close paths, tap target size, step count;
- would make the biggest difference for a first-week user.

Answer format:
- Group by screen, using the label from the PDF (for example "4.3 Add menu").
- One line per fix, starting with a rank: P1 (fix before launch), P2 (soon after), P3 (nice to have).
- End with the top 10 fixes across the whole app, ranked.
- No redesigns, no new features, no new screens.
