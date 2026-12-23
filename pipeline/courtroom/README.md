# The courtroom (`/courtroom`)

The Eichmann trial as an experience: a 3D model of the hall at Beit Ha'am, Jerusalem, 1961, in which the visitor goes
through the trial step by step, hears the court's own tapes, stops to ask questions, and reviews any session.

| Part | Where |
|---|---|
| Page and player | `app/src/app/courtroom/` |
| Models, light, witness figures | `app/public/courtroom/` |
| Running order of the trial | `app/public/data/courtroom/programme.json` |
| How the data and the figures are made | this folder |
| How the room and the people were modelled | `model/` |
| Test site | `app/wrangler.courtroom.jsonc`, `npm run deploy:courtroom` |

## Rules it is built on

1. **No invented words.** Every line shown is the court record, read from the trial database. Every quotation used as a
   landmark is looked up when the programme is built, and the build fails if one is not in the record.
2. **No invented voices.** The only voices are the court's tapes. Where there is no tape the words go at reading pace.
3. **Witnesses are their photographs.** They are lifted out of the picture and given depth. The face is not redrawn,
   not "enhanced" and not animated.
4. **It says it is a reconstruction.** Settings, "What is real here", says what is a model and what is estimated.
5. **People stand where they stood**, from a survey of the 1961 photographs.

## 1. The running order

```bash
export CLOUDFLARE_API_TOKEN=...                # a token that can read D1; never written to a file
python3 pipeline/courtroom/pull.py             # the trial record -> pipeline/work/courtroom/trial.sqlite (read only)
python3 pipeline/courtroom/align.py            # which English line is which Hebrew line
python3 pipeline/courtroom/programme.py        # -> app/public/data/courtroom/programme.json
```

`programme.py` holds the choices: five acts, their scenes, and the moments worth stopping at.

| Act | Scenes | What |
|---|---|---|
| The opening | 9 | charges, plea, Hausner's opening speech in parts |
| The witnesses | 109 | everyone who testified from the stand, in order |
| The defence | 2 | Servatius opens, and questions Eichmann |
| Eichmann questioned | 2 | Hausner's cross-examination, the judges' questions |
| The verdict | 6 | closing speeches, last word, judgment, sentence |

128 scenes and 715 moments. The file holds no transcript, only places in it. A moment is
`{t: title, s: session, i: line, a, b: characters in the line, q: the words, h: [Hebrew line, how far into it]}`.
`lines` holds the runs of English and Hebrew lines that match, so the language can change in the middle of a scene.

The two records were transcribed separately, and one line in English can be five in Hebrew. `align.py` matches them on
speaker, length, numbers and document marks. The opening speech (session 6) is one long text without speakers, so
`by_names()` in `programme.py` lines it up on the names and numbers in it.

## 2. The sound

The tapes are the ones already on the site (Israel State Archives, on YouTube). Nobody has timed them against the
transcript, so the place of each line on a tape is **an estimate** (`tapes.py`), of two kinds:

* **Fixed by a quote.** About half of the archive's descriptions quote the words the tape opens with. Those words, found
  again in the Hebrew record, fix where the tape starts. A line is then about a minute from its sound.
* **Best fit.** The other descriptions tell in order what is heard. All tapes of a session are placed together, the
  fixed ones first and the others where the record fits the telling best, without overlapping. Known witnesses help
  ("X finished testifying" means the tape starts at the end of X). These can be several minutes off, and the page says
  "Original tape, place estimated".

