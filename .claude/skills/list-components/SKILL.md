---
name: list-components
description: List the React component files in src/components/, or in one subdirectory of it, with a one-line description of each and a total count.
disable-model-invocation: true
argument-hint: [subdirectory]
---

# List components

Lists the React component files (`.tsx`, `.ts`, `.jsx`, `.js`) under `src/components/`.

## Steps

1. **Pick the folder.** If `$ARGUMENTS` names a subdirectory (for example `dashboard`), search only `src/components/<subdirectory>/`. Otherwise search all of `src/components/`.

2. **Find the files.** Glob `**/*.{tsx,ts,jsx,js}` in that folder. Re-run the glob every time; do not reuse a list from earlier in the session, because files may have changed.

3. **Report.** If no files match, say "No components found." and stop. Otherwise write:
   - A numbered list of files, each a link with its path relative to the folder searched. When listing all of `src/components/`, group the files under one heading per subdirectory.
   - A one-line description of each file, inferred from its file name and the project history in `context/current-feature.md`. Do not open the files. Say once that the descriptions are inferred.
   - A summary count at the end. When listing all of `src/components/`, also give the count per subdirectory.
