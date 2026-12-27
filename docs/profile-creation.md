# Creating a handwriting profile

[Back to Handwrite](../README.md)

Handwrite can use individual captured character images rather than a generic font. Use photos or scanned pages of handwriting you own or have permission to use.

## In the browser

1. Select **Handwriting → Add a character from photo**.
2. Select a clear photo and draw a tight crop around one character.
3. Enter the character and choose the body or heading style.
4. Adjust the ink cutoff to separate ink from background and the baseline to align the letter.
5. Choose **Add to profile**. Repeat for letters, numbers and symbols, adding more than one sample for natural variability.
6. Download a profile backup and import it again whenever needed.

Photos remain in the browser. The manually assembled profile is local until explicitly exported.

## From scanned PDFs (optional)

The offline utilities perform OCR-assisted character candidate collection and generate a profile from manually approved candidates. They are not a handwriting synthesis training pipeline.

Install Python 3, Tesseract OCR with English data, and the Python dependencies. From a local checkout:

```bash
python -m pip install -r requirements-profile.txt
tesseract --version
mkdir -p private
```

Place a ZIP of your scanned PDF pages at `private/samples.zip`. Keep it and every intermediate result outside public repository content.

```bash
python tools/collect_candidates.py private/samples.zip private/candidates
```

Inspect the generated numbered contact sheets. Candidate recognition and cropping can be inaccurate; only choose correctly labeled, clean characters. Create `private/approved.json` with style, character and approved candidate indices. For example:

```json
{
  "body": { "a": [0, 2], "b": [1] },
  "heading": { "A": [1] }
}
```

The indices are illustrative; use the numbers in your actual candidate output.

```bash
python tools/build_profile.py private/candidates/candidates.json private/approved.json private/my.profile.json
```

Import the generated JSON under **Handwriting → Import your handwriting (.json)**. Test with a paragraph, headings, numbers and symbols; the preview lists missing glyphs. Supplement the profile with manual crops where necessary.

## Data and limitations

The profile contains isolated ink masks and normalized metrics. It does not model pen trajectories, pressure or continuous cursive transitions. Review the exported PDF before using it. Back up your custom profile privately; never commit scans, candidate sheets or private handwriting profiles without the owner's consent.