Tried on 73 tapes with the name of the witness hidden from it, the fit found the right witness for 63. The estimate
used before found 45; chance would find about 35. Nine tapes belong to the session before or after the one in their
title (Hulda Campagnano's testimony in session 36 is on two tapes labelled 37); `Tapes.sitting` moves them.

Each tape carries nine timed places. The player lets the visitor line up the tape by hand. 116 of the 128 scenes and
541 of the 715 moments have a tape, 146 of them one fixed by a quote. Without one: the plea, the "six million accusers" passage, the last word, the
sentence, and eight witnesses, among them Yehiel De-Nur. For some sessions the archive has fewer hours of tape than the
sitting lasted.

To make it exact, transcribe the tapes with times (`pipeline/isa_transcribe.py`, on a computer that can download them)
and replace the places in `tapes.py`.

## 3. The witness figures

```bash
pip install torch torchvision transformers==4.49 timm einops kornia opencv-python-headless scipy pillow
mkdir -p pipeline/work/courtroom/photos
git clone https://huggingface.co/ZhengPeng7/BiRefNet pipeline/work/courtroom/photos/biref

python3 pipeline/courtroom/photos_cut.py       # who, exact outline, depth. About 35 s a photograph
python3 pipeline/courtroom/photos_faces.py     # eyes and shoulders, for the scale
python3 pipeline/courtroom/photos_figures.py   # -> app/public/courtroom/witnesses/*.webp and index.json
python3 pipeline/courtroom/photos_sheet.py     # all of them at one scale: look at this every time
```

The source is `app/public/images/witnesses/<name>.jpg`, the photographs already on the witness pages. No key or paid
service is used. Models: torchvision Mask R-CNN and Keypoint R-CNN (BSD), BiRefNet (MIT), Depth Anything V2 Small
(Apache 2.0).

Each figure is one grey picture with three panels: photograph, outline, depth. `engine/relief.ts` stands it at the
witness stand at its real size and pushes the surface out by the depth, so it has shape when the camera moves. It turns
a little with the viewer. From too far round, where the photograph knows nothing, it fades to a plain modelled figure.

**Adding or fixing a witness.** Run the steps with the name of the photograph (`photos_cut.py kowner`), then look at the
sheet. If the wrong person was picked, add the place of the head to `HEAD_AT` in `photos_figures.py`; if the size is
wrong or something that is not the witness hangs on, use `BY_HAND`. `BEYOND` finishes a plain coat where the picture
ends (Ernst Grüber's back). Never use it on a face or hands. The scene finds the picture through `photo` in
`programme.json`. Haim Behrendt and Moshe Rosenberg have no photograph and appear as the plain figure.

## 4. The room and the people

`app/public/courtroom/`:

| File | What |
|---|---|
| `room.glb` | the hall, from measurements of 1961 photographs |
| `lm_stage.webp`, `lm_hall.webp` | light baked in Blender Cycles |
| `people.glb` | 21 figures with a skeleton each: judges, prosecution, defence, Eichmann, interpreters, clerks, guards |
| `crowd.glb` | the public, instanced |

`model/` keeps the scripts these came from. They are the workshop as it was left, not a package: they expect their
inputs in `/work/courtroom` and some steps hand files to the next. They are kept so that a figure can be changed without
starting over. In order:

1. `build/survey.py` finds the camera and the positions from the photographs; `build/room.py` builds the room in Blender
   and bakes its light; `lmout.py` packs the light.
2. `free/maskall.py`, `free/tsgall.py`, `free/cam.py`, `free/paintn.py`: a rough solid of each head from its photograph
   (TripoSG, MIT) and the camera that took it.
3. `build/ph/fitp.py`, `align.py`, `skull2.py`: a clean head (MakeHuman base mesh, CC0) moved on to the photograph and
   its skull bent to the photographed outline. `props.py`: glasses and headphones. `bake.py`: the skin, painted from the
   photograph.
4. `build/people.py`, `cast.py`, `phys.py`, `shape.py`: bodies, builds, hair, hands. `jn.py` exports the skeletons for
   the poses in `engine/poses.ts`.
5. `build/gown.py`, `dtsuit.py`, `dtall.py`, `drape.py`, `settle.py`, `fine.py`, `unknot.py`: gowns, suits and uniforms
   cut as patterns and simulated in Blender, seated and standing.
6. `castp.py` writes all figures, `pack.mjs` makes them small enough for the web.

Face photographs (Wikimedia Commons): `Eichman_Trial_judges.jpg`, `Adolf_Eichmann_at_Trial1961.jpg`,
`Robert_Servatius_1961.jpg`, `Gavriel_Bach_at_Eichman_trial.jpg`, `Yaakov_Bar-Or_at_Eichmann_trial1961.jpg`,
`Gideon_Hausner_and_Robert_Servatius_at_the_Eichmann_trial_USHMM_No_65284.jpg`.

**Estimated, not seen:** the backs and far sides of all heads; the front of Bach and Bar-Or, who were photographed only
from the side; the faces of staff, guards and public.

## 5. The page

```
app/src/app/courtroom/
  page.tsx, Trial.tsx    the page: entry, top bar, words, transport, keys, address
  play/script.ts         one scene: loads the record, cuts it into subtitle pieces, times them against the tape
  play/player.ts         the state: open, step, play, speed, language, key moments or in full, where the visitor left off
  play/tape.ts           the YouTube player behind the sound
  play/director.ts       which camera shot goes with which speaker
  play/ask.ts            questions
  panels/                running order, people, review, ask, settings
  engine/court.ts        three.js: room, light, cameras, walking
  engine/cast.ts         who sits where, and the camera shots
  engine/pose.ts, poses.ts   sitting, standing, turning, speaking
  engine/relief.ts       witnesses from their photographs
```

* **Running order**, **People**, **Ask**, **Review** and **Settings** open on demand; nothing stays on the screen.
* **Key moments** plays the chosen passages; **In full** plays every line of the scene.
* **Address**: `/courtroom?scene=abba-kowner&line=27.581` opens a scene at a line of a session. The page keeps the
  address up to date, so any moment can be shared.
* **Review** shows the scene's transcript and its moments, with links to the witness page, the knowledge graph
  (`/explore/<id>`), the session (`/s/<n>`) and the tape.
* **Ask** sends the question, the scene and the matching lines (`/api/v2/ask-context`) to the site's own assistant
  (`/api/ai-assistant`) with its rules. Line numbers in the answer are links into the scene. If the assistant does not
  answer, the closest lines of the record are shown and labelled as that.
* **Keys**: space plays and pauses, arrows step, Escape closes.
* The YouTube player is made ready on the entry page and started inside the tap on Enter, because phones refuse sound
  that starts later. If a tape does not start, the words go on at reading pace, the page says so and offers to try again.
* Checking the sound from a cloud machine: with an emulated phone every scene tried starts within 3 seconds. In desktop
  Chromium there, YouTube plays a long video from its beginning but not from a later point, and that is so for videos
  that have nothing to do with the archive too. Check desktop sound on a real computer.

What it reads: `/api/v2/doc?session=&lang=&marks=1`, `/api/v2/ask-context`, `/api/ai-assistant`. It writes nothing to
the database. Progress and settings stay in the browser (`courtroom.v1` in local storage).

## 6. Test site

```bash
cd app
CLOUDFLARE_API_TOKEN=... npm run deploy:courtroom
```

This builds the site and puts it on its own worker, `eichmannai-courtroom-test`, on workers.dev, kept out of search
engines. It is not theeichmanntrial.org and not `eichmannai-staging`. It reads the same database as the site. The static
files are packed into the worker script, as on the site, without the scanned-page OCR files (`SKIP` in
`scripts/embed-assets.mjs`): a worker may hold 64 MiB.

For written answers in **Ask** the worker needs the secret `OPENAI_API_KEY`:
`npx wrangler secret put OPENAI_API_KEY -c wrangler.courtroom.jsonc`.

**Before it goes on the real site:** the site and the courtroom together are about 83 MiB, over the 64 MiB limit.
`people.glb` (19 MB) and the OCR files have to move out of the worker first, to R2 or to Cloudflare static assets.
