# Writing the next scripts (for Claude's cloud run)

This repository makes and posts Bhagavad Gita Shorts to Instagram @palmleafgita. The robot in `.github/workflows/daily.yml` builds and posts five a day from 11 am India time. Your only job is to keep at least ten finished scripts waiting. You do not post anything, and you never touch secrets, `state/`, or the workflow.

1. `python queue_gita.py` shows how many are waiting. If ten or more are ready, stop.
2. Write the next verses in order, one file each, `work/gita/<chapter>-<verse>.json`. Copy the shape of `1-4.json` (or `1-2.json` when the verse opens with "uvaca"). If verses only make sense together, use one file with ref like `1.16-18`, slug `gita-1-16-18`.
3. For each verse open https://www.holy-bhagavad-gita.org/chapter/<c>/verse/<v>/en/ and take the Devanagari, transliteration, speaker and meaning from there. Never from memory. If the page cannot be read, do not write that verse; stop and say so. Write the explanation in your own words and copy no commentary.
4. Rules for the words
   - `show`: exact Devanagari. `tr`: transliteration. `say`: for the Hindi voice, with a final short a written long (च -> चा) and long compounds split.
   - Lines in this order: hook, field, shlok (empty text), mean, lesson, end. About 75 to 95 English words in total, 40 to 55 seconds.
   - The hook makes a stranger stop. Neutral interpretation, no politics, no comparing religions, no claim the verse does not make.
   - `caption`: first line "<title> | Bhagavad Gita <ref>", blank line, one to three short sentences, blank line, three or four hashtags starting with #BhagavadGita. `cover`: the second to use as cover, normally 1.5.
5. Each line names a drawing from the `Art` switch in `studio/src/GitaLeaf.tsx`. The drawing must fit the words. If none fits, add a new one in the same style. Do not use one drawing in more than two of any five videos, apart from `diya`, which always ends the video.
6. Check: `python queue_gita.py` must list every new verse with no STOP line. When you add or change a drawing, also run `npx tsc --noEmit -p .` in `studio` and look at preview frames (`preview.mjs`): nothing clipped, nothing over the header (y 186) or the captions (y 1430).
7. Commit to `main` with a message naming the verses.
