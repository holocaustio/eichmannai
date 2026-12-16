# Trial audio transcripts

Made by `pipeline/isa_transcribe.py` (OpenAI `gpt-transcribe`, ffmpeg, yt-dlp).

## Run it locally

YouTube blocks downloads from cloud machines, so run this on your own computer:

```sh
brew install ffmpeg            # or apt install ffmpeg
pip install -U yt-dlp
export OPENAI_API_KEY=sk-...
python pipeline/isa_transcribe.py --session 24      # all audio tapes of session 24
python pipeline/isa_transcribe.py OdHuccy5Lqo        # one tape
```

If YouTube asks you to sign in, add `--cookies-from-browser chrome` (or safari/firefox).

Outputs here, per tape: `<id>.md` (clickable times), `<id>.json` (chunks and sentences), `<id>.srt`,
and `session-NNN.md` for a whole session. Intermediate files and the chunk index are cached in
`pipeline/work/isa-tx/<id>/`, so a re-run only redoes what is missing.

## How the times work

`gpt-transcribe` returns text only, no timestamps. The script cuts the audio at real pauses into
~2-minute chunks, so each chunk's start time on the tape is exact (shown in **bold**). Inside a chunk,
each sentence gets an estimated time by its share of the text, snapped to the nearest pause.

## Test (`test-carmel-1.5x.*`)

A 5:40 Hebrew recording made with text-to-speech from the session 24 protocol (the opening of Israel
Carmel's testimony), so the true words and times are known:

- Word accuracy 93% at 1.5x speed and at 1x. 1.5x bills a third less audio.
- Sentence times: median 2.2 s off, 90% within 7.3 s.
- gpt-transcribe costs $0.0045 per minute of audio sent; at 1.5x that is about $0.003 per minute of tape
  (~$0.18 an hour, so ~$75 for the whole archive's ~400 hours).
