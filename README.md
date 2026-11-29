# IGCSE French 0520 – Writing (Paper 4) Practice

Practice site for Cambridge IGCSE French 0520 Paper 4 (Writing), covering all 39 papers from 2021 to June 2026 (variants 41, 42, 43, May/June and Oct/Nov, plus Feb/March 42).

**Learn French with Haresh Sir – Fravashi Academy, Nashik**

## What is in it

- **Q1 – form-fill (5 marks):** write directly on the original form (boxes sit on the dotted lines), with a text version for tap-to-translate. Accepted and refused answers come from the mark schemes (revealed on request).
- **Q2 – 80–90 words (12 marks)** and **Q3 – 130–140 words (28 marks), options (a) and (b):** the task, a word counter, a bullet checklist and textbook page hints (Tricolore 4) to search. No model essays.
- **🌐 Sentence translator (Dictionary page):** English → French and French → English, running on the student's device with Transformers.js and the Opus-MT models (downloaded on first use, then cached for offline use; nothing typed is sent anywhere). The library loads from the jsDelivr CDN and the models from Hugging Face.
- **💡 Sentence ideas (Q2 and Q3):** under every pointer, a button opens 4 short first-person sentences with English translations, written for that exact pointer and tagged by structure (negation, si-clauses, subjunctive, relative pronouns, gérondif, comparisons, past/future/conditional, connectives…). They are building blocks to adapt, not model answers. Data: `data/ideas.js` (loaded only when first opened).
- **Online writing mode:** write in the browser and get a rule-based check of verb endings, avoir/être, agreements, adjective position, articles and gender, relative pronouns, negation, spelling, plus suggestions for complex structures to add. Drafts are saved in the browser only.
- **Textbook pages, opened in the site:** tap any Tricolore 4 chip to read the sentences from those pages with English translations (about 1,500 sentences from the unit pages) or the book's own vocabulary lists, without opening the book. Words in them can be tapped for meanings too. The text was read from the scanned book, so unclear sentences are left out.
- **⭐ A\* structures toolkit:** Haresh Sir's own toolkit (14 parts), toggled from the header, with a Word download.
- **Dictionary:** French↔English, with conjugation tables. On the papers, hover (desktop) or tap (phone) any word for its meaning; multi-word chunks are highlighted in orange.

## Privacy

Everything runs in the browser. Student text is never sent to any server or external service.

## Limits

The checker is a helper, not a marker: it can miss errors and occasionally be wrong. Noun genders and the glossary are derived from the textbook glossary and corpus data, so some entries may be imperfect. Paper s21-42 has no mark scheme, so its Q1 has no accepted/refused hints.

## Run locally

```
python3 -m http.server 8099
```

then open http://localhost:8099/

## Publish

GitHub → Settings → Pages → Deploy from branch → `main` / root.
