---
name: capture-prompts
description: Save a prompt word for word to the prompt log in `(IGNORE FOLDER)-PROMPTS/`, dated and numbered (`2026-12-11-prompt-01-research.md`). Use when the user says "capture this prompt", "save this prompt", "log this prompt" or "/capture-prompts".
disable-model-invocation: true
argument-hint: <name> ["prompt text"]
---

# Capture prompts

Save one prompt, exactly as written, to the prompt log so it can be reused later (for example, the prompt that staged a `/research` run).

## Input

`$ARGUMENTS` holds a short name and, optionally, the prompt text in quotes.

- **Name:** the words that describe the prompt, such as `research` or `collections spec`. If none is given, ask for one.
- **Prompt text:** the quoted text, if there is any. With no quoted text, use the user's previous message in this conversation, minus any instruction to save it. If it is unclear which text to save, ask before writing.

## Steps

1. **Folder.** The log lives at `(IGNORE FOLDER)-PROMPTS/` in the project root. Create it if it is missing.
2. **Number.** List the folder and find the highest `prompt-NN` among the existing files. The new number is that plus one, written with two digits (`01`, `02` ... `10`). Start at `01` when the folder is empty.
3. **File name.** `<YYYY-MM-DD>-prompt-<NN>-<slug>.md`, where the date is today and the slug is the name in lowercase with hyphens instead of spaces (`collections spec` becomes `collections-spec`). Never overwrite an existing file. If the name is already taken, take the next number.
4. **Write the file** in exactly this format:

   ```markdown
   # Prompt <NN>: <Name in title case>

   _<YYYY-MM-DD>_

   <prompt text, verbatim>
   ```

   **Verbatim** means character for character. Keep typos, double spaces, line breaks, indentation, `@` file references and markdown as they are. Don't fix, reword, trim, translate or summarize anything. Don't add quotation marks around the text.
5. **Check git.** Run `git check-ignore -q "<path>"`. If the file is not ignored, tell the user in one line that `git add .` would commit it, and that adding `(IGNORE FOLDER)-PROMPTS/` to `.gitignore` keeps it out. Don't edit `.gitignore` yourself.
6. **Report** the saved path as a clickable link. Don't echo the whole prompt back.

## Rules

- Write only inside `(IGNORE FOLDER)-PROMPTS/`. Don't stage, commit or edit any other file.
- Save one prompt per file. If the user gives several prompts, save each one under the next number.
- Don't run the prompt you save. Capturing it is the whole task.
