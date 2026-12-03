# Lumen Quill · 金光妙筆 — v2.0 “Celestial atelier”

One app to read, research, collect, think, design and write — and turn any of it into finished work. Everything is saved on your device first and then to your private GitHub library.

## Workspaces (left rail; bottom bar on phones)
| | What it is for |
|---|---|
| 書 **Read** | **The Study**, now a cathedral of light: books are stained-glass windows on shelves of golden glass. Shelves, collections, book details, sorting, bulk actions, highlights and notes for PDF and EPUB. |
| 觀 **Media** | Websites, videos and podcasts with notes stamped to the second (or paragraph). **New: transcripts** — type along (Enter stamps the time), import `.srt`/`.vtt`/`.txt`, paste, dictate, or send an uploaded file to a speech-to-text service you choose. Tap a line to jump there, turn a line into a timestamped note, label speakers, fix recurring words, export SRT/VTT/TXT/Markdown. |
| 藏 **Sources** · 收 **Inbox** · 思 **Ideas** · 陣 **Matrix** | As before. The Inbox now has a **Captures** tab. |
| 卷 **Works** | Thesis, article, book, **essay, album, film, podcast, visual work, research dossier, invention/design, or a form you define** (list its parts). New **Materials** tab links the concepts, collection items, drawings, songs and media a work draws on. Drawings can go into drafts as figures and are embedded in Word exports. Draft **History** restores earlier versions. |
| 念 **Concepts** | A page per concept in your own words; **named relations** with their own explanation, kind of claim and source; a **genealogy** with dates, uncertain dates, branches, breaks and contested links; map, relation list and timeline views; Markdown export. Nothing is generated for you. |
| 集 **Collect** | Recipes, food, plants, locations (private / approximate / exact in exports), albums to hear, vintage objects, aesthetics, symbols & esoterica — and **any kind you invent** with your own fields. Photos, tags, connections, gallery or list. |
| 繪 **Studio** | One vector canvas for **sketches, diagrams, electronics schematics** (23 symbols, wires that snap to pins, net labels, basic checks, CSV parts list) and **jewelry sheets** (millimetre grid, front/side/detail views, measure tool, stones, materials and cost estimate). Layers, undo/redo, stylus-only mode, PNG/SVG export. |
| 樂 **Music** | Songs with chords inline (`[Am]words`), sections, key, tempo, transpose, ABC-notation melodies shown as sheet music, chord-chart export; album projects with track order and credits. |
| 塑 **Sculpt** | Touch clay modelling (draw, inflate, smooth, flatten, pinch, move, mirror, undo), materials, real size in mm, OBJ/STL export. |
| 誌 **Journal** | Daily notes with `- [ ]` tasks and an open-task list. |

Also everywhere: **✦ quick capture** (thought, link, quote, photo, voice memo), **search everything** (🔍 or Ctrl+K), a **save status** in the top bar, **History** on every item, and **Trash** (Settings) to restore anything deleted.

## Honest limits
Quill doesn’t record/mix audio, edit video, simulate circuits, lay out PCBs, or validate jewelry or 3D models for manufacture. Schematic checks only catch drawing mistakes. Automatic transcription and dictation depend on outside services and are often wrong with singing. Settings → “What Quill can and can’t do” lists this in full.

## Where things are stored (library repo)
- `books/`, `annotations/`, `media/` — as before
- `quill/state.json`, `quill/drafts/…`, `quill/library.json` — as before
- `quill/items/<kind>/<id>.json` — every capture, concept, collection item, drawing, song, sculpt, journal day and transcript
- `quill/assets/…` — photos, voice memos and figures

## Updating the app on GitHub
1. Delete old copies of these files from your phone’s Downloads first, so new downloads keep their exact names.
2. In the **LUMEN-QUILL** repo: **Add file → Upload files**, select every file in this folder (except `build-apk.txt`), commit. Never paste files into GitHub’s editor — it cuts files off at 100,000 characters.
3. Check the names are exactly `index.html`, `q1.js` … `q6.js`, `reader.html`, `s1.js`, `s2.js`, `sw.js`. If a file is missing or cut off, the app shows a red banner naming it.

## Android app
Replace the contents of `.github/workflows/build-apk.yml` with `build-apk.txt` and run the workflow. This version lets the app pick photos, recordings and caption files, record voice memos, use your location for places, and save text exports with the right file type.
