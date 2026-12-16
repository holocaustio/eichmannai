# Eichmann trial recordings on the Israel State Archives YouTube channel

Source: https://www.youtube.com/@israelarchive · built 2026-12-16T11:44:08Z by `pipeline/isa_audio.py`.

- Trial recordings placed in a session: **657** (417 audio, 240 film)
- Trial uploads not yet placed: 78 (mostly film excerpts titled only "משפט אייכמן" or an archive number)
- Related, not the trial (1960 police interrogation, documentaries): 19
- Descriptions read: 751 (from the YouTube Data API)

Audio vs film is read from YouTube's three frames of each upload: audio uploads show the archive's logo or framed stock photos, film shows courtroom footage. `text` = placed by matching the title/description against our Hebrew protocol (turn numbers `t…` are in our session record); `title` = from the title only; `name` = a witness named in the title.

## Sessions: film vs archive audio

Film = the partner's session video (eichmanntrial.com). Audio = the State Archives' sound recordings of that session.

"Audio beyond film" is how much longer the audio runs than the film: roughly the part of the session that exists only as sound.

| Session | Film (partner) | Archive audio | Audio beyond film | Audio parts | Archive film parts |
|---|---|---|---|---|---|
| 1 | 4:07:51 | 4:01:25 |  | 4 | 12 |
| 2 | 9:21 | 1:00:40 | **51:19** | 1 | 2 |
| 3 | 45:56 | 4:44:08 | **3:58:12** | 5 | 3 |
| 4 | 29:08 | 1:58:24 | **1:29:16** | 2 | 1 |
| 5 | 1:01:17 | 2:59:00 | **1:57:43** | 3 | 3 |
| 6 | 3:53:26 | 9:41:10 | **5:47:44** | 10 | 4 |
| 7 | 2:11:10 | — |  |  | 4 |
| 8 | 3:07:23 | — |  |  | 4 |
| 9 | 20:41 | 1:02:54 | **42:13** | 1 |  |
| 10 | 1:04:15 | 3:44:00 | **2:39:45** | 4 |  |
| 11 | 1:06:16 | 4:28:37 | **3:22:21** | 5 | 1 |
| 12 | 33:37 | 3:09:37 | **2:36:00** | 3 |  |
| 13 | 37:39 | 3:48:15 | **3:10:36** | 5 |  |
| 14 | 1:22:48 | 3:00:01 | **1:37:13** | 3 | 4 |
| 15 | 1:01:14 | 4:28:45 | **3:27:31** | 8 |  |
| 16 | 39:04 | 4:10:31 | **3:31:27** | 4 | 1 |
| 17 | 33:03 | 2:03:45 | **1:30:42** | 2 |  |
| 18 | 14:28 | 2:47:32 | **2:33:04** | 3 | 1 |
| 19 | 55:28 | 1:21:10 | 25:42 | 2 |  |
| 20 | 1:06:48 | 4:58:17 | **3:51:29** | 5 | 1 |
| 21 | 1:01:59 | 7:18:18 | **6:16:19** | 7 | 1 |
| 22 | 30:12 | 3:24:50 | **2:54:38** | 4 |  |
| 23 | 33:28 | 4:03:46 | **3:30:18** | 4 | 2 |
| 24 | 35:44 | 2:50:33 | **2:14:49** | 3 |  |
| 25 | 1:26:08 | 5:48:32 | **4:22:24** | 6 | 2 |
| 26 | 1:19:49 | 3:42:15 | **2:22:26** | 4 | 1 |
| 27 | 1:20:19 | 7:14:31 | **5:54:12** | 7 | 3 |
| 28 | 30:21 | 2:06:45 | **1:36:24** | 3 |  |
| 29 | 1:42:57 | 3:13:54 | **1:30:57** | 3 | 2 |
| 30 | 17:45 | 2:08:50 | **1:51:05** | 2 | 1 |
| 31 | 33:33 | 2:00:14 | **1:26:41** | 2 |  |
| 32 | 44:15 | 4:10:40 | **3:26:25** | 4 | 2 |
| 33 | 24:59 | 1:56:50 | **1:31:51** | 2 |  |
| 34 | 37:47 | 4:07:41 | **3:29:54** | 4 | 1 |
| 35 | 29:31 | 1:04:15 | **34:44** | 1 |  |
| 36 | 38:02 | 3:14:15 | **2:36:13** | 3 | 1 |
| 37 | 35:30 | 4:05:51 | **3:30:21** | 5 |  |
| 38 | 1:05:36 | 6:45:40 | **5:40:04** | 7 | 1 |
| 39 | 43:13 | 2:04:08 | **1:20:55** | 2 | 1 |
| 40 | 25:38 | 2:41:30 | **2:15:52** | 3 |  |
| 41 | 1:23:13 | 4:00:41 | **2:37:28** | 4 | 4 |
| 42 | 2:23:16 | 1:56:18 |  | 2 | 1 |
| 43 | 1:01:33 | 5:09:42 | **4:08:09** | 5 | 1 |
| 44 | 33:22 | 4:18:32 | **3:45:10** | 4 | 1 |
| 45 | 34:44 | 4:18:56 | **3:44:12** | 4 |  |
| 46 | 1:01:42 | 3:02:20 | **2:00:38** | 3 | 1 |
| 47 | 1:04:30 | 3:07:46 | **2:03:16** | 3 | 1 |
| 48 | 36:19 | 3:09:13 | **2:32:54** | 3 | 1 |
| 49 | 36:48 | 3:26:30 | **2:49:42** | 4 | 1 |
| 50 | 36:52 | 3:15:15 | **2:38:23** | 3 | 1 |
| 51 | 1:34:16 | 3:08:46 | **1:34:30** | 4 |  |
| 52 | 1:38:12 | 4:13:32 | **2:35:20** | 4 | 2 |
| 53 | 48:56 | 2:58:47 | **2:09:51** | 3 | 1 |
| 54 | 1:04:29 | 3:48:52 | **2:44:23** | 4 | 2 |
| 55 | 2:35:51 | 2:30:10 |  | 4 | 4 |
| 56 | 38:26 | 2:09:41 | **1:31:15** | 2 |  |
| 57 | 37:49 | 4:17:34 | **3:39:45** | 4 | 1 |
| 58 | 25:13 | 1:04:43 | **39:30** | 1 |  |
| 59 | 1:32:07 | 3:14:37 | **1:42:30** | 3 | 2 |
| 60 | 25:53 | 2:01:30 | **1:35:37** | 2 |  |
| 61 | 46:10 | 4:11:03 | **3:24:53** | 4 | 1 |
| 62 | 31:50 | 3:13:23 | **2:41:33** | 3 |  |
| 63 | 1:18:58 | 3:53:01 | **2:34:03** | 4 | 2 |
| 64 | 1:00:49 | 2:42:25 | **1:41:36** | 3 | 2 |
| 65 | 26:21 | 2:49:06 | **2:22:45** | 3 |  |
| 66 | 42:31 | 4:14:24 | **3:31:53** | 4 | 2 |
| 67 | 35:45 | 3:13:44 | **2:37:59** | 3 |  |
| 68 | 1:07:31 | 4:18:52 | **3:11:21** | 4 | 2 |
| 69 | 1:46:40 | 1:04:32 |  | 1 | 1 |
| 70 | 1:49:53 | 4:08:55 | **2:19:02** | 4 | 7 |
| 71 | 2:33:58 | 1:46:56 |  | 2 | 2 |
| 72 | 1:08:06 | 3:02:40 | **1:54:34** | 3 |  |
| 73 | 55:37 | 3:49:56 | **2:54:19** | 4 | 1 |
| 74 | 37:54 | 2:19:06 | **1:41:12** | 3 | 1 |
| 75 | 2:34:30 | 3:42:17 | **1:07:47** | 4 | 4 |
| 76 | 1:20:55 | 3:37:09 | **2:16:14** | 4 | 1 |
| 77 | 1:12:06 | 5:24:26 | **4:12:20** | 5 | 1 |
| 78 | 1:10:50 | 3:49:08 | **2:38:18** | 4 | 1 |
| 79 | 1:16:34 | 4:36:24 | **3:19:50** | 5 | 1 |
| 80 | 1:06:41 | 5:26:25 | **4:19:44** | 5 | 1 |
| 81 | 1:12:09 | 4:03:48 | **2:51:39** | 4 |  |
| 82 | 1:15:56 | 4:41:15 | **3:25:19** | 5 | 1 |
| 83 | 2:52:42 | 4:17:57 | **1:25:15** | 4 | 2 |
| 84 | 1:05:02 | 5:23:15 | **4:18:13** | 5 |  |
| 85 | 2:42:21 | 3:13:50 | **31:29** | 3 | 2 |
| 86 | 1:12:55 | 4:39:24 | **3:26:29** | 5 | 1 |
| 87 | 1:07:39 | 4:46:42 | **3:39:03** | 5 |  |
| 88 | 4:26:54 | 4:15:07 |  | 4 | 6 |
| 89 | 37:00 | 1:04:30 | 27:30 | 1 | 3 |
| 90 | 2:47:57 | 1:45:31 |  | 2 | 4 |
| 91 | 3:11:20 | 2:06:23 |  | 2 | 3 |
| 92 | 2:44:18 | 43:54 |  | 1 | 3 |
| 93 | 2:52:49 | 2:33:45 |  | 3 | 4 |
| 94 | 2:34:28 | 3:12:21 | **37:53** | 3 | 2 |
| 95 | 2:54:32 | 3:02:13 | 7:41 | 3 | 3 |
| 96 | 2:47:07 | 2:43:38 |  | 3 | 4 |
| 97 | 3:44:41 | 4:18:47 | **34:06** | 4 | 4 |
| 98 | 4:01:16 | 2:09:35 |  | 2 | 4 |
| 99 | 2:45:44 | 3:15:19 | 29:35 | 3 | 4 |
| 100 | 3:47:17 | 3:06:43 |  | 3 | 5 |
| 101 | 2:35:21 | 3:14:41 | **39:20** | 3 | 3 |
| 102 | 2:52:22 | 3:06:50 | 14:28 | 3 | 3 |
| 103 | 2:35:27 | 2:33:46 |  | 4 | 2 |
| 104 | 2:35:19 | 2:08:27 |  | 2 | 3 |
| 105 | 2:36:13 | 3:14:05 | **37:52** | 3 | 5 |
| 106 | 4:28:04 | 4:22:04 |  | 4 | 7 |
| 107 | 3:31:17 | 3:14:15 |  | 3 | 7 |
| 108 | 2:58:00 | 3:15:05 | 17:05 | 3 | 2 |
| 109 | 3:17:33 | 1:57:33 |  | 2 | 7 |
| 110 | 3:44:28 | 5:21:39 | **1:37:11** | 5 | 4 |
| 111 | 2:24:23 | 3:32:02 | **1:07:39** | 4 | 4 |
| 112 | 3:04:40 | 3:28:43 | 24:03 | 4 | 6 |
| 113 | 3:43:08 | 4:03:03 | 19:55 | 4 | 8 |
| 114 | 4:29:08 | 12:05:36 | **7:36:28** | 12 | 7 |
| 115 | 25:26 | 9:01:15 | **8:35:49** | 10 |  |
| 116 | 25:26 | — |  |  |  |
| 117 | 25:26 | — |  |  |  |
| 118 | 25:26 | — |  |  |  |
| 119 | 25:26 | — |  |  |  |
| 120 | 25:55 | 1:33:16 | **1:07:21** | 2 |  |
| 121 | 12:24 | — |  |  | 4 |

## Witnesses and their audio

**Named** = the tape's description names the witness or quotes their testimony. **Estimated** = the tape's place in the day (by archive item code and length) covers their testimony. **Session** = all audio of the sessions they were heard in.

| Witness | Sessions | Audio, named | Audio, estimated | Session audio |
|---|---|---|---|---|
| Naftali Bar-Shalom נפתלי בר שלום | 9 | [▶](https://www.youtube.com/watch?v=HJ5J71N0tGU) |  | 1 |
| Avner Less אבנר לס | 9, 10, 11, 12 | [▶](https://www.youtube.com/watch?v=wCciZfv99k8) [▶](https://www.youtube.com/watch?v=R9hnwXhOjfc) [▶](https://www.youtube.com/watch?v=G1UHvs1O294) [▶](https://www.youtube.com/watch?v=plv4CUcE82A) [▶](https://www.youtube.com/watch?v=kQO5MIkZnBc) | [▶](https://www.youtube.com/watch?v=HJ5J71N0tGU) [▶](https://www.youtube.com/watch?v=WhkYja99nz4) [▶](https://www.youtube.com/watch?v=Tfv5g8drhTs) [▶](https://www.youtube.com/watch?v=zni192z2YU8) [▶](https://www.youtube.com/watch?v=HJrziKEawqs) [▶](https://www.youtube.com/watch?v=2OTOkIrAqc4) [▶](https://www.youtube.com/watch?v=Yok-By2i-PU) [▶](https://www.youtube.com/watch?v=3C9d1G7Lzek) | 13 |
| Prof. Salo Baron פרופ' סאלו בארון | 12, 13 |  | [▶](https://www.youtube.com/watch?v=3C9d1G7Lzek) [▶](https://www.youtube.com/watch?v=UuPtPuj3qm0) [▶](https://www.youtube.com/watch?v=LtEFesYzYbk) | 8 |
| Zyndel Shmuel Grynszpan זינדל שמואל גרינשפן | 14 |  | [▶](https://www.youtube.com/watch?v=YcgPSXdRZDo) [▶](https://www.youtube.com/watch?v=XA8jn7DXE_c) | 3 |
| Mordechai Eliezer Grynszpan מרדכי אליעזר גרינשפן | 14 |  | [▶](https://www.youtube.com/watch?v=XA8jn7DXE_c) | 3 |
| Benno Cohen בנו כהן | 14, 15 | [▶](https://www.youtube.com/watch?v=XA8jn7DXE_c) [▶](https://www.youtube.com/watch?v=67rvJYbyj7k) [▶](https://www.youtube.com/watch?v=0nUZiJdY_MU) [▶](https://www.youtube.com/watch?v=Lid1IDCNd78) [▶](https://www.youtube.com/watch?v=Ow7ojROvRUE) [▶](https://www.youtube.com/watch?v=Qq3K9is1KK4) [▶](https://www.youtube.com/watch?v=FCKeT9UkXYg) | [▶](https://www.youtube.com/watch?v=bIR9VdnCBuI) [▶](https://www.youtube.com/watch?v=tjVQEUdGKHU) [▶](https://www.youtube.com/watch?v=oXjEqHg3af4) | 11 |
| Aharon Walter Lindenstrauss אהרון וולטר לינדנשטראוס | 15 | [▶](https://www.youtube.com/watch?v=0nUZiJdY_MU) [▶](https://www.youtube.com/watch?v=Lid1IDCNd78) [▶](https://www.youtube.com/watch?v=FCKeT9UkXYg) [▶](https://www.youtube.com/watch?v=oXjEqHg3af4) | [▶](https://www.youtube.com/watch?v=Qq3K9is1KK4) | 8 |
| Moritz Fleischman מוריץ פליישמן | 16, 17 | [▶](https://www.youtube.com/watch?v=Ukk2o_NknTE) [▶](https://www.youtube.com/watch?v=QBjXCvHrHgY) [▶](https://www.youtube.com/watch?v=9pC8thhvWMM) [▶](https://www.youtube.com/watch?v=ukDdTjJtBkc) |  | 6 |
| Dr. Franz Meyer דר' פראנץ מאייר | 17 |  | [▶](https://www.youtube.com/watch?v=9pC8thhvWMM) [▶](https://www.youtube.com/watch?v=ukDdTjJtBkc) | 2 |
| Dr. Paul Maerz דר' פאול מרץ | 19 |  | [▶](https://www.youtube.com/watch?v=z3fnrdsjl1U) | 2 |
| Vali Zimmet ולי צימט | 19 |  | [▶](https://www.youtube.com/watch?v=z3fnrdsjl1U) | 2 |
| Max Burger מקס בורגר | 19 |  | [▶](https://www.youtube.com/watch?v=k1OM6g_LSkc) | 2 |
| Dr. Jacob Kratky דר' יעקב קרטקי | 20 | [▶](https://www.youtube.com/watch?v=YomLOLd3NeU) | [▶](https://www.youtube.com/watch?v=f0h5RqYE8PU) [▶](https://www.youtube.com/watch?v=B4P91DaVlXM) [▶](https://www.youtube.com/watch?v=2AGqLqhjsgk) | 5 |
| Ada Lichtman עדה ליכטמן | 20 | [▶](https://www.youtube.com/watch?v=ZUd-j41BOEE) |  | 5 |
| Zvi Pachter צבי פכטר | 21 |  | [▶](https://www.youtube.com/watch?v=OSf4lphJhik) [▶](https://www.youtube.com/watch?v=f4QvYZ0K4Wg) [▶](https://www.youtube.com/watch?v=ynwMJ2kXodM) | 7 |
| Yacov Gurfein יעקב גורפיין | 21 | [▶](https://www.youtube.com/watch?v=f4QvYZ0K4Wg) [▶](https://www.youtube.com/watch?v=ynwMJ2kXodM) [▶](https://www.youtube.com/watch?v=HDgiE8LPjvs) |  | 7 |
| Noach Zabludowicz נח זבלודוביץ | 21 | [▶](https://www.youtube.com/watch?v=f4QvYZ0K4Wg) [▶](https://www.youtube.com/watch?v=emPOwvee-BE) [▶](https://www.youtube.com/watch?v=ynwMJ2kXodM) [▶](https://www.youtube.com/watch?v=HDgiE8LPjvs) |  | 7 |
| Dr. Moshe Beisky דר' משה בייסקי | 21 | [▶](https://www.youtube.com/watch?v=89RjicJD6M0) | [▶](https://www.youtube.com/watch?v=cllrRg62gZY) [▶](https://www.youtube.com/watch?v=emPOwvee-BE) | 7 |
| Dr. Leon Wells דר' לאון וולס | 22, 23 | [▶](https://www.youtube.com/watch?v=IHeccdhBKuM) [▶](https://www.youtube.com/watch?v=WaOFBvbgsIs) [▶](https://www.youtube.com/watch?v=AKy9VRzcTcM) | [▶](https://www.youtube.com/watch?v=119mhsnBRhA) [▶](https://www.youtube.com/watch?v=fTHy1xbWPRY) [▶](https://www.youtube.com/watch?v=NVAuw-46eKc) [▶](https://www.youtube.com/watch?v=b3sx32kwHX4) [▶](https://www.youtube.com/watch?v=yKDJOb3BZxw) | 8 |
| Henryk Ross הנריק רוס | 23, 24 |  | [▶](https://www.youtube.com/watch?v=tszifhIe6w0) [▶](https://www.youtube.com/watch?v=b7z9D4nucxU) | 7 |
| Ester Shilo אסתר שילה | 24 | [▶](https://www.youtube.com/watch?v=tszifhIe6w0) | [▶](https://www.youtube.com/watch?v=OdHuccy5Lqo) | 3 |
| Dr. Joseph Buzminsky דר' יוסף בוז'מינסקי | 24 | [▶](https://www.youtube.com/watch?v=OdHuccy5Lqo) |  | 3 |
| Israel Carmel ישראל כרמל | 24 | [▶](https://www.youtube.com/watch?v=tszifhIe6w0) | [▶](https://www.youtube.com/watch?v=OdHuccy5Lqo) | 3 |
| Zivia Lubetkin-Zuckerman צביה לובטקין צוקרמן | 25 | [▶](https://www.youtube.com/watch?v=y3gxxY2nOEc) [▶](https://www.youtube.com/watch?v=T9f2j8FG67U) [▶](https://www.youtube.com/watch?v=g2kEn72BLGo) [▶](https://www.youtube.com/watch?v=3Tbdhg1GRfE) [▶](https://www.youtube.com/watch?v=7F8VfsZo6yY) |  | 6 |
| Yitzhak Zuckerman יצחק צוקרמן | 25 | [▶](https://www.youtube.com/watch?v=T9f2j8FG67U) [▶](https://www.youtube.com/watch?v=g2kEn72BLGo) [▶](https://www.youtube.com/watch?v=3Tbdhg1GRfE) [▶](https://www.youtube.com/watch?v=7F8VfsZo6yY) | [▶](https://www.youtube.com/watch?v=hpRN8fTlP8c) | 6 |
| Rachel Auerbach רחל אוורבך | 26 |  | [▶](https://www.youtube.com/watch?v=RnGVRqNaeKQ) | 4 |
| Dr. Adolf Berman דר' אדולף ברמן | 26 | [▶](https://www.youtube.com/watch?v=uRzPMOEao2U) [▶](https://www.youtube.com/watch?v=PPyZElki82E) | [▶](https://www.youtube.com/watch?v=RnGVRqNaeKQ) [▶](https://www.youtube.com/watch?v=JRWFpXauq0w) | 4 |
| Baruch Duvdevani ברוך דובדבני | 26 | [▶](https://www.youtube.com/watch?v=PPyZElki82E) |  | 4 |
| Rivka Kupper רבקה קופר | 26 |  | [▶](https://www.youtube.com/watch?v=uRzPMOEao2U) [▶](https://www.youtube.com/watch?v=PPyZElki82E) | 4 |
| Batsheva Rufeisen בת שבע רופאייזן | 26 |  | [▶](https://www.youtube.com/watch?v=uRzPMOEao2U) | 4 |
| Freida Mazia פרידה מזיא | 27 |  |  | 7 |
| Dr. Mark Dworzecki דר' מארק דבורז'צקי | 27 | [▶](https://www.youtube.com/watch?v=p8l8-MeGC4g) | [▶](https://www.youtube.com/watch?v=obisSdvM0QM) [▶](https://www.youtube.com/watch?v=8AXf9bf2YFM) | 7 |
| Abba Kowner אבא קובנר | 27 | [▶](https://www.youtube.com/watch?v=W-H-j_pG2ck) [▶](https://www.youtube.com/watch?v=0cK2hp4xC2Q) [▶](https://www.youtube.com/watch?v=p8l8-MeGC4g) [▶](https://www.youtube.com/watch?v=obisSdvM0QM) [▶](https://www.youtube.com/watch?v=8AXf9bf2YFM) | [▶](https://www.youtube.com/watch?v=j3b1p8BxU_E) [▶](https://www.youtube.com/watch?v=jclMn5Akiw8) | 7 |
| Abraham Karassik אברהם קרסיק | 28 |  | [▶](https://www.youtube.com/watch?v=LyEZ9SZZkfo) [▶](https://www.youtube.com/watch?v=hh7ba7Kw3ns) | 3 |
| Dr. Aharon Peretz דר' אהרון פרץ | 28 | [▶](https://www.youtube.com/watch?v=LyEZ9SZZkfo) | [▶](https://www.youtube.com/watch?v=k8J0aXyZm1M) [▶](https://www.youtube.com/watch?v=hh7ba7Kw3ns) | 3 |
| Eliezer Karstadt אליעזר קארשטאדט | 29 |  | [▶](https://www.youtube.com/watch?v=DnHDiD-U_7w) [▶](https://www.youtube.com/watch?v=5J5obvd350I) | 3 |
| Abraham Aviel אברהם אביאל | 29 | [▶](https://www.youtube.com/watch?v=5J5obvd350I) |  | 3 |
| Haim Behrendt  | 29 |  | [▶](https://www.youtube.com/watch?v=0cL3r95ZaaE) | 3 |
| Leanna Neumann ליאנה ניומן | 30 |  | [▶](https://www.youtube.com/watch?v=mImxWSJYtmI) | 2 |
| Shmuel Horowitz שמואל הורביץ | 30 | [▶](https://www.youtube.com/watch?v=mImxWSJYtmI) | [▶](https://www.youtube.com/watch?v=V1sn6n9sIOo) | 2 |
| Rivka Yoselevska רבקה יוסלבסקה | 30 | [▶](https://www.youtube.com/watch?v=mImxWSJYtmI) [▶](https://www.youtube.com/watch?v=V1sn6n9sIOo) |  | 2 |
| Aharon Zilberman אהרון זילברמן | 30 |  |  | 2 |
| Dr. George Wellers דר' ז'ורז' ולרס | 32 |  | [▶](https://www.youtube.com/watch?v=aJEzo0kTn54) [▶](https://www.youtube.com/watch?v=Dxhz4qSKn_4) [▶](https://www.youtube.com/watch?v=ZLF68EFIb3o) [▶](https://www.youtube.com/watch?v=1V9DTKZ19Pg) | 4 |
| Dr. Josef Melkmann-Michman דר' יוסף מלקמן-מכמן | 34 | [▶](https://www.youtube.com/watch?v=8ap6JgSWiNY) | [▶](https://www.youtube.com/watch?v=e2-8EYu1jkc) [▶](https://www.youtube.com/watch?v=S0rL7itr4vg) [▶](https://www.youtube.com/watch?v=67GXIDf22_s) | 4 |
| Werner David Melchior וורנר דוד מלכיאור | 35 |  | [▶](https://www.youtube.com/watch?v=OsaguBt_qTY) | 1 |
| Henriette Samuel הנרייטה סמואל | 36 | [▶](https://www.youtube.com/watch?v=rjnVLn7KwiU) | [▶](https://www.youtube.com/watch?v=i8xORvzQEDc) [▶](https://www.youtube.com/watch?v=iHyBVCHJJ5Q) | 3 |
| Hulda Campagnana חולדה קאמפאנינו | 36 | [▶](https://www.youtube.com/watch?v=iHyBVCHJJ5Q) | [▶](https://www.youtube.com/watch?v=i8xORvzQEDc) | 3 |
| Hildegard Henschel הילדגארד הנשל | 37 | [▶](https://www.youtube.com/watch?v=LdLeYaeNyrE) | [▶](https://www.youtube.com/watch?v=Kup3UYApaNg) [▶](https://www.youtube.com/watch?v=0m84jw4Ar9s) [▶](https://www.youtube.com/watch?v=6enwyw4JgPg) | 5 |
| Mordechai Ansbacher מרדכי אנסבכר | 38 | [▶](https://www.youtube.com/watch?v=WGmPjfsoFFQ) [▶](https://www.youtube.com/watch?v=QrRmaNGW3Vc) [▶](https://www.youtube.com/watch?v=7koX2qZlgAc) [▶](https://www.youtube.com/watch?v=0GYSiXXpL_Y) | [▶](https://www.youtube.com/watch?v=S8hpwW9c07A) | 7 |
| Judge Michael Musmanno מיכאל מוסמאנו | 39, 40 | [▶](https://www.youtube.com/watch?v=s6Qprz1e4rE) [▶](https://www.youtube.com/watch?v=BCYTspJQlAQ) | [▶](https://www.youtube.com/watch?v=bssx-ULGOwY) [▶](https://www.youtube.com/watch?v=IQilnAvZ-n4) [▶](https://www.youtube.com/watch?v=EMWSpWkI1PI) | 5 |
| Ernst Grueber ארנסט גרובר | 41, 42 | [▶](https://www.youtube.com/watch?v=QGffTjn30GM) [▶](https://www.youtube.com/watch?v=TbyE_5B3sbw) [▶](https://www.youtube.com/watch?v=USmkXPR0-1M) [▶](https://www.youtube.com/watch?v=E054CUtksbo) [▶](https://www.youtube.com/watch?v=VDxfATDjubk) | [▶](https://www.youtube.com/watch?v=KHkkV7klAhY) | 6 |
| Charlotte Salzberger שרלוטה זלצברגר | 42 |  | [▶](https://www.youtube.com/watch?v=E054CUtksbo) | 2 |
| Ernst Recht ארנסט רכט | 44 | [▶](https://www.youtube.com/watch?v=UWGjQZkrznQ) [▶](https://www.youtube.com/watch?v=j2oOybKSgkE) |  | 4 |
| Witzlaw Diamant ויטסלב דיאמנט | 45 | [▶](https://www.youtube.com/watch?v=nXvuZYWq3p4) [▶](https://www.youtube.com/watch?v=tsK4ZxXUiTw) | [▶](https://www.youtube.com/watch?v=LHNR2uKYqsc) [▶](https://www.youtube.com/watch?v=3u0QSPBa3so) | 4 |
| Adolf Engelstein אדולף אנגלשטיין | 45 |  | [▶](https://www.youtube.com/watch?v=tsK4ZxXUiTw) [▶](https://www.youtube.com/watch?v=3u0QSPBa3so) | 4 |
| Hinko Zaltz הינקו זאלץ | 46 |  | [▶](https://www.youtube.com/watch?v=uv46bU7UMJw) | 3 |
| Alexander Arnon אלכסנדר ארנון | 46 | [▶](https://www.youtube.com/watch?v=6RYwNUBokpQ) [▶](https://www.youtube.com/watch?v=uv46bU7UMJw) | [▶](https://www.youtube.com/watch?v=JZ-PS68PiWA) | 3 |
| Yitzhak Nehama יצחק נחמה | 47 |  | [▶](https://www.youtube.com/watch?v=RzvW_9BXj8o) [▶](https://www.youtube.com/watch?v=SxZPb1q6qTs) | 3 |
| Perla Mark פרלה מרק | 48 |  | [▶](https://www.youtube.com/watch?v=MHrugcjhCjY) | 3 |
| Dr. Theodor Lowenstein דר' תיאודור לוונשטיין | 48 |  | [▶](https://www.youtube.com/watch?v=i4Ar_rsnL04) [▶](https://www.youtube.com/watch?v=rNvNDXtNybs) | 3 |
| Dr. Ernst Abeles דר' ארנסט אבלס | 49 | [▶](https://www.youtube.com/watch?v=91iFVcrOByY) | [▶](https://www.youtube.com/watch?v=BCv3fp8xpQw) [▶](https://www.youtube.com/watch?v=WSZ2ZraTVcA) [▶](https://www.youtube.com/watch?v=RWr-L1bIzgI) | 4 |
| Dr. Bedrich Steiner דר' בדריך שטיינר | 50 | [▶](https://www.youtube.com/watch?v=ZognuRNJDlY) |  | 3 |
| Adolf Rosenberg אדולף רוזנברג | 51 | [▶](https://www.youtube.com/watch?v=4So2dP9k6L4) [▶](https://www.youtube.com/watch?v=HYoby8OKnng) |  | 4 |
| Philippe Freudiger פיליפ פרוידיגר | 51, 52 | [▶](https://www.youtube.com/watch?v=e6o7X2DiRKo) | [▶](https://www.youtube.com/watch?v=85v-z1n1GTo) [▶](https://www.youtube.com/watch?v=iFwvHCnKLtY) [▶](https://www.youtube.com/watch?v=aSzU9Yi2J1s) [▶](https://www.youtube.com/watch?v=mabWpxApg-c) | 8 |
| Alexander Brodie אלכסנדר ברודי | 52, 53 | [▶](https://www.youtube.com/watch?v=e6o7X2DiRKo) [▶](https://www.youtube.com/watch?v=mabWpxApg-c) [▶](https://www.youtube.com/watch?v=OnEu3E6Ek9c) |  | 7 |
| Elisheva Szenes אלישבע סנש | 53 |  |  | 3 |
| Margit Reich מרגיט רייך | 53 | [▶](https://www.youtube.com/watch?v=7YBB_shDLyY) |  | 3 |
| Dr. Martin Földi דר' מרטין פולדי | 53 |  | [▶](https://www.youtube.com/watch?v=PG3J8jPSQoY) | 3 |
| Zeev Sapir זאב ספיר | 53 | [▶](https://www.youtube.com/watch?v=PG3J8jPSQoY) [▶](https://www.youtube.com/watch?v=7YBB_shDLyY) | [▶](https://www.youtube.com/watch?v=OnEu3E6Ek9c) | 3 |
| Avraham Gordon אברהם גורדון | 54 | [▶](https://www.youtube.com/watch?v=k4TCP0e0b8E) [▶](https://www.youtube.com/watch?v=T75xRarjR1o) | [▶](https://www.youtube.com/watch?v=gnBXJn5qjAg) | 4 |
| Dr. Tibor Ferencz דר' טיבור פרנץ' | 54 | [▶](https://www.youtube.com/watch?v=Lz0vwO-A26I) | [▶](https://www.youtube.com/watch?v=T75xRarjR1o) | 4 |
| Prof. Gustave Gilbert פרופ' גוסטב גילברט | 55, 56, 57 | [▶](https://www.youtube.com/watch?v=AY_9635hmgs) [▶](https://www.youtube.com/watch?v=AckNUn4oSgI) [▶](https://www.youtube.com/watch?v=GzzhXx8nvCA) [▶](https://www.youtube.com/watch?v=HWVvhcuZumw) [▶](https://www.youtube.com/watch?v=aQxsYTOzz4o) | [▶](https://www.youtube.com/watch?v=cEoyAYN33jM) | 10 |
| Yoel Brand יואל ברנד | 56, 57, 59 | [▶](https://www.youtube.com/watch?v=HWVvhcuZumw) [▶](https://www.youtube.com/watch?v=nfBUpbziru8) [▶](https://www.youtube.com/watch?v=i0feUsBAkrM) [▶](https://www.youtube.com/watch?v=3Nw70szsQAc) | [▶](https://www.youtube.com/watch?v=aQxsYTOzz4o) [▶](https://www.youtube.com/watch?v=-vU4HyU4ypg) [▶](https://www.youtube.com/watch?v=C6HNayvD2ok) [▶](https://www.youtube.com/watch?v=aGbkR3WDFYc) | 9 |
| Hansi Brand האנזי בראנד | 58, 59 | [▶](https://www.youtube.com/watch?v=QFUOgOUhjYQ) [▶](https://www.youtube.com/watch?v=aGbkR3WDFYc) | [▶](https://www.youtube.com/watch?v=rqYY-GsGGE8) [▶](https://www.youtube.com/watch?v=3Nw70szsQAc) | 4 |
| Moshe Rosenberg משה רוזנברג | 60 |  | [▶](https://www.youtube.com/watch?v=210eLo-iNYM) [▶](https://www.youtube.com/watch?v=lAADC3DXCdc) | 2 |
| Dr. Arieh Breslauer דר' אריה ברסלאוור | 61 | [▶](https://www.youtube.com/watch?v=V4DGjgGrXAg) | [▶](https://www.youtube.com/watch?v=V68BrsoYauE) [▶](https://www.youtube.com/watch?v=jwjy5mxHg_4) | 4 |
| Aviva Flieschman אביבה פליישמן | 61 |  | [▶](https://www.youtube.com/watch?v=xKVvKqrZwAI) [▶](https://www.youtube.com/watch?v=jwjy5mxHg_4) | 4 |
| Henryk Zvi Zimerman הנריק צבי צימרמן | 62 | [▶](https://www.youtube.com/watch?v=wrtOYIn2ug0) |  | 3 |
| Lesley Gordon לזלי גורדון | 62 | [▶](https://www.youtube.com/watch?v=wrtOYIn2ug0) [▶](https://www.youtube.com/watch?v=v5-OXuQSPW4) | [▶](https://www.youtube.com/watch?v=SYbF04TaiCQ) | 3 |
| Abraham Levinsohn אברהם לוינסון | 63 | [▶](https://www.youtube.com/watch?v=XsHgKXc3Zgw) | [▶](https://www.youtube.com/watch?v=qGdAP-JTS2w) | 4 |
| Abraham Buchmann אברהם בוכמן | 63 | [▶](https://www.youtube.com/watch?v=XsHgKXc3Zgw) [▶](https://www.youtube.com/watch?v=qGdAP-JTS2w) |  | 4 |
| Israel Gutman ישראל גוטמן | 63 | [▶](https://www.youtube.com/watch?v=t-owjua_rvg) [▶](https://www.youtube.com/watch?v=80HldAGRIkw) |  | 4 |
| Joseph Reznik יוסף רזניק | 64 | [▶](https://www.youtube.com/watch?v=9-wOA8cUhRg) |  | 3 |
| Yacov Friedman יעקב פרידמן | 64 | [▶](https://www.youtube.com/watch?v=XGHeDQnj_5k) | [▶](https://www.youtube.com/watch?v=9-wOA8cUhRg) | 3 |
| Dov Freiberg דב פרייברג | 64 |  | [▶](https://www.youtube.com/watch?v=XGHeDQnj_5k) [▶](https://www.youtube.com/watch?v=fS5-6hlQ3rk) | 3 |
| Moshe Bahir משה בהיר | 65, 66 | [▶](https://www.youtube.com/watch?v=MeY08TTZcCo) | [▶](https://www.youtube.com/watch?v=qpZZPGzasn4) [▶](https://www.youtube.com/watch?v=Z1b2ssK7_qE) [▶](https://www.youtube.com/watch?v=aOAVyABzE9c) | 7 |
| Yacov Biskowitz יעקב ביסקוביץ | 65 | [▶](https://www.youtube.com/watch?v=qpZZPGzasn4) | [▶](https://www.youtube.com/watch?v=Z1b2ssK7_qE) | 3 |
| Michael Podchlewnik מיכאל פודחלבניק | 65 |  | [▶](https://www.youtube.com/watch?v=Z1b2ssK7_qE) | 3 |
| Mordechai Zurawski מרדכי ז'ורבסקי | 65 | [▶](https://www.youtube.com/watch?v=Z1b2ssK7_qE) |  | 3 |
| Shimon Srebrnik שמעון סרברניק | 66, 69 |  | [▶](https://www.youtube.com/watch?v=8K8F-9Fzc0Y) [▶](https://www.youtube.com/watch?v=nkUT0jXm8KA) | 5 |
| Yacov Vernik יעקב ויירניק | 66 | [▶](https://www.youtube.com/watch?v=7HMrOL03Shw) |  | 4 |
| Kalman Teigman קלמן טיגמן | 66, 69 |  | [▶](https://www.youtube.com/watch?v=7HMrOL03Shw) [▶](https://www.youtube.com/watch?v=-J8PGV2QKdg) [▶](https://www.youtube.com/watch?v=nkUT0jXm8KA) | 5 |
| Eliyahu Rosenberg אליהו רוזנברג | 66 |  | [▶](https://www.youtube.com/watch?v=-J8PGV2QKdg) [▶](https://www.youtube.com/watch?v=aOAVyABzE9c) | 4 |
| Abraham Lindwasser אברהם לינדווסר | 66 | [▶](https://www.youtube.com/watch?v=aOAVyABzE9c) |  | 4 |
| Dr. David Wdowinsky דר' דוד ודובינסקי | 67 | [▶](https://www.youtube.com/watch?v=s0ENIA4DZeQ) | [▶](https://www.youtube.com/watch?v=EYg-zdmZCLU) | 3 |
| Yehiel De-Nur (Ka-Tzetnik) יחיאל די-נור | 68 |  | [▶](https://www.youtube.com/watch?v=ETrlZ5s4F40) | 4 |
| Joseph Zalman Kleinman יוסף קליינמן | 68 |  | [▶](https://www.youtube.com/watch?v=ETrlZ5s4F40) | 4 |
| Yehuda Bacon יהודה בקון | 68, 69 | [▶](https://www.youtube.com/watch?v=FCzvHtnB9Ls) [▶](https://www.youtube.com/watch?v=ETrlZ5s4F40) | [▶](https://www.youtube.com/watch?v=QCEt4Ua-3n4) [▶](https://www.youtube.com/watch?v=SOovFbsGTTA) [▶](https://www.youtube.com/watch?v=nkUT0jXm8KA) | 5 |
| Alfred Oppenheimer אלפרד אופנהיימר | 68 | [▶](https://www.youtube.com/watch?v=ETrlZ5s4F40) | [▶](https://www.youtube.com/watch?v=SOovFbsGTTA) | 4 |
| Dr. Aharon Beilin דר' אהרון ביילין | 69 |  | [▶](https://www.youtube.com/watch?v=nkUT0jXm8KA) | 1 |
| Raya Cagan רעיה קגן | 70 |  | [▶](https://www.youtube.com/watch?v=SpIq_UgDY4w) [▶](https://www.youtube.com/watch?v=_SRjJDSO35M) | 4 |
| Esther Goldstein אסתר גולדשטיין | 70 |  | [▶](https://www.youtube.com/watch?v=8un0wvWDFbY) [▶](https://www.youtube.com/watch?v=_SRjJDSO35M) | 4 |
| Vera Alexander ורה אלכסנדר | 71 |  |  | 2 |
| Nahum Hoch נחום הוך | 71 |  | [▶](https://www.youtube.com/watch?v=O1o-YjIvjGk) | 2 |
| Gedalia Ben Zvi גדליה בן צבי | 71 | [▶](https://www.youtube.com/watch?v=O1o-YjIvjGk) [▶](https://www.youtube.com/watch?v=4rJDGL7ZsGs) |  | 2 |
| Dr. Mordehai Chen דר' מרדכי חן | 71 |  | [▶](https://www.youtube.com/watch?v=O1o-YjIvjGk) [▶](https://www.youtube.com/watch?v=4rJDGL7ZsGs) | 2 |
| Shalom Chulawski שלום חולבסקי | 73 | [▶](https://www.youtube.com/watch?v=NDR_Q8niBfY) [▶](https://www.youtube.com/watch?v=3K4eH3m17KA) |  | 4 |
| Aharon Choter Yishai אהרון חוטר ישי | 73 | [▶](https://www.youtube.com/watch?v=NDR_Q8niBfY) [▶](https://www.youtube.com/watch?v=3K4eH3m17KA) |  | 4 |
| Abraham Hadjaj אברהם חג'ג' | 74 | [▶](https://www.youtube.com/watch?v=4zdbMkr4nZQ) |  | 3 |
| Adolf Eichmann אדולף אייכמן | 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 86, 87, 88, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107 | [▶](https://www.youtube.com/watch?v=roRAx554aAY) [▶](https://www.youtube.com/watch?v=rAI6rTIuDBA) [▶](https://www.youtube.com/watch?v=McDUquULTxo) [▶](https://www.youtube.com/watch?v=z1bHvGIXmrg) [▶](https://www.youtube.com/watch?v=0atOYFenfqE) [▶](https://www.youtube.com/watch?v=_OReYdRoxs8) [▶](https://www.youtube.com/watch?v=0-4wbUjJGkw) [▶](https://www.youtube.com/watch?v=6NaoE8Na32Q) [▶](https://www.youtube.com/watch?v=i64-Vs5PX7I) [▶](https://www.youtube.com/watch?v=z_v9-xwkXC0) [▶](https://www.youtube.com/watch?v=WE-ftpCoflY) [▶](https://www.youtube.com/watch?v=RdT90nn29TY) [▶](https://www.youtube.com/watch?v=NyLmR5r6tOc) [▶](https://www.youtube.com/watch?v=3w3nYP_qsJE) [▶](https://www.youtube.com/watch?v=FO7Tot9LyFg) [▶](https://www.youtube.com/watch?v=l9WQ6v_ZB_U) [▶](https://www.youtube.com/watch?v=KCYxFT3obRc) [▶](https://www.youtube.com/watch?v=fbehU6VxT8U) [▶](https://www.youtube.com/watch?v=cqs3wIp6X0U) [▶](https://www.youtube.com/watch?v=oI3-rqmsTTM) [▶](https://www.youtube.com/watch?v=TOA47Ddu9Nc) [▶](https://www.youtube.com/watch?v=gkgoGJUtu9M) [▶](https://www.youtube.com/watch?v=dfdZ3IagUq4) [▶](https://www.youtube.com/watch?v=3sQkzyNn-0s) [▶](https://www.youtube.com/watch?v=ykTzOV2Frno) [▶](https://www.youtube.com/watch?v=oM2DlTkqH7E) [▶](https://www.youtube.com/watch?v=3lp3zH4N4d0) [▶](https://www.youtube.com/watch?v=7filNd1ZI1c) [▶](https://www.youtube.com/watch?v=CgV6QSc8PgQ) [▶](https://www.youtube.com/watch?v=l-vf0ZAMNmM) [▶](https://www.youtube.com/watch?v=Ut6fHiFebGk) [▶](https://www.youtube.com/watch?v=_6Q_-IHVqaM) [▶](https://www.youtube.com/watch?v=4wVVGlPNBpk) [▶](https://www.youtube.com/watch?v=71PgzOj3F5U) [▶](https://www.youtube.com/watch?v=i-ogRRA0dDk) [▶](https://www.youtube.com/watch?v=oLdcVWr3jY0) [▶](https://www.youtube.com/watch?v=4hKsxyuwMrg) [▶](https://www.youtube.com/watch?v=fnMTJtCoHl0) [▶](https://www.youtube.com/watch?v=L0oicxszIT8) [▶](https://www.youtube.com/watch?v=tBvj1q3ZzL8) [▶](https://www.youtube.com/watch?v=ZwSWFn-mXTo) [▶](https://www.youtube.com/watch?v=IepORxGxXik) [▶](https://www.youtube.com/watch?v=a4d2cCkx0Yw) [▶](https://www.youtube.com/watch?v=AzLLXrurifE) [▶](https://www.youtube.com/watch?v=YPuIcmvu6TI) [▶](https://www.youtube.com/watch?v=e5o0QuNEk08) [▶](https://www.youtube.com/watch?v=AVeet5wJPn8) [▶](https://www.youtube.com/watch?v=NjGSHdyhTdU) [▶](https://www.youtube.com/watch?v=S9HtW-c0Rvw) [▶](https://www.youtube.com/watch?v=zYDwG6pCvL4) [▶](https://www.youtube.com/watch?v=0QXpJcj1m30) [▶](https://www.youtube.com/watch?v=UYt4Dm_Ff5M) [▶](https://www.youtube.com/watch?v=n44yKbIkafg) [▶](https://www.youtube.com/watch?v=rUPGalgUNR0) [▶](https://www.youtube.com/watch?v=fTvB4J3eygQ) [▶](https://www.youtube.com/watch?v=1Rj9xie0ziY) [▶](https://www.youtube.com/watch?v=MQSm16eQgL4) [▶](https://www.youtube.com/watch?v=6OxzdzyUz7I) [▶](https://www.youtube.com/watch?v=52PWheyFnUE) [▶](https://www.youtube.com/watch?v=waqDuk18Nxk) [▶](https://www.youtube.com/watch?v=41Xcu2zHNGw) [▶](https://www.youtube.com/watch?v=_wSdvhUMlVQ) [▶](https://www.youtube.com/watch?v=TEFBzpfFH_E) [▶](https://www.youtube.com/watch?v=Lkjd_dGdNJ8) [▶](https://www.youtube.com/watch?v=e5-ASh9UJT8) [▶](https://www.youtube.com/watch?v=Ect2_T-sxgA) [▶](https://www.youtube.com/watch?v=WPiiyFOhgDs) [▶](https://www.youtube.com/watch?v=-RaStUiVWLU) [▶](https://www.youtube.com/watch?v=1T8N1E08i08) [▶](https://www.youtube.com/watch?v=6tp4CNjZ844) [▶](https://www.youtube.com/watch?v=SkAPiuslIJU) [▶](https://www.youtube.com/watch?v=kVl-RgFFQYg) [▶](https://www.youtube.com/watch?v=qKTqG64qe5c) [▶](https://www.youtube.com/watch?v=09pjioGqtyI) [▶](https://www.youtube.com/watch?v=QINo8s7RyDw) [▶](https://www.youtube.com/watch?v=htH6rUPLvjc) [▶](https://www.youtube.com/watch?v=Nnqh4wENxdM) [▶](https://www.youtube.com/watch?v=Aeehs7X6VRQ) [▶](https://www.youtube.com/watch?v=Rtk2VFIRTZM) [▶](https://www.youtube.com/watch?v=-HoYNCYntvM) [▶](https://www.youtube.com/watch?v=xVdK3LKx3ac) [▶](https://www.youtube.com/watch?v=aWHU3mMTQG4) [▶](https://www.youtube.com/watch?v=X-9aV9U7kwQ) [▶](https://www.youtube.com/watch?v=zWGTtW-Nuh8) [▶](https://www.youtube.com/watch?v=avMHVopb4FY) [▶](https://www.youtube.com/watch?v=6DfxSq3C8bw) [▶](https://www.youtube.com/watch?v=4je9v4Xh0Xg) [▶](https://www.youtube.com/watch?v=n6iM6CZotVg) [▶](https://www.youtube.com/watch?v=4TFCw7X2jB8) [▶](https://www.youtube.com/watch?v=xaNkrdzbHY4) [▶](https://www.youtube.com/watch?v=nHjwe5mssY8) [▶](https://www.youtube.com/watch?v=Yl40NtYgW9M) [▶](https://www.youtube.com/watch?v=lMxXgGC4Clw) [▶](https://www.youtube.com/watch?v=jbp9YxVxp_Y) [▶](https://www.youtube.com/watch?v=pjsskT-NtRw) [▶](https://www.youtube.com/watch?v=ZQ6OnW3v0Eg) [▶](https://www.youtube.com/watch?v=gB9qS7l-uq8) [▶](https://www.youtube.com/watch?v=aX7YVmknoLc) [▶](https://www.youtube.com/watch?v=6NTIe8LG7qY) [▶](https://www.youtube.com/watch?v=9aS3rb6thgc) [▶](https://www.youtube.com/watch?v=utSc1wkEilQ) [▶](https://www.youtube.com/watch?v=Q_1FrZgrMx4) [▶](https://www.youtube.com/watch?v=Uncat_SacTc) | [▶](https://www.youtube.com/watch?v=HMWP2Zpv4X8) [▶](https://www.youtube.com/watch?v=xIYj1yTm1-I) [▶](https://www.youtube.com/watch?v=7qzmVe38oRQ) [▶](https://www.youtube.com/watch?v=r6nwSwQKZ7E) [▶](https://www.youtube.com/watch?v=JrBpLR61u0s) [▶](https://www.youtube.com/watch?v=5gMyDc_unOg) | 110 |

106 of 110 witnesses have at least one tape named or estimated.

## Opening, closing, judgment and other proceedings

| Part | Sessions | Audio |
|---|---|---|
| Preliminary arguments on the court’s jurisdiction | 1–5 | [▶](https://www.youtube.com/watch?v=BON2YbzRIcs) [▶](https://www.youtube.com/watch?v=gQ6zUkXCMQ4) [▶](https://www.youtube.com/watch?v=12eUlrMSNag) [▶](https://www.youtube.com/watch?v=cfkRcJ5TBUo) [▶](https://www.youtube.com/watch?v=HK9r04faevg) [▶](https://www.youtube.com/watch?v=ksdusTtNWuU) [▶](https://www.youtube.com/watch?v=JD5pErdzkcw) [▶](https://www.youtube.com/watch?v=YJxPk2aQXIc) [▶](https://www.youtube.com/watch?v=CLyd_uX3Olc) [▶](https://www.youtube.com/watch?v=Ib1tptvLvCY) [▶](https://www.youtube.com/watch?v=dnNcYBxQMO8) [▶](https://www.youtube.com/watch?v=Vu9ZV0-6IFY) [▶](https://www.youtube.com/watch?v=L549feACpxk) [▶](https://www.youtube.com/watch?v=W_ZPfvS4pco) [▶](https://www.youtube.com/watch?v=UzAb9vXzGwM) |
| Arraignment and the Attorney General’s opening speech | 6 | [▶](https://www.youtube.com/watch?v=X1T_pxwDbHY) [▶](https://www.youtube.com/watch?v=G0EhtmCPu9M) [▶](https://www.youtube.com/watch?v=rOMmzWKkhLk) [▶](https://www.youtube.com/watch?v=SSrVJMLV4uw) [▶](https://www.youtube.com/watch?v=w_xfT9UZ9jg) [▶](https://www.youtube.com/watch?v=znldcnlq3Sw) [▶](https://www.youtube.com/watch?v=Nnq1KiCEiBU) [▶](https://www.youtube.com/watch?v=D2uzQcehH5I) [▶](https://www.youtube.com/watch?v=8N-Qrcyazuk) [▶](https://www.youtube.com/watch?v=dR4uLdcWQ5Q) |
| Closing speech for the prosecution (Hausner) | 110–113 | [▶](https://www.youtube.com/watch?v=Z6XdedsIjCQ) [▶](https://www.youtube.com/watch?v=0-J9w1tJKKw) [▶](https://www.youtube.com/watch?v=OAiD61Z2B1g) [▶](https://www.youtube.com/watch?v=10PkaEWjUF8) [▶](https://www.youtube.com/watch?v=dNI0-mcn65s) [▶](https://www.youtube.com/watch?v=_srCb1N76tM) [▶](https://www.youtube.com/watch?v=iShSlg2HVic) [▶](https://www.youtube.com/watch?v=y1YL5yRgcng) [▶](https://www.youtube.com/watch?v=ZlkIPcT1f2I) [▶](https://www.youtube.com/watch?v=vDOZCiUxwgA) [▶](https://www.youtube.com/watch?v=js0oP_Bx3V8) [▶](https://www.youtube.com/watch?v=ME7tsgOntDg) [▶](https://www.youtube.com/watch?v=qzMeKLO2dhA) [▶](https://www.youtube.com/watch?v=npknFCYXA2A) [▶](https://www.youtube.com/watch?v=e2PqWPf_wJo) [▶](https://www.youtube.com/watch?v=ppn6Fz0UXqY) [▶](https://www.youtube.com/watch?v=2t9vS3w1W3M) |
| Closing speech for the defence (Servatius) | 114 | [▶](https://www.youtube.com/watch?v=JbYMyAwnNOs) [▶](https://www.youtube.com/watch?v=2zS4sFKEBNo) [▶](https://www.youtube.com/watch?v=_xlY7PW6vag) [▶](https://www.youtube.com/watch?v=Vhb1IrX6grU) [▶](https://www.youtube.com/watch?v=e8amfKWsU4k) [▶](https://www.youtube.com/watch?v=hovBk25eMNM) [▶](https://www.youtube.com/watch?v=1WTIlYgFsUQ) [▶](https://www.youtube.com/watch?v=2fIMmec6x3U) [▶](https://www.youtube.com/watch?v=QK0itRml0TI) [▶](https://www.youtube.com/watch?v=mpSeR9KEhPg) [▶](https://www.youtube.com/watch?v=XrIswIwCsc4) [▶](https://www.youtube.com/watch?v=4J0KQwNNWRw) |
| The Judgment | 115 | [▶](https://www.youtube.com/watch?v=lAj3mxwSUjU) [▶](https://www.youtube.com/watch?v=F_w95S4kptk) [▶](https://www.youtube.com/watch?v=PhAU-np2zFM) [▶](https://www.youtube.com/watch?v=e8ksV6vw4qg) [▶](https://www.youtube.com/watch?v=rgeE21hrY40) [▶](https://www.youtube.com/watch?v=zI0nY319u6c) [▶](https://www.youtube.com/watch?v=dRL_HnKF2Fs) [▶](https://www.youtube.com/watch?v=MxSIDleyTAI) [▶](https://www.youtube.com/watch?v=Qv1y37kdNDI) [▶](https://www.youtube.com/watch?v=2sua03BM4VY) |
| Application for compensation | 119 | — |
| Arguments on the sentence | 120 | [▶](https://www.youtube.com/watch?v=db6BdVxd0Bg) [▶](https://www.youtube.com/watch?v=5zC9JDPRvG0) |
| The sentence | 121 | — |

## Recordings in trial order

| Session | Part | Media | Length | Witnesses | Title | Placed by |
|---|---|---|---|---|---|---|
| 1 | morning | film | 1:04:01 |  | [משפט אייכמן - ישיבה מספר 1 - ישיבת בוקר](https://www.youtube.com/watch?v=vONRz6zQHfc) | title |
| 1 | morning | film | 34:53 |  | [משפט אייכמן   ישיבה מספר 1   ישיבת בוקר](https://www.youtube.com/watch?v=lT52pOSMnr4) | title |
| 1 | morning | film | 1:04:26 |  | [משפט אייכמן - ישיבה מספר  1 - ישיבת בוקר](https://www.youtube.com/watch?v=xIpA8Vy8Zjo) | title |
| 1 | morning | film | 30:36 |  | [משפט אייכמן  ישיבה 1  ישיבת בוקר](https://www.youtube.com/watch?v=sbGtMnxv1TQ) | title |
| 1 | morning | film | 1:04:26 |  | [משפט אייכמן   ישיבה מספר  1   ישיבת בוקר](https://www.youtube.com/watch?v=QIXCDj76A44) | title |
| 1 | morning | film | 1:01:57 |  | [משפט אייכמן   ישיבה מספר 1   ישיבת בוקר](https://www.youtube.com/watch?v=87b8sxQQccI) | title |
| 1 | morning | film | 38:11 |  | [משפט אייכמן   ישיבה מספר 1   ישיבת בוקר](https://www.youtube.com/watch?v=zqyJT7hM2QE) | title |
| 1 | morning #1 | film | 51:47 |  | [משפט אייכמן   ישיבה מספר 1   ישיבת בוקר 1](https://www.youtube.com/watch?v=ThW7_DLr4CE) | title |
| 1 | morning #2 | film | 1:01:57 |  | [משפט אייכמן   ישיבה מספר 1   ישיבת בוקר 2](https://www.youtube.com/watch?v=va19IbfC4Rc) | title |
| 1 | morning #3 | film | 38:11 |  | [משפט אייכמן   ישיבה מספר 1   ישיבת בוקר 3](https://www.youtube.com/watch?v=0VXa-2OjTTY) | title |
| 1 |  | film | 18:48 |  | [משפט אייכמן 1](https://www.youtube.com/watch?v=doYQKuomNnY) | title |
| 1 |  | film | 1:41 |  | [משפט אייכמן 1](https://www.youtube.com/watch?v=uEM5BoERQVQ) | title |
| 1 |  #1 | audio | 1:00:40 |  | [משפט אייכמן ישיבה 1  הפתיחה 1](https://www.youtube.com/watch?v=BON2YbzRIcs) | title |
| 1 |  #3 | audio | 1:02:25 |  | [משפט אייכמן ישיבה 1  הפתיחה 3](https://www.youtube.com/watch?v=gQ6zUkXCMQ4) | title |
| 1 |  #4 | audio | 1:02:26 |  | [משפט אייכמן ישיבה 1  הפתיחה 4](https://www.youtube.com/watch?v=12eUlrMSNag) | title |
| 1 |  #6 | audio | 55:54 |  | [משפט אייכמן ישיבה 1  הפתיחה 6](https://www.youtube.com/watch?v=cfkRcJ5TBUo) | title |
| 2 |  #5 t5–7 | audio | 1:00:40 |  | [משפט אייכמן ישיבה 1  הפתיחה 5](https://www.youtube.com/watch?v=HK9r04faevg) | text (title says 1) |
| 2 |  | film | 7:01 |  | [משפט אייכמן 2](https://www.youtube.com/watch?v=DPPp3s8iG4U) | title |
| 2 |  | film | 9:59 |  | [משפט אייכמן  ישיבה מספר 2](https://www.youtube.com/watch?v=Xg5_XKxkkBE) | title |
| 3 | morning | audio | 42:59 |  | [ישיבה 3- בוקר. ערעור בביה"מ העליון 11- האוזנר ממשיך. ריבנטרופ מבקש אינפורמציה מאייכמן לקרא](https://www.youtube.com/watch?v=ksdusTtNWuU) | title |
| 3 | afternoon t78–78 | audio | 1:01:26 |  | [ישיבה 4- אחה"צ. המשך טעונו של האוזנר.(משיב לטענות טרומיות).](https://www.youtube.com/watch?v=JD5pErdzkcw) | text (title says 4) |
| 3 |  | film | 1:01:21 |  | [משפט אייכמן   ישיבה מספר 3+4   ישיבות](https://www.youtube.com/watch?v=CBbuPaZ788w) | title |
| 3 |  | audio | 59:28 |  | [משפט אייכמן ישיבה 3](https://www.youtube.com/watch?v=YJxPk2aQXIc) | title |
| 3 |  | audio | 1:00:24 |  | [משפט אייכמן- ישיבה 3](https://www.youtube.com/watch?v=CLyd_uX3Olc) | title |
| 3 |  | audio | 59:51 |  | [משפט אייכמן ישיבה מספר 3](https://www.youtube.com/watch?v=Ib1tptvLvCY) | title |
| 3 |  | film | 31:21 |  | [משפט אייכמן 3](https://www.youtube.com/watch?v=63tVX7hoYfg) | title |
| 3 |  | film | 1:01:21 |  | [משפט אייכמן   ישיבה מספר 3+4   ישיבות](https://www.youtube.com/watch?v=r3hA7yRMYL4) | title |
| 4 | morning/afternoon | audio | 13:33 |  | [ישיבה 4- אחה"צ. וגם ישיבה 5- בוקר 1-האוזנר מסיים טענותיו הטרומיות. הטענה של (התיאוריה של ק](https://www.youtube.com/watch?v=dnNcYBxQMO8) | title |
| 4 |  t17–23 | audio | 1:44:51 |  | [אייכמן בפני בית משפט בינלאומי למי נמסור את אייכמן לפולנים להונגרים יכולה לשפוט את איכמן רק](https://www.youtube.com/watch?v=Vu9ZV0-6IFY) | text |
| 4 |  | film | 6:54 |  | [משפט אייכמן 4](https://www.youtube.com/watch?v=gPkgZIp-tb8) | title |
| 5 | morning t66–66 | audio | 57:33 |  | [ישיבה 6-בוקר של ביהמ"ש (המשך) ב-10:00. תולדות המשטר הנאצי, מבנהו, מטרותיו ושטח פעולתו.](https://www.youtube.com/watch?v=L549feACpxk) | text (title says 6) |
| 5 | morning t71–71 | audio | 1:03:48 |  | [ישיבה 5-בוקר (10:15). סרוואציוס משיב-. הפרה בלתי מוגבלת של זכות ההבאה לדין-נוגדת את משפט ה](https://www.youtube.com/watch?v=W_ZPfvS4pco) | text+title |
| 5 | morning | film | 59:21 |  | [משפט אייכמן   ישיבה מספר 5   ישיבת בוקר](https://www.youtube.com/watch?v=yaAcPw7l9Cw) | title |
| 5 | morning | film | 59:21 |  | [משפט אייכמן   ישיבה מספר 5   ישיבת בוקר](https://www.youtube.com/watch?v=16dtpg5PBjk) | title |
| 5 |  t5–33 | audio | 57:39 |  | [ישראל. כל הליך שיפוט נגד אייכמן יהיה אם כן מעשה החורג מן החוק זאת נוכיח, אפילו אם הסנגור י](https://www.youtube.com/watch?v=UzAb9vXzGwM) | text |
| 5 |  | film | 24:49 |  | [משפט אייכמן 5](https://www.youtube.com/watch?v=97eF27XH0zI) | title |
| 6 | morning t35–35 | film | 53:27 |  | [משפט אייכמן   ישיבה מספר 6   ישיבת בוקר](https://www.youtube.com/watch?v=0g9dH0TSwo4) | text+title |
| 6 | morning | film | 1:05:25 |  | [משפט אייכמן - ישיבה מספר 6 - ישיבת בוקר](https://www.youtube.com/watch?v=HR8e9wc31OE) | title |
| 6 | morning | film | 18:24 |  | [משפט אייכמן   ישיבה מספר 6   ישיבת בוקר](https://www.youtube.com/watch?v=VgLanIIRSrY) | title |
| 6 | morning | audio | 1:00:12 |  | [ישיבה 6 -בוקר חלק שני 11:20. האוזנר- ממשיך בנאום התביעה. השלבים שבביצוע הפתרון הסופי של הע](https://www.youtube.com/watch?v=X1T_pxwDbHY) | title |
| 6 | morning | film | 41:50 |  | [משפט אייכמן   ישיבות מספר 6+7+8   ישיבת בוקר](https://www.youtube.com/watch?v=zjq_1q7unyU) | title |
| 6 |  t37–38 | audio | 1:02:40 |  | [. במשפט זה נדון את אייכמן. הנאשם והרי כמה פרטים אישיים על אייכמן. הוא נולד ב19- במארס 1906](https://www.youtube.com/watch?v=G0EhtmCPu9M) | text |
| 6 |  t43–54 | audio | 1:00:20 |  | [ואויב, אייכמן הרע הזה. לקראת הפתרון הסופי, החלו כבר לפני כן...](https://www.youtube.com/watch?v=rOMmzWKkhLk) | text |
| 6 |  t47–49 | audio | 59:29 |  | [רבים בעם הגרמני. מפיו של אייכמן עצמו נשמע כי תחילה היו ההוראות של אדולף אייכמן](https://www.youtube.com/watch?v=SSrVJMLV4uw) | text |
| 6 |  t44–58 | audio | 57:32 |  | [ארכיון המדינה/ משפט אייכמן המשך נאום הפתיחה  של האוזנר](https://www.youtube.com/watch?v=w_xfT9UZ9jg) | text |
| 6 |  t50–50 | audio | 52:33 |  | [נשקף המוות לא אגולל במשפט נגד אדולף אייכמן את כל היריעה של הועברו מיליונים לפי הוראות אייכ](https://www.youtube.com/watch?v=znldcnlq3Sw) | text |
| 6 |  t50–58 | audio | 57:32 |  | [של אדולף אייכמן ? IVB4. בראש המדור בהולנד עמדו שליחיו של אייכמן... פעולה עם אייכמן ומחלקתו](https://www.youtube.com/watch?v=Nnq1KiCEiBU) | text |
| 6 |  t52–53 | audio | 1:02:27 |  | [אייכמן- ישיבה 9 אחרי צהריים](https://www.youtube.com/watch?v=D2uzQcehH5I) | text (title says 9) |
| 6 |  t57–58 | audio | 44:57 |  | [אייכמן לפי משפט לאומי. רובם לא אומר דברים, נדחפים על ידי העומדים חשבון אחד פירושו מוות ל42](https://www.youtube.com/watch?v=8N-Qrcyazuk) | text |
| 6 | afternoon t57–57 | audio | 1:03:28 |  | [משפט אייכמן ישיבה 9- אחה"צ](https://www.youtube.com/watch?v=dR4uLdcWQ5Q) | text (title says 9) |
| 7 | afternoon | film | 1:01:18 |  | [משפט אייכמן   ישיבה מספר 7   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=SvavtlQS-M0) | title |
| 7 | afternoon | film | 1:00:46 |  | [משפט אייכמן   ישיבה מספר 7   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=xp1FkeiObJg) | title |
| 7 | afternoon | film | 1:01:18 |  | [משפט אייכמן   ישיבה מספר 7   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=3lJcfE-GO0Y) | title |
| 7 | afternoon #2 | film | 1:00:46 |  | [משפט אייכמן   ישיבה מספר 7   ישיבת אחר הצהריים 2](https://www.youtube.com/watch?v=xmFzrfkZpys) | title |
| 8 | morning | film | 1:01:13 |  | [משפט אייכמן - ישיבה מספר 8 - ישיבת בוקר](https://www.youtube.com/watch?v=pPXtrUAI5dM) | title |
| 8 | morning | film | 20:19 |  | [משפט אייכמן   ישיבה מספר 8   ישיבת בוקר](https://www.youtube.com/watch?v=IrDMjsN0McQ) | title |
| 8 | morning | film | 42:54 |  | [משפט אייכמן   ישיבה מספר 8   ישיבת בוקר](https://www.youtube.com/watch?v=MstTvsqIZ0k) | title |
| 8 | morning | film | 54:05 |  | [משפט אייכמן   ישיבה מספר 8   ישיבת בוקר](https://www.youtube.com/watch?v=GOuXrKoJVRA) | title |
| 9 | morning t109–110 | audio | 1:02:54 | Naftali Bar-Shalom ✓, Avner Less | [ישיבה 8-בוקר ((9:50-11:15. האוזנר ממשיך בנאום הפתיחה. ההשמדות בקוראטיה, סלובקיה, גרמניה, ב](https://www.youtube.com/watch?v=HJ5J71N0tGU) | text (title says 8) |
| 10 | morning t108–109 | audio | 1:00:48 | Avner Less ✓ | [ישיבה 10- בוקר. המשך הגשת הודאתו המוקלטת של אייכמן. (באמצע הסרט... והוראה במשטרה- סרט מוקל](https://www.youtube.com/watch?v=wCciZfv99k8) | text+title |
| 10 | morning t138–138 | audio | 1:02:56 | Avner Less ✓ | [ישיבה 10- בוקר. המשך הגשת הודאתו המוקלטת של אייכמן. רשם-נתן כהן. היועץ המשפטי ברשות בית המ](https://www.youtube.com/watch?v=R9hnwXhOjfc) | text+title |
| 10 | morning t213–214 | audio | 36:32 | Avner Less ✓ | [ישיבה 10- בוקר. המשך הגשת הודאתו המוקלטת של אייכמן. רשם-נתן כהן. לס כמה יהודים נשלחו על יד](https://www.youtube.com/watch?v=G1UHvs1O294) | text+title |
| 10 | morning | audio | 1:03:44 | Avner Less | [ישיבה 10- בוקר. המשך הגשת הודאתו המוקלטת של אייכמן במשטרה. רשם-נתן כהן](https://www.youtube.com/watch?v=WhkYja99nz4) | title |
| 11 | morning #34 t257–257 | audio | 1:04:51 | Avner Less ✓ | [ישיבה 11-בוקר. ענין גרינשפון בעברית (במקביל עם סרט 34). קטעים מתוך עיתון גרמני מצויר-מאמר ](https://www.youtube.com/watch?v=plv4CUcE82A) | text+title |
| 11 | morning t298–299 | audio | 11:57 | Avner Less ✓ | [ישיבה 11-בוקר. בקשות נוהליות של האוזנר מביהמ"ש לאישור הסלילים של ההקלטה ולהתאמתם להודאה בכ](https://www.youtube.com/watch?v=kQO5MIkZnBc) | text+title |
| 11 | morning | audio | 1:04:04 | Avner Less | [ישיבה 11-בוקר 9:50-9:00. המשך דבריו המקולטים של אייכמן במשטרה. לנדוי-החלטה 6. לס-ממשיך בעד](https://www.youtube.com/watch?v=Tfv5g8drhTs) | title |
| 11 | morning | audio | 1:03:20 | Avner Less | [ישיבה 11-בוקר 10:50-9:50. קטע שישי-הפתרון הסופי של שאלת היהודים לא היתה חוק הרייך אלא פקוד](https://www.youtube.com/watch?v=zni192z2YU8) | title |
| 11 | morning | audio | 1:04:25 | Avner Less | [ישיבה 11-בוקר 11:00-10:50 מיון המו"מ על יהודי הונגריה. אייכמן- מאשים את ההונגרים. קומיסרים](https://www.youtube.com/watch?v=HJrziKEawqs) | title |
| 11 | morning | film | 1:03:02 |  | [משפט אייכמן   ישיבת מספר 11   ישיבת בוקר](https://www.youtube.com/watch?v=8fsJxBgNG0o) | title |
| 12 | morning | audio | 1:02:53 | Avner Less | [ישיבה 12-בוקר. דברי התאור של ארי אבנר. המשך דברי אייכמן המוקלטים לפני חוקריו במשטרה.](https://www.youtube.com/watch?v=2OTOkIrAqc4) | title |
| 12 | morning | audio | 1:02:32 | Avner Less | [ישיבה 12-בוקר המשך חקירה נגדית של סרוואציוס.-הכוונה-האם התקימה השפעה בלתי מוחשית על הנאשם.](https://www.youtube.com/watch?v=Yok-By2i-PU) | title |
| 12 | morning | audio | 1:04:12 | Avner Less, Prof. Salo Baron | [ישיבה 12-בוקר המשך עדותו של בר-און. תאור הקהילות השונות באירופה. חילול בתי-קברות באירופה.](https://www.youtube.com/watch?v=3C9d1G7Lzek) | title |
| 13 | morning/afternoon | audio | 1:02:56 |  | [ישיבה 13-אחה"צ ישיבה 14-בוקר 25/4/61 סרוואציוס-ממשיך להגיש טענותיו נגד החוק האישי של אייכמ](https://www.youtube.com/watch?v=0HCSYEb7Xk4) | title |
| 13 | afternoon | audio | 22:14 |  | [ישיבה 13-אחה"צ. חקירה נגדית של בר-און,ע"י סרוואציוס (עברית). הסיבות לאנטישמיות בכל התקופות](https://www.youtube.com/watch?v=nMlAMZ5VHaM) | title |
| 13 |  | audio | 30:48 | Prof. Salo Baron | [ישיבה 13 המשך עדותו של בר-און. בובר-רוזנצוייג-סוקולוב וייצמן- בימי בן-צבי-בראשית התקופה.](https://www.youtube.com/watch?v=UuPtPuj3qm0) | title |
| 13 | afternoon | audio | 47:44 | Prof. Salo Baron | [ישיבה 13-אחה"צ המשך עדותו של בר-אור. האוזנר-תמונת החורבן, מספרים על אבדות עם ישראל בשואה.](https://www.youtube.com/watch?v=LtEFesYzYbk) | title |
| 13 | afternoon | audio | 1:04:33 |  | [ישיבה 13-אחה"צ. המשך חקירת השופטים את בר-און. הלוי(שואל)-בענין הפרוטוקולים של זקני ציון.](https://www.youtube.com/watch?v=kjAlFzR82-w) | title |
| 14 | morning/afternoon t102–109 | film | 44:09 |  | [משפט אייכמן   ישיבות 14+15   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=oD7ygZbLJDA) | title ⚠ text points to session 114 (4 matches); kept the title |
| 14 | morning/afternoon | film | 1:01:35 |  | [משפט אייכמן   ישיבות 14+20+21+24+27   ישיבות בוקר +אחר הצהריים](https://www.youtube.com/watch?v=6kBX0ma7dsU) | title |
| 14 | morning | audio | 58:04 | Zyndel Shmuel Grynszpan | [ישיבה 14-בוקר (הבאת מסמכים). אייכמן היה חסר מוסר וצונן-"אצחק שאקפץ לקבר עם 5 מליון יהודים"](https://www.youtube.com/watch?v=YcgPSXdRZDo) | title |
| 14 | morning | audio | 1:02:47 | Benno Cohen ✓, Zyndel Shmuel Grynszpan, Mordechai Eliezer Grynszpan | [ישיבה 14-בוקר הבאת עדים על פעולת הנאשם עד פרוץ המלחמה](https://www.youtube.com/watch?v=XA8jn7DXE_c) | title |
| 14 | morning | audio | 59:10 | Benno Cohen | [ישיבה 14-בוקר הבאת עדים ססקו דביר יו"ר ההסתדרות הציונית בברלין](https://www.youtube.com/watch?v=bIR9VdnCBuI) | title |
| 14 |  | film | 1:00:04 | Benno Cohen ✓ | [משפט אייכמן - ישיבות 14,16 ו-21](https://www.youtube.com/watch?v=7rad_mIkdeI) | title |
| 14 |  | film | 1:04:07 |  | [משפט אייכמן   ישיבה מספר 14+15](https://www.youtube.com/watch?v=6f6dV-TQqCc) | title |
| 15 |  t2–16 | audio | 15:55 | Benno Cohen ✓ | [משפט אייכמן- ישיבה מספר 15](https://www.youtube.com/watch?v=67rvJYbyj7k) | text+title |
| 15 |  t214–386 | audio | 44:08 | Benno Cohen ✓, Aharon Walter Lindenstrauss ✓ | [משפט אייכמן- ישיבה מספר 15](https://www.youtube.com/watch?v=0nUZiJdY_MU) | text+title |
| 15 |  t344–348 | audio | 32:30 | Benno Cohen ✓, Aharon Walter Lindenstrauss ✓ | [משפט אייכמן- ישיבה מספר 15](https://www.youtube.com/watch?v=Lid1IDCNd78) | text+title |
| 15 |  | audio | 16:38 | Benno Cohen | [משפט אייכמן ישיבה מספר 15](https://www.youtube.com/watch?v=tjVQEUdGKHU) | title |
| 15 | afternoon | audio | 15:55 | Benno Cohen ✓ | [ישיבה 15-אחה"צ. כהן בנו- ממשיך להעיד (1935).](https://www.youtube.com/watch?v=Ow7ojROvRUE) | title |
| 15 | afternoon | audio | 56:29 | Benno Cohen ✓, Aharon Walter Lindenstrauss | [ישיבה 15 אחה"צ. המשך עדותו של בנו כהן: החרפת היחס כלפי היהודים](https://www.youtube.com/watch?v=Qq3K9is1KK4) | title |
| 15 | afternoon | audio | 44:08 | Benno Cohen ✓, Aharon Walter Lindenstrauss ✓ | [ישיבה 15-אחה"צ. המשך עדותו של בנו כהן:(התחלה בסימול מקורי (49. חקירתו ע"י סרוואציוס.](https://www.youtube.com/watch?v=FCKeT9UkXYg) | title |
| 15 | afternoon | audio | 43:02 | Aharon Walter Lindenstrauss ✓, Benno Cohen | [ישיבה 15-אחה"צ. המשך עדותו של אהרון לינדנשטראוס.](https://www.youtube.com/watch?v=oXjEqHg3af4) | title |
| 16 | morning t9–101 | audio | 1:03:22 |  | [ישיבה 16-בוקר 9:00. לנדוי- מודיע על החלטת בית-המשפט בדבר הדו"ח של ויסלצני.](https://www.youtube.com/watch?v=ygCmYiCt6AE) | text+title |
| 16 | morning/afternoon t82–82 | film | 1:01:52 |  | [משפט אייכמן   ישיבות 16+17   ישיבות בוקר+ אחר הצהריים](https://www.youtube.com/watch?v=BFrlzBHl_Oc) | title ⚠ text points to session 114 (4 matches); kept the title |
| 16 | morning t93–93 | audio | 1:02:39 |  | [ישיבה 16-בוקר. האוזנר- דיון על קבלת מסמכים והעתקים עדות מוצהרת של הטל-האם לקבלה לפי ההנחיו](https://www.youtube.com/watch?v=1msCkfRan7A) | text+title |
| 16 | morning t343–343 | audio | 1:02:49 | Moritz Fleischman ✓ | [ישיבה 16-בוקר. חלק שני. הויכוח סביב הבאת עדים שהיו חברים בארגון עוין.](https://www.youtube.com/watch?v=Ukk2o_NknTE) | text+title |
| 16 | morning | audio | 1:01:41 | Moritz Fleischman ✓ | [ישיבה 16-בוקר. חלק שני.עדותו של מוריץ פליישמן- הובלנו על-ידי איש ס.ס. לאייכמן.](https://www.youtube.com/watch?v=QBjXCvHrHgY) | title |
| 17 | afternoon t165–165 | audio | 1:00:58 | Moritz Fleischman ✓, Dr. Franz Meyer | [ישיבה 17- אחה"צ 4:10. המשך בר אור הבאת עדים. היועץ המשפטי נתבקש לקבוע עמדה בדבר ליתן חסינו](https://www.youtube.com/watch?v=9pC8thhvWMM) | text+title |
| 17 | afternoon | audio | 1:02:47 | Moritz Fleischman ✓, Dr. Franz Meyer | [ישיבה 17-אחה"צ 5:05. המשך עדות מוריץ פליישמן סיום ללא חקירה נגדית.](https://www.youtube.com/watch?v=ukDdTjJtBkc) | title |
| 18 | morning t96–106 | audio | 1:02:25 |  | [ישיבה 18-בוקר. הגשת מסמכים. בר-אור מגיש. במיקרופילם "אלכסנדריה" האחרון.](https://www.youtube.com/watch?v=-uWYjhUhDR0) | text+title |
| 18 | morning t164–166 | audio | 1:03:20 |  | [ישיבה 18-בוקר. בר-אור מגיש מסמכים (המשך) סדרה של מסמכים הנוגעים לאוסטריה.](https://www.youtube.com/watch?v=zpeQIsran5o) | text+title |
| 18 | morning | audio | 41:47 |  | [ישיבה 18-בוקר 11:30. בר-אור- המשך הגשת מסמכים בקשר לאוסטריה הוצאת הנאשם בדבר ביקורו של איי](https://www.youtube.com/watch?v=qhnlDAnojUc) | title |
| 18 | morning/afternoon | film | 1:03:11 |  | [משפט אייכמן   ישיבות מספר 18+19   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=GNCBZ-UUP90) | title |
| 19 | morning t2–3 | audio | 1:03:33 | Dr. Paul Maerz, Vali Zimmet | [ישיבה 18-בוקר. 12:30. בר-אור- ממשיך בהבאת מסמכים למכתבים של אייכמן שכתב תוך כדי מלוי תפקיד](https://www.youtube.com/watch?v=z3fnrdsjl1U) | text (title says 18) |
| 19 | morning t444–462 | audio | 17:37 | Max Burger | [ישיבה 20-בוקר סרוואציוס ממשיך-סבור כי בית-המשפט רוצה לבדוק את הראיות בקפדנות גמורה.](https://www.youtube.com/watch?v=k1OM6g_LSkc) | text (title says 20) |
| 20 | morning t375–375 | audio | 1:04:32 | Dr. Jacob Kratky | [ישיבה 20-בוקר (המשך). האוזנר ממשיך להגיש מסמכים בדבר ההשמדה הפיזית](https://www.youtube.com/watch?v=f0h5RqYE8PU) | text+title |
| 20 | morning | audio | 44:55 | Ada Lichtman ✓ | [ישיבה 20-בוקר (עדות). עדות עדה ליכטמן פולין. תאור הטיפול של האזרחים והחיילים הגרמנים ביהוד](https://www.youtube.com/watch?v=ZUd-j41BOEE) | title |
| 20 | morning | audio | 1:04:20 | Dr. Jacob Kratky | [ישיבה 20-בוקר המשך עדותו של מקס גרובר. מחנה -ססנוביץ. סרוואציוס](https://www.youtube.com/watch?v=B4P91DaVlXM) | title |
| 20 | morning | audio | 59:26 | Dr. Jacob Kratky ✓ | [ישיבה 20-בוקר (המשך העדות של קרטקי) חזרו ללובלין. מתאר את גורל האחרים שנשארו בנקסו.](https://www.youtube.com/watch?v=YomLOLd3NeU) | title |
| 20 | morning | audio | 1:05:04 | Dr. Jacob Kratky | [ישיבה 20-בוקר לנדוי- החלטת בית-המשפט בקשר להצגת מסמכים](https://www.youtube.com/watch?v=2AGqLqhjsgk) | title |
| 20 | morning | film | 34:48 |  | [משפט אייכמן   ישיבה מספר 20   ישיבת בוקר](https://www.youtube.com/watch?v=10-ysLsEcfQ) | title |
| 21 | morning t0–2 | audio | 1:04:39 | Zvi Pachter | [ישיבה 21-בוקר. העד צבי פרוטר-מעיד באידיש- על פולין מתאר את הצעדה לחלנו.](https://www.youtube.com/watch?v=OSf4lphJhik) | text+title |
| 21 | morning t155–155 | audio | 1:04:45 | Yacov Gurfein ✓, Noach Zabludowicz ✓, Zvi Pachter | [ישיבה 21-בוקר. העד- יעקב גורפין-המשך עדותו (יוצא פולין, סנוק) גר בת"א. העד- נח זבלודוביץ](https://www.youtube.com/watch?v=f4QvYZ0K4Wg) | text+title |
| 21 | morning t616–628 | audio | 57:39 | Dr. Moshe Beisky ✓ | [משפט אייכמן  ישיבה 21 בוקר](https://www.youtube.com/watch?v=89RjicJD6M0) | text+title |
| 21 | morning | audio | 56:40 | Dr. Moshe Beisky | [ישיבה 21-בוקר המשך עדותו של הד"ר ביסקי, על תאור העבודה והתנאים במחנות.](https://www.youtube.com/watch?v=cllrRg62gZY) | title |
| 21 | morning | audio | 1:04:55 | Noach Zabludowicz ✓, Dr. Moshe Beisky | [ישיבה 21-בוקר. העד נח זבלודוביץ מצ'כנוב נשאל ע"י השופט. מ-6000 אנשי צ'כנוב נשארו כ10 נשים ](https://www.youtube.com/watch?v=emPOwvee-BE) | title |
| 21 | morning | film | 24:26 |  | [משפט אייכמן   ישיבות מספר 21+57+59+61+86   ישיבות בוקר](https://www.youtube.com/watch?v=qqfhasszRGw) | title |
| 21 |  t155–155 | audio | 1:04:45 | Yacov Gurfein ✓, Noach Zabludowicz ✓, Zvi Pachter | [משפט אייכמן- ישיבה 21](https://www.youtube.com/watch?v=ynwMJ2kXodM) | text+title |
| 21 |  t255–474 | audio | 1:04:55 | Yacov Gurfein ✓, Noach Zabludowicz ✓ | [משפט אייכמן- ישיבה 21](https://www.youtube.com/watch?v=HDgiE8LPjvs) | text+title |
| 22 |  | audio | 35:09 | Dr. Leon Wells | [חקלאות והתיישבות 22.07.2002 3371707](https://www.youtube.com/watch?v=119mhsnBRhA) | title |
| 22 |  | audio | 1:03:05 | Dr. Leon Wells | [חקלאות והתיישבות 22.07.2002 3371706](https://www.youtube.com/watch?v=fTHy1xbWPRY) | title |
| 22 | afternoon | audio | 49:31 | Dr. Leon Wells | [ישיבה 22-אחה"צ שעה 16:00. האוזנר- מגיש מסמכים. בוליטן פולני-ותרגומו לאנגלית.](https://www.youtube.com/watch?v=NVAuw-46eKc) | title |
| 22 | afternoon | audio | 57:05 | Dr. Leon Wells ✓ | [ישיבה 22-אחה"צ ד"ר ליאון וולס-ניו ג'רסי](https://www.youtube.com/watch?v=IHeccdhBKuM) | title |
| 23 | morning t200–221 | audio | 1:02:45 | Dr. Leon Wells ✓ | [ישיבה 23-בוקר. עדות של ד"ר וולס תיאור המרידה](https://www.youtube.com/watch?v=WaOFBvbgsIs) | text+title |
| 23 | morning | audio | 1:04:43 | Dr. Leon Wells | [ישיבה 23-בוקר. סרוואציוס -השגה נגד עדותו של העד האחרון](https://www.youtube.com/watch?v=b3sx32kwHX4) | title |
| 23 | morning | audio | 52:28 | Dr. Leon Wells | [ישיבה 23 בוקר הנרי גרוס העד היה צלם עתונאי לפני המלחמה ב 10 עתונים עבד במחלקה הסטטיסטית של](https://www.youtube.com/watch?v=yKDJOb3BZxw) | title |
| 23 | morning | audio | 1:03:50 | Dr. Leon Wells ✓ | [ישיבה 23-בוקר. עדות של ד"ר וולס החביא את שני אחיו(יעקב ואהרון) נלקחנו למחנות,(מחנה-ינובעקה](https://www.youtube.com/watch?v=AKy9VRzcTcM) | title |
| 23 | morning/afternoon | film | 36:48 | Dr. Leon Wells ✓, Henryk Ross ✓ | [משפט אייכמן   ישיבות 23+34   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=HSURSVnquds) | title |
| 23 | morning/afternoon | film | 1:00:05 | Dr. Leon Wells ✓, Henryk Ross ✓ | [משפט אייכמן   ישיבות 23+34   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=ploeocrR8X8) | title |
| 24 | afternoon t158–169 | audio | 1:01:10 | Ester Shilo ✓, Israel Carmel ✓, Henryk Ross | [ישיבה 24-אחה"צ. המשך עדותה של שרה מגטו לודג'.](https://www.youtube.com/watch?v=tszifhIe6w0) | text+title |
| 24 | afternoon t263–339 | audio | 45:50 | Dr. Joseph Buzminsky ✓, Ester Shilo, Israel Carmel | [ישיבה 24-אחה"צ. המשך עדותו של העד הנוסף מלודג'](https://www.youtube.com/watch?v=OdHuccy5Lqo) | text+title |
| 24 | afternoon | audio | 1:03:33 | Henryk Ross | [ישיבה 24- אחה"צ. המשך עדותו של הנרי גרוס (איש גטו לודג')](https://www.youtube.com/watch?v=b7z9D4nucxU) | title |
| 25 | morning t0–39 | audio | 1:05:03 | Zivia Lubetkin-Zuckerman ✓ | [משפט אייכמן ישיבה 25 בוקר](https://www.youtube.com/watch?v=y3gxxY2nOEc) | text+title |
| 25 | morning t101–287 | audio | 1:03:56 | Zivia Lubetkin-Zuckerman ✓, Yitzhak Zuckerman ✓ | [משפט אייכמו  ישיבה 25 בוקר המשך עדותה של צביה לובוטקין](https://www.youtube.com/watch?v=T9f2j8FG67U) | text+title |
| 25 | morning | audio | 34:50 | Yitzhak Zuckerman | [ישיבה 25-בוקר. החלטת ביהמ"ש- שמיעת עדות בגרמניה](https://www.youtube.com/watch?v=hpRN8fTlP8c) | title |
| 25 | morning | audio | 1:03:56 | Zivia Lubetkin-Zuckerman ✓, Yitzhak Zuckerman ✓ | [ישיבה 25-בוקר. צביה לובוטקין-המשך עדותה](https://www.youtube.com/watch?v=g2kEn72BLGo) | title |
| 25 | morning | audio | 56:15 | Zivia Lubetkin-Zuckerman ✓, Yitzhak Zuckerman ✓ | [ישיבה 25-בוקר. יצחק צוקרמן. מסמך גרמני המעיד על תפיסת אנשי המחתרת כיצד הגיע לוורשה](https://www.youtube.com/watch?v=3Tbdhg1GRfE) | title |
| 25 | morning | audio | 1:04:32 | Zivia Lubetkin-Zuckerman ✓, Yitzhak Zuckerman ✓ | [ישיבה 25-בוקר עדותו של יצחק צוקרמן](https://www.youtube.com/watch?v=7F8VfsZo6yY) | title |
| 25 | morning/afternoon | film | 58:53 | Zivia Lubetkin-Zuckerman ✓, Yitzhak Zuckerman ✓ | [משפט אייכמן   ישיבות 25+26   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=xHxSvZzWY5M) | title |
| 25 | morning/afternoon | film | 58:53 | Zivia Lubetkin-Zuckerman ✓, Yitzhak Zuckerman ✓ | [משפט אייכמן - ישיבות 25+26 - ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=I6COSwTfwI4) | title |
| 26 | afternoon | audio | 1:03:08 | Dr. Adolf Berman ✓, Rivka Kupper, Batsheva Rufeisen | [ISA-moc-IsraelBroadcast-0010sti.  משפט אייכמן ישיבה 26- אחה"צ.](https://www.youtube.com/watch?v=uRzPMOEao2U) | title |
| 26 | afternoon | film | 1:00:25 | Dr. Adolf Berman ✓, Baruch Duvdevani ✓, Rivka Kupper ✓, Batsheva Rufeisen ✓ | [משפט אייכמן   ישיבה מספר  26   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=Z6tvmW8yqX0) | title |
| 26 | afternoon | audio | 1:03:06 | Rachel Auerbach, Dr. Adolf Berman | [ישיבה 26-אחה"צ. מכתב בחתימת מילר המודיע שהוראות ביחס ליהודים יצאו ממחלקתו של אייכמן](https://www.youtube.com/watch?v=RnGVRqNaeKQ) | title |
| 26 | afternoon | audio | 31:20 | Dr. Adolf Berman | [ישיבה 26-אחה"צ. מכתב בחתימת מילר המודיע שהוראות ביחס ליהודים יצאו ממחלקתו של אייכמן](https://www.youtube.com/watch?v=JRWFpXauq0w) | title |
| 26 | afternoon | audio | 1:04:41 | Dr. Adolf Berman ✓, Baruch Duvdevani ✓, Rivka Kupper | [hשיבה 26-אחה"צ המשך עדותו של ד"ר ברמן ברוך דובדבני כיצד מצא את הכתבים שאספו וכתבו בימי ד"ר](https://www.youtube.com/watch?v=PPyZElki82E) | title |
| 27 | morning/afternoon t122–122 | film | 58:10 | Freida Mazia ✓, Dr. Mark Dworzecki ✓, Abba Kowner ✓ | [משפט אייכמן   ישיבות מספר 27+28   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=LNuBa5Zoi5I) | title ⚠ text points to session 114 (3 matches); kept the title |
| 27 | morning/afternoon t122–122 | film | 57:59 | Freida Mazia ✓, Dr. Mark Dworzecki ✓, Abba Kowner ✓ | [משפט אייכמן   ישיבות מספר 27+28   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=yrgFdjShp7I) | title ⚠ text points to session 114 (3 matches); kept the title |
| 27 | morning t604–648 | audio | 1:03:36 | Abba Kowner ✓ | [ישיבה 27 בוקר העד דר דבורזצקי סוף ישיבת הבוקר ועדות אבא קובנר](https://www.youtube.com/watch?v=W-H-j_pG2ck) | text+title |
| 27 | morning | audio | 1:00:17 | Abba Kowner | [ישיבה 27-בוקר סרוואציוס מעלה נקודה בקשר למסמך 9 המדובר בטיוטה שנערכה ביוזמת מילר](https://www.youtube.com/watch?v=j3b1p8BxU_E) | title |
| 27 | morning | audio | 1:02:24 | Abba Kowner ✓ | [ישיבה 27-בוקר. העד ד"ר דבורזצקי (גטו וילנה), חוקר השואה היה בוילנה בזמן המלחמה](https://www.youtube.com/watch?v=0cK2hp4xC2Q) | title |
| 27 |  t265–521 | audio | 1:03:36 | Dr. Mark Dworzecki ✓, Abba Kowner ✓ | [משפט אייכמן- ישיבה 27](https://www.youtube.com/watch?v=p8l8-MeGC4g) | text+title |
| 27 |  | film | 38:49 |  | [משפט אייכמן   ישיבה מספר 27](https://www.youtube.com/watch?v=BFO5s_i1b90) | title |
| 27 |  | audio | 1:02:24 | Abba Kowner | [משפט אייכמן-מספר ישיבה 27](https://www.youtube.com/watch?v=jclMn5Akiw8) | title |
| 27 |  | audio | 1:01:07 | Abba Kowner ✓, Dr. Mark Dworzecki | [משפט אייכמן-ישיבה 27](https://www.youtube.com/watch?v=obisSdvM0QM) | title |
| 27 |  | audio | 1:01:07 | Abba Kowner ✓, Dr. Mark Dworzecki | [ישיבה 27 המשך עדות של אבא קובנר](https://www.youtube.com/watch?v=8AXf9bf2YFM) | title |
| 28 | afternoon t467–467 | audio | 26:18 | Dr. Aharon Peretz | [ישיבה 28-אחה"צ. האוזנר- אנשים שהומתו ע"י חיילי קומנדו ליטאים. מסמך-765-(הצעת רוזנברג)](https://www.youtube.com/watch?v=k8J0aXyZm1M) | text+title |
| 28 | afternoon | audio | 1:01:46 | Dr. Aharon Peretz ✓, Abraham Karassik | [ישיבה 28-אחה"צ.המשך עדות של אברהם קראסיק (ביאליסטוק)](https://www.youtube.com/watch?v=LyEZ9SZZkfo) | title |
| 28 | afternoon | audio | 38:41 | Abraham Karassik, Dr. Aharon Peretz | [ישיבה 28-אחה"צ. קובנה- התנהגות הילדים (תאור רפואי של הילדים)](https://www.youtube.com/watch?v=hh7ba7Kw3ns) | title |
| 29 | morning | audio | 1:04:43 | Eliezer Karstadt | [ישיבה 29-בוקר. סרוואציוס-מעלה התנגדות למסמכים שהוגשו אתמול. העד אליעזר קרשטט (מריגה)](https://www.youtube.com/watch?v=DnHDiD-U_7w) | title |
| 29 | morning | audio | 1:04:32 | Abraham Aviel ✓, Eliezer Karstadt | [ישיבה 29-בוקר. מספר על תחילת תנועת המחתרת](https://www.youtube.com/watch?v=5J5obvd350I) | title |
| 29 | morning | audio | 1:04:39 | Haim Behrendt | [ישיבה 29-בוקר. האוזנר- מצביע על עדה שקיבלה התקפת לב ואינה יכולה להופיע](https://www.youtube.com/watch?v=0cL3r95ZaaE) | title |
| 29 | morning | film | 1:01:26 | Abraham Aviel ✓ | [משפט אייכמן   ישיבה מספר 29   ישיבת בוקר](https://www.youtube.com/watch?v=WdMNM8TKUbk) | title |
| 29 | morning | film | 57:38 |  | [משפט אייכמן ישיבה מספר 29   ישיבת בוקר](https://www.youtube.com/watch?v=yaMXaDq6Aac) | title |
| 30 | morning t193–337 | audio | 1:04:17 | Shmuel Horowitz ✓, Rivka Yoselevska ✓, Leanna Neumann | [ישיבה 30-הבוקר. שמואל הורביץ- המשיך תאור האקציה. תאור חורבן הגטו לאחר האקציה רבקה יוסלבסקה](https://www.youtube.com/watch?v=mImxWSJYtmI) | text+title |
| 30 | morning t381–382 | audio | 1:04:33 | Rivka Yoselevska ✓, Shmuel Horowitz | [ישיבה 30-בוקר המשך עדותה של רבקה יוסלבסקה -תאור איסוף הילדים שנשארו בחיים והריגתם](https://www.youtube.com/watch?v=V1sn6n9sIOo) | text+title |
| 30 | morning/afternoon | film | 36:20 |  | [משפט אייכמן   ישיבות מספר 30+31   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=Gym3jLhdRfM) | title |
| 31 | afternoon t41–41 | audio | 1:04:39 |  | [ישיבה 31-אחה"צ. האוזנר- מסמכים המעידים על הקשר בין הנאשם למעשים שנעשו בפולין.](https://www.youtube.com/watch?v=G1wOvi9M-tg) | text+title |
| 31 | afternoon t143–143 | audio | 55:35 |  | [ישיבה 31-אחה"צ. גבריאל בך-ממשיך בהבאת מסמכים. )](https://www.youtube.com/watch?v=_RXvJM3TDuM) | text+title |
| 32 | morning | audio | 1:04:38 | Dr. George Wellers | [ישיבה 32-בוקר. גבי בך-ממשיך עדות הצרפתי, המצוד החשוב הראשון במאי 1944](https://www.youtube.com/watch?v=aJEzo0kTn54) | title |
| 32 | morning | audio | 58:42 | Dr. George Wellers | [ישיבה 32-בוקר המשך העד הצרפתי וולר. דרנסי היה מחנה ליהודים, משלוחי הילדים, תאור תנאי החיים](https://www.youtube.com/watch?v=Dxhz4qSKn_4) | title |
| 32 | morning | audio | 1:04:10 | Dr. George Wellers | [ישיבה 32-בוקר. המשך עדותו של וולר. ראה רטקה פעמים רבות בפאריס](https://www.youtube.com/watch?v=ZLF68EFIb3o) | title |
| 32 | morning | audio | 1:03:10 | Dr. George Wellers | [ישיבה 32-בוקר. המשך עדותו של וולר. גורלו של רנה בלום, כתב ספר ב- 1956 " מדרנסי ועד לאושביץ](https://www.youtube.com/watch?v=1V9DTKZ19Pg) | title |
| 32 | morning/afternoon | film | 57:31 |  | [משפט אייכמן   ישיבות מספר 32+33   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=YV3fUWjwyv0) | title |
| 32 | morning | film | 22:39 |  | [משפט אייכמן   ישיבה מספר 32+38+39   ישיבות בוקר](https://www.youtube.com/watch?v=ioqiTZQTcmo) | title |
| 33 | afternoon t72–72 | audio | 1:03:29 |  | [ישיבה 33-אחה"צ. גבריאל בך ממשיך להגיש מסמכים על יהודי צרפת.](https://www.youtube.com/watch?v=ToTxsAjyEfc) | text+title |
| 33 | afternoon t194–195 | audio | 53:21 |  | [ישיבה 33-אחה"צ. גבריאל בך ממשיך להגיש מסמכים על יהודי צרפת. השופט הלוי](https://www.youtube.com/watch?v=Svhb6uNR7Ws) | text+title |
| 34 | morning t103–103 | audio | 1:04:36 | Dr. Josef Melkmann-Michman ✓ | [ישיבה 34 בוקר. המשך - פעולות הרעב היהודי בהולנד. תאור ארגון המשלוחים למזרח, התנאים במחבוא,](https://www.youtube.com/watch?v=8ap6JgSWiNY) | text+title |
| 34 | morning t450–452 | audio | 1:05:28 | Dr. Josef Melkmann-Michman | [ישיבה 34-בוקר. גבריאל בך- מגיש מסמכים המוכיחים את הקשר שבין עדותו של ד"ר מלקמן לבין הנאשם](https://www.youtube.com/watch?v=e2-8EYu1jkc) | text+title |
| 34 | morning | audio | 53:02 | Dr. Josef Melkmann-Michman | [ישיבה 34-בוקר. גבי בך ממשיך בהצגת מסמכים ברנבורג- היהודים אולצו לשיר שם (בבלגיה) רכבת המוו](https://www.youtube.com/watch?v=S0rL7itr4vg) | title |
| 34 | morning | audio | 1:04:35 | Dr. Josef Melkmann-Michman | [ישיבה 34-בוקר. המשך עדותו של ד"ר מלקמן. תיפקודיו של הועד היהודי, פגישה עם קסטנר](https://www.youtube.com/watch?v=67GXIDf22_s) | title |
| 34 | afternoon | film | 1:01:02 |  | [משפט אייכמן   ישיבות מספר 34+35   ישיבות אחר הצהריים](https://www.youtube.com/watch?v=G-5FNsyvks4) | title |
| 35 | afternoon | audio | 1:04:15 | Werner David Melchior | [ישיבה 35-אחה"צ גבריאל בך- מסמכים על חורבן יהדות הולנד](https://www.youtube.com/watch?v=OsaguBt_qTY) | title |
| 36 | morning t211–263 | audio | 1:04:49 | Henriette Samuel, Hulda Campagnana | [ישיבה 36-בוקר. גבריאל בך מגיש מסמכים על יהודי נורבגיה](https://www.youtube.com/watch?v=i8xORvzQEDc) | text+title |
| 36 | morning | audio | 1:05:00 | Henriette Samuel ✓ | [ישיבה 36-בוקר. המשך ענין הצהרת מילנר](https://www.youtube.com/watch?v=rjnVLn7KwiU) | title |
| 36 | morning/afternoon | film | 1:04:59 |  | [משפט אייכמן   ישיבות מספר 36+37   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=EdCIWj1m3G8) | title |
| 36 |  t211–295 | audio | 1:04:26 | Hulda Campagnana ✓, Henriette Samuel | [משפט אייכמן - ישיבה 36](https://www.youtube.com/watch?v=iHyBVCHJJ5Q) | text+title |
| 37 |  t344–415 | audio | 44:45 | Hildegard Henschel | [משפט אייכמן - ישיבה 37](https://www.youtube.com/watch?v=Kup3UYApaNg) | title ⚠ text points to session 36 (4 matches); kept the title |
| 37 | afternoon | audio | 45:13 | Hildegard Henschel | [ישיבה 37-אחה"צ ד"ר קמסנינו בת פרופ' קאסוטו](https://www.youtube.com/watch?v=0m84jw4Ar9s) | title |
| 37 | afternoon | audio | 32:22 |  | [ישיבה 37-אחה"צ. ברונר הוזמן כי בגרמניה המשלוחים הלכו לאיטם](https://www.youtube.com/watch?v=wxkcSJ9JgPM) | title |
| 37 | afternoon | audio | 1:01:25 | Hildegard Henschel | [ישיבה 37-אחה"צ. החלטה מ"ס 25 מגישים מסמך מאיטליה כראיה](https://www.youtube.com/watch?v=6enwyw4JgPg) | title |
| 37 | afternoon | audio | 1:02:06 | Hildegard Henschel ✓ | [ישיבה 37-אחה"צ. בר-אור ממשיך להגיש מסמכים על גורל יהודי ברלין](https://www.youtube.com/watch?v=LdLeYaeNyrE) | title |
| 38 | morning t342–440 | audio | 1:03:10 | Mordechai Ansbacher ✓ | [ישיבה 38 בוקר העד מרדכי אנסבכר  בגיל 14 יוצא לעבודה  במחנה איסוף היהודים מצב היהודים בטריז](https://www.youtube.com/watch?v=WGmPjfsoFFQ) | text+title |
| 38 | morning t621–621 | audio | 1:02:56 | Mordechai Ansbacher | [ישיבה 38-בוקר 11:30. בר-אור ממשיך להגיש מסמכים](https://www.youtube.com/watch?v=S8hpwW9c07A) | text+title |
| 38 | morning t707–707 | audio | 34:58 |  | [ישיבה 38-בוקר 12:30. סרוואציוס- הערה לפרוש מסמך שבר-אור מגיש](https://www.youtube.com/watch?v=jTD_bGF7M4c) | text+title |
| 38 | morning | audio | 1:03:09 | Mordechai Ansbacher ✓ | [ישיבה 38-בוקר. העד מרדכי אנסבכר- בגיל 14 יוצא לעבודה, במחנה איסוף היהודים](https://www.youtube.com/watch?v=QrRmaNGW3Vc) | title |
| 38 | morning | audio | 59:11 | Mordechai Ansbacher ✓ | [ישיבה 38-בוקר 10:00. העד מרדכי אנסבכר- ממשיך בעדותו](https://www.youtube.com/watch?v=7koX2qZlgAc) | title |
| 38 | morning | audio | 1:03:05 |  | [ישיבה 38-בוקר.-ברור בדבר הגשת הצהרות בכתב של אנשים שנמצאים בחו"ל](https://www.youtube.com/watch?v=-etZt_sv8xc) | title |
| 38 | morning | film | 49:38 |  | [משפט אייכמן   ישיבה מספר 38   ישיבת בוקר](https://www.youtube.com/watch?v=wa2udl70Bpg) | title |
| 38 | morning | audio | 59:11 | Mordechai Ansbacher ✓ | [ישיבה 38 בוקר 1000 העד מרדכי אנסבכר  ממשיך בעדותו רשמיו ממחנה](https://www.youtube.com/watch?v=0GYSiXXpL_Y) | title |
| 39 | morning t91–334 | audio | 59:47 | Judge Michael Musmanno ✓ | [ישיבה 39-בוקר המשך עדותו של השופט מוסמנו](https://www.youtube.com/watch?v=s6Qprz1e4rE) | text+title |
| 39 | morning | audio | 1:04:21 | Judge Michael Musmanno | [ישיבה 39-בוקר תשובת סרוואציוס לדברי האוזנר החלטת בית-המשפט- התר למתן העדות בהסתיגויות](https://www.youtube.com/watch?v=bssx-ULGOwY) | title |
| 39 | morning | film | 55:52 |  | [משפט אייכמן   ישיבה מספר 39+40   ישיבת בוקר](https://www.youtube.com/watch?v=uH4gUphSIdA) | title |
| 40 | afternoon t182–182 | audio | 31:50 | Judge Michael Musmanno ✓ | [ישיבת 40-אחה"צ. המשך עדות השופט מוסמן הלוי-בחקירתך בקשר לימיו האחרונים של היטלר, האם מילר ](https://www.youtube.com/watch?v=BCYTspJQlAQ) | text+title |
| 40 | afternoon | audio | 1:04:12 | Judge Michael Musmanno | [ישיבה 40-אחה"צ. העד- (השופט-מוסמנו) גנרל קולר ראש החיל האויר, היין יוסט](https://www.youtube.com/watch?v=IQilnAvZ-n4) | title |
| 40 | afternoon | audio | 1:05:28 | Judge Michael Musmanno | [ישיבה 40-אחה"צ. פרנק אמר לעד באיטלקית כי היה יורה בהיטלר, ויום אחר היה יוצא להגן על היטלר ](https://www.youtube.com/watch?v=EMWSpWkI1PI) | title |
| 41 | morning | audio | 46:45 | Ernst Grueber ✓ | [ישיבה 41-בוקר העד גרובר- בלשכה המרכזית של הגסטאפו הוזהר העד שיפסיק את פעולתו לטובת היהודים](https://www.youtube.com/watch?v=QGffTjn30GM) | title |
| 41 | morning | audio | 1:03:49 | Ernst Grueber ✓ | [ישיבה 41-בוקר העד היינרך גרובר? קיימתי קשר עם הארגון הכללי (היהודי) בגרמניה לפני פרוץ המלח](https://www.youtube.com/watch?v=TbyE_5B3sbw) | title |
| 41 | morning | audio | 1:05:19 | Ernst Grueber | [ישיבה 41-בוקר גבריאל בך מגיש רשימת מצהירים באישור ביהמ"ש](https://www.youtube.com/watch?v=KHkkV7klAhY) | title |
| 41 | morning | audio | 1:04:48 | Ernst Grueber ✓ | [ישיבה 41-בוקר יום ג' המשך עדות גרובר- העד נלקח לניסוי שנערך ע"י ד"ר ראשר](https://www.youtube.com/watch?v=USmkXPR0-1M) | title |
| 41 | morning/afternoon | film | 1:04:13 |  | [משפט אייכמן   ישיבות מספר 42+41   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=VH3YaqJtKzk) | title |
| 41 | morning | film | 1:03:35 |  | [משפט אייכמן   ישיבה מספר 41   ישיבת בוקר](https://www.youtube.com/watch?v=5-lyjXqort8) | title |
| 41 | morning/afternoon | film | 43:46 |  | [משפט אייכמן   ישיבות מספר 41+51+53+81+86   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=Afk-pSGBedA) | title |
| 41 |  | film | 57:44 |  | [משפט אייכמן   ישיבה מספר 41](https://www.youtube.com/watch?v=-A9_6daZyOA) | title |
| 42 | afternoon t62–69 | audio | 52:50 | Ernst Grueber ✓, Charlotte Salzberger | [ישיבה 42-אחה"צ.עדותו של גרובר. האם הצלחת להשיג עזרה ממשרת להצלת יהודים מהכנסיה הקתולית](https://www.youtube.com/watch?v=E054CUtksbo) | text+title |
| 42 | afternoon | audio | 1:03:28 | Ernst Grueber ✓ | [ישיבה 42-אחה"צ יום ג' המשך חקירתו של העד גרובר ע"י סרוואציוס](https://www.youtube.com/watch?v=VDxfATDjubk) | title |
| 42 |  | film | 1:04:28 |  | [משפט אייכמן   ישיבה מספר 42   ישיבת צהריים](https://www.youtube.com/watch?v=6ick1s8Qp14) | title |
| 43 | morning t58–83 | audio | 1:00:25 |  | [ישיבה 43-בוקר הגשת מסמכים הרכוש שהושאר ליהודים פרוט החרמת רכוש היהודים](https://www.youtube.com/watch?v=36rmHu8gejY) | text+title |
| 43 | morning t186–186 | audio | 58:36 |  | [ישיבה 43-בוקר 10:12. מברק של אייכמן למברקי ההגירה](https://www.youtube.com/watch?v=IJIVP3zxRBc) | text+title |
| 43 | morning t270–272 | audio | 1:04:41 |  | [ישיבה 43-בוקר. עובר לישיבה 44 הציר מתאילנד מעסיק יהודי הורשברג](https://www.youtube.com/watch?v=UwTSkPtUq2Q) | text+title |
| 43 | afternoon t0–2 | audio | 1:03:00 |  | [ישיבה43אחה"צ יום ג' המשך עדותה של הגברת זלצברגר תאור עונשים גופניים](https://www.youtube.com/watch?v=Qj6t9Pk-jw8) | text+title |
| 43 |  t0–2 | audio | 1:03:00 |  | [משפט אייכמן 43](https://www.youtube.com/watch?v=VF0sHrv176U) | text+title |
| 43 |  | film | 58:56 |  | [משפט אייכמן    ישיבה מספר 43   ישיבת צהריים](https://www.youtube.com/watch?v=3jQgxnqnw1E) | title |
| 44 | morning t54–55 | audio | 1:04:25 |  | [ישיבה44-בוקר (המשך הסרט מאתמול) גבריאל בך מגיש מסמכים](https://www.youtube.com/watch?v=c8V1sKhCPAU) | text+title |
| 44 | morning t270–272 | audio | 1:04:27 | Ernst Recht ✓ | [ישיבה 44-בוקר. גבריאל בך ממשיך בהגשת מסמכים. העד רשט](https://www.youtube.com/watch?v=UWGjQZkrznQ) | text+title |
| 44 | morning | audio | 1:05:15 | Ernst Recht ✓ | [ישיבה 44-בוקר. גבריאל בך מגיש מסמכים. על הגשת המסמך של הצלב האדום הגרמני](https://www.youtube.com/watch?v=j2oOybKSgkE) | title |
| 44 | morning | film | 1:02:11 | Ernst Recht ✓ | [משפט אייכמן   ישיבות מספר 44+45   ישיבות בוקר](https://www.youtube.com/watch?v=Em9HgX-JtBw) | title |
| 44 |  t54–62 | audio | 1:04:25 |  | [משפט אייכמן ישיבה 44](https://www.youtube.com/watch?v=bBz2hs-lRcI) | text+title |
| 45 |  t2–3 | audio | 1:04:52 | Witzlaw Diamant | [אב בית הדין אני פותח את הישיבה הארבעים וחמש של המשפט](https://www.youtube.com/watch?v=LHNR2uKYqsc) | text |
| 45 | afternoon | audio | 1:04:43 | Witzlaw Diamant ✓ | [ישיבה 45-אחה"צ. המשך עדותו של ויטסלב דיאמנט](https://www.youtube.com/watch?v=nXvuZYWq3p4) | title |
| 45 | afternoon | audio | 1:04:25 | Witzlaw Diamant ✓, Adolf Engelstein | [ישיבה 45-אחה"צ. בר-אור מגיש מסמכים-טרזין. העד ויטסלב דיאמנט עובד בחשמל בטרזין](https://www.youtube.com/watch?v=tsK4ZxXUiTw) | title |
| 45 | afternoon | audio | 1:04:56 | Witzlaw Diamant, Adolf Engelstein | [ישיבה 45-אחה"צ. המשך שאלות השופט רווה ותשובות העד](https://www.youtube.com/watch?v=3u0QSPBa3so) | title |
| 46 | morning t362–363 | audio | 58:50 | Alexander Arnon ✓ | [ישיבה 46-בוקר. המשך עדותו של העד ארמון (על קרואטיה)](https://www.youtube.com/watch?v=6RYwNUBokpQ) | text+title |
| 46 | morning | audio | 58:50 | Alexander Arnon | [ישיבה 46-בוקר. בר-אור מגיש מסמכים. כנראה טעות בתאריך](https://www.youtube.com/watch?v=JZ-PS68PiWA) | title |
| 46 | afternoon t195–195 | audio | 1:04:40 | Alexander Arnon ✓, Hinko Zaltz | [ישיבה 45-אחה"צ. המשך העדות של ד"ר זלס (רופא)](https://www.youtube.com/watch?v=uv46bU7UMJw) | text (title says 45) |
| 46 |  | film | 48:06 |  | [משפט אייכמן   ישיבה מספר 46](https://www.youtube.com/watch?v=J0xuDyYXAeA) | title |
| 47 | afternoon t26–58 | audio | 1:04:11 |  | [ישיבה 47-אחה"צ.מסמך בדבר גרוש מיוגסלביה (מקרואטיה-2000 יהודים)](https://www.youtube.com/watch?v=WGLKCRiznpk) | text+title |
| 47 | afternoon t172–172 | audio | 1:02:00 | Yitzhak Nehama | [ישיבה 47-אחה"צ. עובר לפרשת יוון. יומנו של עו"ד תושב סלוניקי](https://www.youtube.com/watch?v=RzvW_9BXj8o) | text+title |
| 47 | afternoon | audio | 1:01:35 | Yitzhak Nehama | [ישיבה 47-אחה"צ. עדותו של יצחק רחמים. נשלח לעבודת כפיה בשדה תעופה צבאי גרמני](https://www.youtube.com/watch?v=SxZPb1q6qTs) | title |
| 47 | afternoon | film | 1:01:05 | Yitzhak Nehama ✓ | [משפט אייכמן   ישיבה מספר 47   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=oJTaBH58LQ4) | title |
| 48 | morning | audio | 1:05:49 | Perla Mark | [ישיבה 48-בוקר. פרשת יהודי רומניה. פרלה מארק-עדות. בעלה המנוח רב ראשי מ- 1941-1926.](https://www.youtube.com/watch?v=MHrugcjhCjY) | title |
| 48 | morning | audio | 1:00:48 | Dr. Theodor Lowenstein | [ישיבה 48-בוקר.גבריאל בך מגיש דו"חות על רומניה- ריכטר לנאשם-פירוק האירגונים הציוניים.](https://www.youtube.com/watch?v=i4Ar_rsnL04) | title |
| 48 | morning/evening | audio | 1:02:36 | Dr. Theodor Lowenstein | [ישיבה 48-בוקר. התערבות שגרירויות : שוויץ שוודיה, תורכיה, צלב האדום.](https://www.youtube.com/watch?v=rNvNDXtNybs) | title |
| 48 | morning/afternoon | film | 1:02:08 | Perla Mark ✓, Dr. Theodor Lowenstein ✓ | [משפט אייכמן   ישיבות מספר 48+49   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=iMaUrVhVLO0) | title |
| 49 | afternoon t99–107 | audio | 1:01:02 | Dr. Ernst Abeles ✓ | [ישיבה 49-אחה"צ. גבריאל בך מגיש מסמכים ועדויות על שואת סלובקיה. עדותו של ד"ר אבלס ארנסט](https://www.youtube.com/watch?v=91iFVcrOByY) | title ⚠ text points to session 114 (3 matches); kept the title |
| 49 |  | audio | 1:01:13 | Dr. Ernst Abeles | [ישיבה 49. ד"ר פישר. חוקים אנטי יהודיים, HAAN שהוחלף אחר-כך ע"י ויסליצני.](https://www.youtube.com/watch?v=BCv3fp8xpQw) | title |
| 49 |  | audio | 1:03:11 | Dr. Ernst Abeles | [ישיבה 49. התנאים בז'ילינה? שיחה עם סיסניק? גירוש ביום כיפור.פגישה עם ברונר מילר.גיזי פלייש](https://www.youtube.com/watch?v=WSZ2ZraTVcA) | title |
| 49 | afternoon | audio | 21:04 | Dr. Ernst Abeles | [ישיבה 49-אחה"צ ישיבה 49. הוצע לי ניהול במחנה מרינקה. על-אף שהיתה לי הערכה לד"ר קסטנר סרבתי](https://www.youtube.com/watch?v=RWr-L1bIzgI) | title |
| 49 |  | film | 42:46 |  | [משפט אייכמן   ישיבה מספר 49+51+53+55+56](https://www.youtube.com/watch?v=4fXathNPDDA) | title |
| 50 | morning t0–3 | audio | 1:05:04 |  | [ישיבה 50-בוקר. גבריאל בך ממשיך להגיש מסמכים (בפרשת סלובקיה). מסמך בקשר ללידיצב הקשר של איי](https://www.youtube.com/watch?v=_tpuFS6uv5w) | text+title |
| 50 | morning t97–99 | audio | 1:05:08 |  | [ישיבה 50-בוקר. המשך הגשת מסמכים ע"י גבריאל בך. המשך המסמכים בענין ילדי לידיצה.](https://www.youtube.com/watch?v=JpJnAUWaRLY) | text+title |
| 50 | morning/afternoon | film | 1:02:18 |  | [משפט אייכמן   ישיבות מספר 50+51   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=xF91kb6dudA) | title |
| 50 | afternoon | audio | 1:05:03 | Dr. Bedrich Steiner ✓ | [ישיבה 50-אחה"צ.המשך הגשת מסמכים על פרשת לידיצה. ד"ר שטיינר.](https://www.youtube.com/watch?v=ZognuRNJDlY) | title |
| 51 | afternoon t0–188 | audio | 1:04:37 | Adolf Rosenberg ✓ | [ישיבה 51-אחה"צ. המשך הגשת עדותו של שטיינר. ישיבה מס' 51 ט' בסיון תשכ"א (24 במאי 1961)](https://www.youtube.com/watch?v=4So2dP9k6L4) | text+title |
| 51 | afternoon | audio | 33:25 | Adolf Rosenberg ✓ | [ישיבה 51-אחה"צ. גבריאל בך מגיש מסמכים על שואת סלובקיה. עדותו של אדולף רוזנברג. מחנה נובאקי](https://www.youtube.com/watch?v=HYoby8OKnng) | title |
| 51 | afternoon | audio | 58:06 | Philippe Freudiger | [ישיבה 51-אחה"צ. יומנו של יוכן קלפר. גבריאל בך עובר ליהדות הונגריה.](https://www.youtube.com/watch?v=85v-z1n1GTo) | title |
| 51 | afternoon | audio | 32:38 |  | [ישיבה 51-אחה"צ. גורל ה-17.500 המגורשים הראשונים. הקמת מחנות-שירות העבודה. הקמת מחנות מעצר](https://www.youtube.com/watch?v=BhUDsIchn0U) | title |
| 52 | morning | audio | 1:05:08 | Philippe Freudiger | [ישיבה 52-בוקר. המשך עדותו של פרוידינגר. מכתב מהרב וייסמנדל שנמסר לו ע"י ויסליצני,](https://www.youtube.com/watch?v=iFwvHCnKLtY) | title |
| 52 | morning | audio | 1:00:09 | Philippe Freudiger | [ישיבה 52-בוקר. טענותיו השיקריות של קרומי דו"ח וייסמנדל מפי שני בורחים, "ממקם"- "השקר של ונ](https://www.youtube.com/watch?v=aSzU9Yi2J1s) | title |
| 52 | morning | audio | 1:04:45 | Philippe Freudiger ✓, Alexander Brodie ✓ | [ישיבה 52-בוקר. המשך סיפור בריחתו של פרוידיגר, מחנה קישטצ'ה, סרוואציוס מעביר האחריות ל"טיפו](https://www.youtube.com/watch?v=e6o7X2DiRKo) | title |
| 52 | morning | audio | 1:03:30 | Alexander Brodie ✓, Philippe Freudiger | [ישיבה 52-בוקר. המשך עדותו אלכסנדר ברודי, שנתמלאו המחנות- הועברו לקישטצ'ה, פרטים על מחנה קי](https://www.youtube.com/watch?v=mabWpxApg-c) | title |
| 52 | morning/afternoon | film | 42:59 | Philippe Freudiger ✓ | [משפט אייכמן   ישיבות מספר 52+53   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=OA4VctQ9sAI) | title |
| 52 |  | film | 1:05:29 |  | [משפט אייכמן   ישיבה מספר 52](https://www.youtube.com/watch?v=oZf38iqTJqU) | title |
| 53 | morning/afternoon | film | 54:39 | Margit Reich ✓ | [משפט אייכמן   ישיבות מספר 53+62+63+64   ישיבות בוקר+ אחר הצהריים](https://www.youtube.com/watch?v=k5ITbZWC7oo) | title |
| 53 | afternoon t505–505 | audio | 47:55 | Zeev Sapir ✓, Dr. Martin Földi | [ישיבה 53-אחה"צ, הסלקציה- העברה ליבוז'נו מחנה גליבנץ, 3000 נשארו בבויטן, לאוסמן וההבטחה לאכ](https://www.youtube.com/watch?v=PG3J8jPSQoY) | text+title |
| 53 | afternoon | audio | 1:05:36 | Alexander Brodie ✓, Zeev Sapir | [ישיבה 53-אחה"צ, המשך עדותו של ד"ר ברודי ברודי סיים עדותו, עדות אלישבע סנשי, בריחתה ממולדתה](https://www.youtube.com/watch?v=OnEu3E6Ek9c) | title |
| 53 | afternoon | audio | 1:05:16 | Margit Reich ✓, Zeev Sapir ✓ | [ישיבה 53-אחה"צ, הגברת רייך סיימה את עדותה, העד ד"ר מרטין פלדי, הקמת מועצת הזקנים.](https://www.youtube.com/watch?v=7YBB_shDLyY) | title |
| 54 | morning t733–733 | audio | 1:05:20 | Dr. Tibor Ferencz ✓ | [ישיבה 54-בוקר. עד נוסף-ד"ר טיבור פרנץ, גזר דינם של אודרה ובקי( צוררים נאצים הונגריים),](https://www.youtube.com/watch?v=Lz0vwO-A26I) | text+title |
| 54 | morning | film | 1:01:08 |  | [משפט אייכמן   ישבה מספר 54   ישיבת בוקר](https://www.youtube.com/watch?v=VqOC95WaZkQ) | title |
| 54 | morning | audio | 1:04:20 | Avraham Gordon ✓ | [ישיבה 54-בוקר. אברהם גורדון (עד הונגרי),נשלח להרי השוובים?-לעבודת כפיה, הנער הובל ע"י סלבי](https://www.youtube.com/watch?v=k4TCP0e0b8E) | title |
| 54 | morning | audio | 55:01 | Avraham Gordon ✓, Dr. Tibor Ferencz | [ישיבה 54-בוקר. גורדון-המשך העדות, חקירה חוזרת של בך את העד. לנדוי שואל העד משיב](https://www.youtube.com/watch?v=T75xRarjR1o) | title |
| 54 | morning | audio | 44:11 | Avraham Gordon | [ישיבה 54-בוקר.המשך בקשתו של גבריאל בקשר ל-(Dying Declaration), ראה את אנדרה לפני באקי,](https://www.youtube.com/watch?v=gnBXJn5qjAg) | title |
| 54 | morning | film | 1:01:08 |  | [משפט אייכמן   ישבה מספר 54   ישיבת בוקר](https://www.youtube.com/watch?v=MbmD4UNFSB8) | title |
| 55 | morning t352–354 | audio | 22:58 | Prof. Gustave Gilbert ✓ | [ישיבה 55-בוקר (המשך עדותו של פרופסור גילברט). העד גילברט אני סומך על חכמתו של בית המשפט כ](https://www.youtube.com/watch?v=AY_9635hmgs) | text+title |
| 55 | morning | audio | 1:05:25 | Prof. Gustave Gilbert | [ישיבה 55-בוקר. העד פרנר ג'לברט שימש כמתורגמן למוסמנו בשיחתו עם גרינג. מתאר את עבודתו כפסכו](https://www.youtube.com/watch?v=cEoyAYN33jM) | title |
| 55 | morning | audio | 58:55 | Prof. Gustave Gilbert ✓ | [ישיבה 55-בוקר, המשך עדותו של פרופסור גילברט, מיינג-ידובר בכך עוד אלף שנה, כי אזרח אחד רצח ](https://www.youtube.com/watch?v=AckNUn4oSgI) | title |
| 55 | morning | audio | 2:52 | Prof. Gustave Gilbert ✓ | [ישיבה 55-בוקר עדותו של ד"ר גילברט, החלטה-לא מרשים קבלת העדות הקשורה בפרטים על אופיו כאיש ס](https://www.youtube.com/watch?v=GzzhXx8nvCA) | title |
| 55 | morning/afternoon | film | 1:00:21 |  | [משפט אייכמן   ישיבות מספר 55+56   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=DugSM4DM_t8) | title |
| 55 | morning | film | 1:05:49 |  | [משפט אייכמן   ישיבה מספר 55   ישיבת בוקר](https://www.youtube.com/watch?v=1JtA6NVbJCY) | title |
| 55 | morning | film | 1:05:49 |  | [משפט אייכמן   ישיבה מספר 55   ישיבת בוקר](https://www.youtube.com/watch?v=uYZvr4d9thA) | title |
| 55 |  | film | 1:04:45 | Prof. Gustave Gilbert ✓ | [משפט אייכמן   ישיבה מספר 55](https://www.youtube.com/watch?v=EDJkIN3sbX8) | title |
| 56 | afternoon | audio | 1:04:29 | Prof. Gustave Gilbert ✓, Yoel Brand ✓ | [ישיבה 56-אחה"צ. המשך עדותו של פרופסור גילברט, התחלת עדותו של יואל ברנד. המפלגה הציונית](https://www.youtube.com/watch?v=HWVvhcuZumw) | title |
| 56 | afternoon | audio | 1:05:12 | Yoel Brand ✓ | [ישיבה 56-אחה"צ המשך עדותו של יואל ברנד, שמידט ואנשיו הפגישו אותו עם אייכמן במלון Majetir,](https://www.youtube.com/watch?v=nfBUpbziru8) | title |
| 57 | morning t338–338 | audio | 1:05:30 | Yoel Brand ✓ | [ישיבה 57 בוקר. האינפורמציה של שרת, על הפגישה עם שרת בחלב. בראנד מסיים, מוזמן למחר בבוקר.](https://www.youtube.com/watch?v=i0feUsBAkrM) | text+title |
| 57 | morning | audio | 1:05:07 | Prof. Gustave Gilbert ✓, Yoel Brand | [ישיבה 57-בוקר קרומיי אמר לו, כי יגיד בחול שלא רק קצינים מסוגו של אייכמן ישנם בס.ס., אלא גם](https://www.youtube.com/watch?v=aQxsYTOzz4o) | title |
| 57 | morning | audio | 1:02:45 | Yoel Brand | [ישיבה 57-בוקר. תגובת הבריטים על העסקה תגובת וייצמן ושרתוק על התביעות. ממניסי החוץ לוייצמן](https://www.youtube.com/watch?v=-vU4HyU4ypg) | title |
| 57 | morning | audio | 1:04:12 | Yoel Brand | [ישיבה 57 בוקר. סרוואציוס לבראנד.דברת אתמול על 100.000 תמורת 1000 משאיות- האם היא היתה מסחר](https://www.youtube.com/watch?v=C6HNayvD2ok) | title |
| 57 | morning/afternoon | film | 1:00:39 |  | [משפט אייכמן   ישיבות מספר 57+58   ישישות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=lUx3DvtVzSI) | title |
| 58 | morning | audio | 1:04:43 | Hansi Brand | [ישיבה 58-בוקר. ידיעה ראשונה מבעלה, בשלב בו עסקו בהרכבת הקבוצה של 600 יהודים, הלכה לאייכמן ](https://www.youtube.com/watch?v=rqYY-GsGGE8) | title |
| 59 | morning | film | 1:04:22 | Yoel Brand ✓ | [משפט אייכמן - ישיבה מספר 59 - ישיבת בוקר](https://www.youtube.com/watch?v=ZIF8DHoYB6Q) | title |
| 59 | morning/afternoon | audio | 1:04:20 | Hansi Brand ✓ | [ישיבה 59 בוקר.(בתחילת הסרט-סוף ישיבת אחה"צ מס.58). ביהמ"ש מחליט לבקש מאוסטריה לגבות עדות מ](https://www.youtube.com/watch?v=QFUOgOUhjYQ) | title |
| 59 | morning | audio | 1:05:50 | Yoel Brand ✓, Hansi Brand | [ישיבה 59-בוקר. סרוואציוס להנזי ברנד.יואל ברנד. השופט רווה. מפקד המשמר קלאוזניצר. האם אמר א](https://www.youtube.com/watch?v=3Nw70szsQAc) | title |
| 59 | morning/afternoon | audio | 1:04:27 | Hansi Brand ✓, Yoel Brand | [ישיבה 59 בוקר+60 אחה"צ. בך-מצטט שידור בב.בי.סי על עסקת בראנד. וונקלמן-על שליחות בראנד.](https://www.youtube.com/watch?v=aGbkR3WDFYc) | title |
| 59 | morning/afternoon | film | 56:35 | Yoel Brand ✓ | [משפט אייכמן   ישיבות מספר 59+60   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=cBnt70I5V6E) | title |
| 60 | afternoon t278–280 | audio | 57:58 | Moshe Rosenberg | [ישיבה 60-אחה"צ. בך מגיש מסמכים. להודיע על כך לממשלה ההונגרית, פשוט יש לגרש את האנשים האלה,](https://www.youtube.com/watch?v=210eLo-iNYM) | text+title |
| 60 |  | audio | 1:03:32 | Moshe Rosenberg | [ישיבה 60. הברחת אנשים מערי השדה. 4 סוגי הצלה אורגנו. ד"ר שוייגר עליו הוטל לטפל בהגנה הוא נ](https://www.youtube.com/watch?v=lAADC3DXCdc) | title |
| 61 | morning t0–3 | audio | 1:01:46 | Dr. Arieh Breslauer | [ישיבה 61-בוקר. גבי בך ממשיך להגיש מסמכים על יהדות הונגריה. ישיבה מס' 61 י"ז בסיון תשכ"א1 ב](https://www.youtube.com/watch?v=V68BrsoYauE) | text+title |
| 61 | morning t171–171 | audio | 1:03:03 | Dr. Arieh Breslauer ✓ | [ישיבה 61-בוקר. עדותו של ד"ר אריה צבי ברסלאור. מכתבי חסות של הקונסוליה השוויצרית. למעלה מ-5](https://www.youtube.com/watch?v=V4DGjgGrXAg) | text+title |
| 61 | morning t592–592 | audio | 1:02:24 | Aviva Flieschman | [ישיבה 61-בוקר גבי בך ממשיך להגיש מסמכים. הפסקת צהרים. גבי בך ממשיך להגיש מסמכים.](https://www.youtube.com/watch?v=xKVvKqrZwAI) | text+title |
| 61 | morning | audio | 1:03:50 | Dr. Arieh Breslauer, Aviva Flieschman | [ישיבה 61-בוקר. רווה ממשיך לשאול והעד משיב. ד"ר הלוי (שואל) (העד משיב)- המצעד ברגל נמצא עד ](https://www.youtube.com/watch?v=jwjy5mxHg_4) | title |
| 61 | morning/afternoon | film | 48:01 | Aviva Flieschman ✓ | [משפט אייכמן   ישיבות מספר 61+62   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=0JzMArkeU_4) | title |
| 62 | morning t425–427 | audio | 1:05:45 | Lesley Gordon | [ישיבה 63-בוקר. האוזנר מגיש מסמכים. כי הזניחו שם את הצד הגזעי ואת השקפות העולם האנטי-יהודיו](https://www.youtube.com/watch?v=SYbF04TaiCQ) | text (title says 63) |
| 62 | afternoon | audio | 1:03:20 | Henryk Zvi Zimerman ✓, Lesley Gordon ✓ | [ישיבה 62-אחה"צ, עדות עו"ד צבי צימרמן ח"כ העד לעלי גורדון- בין מגורשי 1941, חזר לבודאפשט ור](https://www.youtube.com/watch?v=wrtOYIn2ug0) | title |
| 62 | afternoon | audio | 1:04:18 | Lesley Gordon ✓ | [ישיבה 62-אחה"צ. המשך עדותו של גורדון. הלכו מקולומיאה לעיר בשם טלוסטה, בבוצץ נצטוו לעבוד,](https://www.youtube.com/watch?v=v5-OXuQSPW4) | title |
| 63 | morning t81–82 | audio | 1:04:53 | Abraham Levinsohn ✓, Abraham Buchmann ✓ | [ישיבה 63-בוקר. האוזנר ממשיך להגיש מסמכים. עדותו של אברהם לוינסון (על שבויי מלחמה).](https://www.youtube.com/watch?v=XsHgKXc3Zgw) | text+title |
| 63 | morning t345–349 | audio | 1:04:30 | Abraham Buchmann ✓, Abraham Levinsohn | [ישיבה 63-בוקר. המשך עדותו של אברהם בוחמן (על שבויי מלחמה). האוזנר מגיש מסמכים.](https://www.youtube.com/watch?v=qGdAP-JTS2w) | text+title |
| 63 | morning t555–587 | audio | 51:49 | Israel Gutman ✓ | [ישיבה 63-בוקר. העד ישראל גוטמן- הגיע למיידאנק במאי 1943, פגש את ד"ר יצחק שיפר, 3 פעמים נכש](https://www.youtube.com/watch?v=t-owjua_rvg) | text+title |
| 63 | morning | film | 59:56 |  | [משפט אייכמן   ישיבה מספר 63   ישיבת בוקר](https://www.youtube.com/watch?v=vi9WwMPC-tk) | title |
| 63 | morning | film | 49:35 |  | [משפט אייכמן   ישיבה מספר 63   ישיבת בוקר](https://www.youtube.com/watch?v=v299Uypgb6k) | title |
| 63 |  t555–587 | audio | 51:49 | Israel Gutman ✓ | [משפט אייכמן- ישיבה 63](https://www.youtube.com/watch?v=80HldAGRIkw) | text+title |
| 64 | morning | audio | 1:03:15 | Joseph Reznik ✓, Yacov Friedman | [ישיבה 64-בוקר. העד יוסף רזניק - היה בלובלין במחנה (של שבויי מלחמה), העסיקו אותו בהקמת מחנה](https://www.youtube.com/watch?v=9-wOA8cUhRg) | title |
| 64 | morning | audio | 1:03:52 | Yacov Friedman ✓, Dov Freiberg | [ישיבה 64-בוקר תאור ה"לאסט" ביה"ח-והמוות המידי בו. מתאר את הדרשה(של המפקד הנאצי)בפני המשלוח](https://www.youtube.com/watch?v=XGHeDQnj_5k) | title |
| 64 | morning | audio | 35:18 | Dov Freiberg | [ישיבה 64-בוקר. העד פיינברג- סיפורי התעללות שונים, ביקורו של הימלר בסוביבור,בחור התנדב להצי](https://www.youtube.com/watch?v=fS5-6hlQ3rk) | title |
| 64 | morning/afternoon | film | 59:15 | Joseph Reznik ✓, Yacov Friedman ✓, Dov Freiberg ✓ | [משפט אייכמן   ישיבות מספר 64+65   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=Do4uya8-yXc) | title |
| 64 | morning/afternoon | film | 1:00:53 | Joseph Reznik ✓, Yacov Friedman ✓, Dov Freiberg ✓ | [משפט אייכמן   ישיבות מספר 64+65   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=rc8zGLHQYfo) | title |
| 65 | afternoon t0–2 | audio | 1:04:42 | Moshe Bahir ✓ | [ישיבה 65-אחה"צ. עדות משה בהיר (סקלרק), ביקור הימלר ואייכמן. עדות מר וסקוביץ, מרד במחנה סוב](https://www.youtube.com/watch?v=MeY08TTZcCo) | text+title |
| 65 | afternoon t304–304 | audio | 50:36 | Yacov Biskowitz ✓, Moshe Bahir | [ישיבה 65-אחה"צ. המשך עדותו של מר ופקוביץ, עדות מר פוטחליבניק (מחנה חלנאו), שכב ליד אשתו ור](https://www.youtube.com/watch?v=qpZZPGzasn4) | text+title |
| 65 | afternoon | audio | 53:48 | Mordechai Zurawski ✓, Yacov Biskowitz, Moshe Bahir, Michael Podchlewnik | [ישיבה 65-אחה"צ. המשך עדותו של פוטחליבניק, לנדוי שואל, העד עונה- חלנאו היא עיר במחוז פוזנן.](https://www.youtube.com/watch?v=Z1b2ssK7_qE) | title |
| 66 | morning | audio | 1:04:39 | Shimon Srebrnik | [ישיבה 66-בוקר. העד סרבוניק שמעון, מנס - ציונה, בחלמנו הבנין המפוצץ, בוטמן-אוויר צח למי שלא](https://www.youtube.com/watch?v=8K8F-9Fzc0Y) | title |
| 66 | morning | audio | 1:03:22 | Yacov Vernik ✓, Kalman Teigman | [ישיבה 66-בוקר. האוזנר מגיש את הדו"ח הפולני על חלמנו, עדותו של יעקב ויירניק- בן-72, העברתו ](https://www.youtube.com/watch?v=7HMrOL03Shw) | title |
| 66 | morning | audio | 1:02:57 | Kalman Teigman, Eliyahu Rosenberg | [ישיבה 66-בוקר. בטרבלינקה-מחנה 1 הפריצה מאמו, שלושה יורים-בלזרט, מינץ, מיטה, ואוקראינים,](https://www.youtube.com/watch?v=-J8PGV2QKdg) | title |
| 66 | morning | audio | 1:03:26 | Abraham Lindwasser ✓, Eliyahu Rosenberg, Moshe Bahir | [ישיבה 66-בוקר. עדותו של ד"ר לינדווסר - ברילה-לוקח אותו צנטיסט לשיני זהב ומלקחיים הוצאת שינ](https://www.youtube.com/watch?v=aOAVyABzE9c) | title |
| 66 | morning | film | 1:01:12 |  | [משפט אייכמן   ישיבות מספר 66+67   ישיבות בוקר](https://www.youtube.com/watch?v=OkuH7ZHwP-0) | title |
| 66 | morning/afternoon | film | 34:45 |  | [משפט אייכמן   ישיבה מספר 66+67+68   ישיבות בוקר ואחר הצהריים](https://www.youtube.com/watch?v=XVN0FB-1JBA) | title |
| 67 | morning/afternoon | audio | 1:03:47 | Dr. David Wdowinsky | [ישיבה 67. סוף/ישיבה 68 לפנה"צ, סוף ישיבת אחה"צ 6/6- דינור יחיאל, מדוע ק. צטניק? ההבדל בין ](https://www.youtube.com/watch?v=EYg-zdmZCLU) | title |
| 67 | afternoon t43–46 | audio | 1:05:08 |  | [ישיבה 67-אחה"צ. המשך מסמכים. תיאור שיחה בין גליביצניק להיטלר, יציאה לחזור בבעלזעף, תיאור ה](https://www.youtube.com/watch?v=-tSjEauasqM) | text+title |
| 67 |  t282–288 | audio | 1:04:49 | Dr. David Wdowinsky ✓ | [ישיבה 67 דו"ח בופשטיין,ד"ר דוד וודובינסק מעיד- מפקד האצ"ל בגטו ורשה השתתף במרד, הועבר ברכב](https://www.youtube.com/watch?v=s0ENIA4DZeQ) | text+title |
| 68 | morning/afternoon | film | 52:55 | Yehuda Bacon ✓, Alfred Oppenheimer ✓ | [משפט אייכמן   ישיבות מספר 68+69   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=RpWZ-ak_voE) | title |
| 68 | morning | audio | 1:04:43 | Yehuda Bacon | [ישיבה 68-בוקר.יצירתו-אושביץ, מגיש ציורים תזכרו את המסמכים-הרמאויות של הס.ס. להרגעת המוגזים](https://www.youtube.com/watch?v=QCEt4Ua-3n4) | title |
| 68 | morning | audio | 1:04:23 | Yehuda Bacon ✓ | [ישיבה 68-בוקר. מנגלה- במגרש הכדורגל, קשר ליוה"כ, ד"ר אפשטיין- מושאר בתוך המשלוח,](https://www.youtube.com/watch?v=FCzvHtnB9Ls) | title |
| 68 | morning | audio | 1:04:30 | Yehuda Bacon ✓, Alfred Oppenheimer ✓, Yehiel De-Nur (Ka-Tzetnik), Joseph Zalman Kleinman | [ישיבה 68-בוקר. בקון סיים עדותו. אלפרד אופנהיימר: כניסת הגרמנים ופעילותם בלוכסמבורג נגד היה](https://www.youtube.com/watch?v=ETrlZ5s4F40) | title |
| 68 | morning | audio | 1:05:16 | Yehuda Bacon, Alfred Oppenheimer | [ישיבה 68-בוקר. הצעדה, עד הגיעם "העבודה משחררת"- בבליכהמר, ד"ר ביילין אהרון, רופא מת"א,](https://www.youtube.com/watch?v=SOovFbsGTTA) | title |
| 68 | morning/afternoon | film | 52:16 |  | [משפט אייכמן   ישיבות מספר 68+69   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=rLAb8s3qMOU) | title |
| 69 |  | audio | 1:04:32 | Shimon Srebrnik, Kalman Teigman, Dr. Aharon Beilin, Yehuda Bacon | [ישיבה 69 הופיין במח' הפוליטית, תופעת המוזלמניות, מלחמה במגפות, על הבלוק בגלל נשאי חיידקים ](https://www.youtube.com/watch?v=nkUT0jXm8KA) | title |
| 69 |  | film | 1:01:41 |  | [משפט אייכמן ישיבה מספר 69](https://www.youtube.com/watch?v=NBkSSesJG4I) | title |
| 70 | morning t608–608 | audio | 1:03:01 | Esther Goldstein | [ישיבה 70-בוקר. הקרנת סרטים. ברשות בית המשפט, אמש התקיימה כאן הקרנת סרטים ? אשר בית המשפט י](https://www.youtube.com/watch?v=8un0wvWDFbY) | text+title |
| 70 | morning/afternoon | film | 54:38 | Esther Goldstein ✓ | [משפט אייכמן   ישיבות 70+71   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=0CvnfJUFMAI) | title |
| 70 | morning | audio | 1:03:08 | Raya Cagan | [ישיבה 70-בוקר העדה רעיה סגן, 4 נשים נבחרו למחלקה הפוליטית של המחנה באושוויץ, תפקידי המחלקה](https://www.youtube.com/watch?v=SpIq_UgDY4w) | title |
| 70 | morning | audio | 59:34 | Raya Cagan, Esther Goldstein | [ישיבה 70-בוקר העדה רעיה סגן, נחקרת ע"י סרווציוס, אינה זוכרת בפורטרוט את פרטי הרשום בבירקנא](https://www.youtube.com/watch?v=_SRjJDSO35M) | title |
| 70 | morning/afternoon | audio | 1:03:12 |  | [ישיבה 71,70-בוקר ואחה"צ, לפנה"צ- הקרנת סרטים, ורה אלכסנדר (עדה), הובאה לסלובקיה תחת משמר ס](https://www.youtube.com/watch?v=0fpbSKUXdug) | title |
| 70 | morning/afternoon | film | 54:38 |  | [משפט אייכמן   ישיבות 70+71   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=mggFRa3S3S4) | title |
| 70 | morning | film | 58:06 |  | [משפט אייכמן   ישיבות מספר 70+73+75+82+87   ישיבות בוקר](https://www.youtube.com/watch?v=ShL7zbwo67E) | title |
| 70 |  | film | 23:17 |  | [משפט אייכמן   ישיבה מספר 70](https://www.youtube.com/watch?v=q5Z14m02Gt4) | title |
| 70 |  | film | 1:15:42 |  | [משפט אייכמן   ישיבה מספר 70+75 1](https://www.youtube.com/watch?v=Hta7JIY43S4) | title |
| 70 |  #1 | film | 44:24 |  | [משפט אייכמן   ישיבה מספר 70 1](https://www.youtube.com/watch?v=xgiMqVKUO4k) | title |
| 70 |  #2 | film | 18:49 |  | [משפט אייכמן   ישיבה מספר 70 (2)](https://www.youtube.com/watch?v=Fg2ix3Ny_XA) | title |
| 71 | morning | film | 36:23 |  | [משפט אייכמן   ישיבה מספר 71   ישיבת בוקר](https://www.youtube.com/watch?v=R7glgkRQ3nA) | title |
| 71 | afternoon/evening t458–519 | audio | 1:05:03 | Gedalia Ben Zvi ✓, Nahum Hoch, Dr. Mordehai Chen | [ישיבה 71-אחה"צ. העד- נחום הוק, פריצה של ילדים ערב שמחת תורה היות והיו 2 שומרים בבגדי קאפו,](https://www.youtube.com/watch?v=O1o-YjIvjGk) | text+title |
| 71 | afternoon | audio | 41:53 | Gedalia Ben Zvi ✓, Dr. Mordehai Chen | [ישיבה 71-אחה"צ, המשך עדות גדליה בן-צבי, מתאר את הטרנספורטים האחרים, אנשים חשודים בבליעת דב](https://www.youtube.com/watch?v=4rJDGL7ZsGs) | title |
| 71 |  | film | 56:41 |  | [משפט אייכמן   ישיבה מספר 71   ישיבת צהריים](https://www.youtube.com/watch?v=mxO0hZ9GjBo) | title |
| 72 | morning t0–3 | audio | 1:03:26 |  | [ישיבה 72-בוקר. האוזנר מגיש מסמכים. ישיבה מס' 72 כ"ה בסיון תשכ"א (9 ביוני 1961) אב בית הדין](https://www.youtube.com/watch?v=iUVvWqgXZmQ) | text+title |
| 72 | morning t403–403 | audio | 56:24 |  | [ישיבה 72-בוקר. כל החומר על תקופת כהונתו של אייכמן ברייך השלישי הערות של אייכמן בכתב ידו (ה](https://www.youtube.com/watch?v=YDgUIJD713s) | text+title |
| 72 | morning | audio | 1:02:50 |  | [ישיבה 72-בוקר.האוזנר מגיש מסמכים-זהוי כתב יד של אייכמן, דו"ח זאסן(sasen) פקד חגג' בדק את כ](https://www.youtube.com/watch?v=hPYBuwSFYWs) | title |
| 73 | morning t0–3 | audio | 1:04:28 |  | [ישיבה 73-בוקר. האוזנר מגיש את כתב היד של זאסן(sassen) (טעון מוקדם) ישיבה מס' 73 כ"ח בסיון ](https://www.youtube.com/watch?v=8Nw2SnYwUug) | text+title |
| 73 | morning t85–86 | audio | 1:04:28 |  | [ישיבה 73-בוקר. האוזנר מגיש , ממשיך בטעונו לגבי מסמכים. איני רוצה לקרוא זאת, הרבה יותר נוח ](https://www.youtube.com/watch?v=UXxZVBzLJAE) | text+title |
| 73 | morning t303–303 | audio | 36:55 | Shalom Chulawski ✓, Aharon Choter Yishai ✓ | [ישיבה 73-בוקר. עדותם של חולובסקי (המשך). עדותו של חוטר ישי. גם הם נתנו לנו משהו חשוב ביותר](https://www.youtube.com/watch?v=NDR_Q8niBfY) | text+title |
| 73 | morning | audio | 1:04:05 | Shalom Chulawski ✓, Aharon Choter Yishai ✓ | [ישיבה 73-בוקר. האוזנר ממשיך בהגשת מסמכים (ובטעונו), העד-שלום חולבסקי, חוטר ישי- ריכוז פעול](https://www.youtube.com/watch?v=3K4eH3m17KA) | title |
| 73 | morning/afternoon | film | 1:00:02 | Aharon Choter Yishai ✓ | [משפט אייכמן   ישיבות מספר 73+74   ישיבות בוקר + אחר הצהריים](https://www.youtube.com/watch?v=8mKN4BH5Idc) | title |
| 74 | morning t189–191 | audio | 1:05:20 |  | [ישיבה 75-בוקר. האוזנר מגיש מסמכים. אב בית הדין הישיבה הבאה תהיה ביום שלישי 20.6.1961 בשעה ](https://www.youtube.com/watch?v=KRlT27erbw8) | text (title says 75) |
| 74 | morning/afternoon | film | 1:00:35 |  | [משפט אייכמן   ישיבות מספר 74+78+79+83   ישיבות בוקר+ אחר הצהריים](https://www.youtube.com/watch?v=CW5A5zC4lx8) | title |
| 74 | afternoon t0–2 | audio | 10:04 |  | [ישיבה 74-אחה"צ החלטת בית-המשפט בענין זאסן((sassen. עדות חג'ג' בענין כתב היד של הנאשם. ישיב](https://www.youtube.com/watch?v=58TK4CLX8TQ) | text+title |
| 74 | afternoon t30–89 | audio | 1:03:42 | Abraham Hadjaj ✓ | [ישיבה 74-אחה"צ. החלטה ברוב דעות בדבר מסמך זאסן sassen. אתה קצין במעבדה של המחלקה לזיהוי פל](https://www.youtube.com/watch?v=4zdbMkr4nZQ) | text+title |
| 75 | morning t107–108 | audio | 54:07 |  | [ישיבה 75-בוקר. האוזנר מגיש מסמכים. ד"ר סרבציוס כן, כך סוכם דבר זה אתמול. היועץ המשפטי אפנה](https://www.youtube.com/watch?v=JmiNowxyJ3M) | text+title |
| 75 | morning t322–322 | audio | 41:55 | Adolf Eichmann ✓ | [ישיבה 75-בוקר. סרוואציוס ממשיך בבקורת מסמכי התביעה, הטלת אשמת חיסול ההגירה על רובנטרופ,](https://www.youtube.com/watch?v=roRAx554aAY) | text+title |
| 75 | morning | audio | 1:02:32 | Adolf Eichmann ✓ | [ישיבה 75-בוקר. מתחילה פרשת ההגנה - שבועת אייכמן, סרוואציוס פותח ונואם, סרוואציוס- שאלה ראש](https://www.youtube.com/watch?v=rAI6rTIuDBA) | title |
| 75 | morning | audio | 1:03:43 | Adolf Eichmann ✓ | [ישיבה 75-בוקר. אייכמן ממשיך להיחקר ע"י סרוואציוס ביחס למסמכים התביעה, הבקשה שנדחתה כי ילמד](https://www.youtube.com/watch?v=McDUquULTxo) | title |
| 75 | morning | film | 1:02:19 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 75   ישיבת בוקר](https://www.youtube.com/watch?v=cH95S4s3S_A) | title |
| 75 | morning | film | 1:04:03 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבות 75+76   ישיבות בוקר](https://www.youtube.com/watch?v=JUEp1sGDZnk) | title |
| 75 | morning | film | 36:17 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 75   ישיבת בוקר](https://www.youtube.com/watch?v=vqjI2prJ2hU) | title |
| 75 | morning #1 | film | 48:54 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 75   ישיבת בוקר 1](https://www.youtube.com/watch?v=3l5-bG-ersg) | title |
| 76 | morning t2–29 | audio | 1:04:43 | Adolf Eichmann ✓ | [ישיבה 76-בוקר. ישיבת לפנה"צ, ישיבה 76,הנאשם ממשיך להעיד 314- המחלקה להגירה. ת/ 104- תכנית ](https://www.youtube.com/watch?v=z1bHvGIXmrg) | text+title |
| 76 | morning t6–49 | audio | 1:01:29 | Adolf Eichmann ✓ | [ישיבה 76-בוקר. סרוואציוס ממשיך לחקור את הנאשם. ד"ר סרבציוס זה כתוב בעמ' 4 בספרה 5. נאמר כא](https://www.youtube.com/watch?v=0atOYFenfqE) | text+title |
| 76 | morning t43–165 | audio | 1:04:51 | Adolf Eichmann ✓ | [ישיבה 76-בוקר. סרוואציוס ממשיך לחקור את הנאשם. הראשונים של ינואר 1940, החילותי בפעילות זו,](https://www.youtube.com/watch?v=_OReYdRoxs8) | text+title |
| 76 | morning t208–208 | audio | 26:06 | Adolf Eichmann ✓ | [ישיבה 76-בוקר. סרוואציוס ממשיך לחקור את הנאשם. זה זיכרון דברים של מיניסטריון החוץ, מ17- בפ](https://www.youtube.com/watch?v=0-4wbUjJGkw) | text+title |
| 76 | morning | film | 34:11 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 76   ישיבת בוקר](https://www.youtube.com/watch?v=poXqPU3oduw) | title |
| 77 | morning t0–2 | audio | 1:05:06 | Adolf Eichmann ✓ | [ישיבה 77-בוקר. אייכמן ממשיך בעדותו. תכנית - מדגסקר. ישיבה מס' 77 ח' בתמוז תשכ"א (22 ביוני ](https://www.youtube.com/watch?v=6NaoE8Na32Q) | text+title |
| 77 | morning t40–41 | audio | 1:04:33 | Adolf Eichmann ✓ | [ישיבה 77-בוקר. ( 10:10- (12:10. אייכמן ממשיך בעדותו. ש. המיוחד כאן נראה לעין הוא שמספר התי](https://www.youtube.com/watch?v=i64-Vs5PX7I) | text+title |
| 77 | morning t85–87 | audio | 1:05:11 | Adolf Eichmann ✓ | [ישיבה 77-בוקר ( 8:30- (9:30. אייכמן ממשיך במתן עדות. אשור בפתק מהממונים עליו (חמוד) השופט ](https://www.youtube.com/watch?v=z_v9-xwkXC0) | text+title |
| 77 | morning t118–119 | audio | 1:04:57 | Adolf Eichmann ✓ | [ישיבה 77-בוקר. ( 10:10- (12:10. אייכמן ממשיך בעדותו. הזה לקבל את הרשימות? התרצה לנקוט עמדה](https://www.youtube.com/watch?v=WE-ftpCoflY) | text+title |
| 77 | morning t190–191 | audio | 1:04:39 | Adolf Eichmann ✓ | [ישיבה 77-בוקר. ( 12:10- 13:30) אייכמן ממשיך בעדותו. יום שישי ישיבת בוקר ((9:00-8:30. אייכמ](https://www.youtube.com/watch?v=RdT90nn29TY) | text+title |
| 77 |  | film | 1:01:38 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 77](https://www.youtube.com/watch?v=X1aIz-vErps) | title |
| 78 | morning t31–31 | audio | 1:04:39 | Adolf Eichmann ✓ | [ישיבה 78-בוקר ( 9:00- 10:00) המשך עדותו של אייכמן. כן, נתיב הפיקוד באשר לאמצעים ולפעולות ש](https://www.youtube.com/watch?v=NyLmR5r6tOc) | text+title |
| 78 | morning t63–63 | audio | 1:05:09 | Adolf Eichmann ✓ | [ישיבה 78-בוקר ( 10:00- 12:15) אייכמן ממשיך בעדותו, הפסקה. אייכמן ממשיך בעדותו. הנאשם לפי י](https://www.youtube.com/watch?v=3w3nYP_qsJE) | text+title |
| 78 | morning t100–100 | audio | 1:06:09 | Adolf Eichmann ✓ | [ישיבה 78-בוקר ( 12:00- 13:00) אייכמן ממשיך בעדותו. הנאשם אני לא ידעתי על תכנית זו, אולם הס](https://www.youtube.com/watch?v=FO7Tot9LyFg) | text+title |
| 78 | morning t135–135 | audio | 33:11 | Adolf Eichmann ✓ | [ישיבה 78-בוקר ( 13:00- 13:30) אייכמן ממשיך בעדותו. ; הפ?סקה השלישית: גירוש כל היהודים הסרב](https://www.youtube.com/watch?v=l9WQ6v_ZB_U) | text+title |
| 78 | morning | film | 1:00:57 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 78   ישיבת בוקר](https://www.youtube.com/watch?v=6j-Dmb-dnhI) | title |
| 79 | morning t41–41 | audio | 1:04:43 | Adolf Eichmann ✓ | [ישיבה 79-בוקר ( 9:35- 10:40) אייכמן ממשיך בעדותו. . אני אוכל לומר כי מתוך הנשוא של הדיון מ](https://www.youtube.com/watch?v=KCYxFT3obRc) | text+title |
| 79 | morning t85–85 | audio | 1:04:43 | Adolf Eichmann ✓ | [ישיבה 79-בוקר ( 10:40- 10:47) אחרי ההפסקה ( 10:47- (12:25, אייכמן ממשיך בעדותו, הפסקה. -.](https://www.youtube.com/watch?v=fbehU6VxT8U) | text+title |
| 79 | morning t121–121 | audio | 1:02:31 | Adolf Eichmann ✓ | [ישיבה 79-בוקר ( 12:25- 13:00) אייכמן ממשיך בעדותו. הנאשם ייתכן כי לא התבטאתי בצורה ברורה, ](https://www.youtube.com/watch?v=cqs3wIp6X0U) | text+title |
| 79 | morning t153–153 | audio | 19:43 | Adolf Eichmann ✓ | [ישיבה 79-בוקר ( 13:00- 13:30) אייכמן ממשיך בעדותו. על מברקו של קרומיי מ20- ביוני 1942,](https://www.youtube.com/watch?v=oI3-rqmsTTM) | text+title |
| 79 | morning | audio | 1:04:44 | Adolf Eichmann ✓ | [ישיבה 79-בוקר ( 8:35- 9:35) אייכמן ממשיך בעדותו.](https://www.youtube.com/watch?v=TOA47Ddu9Nc) | title |
| 79 |  | film | 1:01:30 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 79   ישיבת צהריים](https://www.youtube.com/watch?v=bFkilUQYxMo) | title |
| 80 | morning t0–3 | audio | 1:05:18 | Adolf Eichmann ✓ | [ישיבה 80-בוקר ( 8:30- 9:33) אייכמן ממשיך בעדותו. ישיבה מס' 80 י"ג בתמוז תשכ"א (27 ביוני 19](https://www.youtube.com/watch?v=gkgoGJUtu9M) | text+title |
| 80 | morning t100–100 | audio | 1:05:18 | Adolf Eichmann ✓ | [ישיבה 80-בוקר ( 9:33- 10:35) אייכמן ממשיך בעדותו. את ההוראה נותן הרייכספירר ס"ס בתור נציב ](https://www.youtube.com/watch?v=dfdZ3IagUq4) | text+title |
| 80 | morning t162–163 | audio | 1:05:19 | Adolf Eichmann ✓ | [ישיבה 80 בוקר, (10:35- (12:05. אייכמן ממשיך בעדותו. , או גירושי כפייה, ומעניין הוא כי דווק](https://www.youtube.com/watch?v=3sQkzyNn-0s) | text+title |
| 80 | morning t220–220 | audio | 1:05:40 | Adolf Eichmann ✓ | [ישיבה 80 בוקר, ( 12:05- (13:10. אייכמן ממשיך בעדותו. ד"ר סרבציוס אני מגיע עתה למסמך ת310/](https://www.youtube.com/watch?v=ykTzOV2Frno) | text+title |
| 80 | morning t286–286 | audio | 1:04:50 | Adolf Eichmann ✓ | [ישיבה 80 בוקר, ( 13:10- (13:30. המופתי, אייכמן ממשיך בעדותו. יום רביעי ישיבת בוקר ( 8:30- ](https://www.youtube.com/watch?v=oM2DlTkqH7E) | text+title |
| 80 | morning | film | 1:00:03 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 80   ישיבת בוקר](https://www.youtube.com/watch?v=eqk8J_zO_d8) | title |
| 81 | morning t39–40 | audio | 1:02:41 | Adolf Eichmann ✓ | [ישיבה 81-בוקר, ( 10:15- (9:15. אייכמן ממשיך בעדותו. היא משתדלת לצאת לאיטליה; הצירות האיטלק](https://www.youtube.com/watch?v=3lp3zH4N4d0) | text+title |
| 81 | morning t91–91 | audio | 1:04:24 | Adolf Eichmann ✓ | [ישיבה 81-בוקר, (10:15 הפסקה 11:20 אייכמן ממשיך בעדותו. ת. לא היו לי סמכויות ביצוע.](https://www.youtube.com/watch?v=7filNd1ZI1c) | text+title |
| 81 | morning t110–110 | audio | 1:02:46 | Adolf Eichmann ✓ | [ישיבה 81-בוקר, ( 11:40- 12:45) אייכמן ממשיך בעדותו. להיווכח כי הרשות המרכזית אשר כוננה בוו](https://www.youtube.com/watch?v=CgV6QSc8PgQ) | text+title |
| 81 | morning t162–162 | audio | 53:57 | Adolf Eichmann ✓ | [ישיבה 81-בוקר, ( 12:45- 13:35) אייכמן ממשיך בעדותו. הנאשם המפקד של משטרת הביטחון והס"ד](https://www.youtube.com/watch?v=l-vf0ZAMNmM) | text+title |
| 82 | morning t0–3 | audio | 1:04:35 | Adolf Eichmann ✓ | [ישיבה 81-בוקר, ( 8:35- (9:35. המשך עדותו של אייכמן. ישיבה מס' 82 ט"ו בתמוז תשכ"א (29 ביוני](https://www.youtube.com/watch?v=Ut6fHiFebGk) | text+title |
| 82 | morning t55–55 | audio | 1:04:11 | Adolf Eichmann ✓ | [ישיבה 82-בוקר, ( 9:35- 10:35) המשך עדותו של אייכמן. אגיש אותם. התוכן קצר, אולי יו?תר לי לה](https://www.youtube.com/watch?v=_6Q_-IHVqaM) | text+title |
| 82 | morning t101–103 | audio | 1:04:11 | Adolf Eichmann ✓ | [ישיבה 82-בוקר, (11:00- 10:35) הפסקה ( 11:25- (12:10. המשך עדותו של אייכמן. המילה "הסכם",](https://www.youtube.com/watch?v=4wVVGlPNBpk) | text+title |
| 82 | morning t156–158 | audio | 1:05:12 | Adolf Eichmann ✓ | [ישיבה 82-בוקר, (13:10- 12:10) המשך עדותו של אייכמן. אב בית הדין זה יהיה נ/42. ד"ר סרבציוס ](https://www.youtube.com/watch?v=71PgzOj3F5U) | text+title |
| 82 | morning t132–224 | audio | 23:06 | Adolf Eichmann ✓ | [ישיבה 82-בוקר, ( 13:10- (13:30. המשך עדותו של אייכמן. הביטחון והס"ד בריסל, לידי אלרס. הוא ](https://www.youtube.com/watch?v=i-ogRRA0dDk) | text+title |
| 82 | morning | film | 1:00:27 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 82   ישיבת בוקר](https://www.youtube.com/watch?v=2-J3sqFA5Wk) | title |
| 83 | morning t0–3 | audio | 1:03:34 | Adolf Eichmann ✓ | [ישיבה 83-בוקר, ( 8:30- (9:30. אייכמן ממשיך בעדותו. ישיבה מס' 83 ט"ז בתמוז תשכ"א (30 ביוני ](https://www.youtube.com/watch?v=oLdcVWr3jY0) | text+title |
| 83 | morning t34–82 | audio | 1:04:32 | Adolf Eichmann ✓ | [ישיבה 83-בוקר, ( 9:30- 10:35) אייכמן ממשיך בעדותו. להתיר את הגירתו של פרופ' מאירס (Meyers)](https://www.youtube.com/watch?v=4hKsxyuwMrg) | text+title |
| 83 | morning t84–85 | audio | 1:04:57 | Adolf Eichmann ✓ | [ישיבה 83-בוקר, ( 10:40- 12:10) 10:35)- 10:40) (הפסקה) אייכמן ממשיך בעדותו. לא עשו ניסיון כ](https://www.youtube.com/watch?v=fnMTJtCoHl0) | text+title |
| 83 | morning t112–112 | audio | 1:04:54 | Adolf Eichmann ✓ | [ישיבה 83-בוקר, ( 12:10- 13:10) אייכמן ממשיך בעדותו. בנצלר סבור כי הישארותם של 8,000 היהודי](https://www.youtube.com/watch?v=L0oicxszIT8) | text+title |
| 83 | morning | film | 1:05:51 | Adolf Eichmann ✓ | [משפט אייכמן    ישיבה מספר 83   ישיבת בוקר](https://www.youtube.com/watch?v=7RjPa4goJ20) | title |
| 83 | morning | film | 44:25 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 83   ישיבת בוקר](https://www.youtube.com/watch?v=gv5vB6d-Dlw) | title |
| 84 | morning t0–2 | audio | 1:04:49 | Adolf Eichmann ✓ | [ישיבה 83-בוקר, ( 8:30- 9:35) אייכמן ממשיך בעדותו. ישיבה מס' 84 י"ט בתמוז תשכ"א (3 ביולי 19](https://www.youtube.com/watch?v=tBvj1q3ZzL8) | text+title |
| 84 | morning t49–49 | audio | 1:04:35 | Adolf Eichmann ✓ | [ישיבה 84-בוקר, ( 9:35- (10:40. אייכמן ממשיך בעדותו. יידרש בדחיפות שיגורו המידי של הממונה](https://www.youtube.com/watch?v=ZwSWFn-mXTo) | text+title |
| 84 | morning t34–113 | audio | 1:04:37 | Adolf Eichmann ✓ | [ישיבה 84-בוקר. הפסקה ( 10:40- (11:00. אייכמן ממשיך בעדותו. ש. המסמך הבא הוא ת620/, מס' מקו](https://www.youtube.com/watch?v=IepORxGxXik) | text+title |
| 84 | morning t165–165 | audio | 1:04:37 | Adolf Eichmann ✓ | [ישיבה 84-בוקר. אייכמן ממשיך בעדותו. לותר, אל הצירות בברטיסלבה, ב20- במארס 1942.](https://www.youtube.com/watch?v=a4d2cCkx0Yw) | text+title |
| 84 | morning t210–210 | audio | 1:04:37 | Adolf Eichmann ✓ | [ישיבה 84-בוקר. אייכמן ממשיך בעדותו. יום שלישי ישיבת בוקר 4.7.61, אחרי רבע שעה - התחיל בשעה](https://www.youtube.com/watch?v=AzLLXrurifE) | text+title |
| 85 | morning t51–51 | audio | 1:04:37 |  | [ישיבה 85-בוקר. עדויות מגרמנים, (הטל-והופקיטן). ראש משרד IV היה גנרל ס"ס היינריך מילר(M?lle](https://www.youtube.com/watch?v=Wu-0PBylU7w) | text+title |
| 85 | morning t75–78 | audio | 1:04:15 |  | [ישיבה 85-בוקר. הפסקה 11:50-11:35, עדויות מגרמנים, (הופוקוטן ופון טאדן), (הוטנר). עד כאן](https://www.youtube.com/watch?v=4Hl3rIqY_zI) | text+title |
| 85 | morning t65–116 | audio | 1:04:58 |  | [ישיבה 85-בוקר. עדויות מגרמנים, גרל, בכר. אב בית הדין אני מסמן אותה ב-V. אב בית הדין ד"ר סר](https://www.youtube.com/watch?v=ch3jMvyAr4Y) | text+title |
| 85 | morning | film | 1:05:51 |  | [משפט אייכמן   ישיבה מספר 85   ישיבת בוקר](https://www.youtube.com/watch?v=wUHPK0E1kTQ) | title |
| 85 |  | film | 38:26 |  | [משפט אייכמן   ישיבה מספר 85](https://www.youtube.com/watch?v=9ZWj8usEq-M) | title |
| 86 | morning t0–4 | audio | 1:03:36 | Adolf Eichmann ✓ | [ישיבה 86-בוקר. 8.30- 9.30 אייכמן ממשיך בעדותו, הונגריה. ישיבה מס' 86 כ"א בתמוז תשכ"א](https://www.youtube.com/watch?v=YPuIcmvu6TI) | text+title |
| 86 | morning t42–44 | audio | 1:05:27 | Adolf Eichmann ✓ | [ישיבה 86-בוקר. 9.30- 10.35 אייכמן ממשיך בעדותו, (הונגרים). הוא נותן כאן הצעות למבצע רבתי ל](https://www.youtube.com/watch?v=e5o0QuNEk08) | text+title |
| 86 | morning t77–77 | audio | 1:05:28 | Adolf Eichmann ✓ | [ישיבה 86-בוקר. 10.35- 11.00 11:35)- (12:05. אייכמן ממשיך בעדותו. ת. כן. הרי אמרתי בעדותי כ](https://www.youtube.com/watch?v=AVeet5wJPn8) | text+title |
| 86 | morning t99–99 | audio | 1:05:17 | Adolf Eichmann ✓ | [ישיבה 86-בוקר, ( 12:05- (13:10. התאריך לא ברור כפי שאני מודיע זאת לצורך פנימי וסודי בלבד פ](https://www.youtube.com/watch?v=NjGSHdyhTdU) | text+title |
| 86 | morning t122–122 | audio | 19:36 | Adolf Eichmann ✓ | [ישיבה 86-בוקר, ( 13:10- 13:30) אייכמן ממשיך בעדותו. לטיפול בעניין זה. הכוונה המקורית אשר ה](https://www.youtube.com/watch?v=S9HtW-c0Rvw) | text+title |
| 86 |  | film | 45:52 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 86](https://www.youtube.com/watch?v=V6x3OPDrTes) | title |
| 87 | morning t0–3 | audio | 1:03:24 | Adolf Eichmann ✓ | [ישיבה 87-בוקר, ( 13:10- 13:30) ישיבה מס' 87 כ"ב בתמוז תשכ"א (6 ביולי 1961) אב בית הדין אני](https://www.youtube.com/watch?v=zYDwG6pCvL4) | text+title |
| 87 | morning t44–45 | audio | 1:03:25 | Adolf Eichmann ✓ | [ישיבה 87-בוקר, ( 13:10- 13:30) בתנאים רגילים לאחר שנודעו לך כל הנוראות הללו?" התשובה:](https://www.youtube.com/watch?v=0QXpJcj1m30) | text+title |
| 87 | morning t108–109 | audio | 1:04:28 | Adolf Eichmann ✓ | [ישיבה 87-הבוקר, ( 13:10- 13:30) 11:30)- (12:04. הנאשם כן, אדוני, כן. אבקש רשות לקרוא את הפ](https://www.youtube.com/watch?v=UYt4Dm_Ff5M) | text+title |
| 87 | morning t149–150 | audio | 1:03:37 | Adolf Eichmann ✓ | [ישיבה 87-הבוקר, ( 13:10- 13:30) ב8- ביוני 1942, נכנס לחדרי אדם שלא היה ידוע לי, ס"ס שטורמב](https://www.youtube.com/watch?v=n44yKbIkafg) | text+title |
| 87 | morning t80–164 | audio | 31:48 | Adolf Eichmann ✓ | [ישיבה 87-הבוקר, ( 13:10- 13:30) חובר בערך בשלהי 1942 או בתחילת 1943. עוד אומר כי בערך מאות](https://www.youtube.com/watch?v=rUPGalgUNR0) | text+title |
| 88 | morning t0–3 | audio | 1:04:51 | Adolf Eichmann ✓ | [ישיבה 88-הבוקר, ( 13:10- 13:30) אייכמן ממשיך בעדותו. ישיבה מס' 88 כ"ג בתמוז תשכ"א (7 ביולי](https://www.youtube.com/watch?v=fTvB4J3eygQ) | text+title |
| 88 | morning t100–100 | audio | 1:04:04 | Adolf Eichmann ✓ | [ישיבה 88-הבוקר, ( 13:10- 13:30) אייכמן ממשיך בעדותו ומסיימה. סיכומים בכתב ובע"פ. נימוקי הה](https://www.youtube.com/watch?v=1Rj9xie0ziY) | text+title |
| 88 | morning t223–223 | audio | 1:02:19 | Adolf Eichmann ✓ | [ישיבה 88-בוקר. ש:הפקודה להשמדת היהודים באה מהיטלר. ת:כן. ש: הידוע לך,כי גרונג פרנק ואחרים ](https://www.youtube.com/watch?v=MQSm16eQgL4) | text+title |
| 88 | morning | film | 26:57 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 88  ישיבת בוקר](https://www.youtube.com/watch?v=hNadmB1yASs) | title |
| 88 | morning | film | 1:08:48 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 88   ישיבת בוקר](https://www.youtube.com/watch?v=9ec--KQFYak) | title |
| 88 | morning | film | 24:20 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 88   ישיבת בוקר](https://www.youtube.com/watch?v=ak3PaN94hG4) | title |
| 88 | morning | film | 1:08:48 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 88   ישיבת בוקר](https://www.youtube.com/watch?v=s7z7wf-mwvo) | title |
| 88 | morning | film | 53:08 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 88   ישיבת בוקר](https://www.youtube.com/watch?v=FC1VEeXouww) | title |
| 88 | morning/evening | audio | 1:03:53 | Adolf Eichmann ✓ | [ישיבה 88-בוקר. החלטה חיובית על קבלת הצהרת שטייגר, חקירת השתי וערב של האוזנר ת:אייכמן אינו ](https://www.youtube.com/watch?v=6OxzdzyUz7I) | title |
| 88 | morning #1 | film | 24:20 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 88   ישיבת בוקר 1](https://www.youtube.com/watch?v=S3CfQEQaHmI) | title |
| 89 | morning | film | 15:34 |  | [משפט אייכמן   ישיבה מספר 89   ישיבת בוקר](https://www.youtube.com/watch?v=KwDd3UGMa_I) | title |
| 89 | morning | film | 15:34 |  | [משפט אייכמן - ישיבה מספר 89 - ישיבת בוקר](https://www.youtube.com/watch?v=HaxYmyOc5iQ) | title |
| 89 | morning | film | 34:56 |  | [משפט אייכמן   ישיבה מספר 89   ישיבת בוקר](https://www.youtube.com/watch?v=s4jt0n4Lqec) | title |
| 89 | morning/afternoon | audio | 1:04:30 |  | [ישיבה 89-בוקר. נדחה לאחה"צ. כתבת - הסיסמה היתה להשמיד את האוייב?. האם ידוע לך על ההשמדה שא](https://www.youtube.com/watch?v=J2--a5r5T_0) | title |
| 90 |  t153–174 | audio | 55:43 | Adolf Eichmann ✓ | [משפט אייכמן- מספר ישיבה 90](https://www.youtube.com/watch?v=52PWheyFnUE) | text+title |
| 90 |  t296–296 | audio | 49:48 | Adolf Eichmann ✓ | [משפט אייכמן-](https://www.youtube.com/watch?v=waqDuk18Nxk) | text |
| 90 | afternoon | film | 45:52 | Adolf Eichmann ✓ | [משפט אייכמן - ישיבה מספר 90 - ישיבת אחר הצהריים](https://www.youtube.com/watch?v=KLvoAX-jK20) | title |
| 90 | afternoon | film | 48:27 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 90   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=Wav9X4EFyIk) | title |
| 90 | afternoon | film | 55:18 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 90   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=Iqw2rmUGf0I) | title |
| 90 | afternoon | film | 48:21 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 90   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=Vzx7SIxtKM8) | title |
| 91 | morning t282–282 | audio | 1:04:09 | Adolf Eichmann ✓ | [ישיבה 91-ישיבת בוקר. האוזנר ממשיך בחקירת אייכמן. ת. כן. זה בעמ' א', זה הוכתב וחתום בידי המ](https://www.youtube.com/watch?v=41Xcu2zHNGw) | text+title |
| 91 | morning | film | 1:00:52 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 91   ישיבת בוקר](https://www.youtube.com/watch?v=WV-DFLP3ftA) | title |
| 91 | morning | film | 58:42 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 91   ישיבת בוקר](https://www.youtube.com/watch?v=rNiRq2lw650) | title |
| 91 | morning | film | 50:02 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 91   ישיבת בוקר](https://www.youtube.com/watch?v=Pw-aWSf_EKk) | title |
| 91 |  | audio | 1:02:14 | Adolf Eichmann ✓ | [משפט אייכמן- ישיבה 91](https://www.youtube.com/watch?v=_wSdvhUMlVQ) | title |
| 92 | afternoon t226–227 | audio | 43:54 | Adolf Eichmann ✓ | [ישיבה 92-אחה"צ. המשך חקירת אייכמן. : "למרבה השמחה נקבעו עתה קווי היסוד לפתרון הסופי של שאל](https://www.youtube.com/watch?v=TEFBzpfFH_E) | text+title |
| 92 |  | film | 39:44 | Adolf Eichmann ✓ | [משפט אייכמן - ישיבה מספר 92 - ישיבת צהריים](https://www.youtube.com/watch?v=1saTTzprvH8) | title |
| 92 |  | film | 57:22 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 92   ישיבת צהריים](https://www.youtube.com/watch?v=3MR-UF-dx8w) | title |
| 92 | afternoon | film | 1:08:31 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 92   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=DwYsfsJsFhw) | title |
| 93 | morning t88–88 | audio | 1:04:19 | Adolf Eichmann ✓ | [ישיבה 93- ישיבת בוקר. האוזנר ממשיך בחקירה הנגדית של אייכמן. הנאשם אילו זה היה כך, היידריך ](https://www.youtube.com/watch?v=Lkjd_dGdNJ8) | text+title |
| 93 | morning t341–342 | audio | 25:07 | Adolf Eichmann ✓ | [ישיבה 93- ישיבת בוקר. האוזנר ממשיך בחקירה הנגדית של אייכמן. ש. כאשר נשלחו יהודים שאינם כשי](https://www.youtube.com/watch?v=e5-ASh9UJT8) | text+title |
| 93 | morning | film | 7:05 | Adolf Eichmann ✓ | [משפט אייכמן - ישיבה מספר 93 - ישיבת בוקר](https://www.youtube.com/watch?v=sPU9PwsYzYI) | title |
| 93 | morning | film | 51:54 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 93   ישיבת בוקר](https://www.youtube.com/watch?v=NbbN2EYw8EA) | title |
| 93 | morning | film | 48:40 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 93   ישיבת בוקר](https://www.youtube.com/watch?v=pVt71Gi8Aig) | title |
| 93 | morning | film | 1:01:28 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 93   ישיבת בוקר](https://www.youtube.com/watch?v=6fcOGU4rZws) | title |
| 93 | morning | audio | 1:04:19 | Adolf Eichmann ✓ | [ישיבה 93- ישיבת בוקר. אייכמן ממשיך להשיב לחקירה הנגדית של האוזנר. ישיבה מס' 93 כ"ח בתמוז ת](https://www.youtube.com/watch?v=Ect2_T-sxgA) | title |
| 94 |  t210–220 | audio | 1:04:40 | Adolf Eichmann ✓ | [משפט אייכמן- ישיבה 94](https://www.youtube.com/watch?v=WPiiyFOhgDs) | text+title |
| 94 |  | audio | 1:04:08 | Adolf Eichmann ✓ | [משפט אייכמן- ישיבה 94](https://www.youtube.com/watch?v=-RaStUiVWLU) | title |
| 94 |  | film | 1:06:35 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 94   ישיבת צהריים](https://www.youtube.com/watch?v=9s-HZhLKrkY) | title |
| 94 |  | film | 28:26 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 94   ישיבת צהריים](https://www.youtube.com/watch?v=LTjrFNEMROo) | title |
| 94 | afternoon | audio | 1:03:33 | Adolf Eichmann | [ישיבה 94- אחה"צ.תסכים שהפצצת ערי גרמניה היתה רק בשנת 1943 ואילך? כן, אני זוכר שברכי רעדו כ](https://www.youtube.com/watch?v=HMWP2Zpv4X8) | title |
| 95 | morning t182–185 | audio | 1:05:41 | Adolf Eichmann ✓ | [ישיבה 95- בוקר. האוזנר ממשיך בחקירה הנגדית. השופט הלוי האם הודעת על כך, האם דיווחת על כך ל](https://www.youtube.com/watch?v=1T8N1E08i08) | text+title |
| 95 | morning t282–283 | audio | 51:52 | Adolf Eichmann ✓ | [ישיבה 95- בוקר. האוזנר ממשיך בחקירה הנגדית. ת. לא, זאת אמרתי הרבה לפני כן, ואמרתי זאת לא ב](https://www.youtube.com/watch?v=6tp4CNjZ844) | text+title |
| 95 | morning | film | 26:52 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 95   ישיבת בוקר](https://www.youtube.com/watch?v=xmH4Kcr97Lg) | title |
| 95 | morning | film | 52:09 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 95   ישיבת בוקר](https://www.youtube.com/watch?v=MBiYrqeAMhs) | title |
| 95 | morning | film | 31:03 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 95   ישיבת בוקר](https://www.youtube.com/watch?v=6DRb31nKoJI) | title |
| 95 |  | audio | 1:04:40 | Adolf Eichmann ✓ | [משפט אייכמן- ישיבה 95](https://www.youtube.com/watch?v=SkAPiuslIJU) | title |
| 96 |  t0–5 | audio | 1:05:36 | Adolf Eichmann ✓ | [ישיבה 96 כ"ט בתמוז תשכ"א (13 ביולי 1961) אב בית הדין אני פותח את הישיבה התשעים ושש של המשפ](https://www.youtube.com/watch?v=kVl-RgFFQYg) | text+title |
| 96 |  t108–110 | audio | 1:05:06 | Adolf Eichmann ✓ | [ישיבה 96 לי אין עצה אחרת, גם איני רוצה להשיא לך עצה, אלא שאני רוצה לעזור לעצמי, ולא באמירת](https://www.youtube.com/watch?v=qKTqG64qe5c) | text+title |
| 96 |  t208–211 | audio | 32:56 | Adolf Eichmann ✓ | [ישיבה 96 הנאשם סימן ההיכר בא לשמש היכר למעמד המיוחד. איך אבטא זאת אחרת? ש. האם, אם כן,](https://www.youtube.com/watch?v=09pjioGqtyI) | text+title |
| 96 | afternoon | film | 35:33 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 96   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=3-r5H3Bl17Q) | title |
| 96 | afternoon | film | 1:02:41 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 96   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=qoBzX25qGEo) | title |
| 96 | afternoon | film | 31:45 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 96   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=m7ktUSQbfj8) | title |
| 96 | afternoon #1 | film | 59:19 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 96   ישיבת אחר הצהריים 1](https://www.youtube.com/watch?v=WkKoII-YPzQ) | title |
| 97 | morning t141–145 | audio | 1:04:54 | Adolf Eichmann ✓ | [ישיבה 97- בוקר. האוזנר ממשיך בחקירה הנגדית. ממישהו הוראה, אתה הקטן, המסכן, חסר החשיבות,](https://www.youtube.com/watch?v=QINo8s7RyDw) | text+title |
| 97 | morning t103–251 | audio | 1:04:54 | Adolf Eichmann ✓ | [ישיבה 97- בוקר. האוזנר ממשיך בחקירה הנגדית. ת. כן, גם זה נכון, כמה רשויות מקומיות לא נהגו ](https://www.youtube.com/watch?v=htH6rUPLvjc) | text+title |
| 97 | morning t380–380 | audio | 1:04:45 | Adolf Eichmann ✓ | [ישיבה 97- בוקר. האוזנר ממשיך בחקירה הנגדית. ישיבה 98- בוקר. ת. נקודה זו, אין לה, מן הסתם, ](https://www.youtube.com/watch?v=Nnqh4wENxdM) | text+title |
| 97 | morning | film | 1:04:59 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 97   ישיבת בוקר](https://www.youtube.com/watch?v=A3sahYOxA8U) | title |
| 97 | morning | film | 1:05:21 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 97   ישיבת בוקר](https://www.youtube.com/watch?v=4FtKVotfHLs) | title |
| 97 |  t0–2 | audio | 1:04:14 | Adolf Eichmann | [ישיבה מס' 97 א' באב תשכ"א (14 ביולי 1961) אב בית הדין אני פותח את הישיבה התשעים ושבע של המ](https://www.youtube.com/watch?v=xIYj1yTm1-I) | text+title |
| 97 | afternoon | film | 1:02:01 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 97   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=G2cpd3YD8e8) | title |
| 97 | afternoon | film | 35:50 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 97   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=q4laYgvQK6A) | title |
| 98 | morning t64–66 | audio | 1:04:44 | Adolf Eichmann ✓ | [ישיבה 98- בוקר. ש. אתה צודק, אני לא הבנתי נכון. אבל בנוגע לפינוי פולנים מהרייך, אתה עסקת ע](https://www.youtube.com/watch?v=Aeehs7X6VRQ) | text+title |
| 98 | morning t175–175 | audio | 1:04:51 | Adolf Eichmann ✓ | [ישיבה 98- בוקר. ת. זה אולי ניב כזה, אולם מפי הימלר לא שמעתי אותו, כי מעולם לא דיברתי עם הי](https://www.youtube.com/watch?v=Rtk2VFIRTZM) | text+title |
| 98 | morning | film | 53:06 | Adolf Eichmann ✓ | [משפט אייכמן - ישיבה מספר 98 - ישיבת בוקר](https://www.youtube.com/watch?v=m7ICzQdfWz4) | title |
| 98 | morning | film | 1:05:06 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 98   ישיבת בוקר](https://www.youtube.com/watch?v=2muMykVdIME) | title |
| 98 | morning | film | 1:05:45 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 98   ישיבת בוקר](https://www.youtube.com/watch?v=cThCjlVmAqI) | title |
| 98 | afternoon | film | 31:06 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 98   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=BUaEWpoTNsk) | title |
| 99 | morning/afternoon t276–277 | audio | 1:04:47 | Adolf Eichmann ✓ | [ישיבה 99- אחה"צ. ישיבה 100- בוקר. ת. בזאת כמובן אני מודה על נקלה, כי קיבלתי את ההוראה לכתו](https://www.youtube.com/watch?v=-HoYNCYntvM) | text+title |
| 99 | afternoon t0–5 | audio | 1:05:16 | Adolf Eichmann ✓ | [ישיבה 99- אחה"צ. ישיבה מס' 99 ד' באב תשכ"א (17 ביולי 1961) אב בית הדין אני פותח את הישיבה ](https://www.youtube.com/watch?v=xVdK3LKx3ac) | text+title |
| 99 | afternoon t131–132 | audio | 1:05:16 | Adolf Eichmann ✓ | [ישיבה 99- אחה"צ. סוגים אלה אותם לא צריך היה לפ?נות לפי ההנחיות, הם אומנם לא פונו, אולם, אם](https://www.youtube.com/watch?v=aWHU3mMTQG4) | text+title |
| 99 | afternoon | film | 40:36 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 99   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=1b4-8GhtOe8) | title |
| 99 | afternoon | film | 29:35 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 99   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=cV5M-oF1hHw) | title |
| 99 | afternoon | film | 1:05:52 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 99   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=pG6ecWEQH5k) | title |
| 99 |  | film | 1:05:21 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 99   ישיבת צהריים](https://www.youtube.com/watch?v=ACSCD-bvcpM) | title |
| 100 | morning t90–91 | audio | 1:04:46 | Adolf Eichmann ✓ | [ישיבה 100- בוקר. המשך חקירת אייכמן. שה"תיק החום", או ביתר דיוק השינויים שנתבקש רוזנברג להכ](https://www.youtube.com/watch?v=X-9aV9U7kwQ) | text+title |
| 100 | morning t220–220 | audio | 1:05:02 | Adolf Eichmann ✓ | [ישיבה 100- בוקר. המשך חקירת אייכמן. ת. זה היה הניסיון שלי לברר את כל האפשרויות, לרדת לסוף ](https://www.youtube.com/watch?v=zWGTtW-Nuh8) | text+title |
| 100 | morning t346–347 | audio | 56:55 | Adolf Eichmann ✓ | [ישיבה 100- בוקר. המשך חקירת אייכמן. . מי זה כאן ?Ich? ("טני"), זה מה שאני רוצה לדעת: זה את](https://www.youtube.com/watch?v=avMHVopb4FY) | text+title |
| 100 | morning/afternoon | film | 1:03:58 | Adolf Eichmann ✓ | [משפט אייכמן - ישיבה מספר 100+101 - ישיבת בוקר+ אחר הצהריים](https://www.youtube.com/watch?v=HNGcqbfbXnE) | title |
| 100 | morning | film | 35:01 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 100   ישיבת בוקר](https://www.youtube.com/watch?v=ZB6lxiaxIg8) | title |
| 100 | morning | film | 1:03:48 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 100   ישיבת בוקר](https://www.youtube.com/watch?v=mxkaSkWiLi4) | title |
| 100 | morning | film | 1:17:10 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 100   ישיבת בוקר](https://www.youtube.com/watch?v=813rbuv5vpY) | title |
| 100 | morning | film | 53:39 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 100   ישיבת בוקר](https://www.youtube.com/watch?v=96J6IkQt7h0) | title |
| 101 | afternoon t0–2 | audio | 1:06:00 | Adolf Eichmann ✓ | [ישיבה 101- אחה"צ. האוזנר ממשיך בחקירה הנגדית. פעילותו של דנקר ואייכמן באיטליה. פעילותו של ](https://www.youtube.com/watch?v=6DfxSq3C8bw) | text+title |
| 101 | afternoon t104–106 | audio | 1:04:35 | Adolf Eichmann ✓ | [ישיבה 101- אחה"צ. האוזנר מביא קטעים מדברי ד"ר זוקס. "אייכמן עמד אחר ליד מילר מאשר מתחתיו,](https://www.youtube.com/watch?v=4je9v4Xh0Xg) | text+title |
| 101 | afternoon t201–202 | audio | 1:04:06 | Adolf Eichmann ✓ | [ישיבה 101- אחה"צ. , פולני, שם פרטי, שם, יום הולדת. לפיכך הנ"ל הוא כשיר לגירמון". ובעמ' 302](https://www.youtube.com/watch?v=n6iM6CZotVg) | text+title |
| 101 | afternoon | film | 1:07:17 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 101   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=Rh3yOYe8xvU) | title |
| 101 | afternoon | film | 1:02:07 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 101   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=vo8_MawfXB0) | title |
| 101 | afternoon #1 | film | 30:31 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 101   ישיבת אחר הצהריים 1](https://www.youtube.com/watch?v=8Ac0xo7mu8A) | title |
| 102 | morning t50–51 | audio | 1:04:05 | Adolf Eichmann ✓ | [ישיבה 102- בוקר. יו?תר לי להוסיף עוד לשם השלמה. הרי ניתן לקבוע בוודאות אם גבלס נכח. אני או](https://www.youtube.com/watch?v=4TFCw7X2jB8) | text+title |
| 102 | morning t179–211 | audio | 1:04:20 | Adolf Eichmann ✓ | [ישיבה 102- בוקר. היועץ המשפטי אם בית המשפט יורה לתת לנו אחר כך את שני אלה, נדפיס אותם כרגי](https://www.youtube.com/watch?v=xaNkrdzbHY4) | text+title |
| 102 | morning t310–310 | audio | 58:25 | Adolf Eichmann ✓ | [ישיבה 102- בוקר. ובמחנה הזה היה גלובוצ'ניק (Globocnik) מבצע השמדות, או שבוצעו לאחר מכן השמ](https://www.youtube.com/watch?v=nHjwe5mssY8) | text+title |
| 102 | morning | film | 1:05:51 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 102   ישיבת בוקר](https://www.youtube.com/watch?v=OMqXIumeHjI) | title |
| 102 | morning | film | 1:05:39 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 102   ישיבת בוקר](https://www.youtube.com/watch?v=oeoS_EKvJy0) | title |
| 102 | morning #1 | film | 45:12 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 102   ישיבת בוקר 1](https://www.youtube.com/watch?v=aZNLAiIve1s) | title |
| 103 | afternoon t2–2 | audio | 32:53 | Adolf Eichmann ✓ | [ישיבה 103- אחה"צ. האוזנר ממשיך בחקירה הנגדית. פרשת הונגריה. ישיבה מס' 103 ו' באב תשכ"א](https://www.youtube.com/watch?v=Yl40NtYgW9M) | text+title |
| 103 | afternoon t245–254 | audio | 32:29 | Adolf Eichmann ✓ | [ישיבה 103- אחה"צ. האוזנר ממשיך בחקירה הנגדית. המשך פרשת הונגריה. ש. לגבי גיזי פליישמן ניתן](https://www.youtube.com/watch?v=lMxXgGC4Clw) | text+title |
| 103 | afternoon t310–330 | audio | 24:08 | Adolf Eichmann ✓ | [ישיבה 103- אחה"צ. התשובות על שאלות לנדוי בעברית-תרגום. לנדוי-מדוע תמכת בעסקת המשאיות? האוז](https://www.youtube.com/watch?v=jbp9YxVxp_Y) | text+title |
| 103 | afternoon | film | 1:06:10 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 103   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=-VSqosQ26UQ) | title |
| 103 | afternoon | audio | 1:04:16 | Adolf Eichmann | [ישיבה 103- אחה"צ. האוזנר ממשיך בחקירה הנגדית. פרשת הונגריה. ביקרת במחנות בהונגריה? לא ביקר](https://www.youtube.com/watch?v=7qzmVe38oRQ) | title |
| 103 | afternoon #1 | film | 1:09:02 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 103   ישיבת אחר הצהריים 1](https://www.youtube.com/watch?v=e-Nu6gX79EU) | title |
| 104 | morning t249–252 | audio | 1:02:23 | Adolf Eichmann ✓ | [ישיבה 104- בוקר. היועץ המשפטי אתה זוכר למי היה שייך הבית אשר גרת בו בבודפשט? הנאשם לא, זאת](https://www.youtube.com/watch?v=pjsskT-NtRw) | text+title |
| 104 | morning | film | 35:52 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 104   ישיבת בוקר](https://www.youtube.com/watch?v=AY7cR55tFpc) | title |
| 104 | morning | film | 1:00:04 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 104   ישיבת בוקר](https://www.youtube.com/watch?v=ISHaDpBomxc) | title |
| 104 | morning | audio | 1:06:04 | Adolf Eichmann | [ישיבה 104- בוקר. ישיבה מס' 104 ז' באב תשכ"א (20 ביולי 1961) אב בית הדין אני פותח את הישיבה](https://www.youtube.com/watch?v=r6nwSwQKZ7E) | title |
| 104 | morning #1 | film | 33:28 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 104   ישיבת בוקר 1](https://www.youtube.com/watch?v=GRau-UZv8-s) | title |
| 105 | morning/afternoon t171–171 | audio | 1:05:19 | Adolf Eichmann ✓ | [ישיבה 105- אחה"צ. ישיבה 106- בוקר. חיים לפי עקרון קנט, לחיים, עד כמה שאני אדון לעצמי, לרצו](https://www.youtube.com/watch?v=ZQ6OnW3v0Eg) | text+title |
| 105 | afternoon t92–140 | audio | 1:05:19 | Adolf Eichmann ✓ | [ישיבה 105- אחה"צ. תרגום השאלות והתשובות האחרונות סרט אחרון פרשת רטקה בפריס. "עקרון הטרטורא](https://www.youtube.com/watch?v=gB9qS7l-uq8) | text+title |
| 105 |  | film | 32:18 | Adolf Eichmann ✓ | [משפט אייכמן - ישיבה 105](https://www.youtube.com/watch?v=5sbFK6VctXo) | title |
| 105 | afternoon | film | 24:24 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 105   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=pt-uu5n5L8k) | title |
| 105 | afternoon | film | 10:19 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 105  ישיבת אחר הצהריים](https://www.youtube.com/watch?v=OG29B6vXuvs) | title |
| 105 | afternoon | film | 50:45 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 105   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=QIleP5MNKTs) | title |
| 105 | afternoon | audio | 1:03:27 | Adolf Eichmann | [ישיבה 105- אחה"צ. החלטת בית-המשפט. סרווצאיוס חוקר ביחס להוצאת ספר ע"י זאסן, תחילת החקירה ח](https://www.youtube.com/watch?v=JrBpLR61u0s) | title |
| 105 | afternoon #1 | film | 1:05:51 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 105   ישיבת אחר הצהריים 1](https://www.youtube.com/watch?v=FD9-9RBymyA) | title |
| 106 | morning t92–92 | audio | 1:02:47 | Adolf Eichmann ✓ | [ישיבה 106- בוקר. חקירת השופטים. ד"ר רווה. ת. יש לזכור כי פרק היהודים היה פרק שונה לחלוטין](https://www.youtube.com/watch?v=aX7YVmknoLc) | text+title |
| 106 | morning t237–237 | audio | 1:05:25 | Adolf Eichmann ✓ | [ישיבה 106- בוקר. חקירת השופטים. ע"י השופט הלוי. השופט הלוי גם אני ארשה לעצמי לסטות מהנוהג](https://www.youtube.com/watch?v=6NTIe8LG7qY) | text+title |
| 106 | morning t333–336 | audio | 1:06:56 | Adolf Eichmann ✓ | [ישיבה 106- בוקר. חקירת השופטים. "אנו יושבים כולנו בספינה אחת ואיש לא י?רד ממנה, ומי שייפרד](https://www.youtube.com/watch?v=9aS3rb6thgc) | text+title |
| 106 | morning t495–496 | audio | 1:06:56 | Adolf Eichmann ✓ | [ישיבה 106- בוקר. חקירת השופטים. ישיבה 107- בוקר. חקירת השופט לנדוי. למשל זיקס שהיה אז ס"ס ](https://www.youtube.com/watch?v=utSc1wkEilQ) | text+title |
| 106 | morning | film | 56:16 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבת בוקר](https://www.youtube.com/watch?v=eHhbrjGfBFg) | title |
| 106 | morning | film | 1:08:48 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבה בוקר](https://www.youtube.com/watch?v=UDwP796ewU0) | title |
| 106 | morning | film | 1:11:17 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבת בוקר](https://www.youtube.com/watch?v=7YX-DrM80Bw) | title |
| 106 | morning | film | 58:10 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבת בוקר](https://www.youtube.com/watch?v=QAppx_15OPA) | title |
| 106 | morning | film | 1:08:48 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבה בוקר](https://www.youtube.com/watch?v=NvcqJD4QS3M) | title |
| 106 | morning | film | 1:01:23 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבת בוקר](https://www.youtube.com/watch?v=aYIZ_LO2q-M) | title |
| 106 | morning | film | 1:01:45 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 106   ישיבת בוקר](https://www.youtube.com/watch?v=c84b9CFxwVs) | title |
| 107 | morning t96–97 | audio | 1:05:06 | Adolf Eichmann ✓ | [ישיבה 107- בוקר. חקירת השופט לנדוי. בסוף הסרט התחיל האוזנר לשאול. לאחר מכן פיענחה](https://www.youtube.com/watch?v=Q_1FrZgrMx4) | text+title |
| 107 | morning t256–256 | audio | 1:04:08 | Adolf Eichmann ✓ | [ישיבה 107- בוקר. חקירת היועץ המשפטי. גמר העדות של אייכמן. עדויות הגנה של הסניגוריה](https://www.youtube.com/watch?v=Uncat_SacTc) | text+title |
| 107 | morning | film | 41:52 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107   ישיבת בוקר](https://www.youtube.com/watch?v=gvM8WJKtmBA) | title |
| 107 | morning/afternoon | film | 21:19 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107+108   ישיבת בוקר+אחר הצהריים](https://www.youtube.com/watch?v=5mTxh4s0acU) | title |
| 107 | morning | film | 52:07 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107   ישיבת בוקר](https://www.youtube.com/watch?v=Uu42IE3ENrQ) | title |
| 107 | morning | film | 32:45 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107   ישיבת בוקר](https://www.youtube.com/watch?v=GvdXhfDqUrw) | title |
| 107 | morning/afternoon | film | 1:04:45 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107+108   ישיבת בוקר + אחר הצהריים](https://www.youtube.com/watch?v=cprH1EcQVEg) | title |
| 107 | morning | film | 52:09 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107   ישיבת בוקר](https://www.youtube.com/watch?v=bOXFd4njEFo) | title |
| 107 | morning | film | 54:50 | Adolf Eichmann ✓ | [משפט אייכמן   ישיבה מספר 107   ישיבת בוקר](https://www.youtube.com/watch?v=8WPautAlnu8) | title |
| 107 | morning | audio | 1:05:01 | Adolf Eichmann | [ישיבה 107- בוקר. המשך עדויות ההגנה של הסניגוריה - עדות קרומיי. עדות בר. בתיק נמצא גם תמלול](https://www.youtube.com/watch?v=5gMyDc_unOg) | title |
| 108 | morning/afternoon t115–115 | audio | 1:05:02 |  | [ישיבה 108- אחה"צ. סרוואציוס מביא עדויות. ישיבה 109 -בוקר. סרוואציוס מגיש את עדותו של סלאבי](https://www.youtube.com/watch?v=T2PPfSD8Wmg) | text+title |
| 108 | afternoon t17–19 | audio | 1:05:01 |  | [ישיבה 108- אחה"צ. להליכים פליליים בווינה, טען עד אחד כי ראה אותי במחנה האיסוף קישטרצ'ה.](https://www.youtube.com/watch?v=WuE-ua1d8IQ) | text+title |
| 108 | afternoon t64–64 | audio | 1:05:02 |  | [ישיבה 108- אחה"צ. סרוואציוס מביא עדויות. 50 במספר, ולאחר מכן באופן שוטף יהודים כמסיתים קומ](https://www.youtube.com/watch?v=W7Yb9c8ffj8) | text+title |
| 108 | afternoon | film | 1:02:56 |  | [משפט אייכמן   ישיבה מספר 108   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=k2Le5kgGa7Q) | title |
| 108 | afternoon | film | 1:05:10 |  | [משפט אייכמן    ישיבה מספר 108   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=ypaaoucsyFY) | title |
| 109 | morning t144–144 | audio | 52:45 |  | [ישיבה 109- בוקר. שהוגש התצהיר נ19/. אב בית הדין זו עדות הזמה? היועץ המשפטי עדות הזמה.](https://www.youtube.com/watch?v=7FORFJyaTOE) | text+title |
| 109 | morning | film | 46:23 |  | [משפט אייכמן - ישיבה מספר 109 - ישיבת בוקר](https://www.youtube.com/watch?v=81QpcVbeJTw) | title |
| 109 | morning | film | 1:01:53 |  | [משפט אייכמן - ישיבה מספר 109 - ישיבת בוקר](https://www.youtube.com/watch?v=Mg9L4jCCUuI) | title |
| 109 | morning | film | 1:01:53 |  | [משפט אייכמן - ישיבה מספר 109 - ישיבת בוקר](https://www.youtube.com/watch?v=n144Rh8t7B0) | title |
| 109 | morning | film | 59:46 |  | [משפט אייכמן   ישיבה מספר 109   ישיבת בוקר](https://www.youtube.com/watch?v=WXPgsLYF9i4) | title |
| 109 | morning | film | 22:01 |  | [משפט אייכמן   ישיבה מספר 109   ישיבת בוקר](https://www.youtube.com/watch?v=Mep9fXNCpZ8) | title |
| 109 | morning | film | 47:13 |  | [משפט אייכמן   ישיבה מספר 109   ישיבת בוקר](https://www.youtube.com/watch?v=2sHFntxgbiY) | title |
| 109 | morning | audio | 1:04:48 |  | [ישיבה 109- בוקר. סרוואציוס מגיש מסמכים. סרוואציוס מסיים את ההגנה. האוזנר-מבקש להודיע על מס](https://www.youtube.com/watch?v=Yx4MrflQJO0) | title |
| 109 |  | film | 25:46 |  | [משפט אייכמן   ישיבה מספר 109   הפסקה בין דיונים](https://www.youtube.com/watch?v=NkYUSoyjoQ0) | title |
| 110 | morning t0–2 | audio | 1:04:34 |  | [ישיבה 110- בוקר. נאום הסיכום של האוזנר. ישיבה מס' 110 כ"ו באב תשכ"א (8 באוגוסט 1961) אב בי](https://www.youtube.com/watch?v=Z6XdedsIjCQ) | text+title |
| 110 | morning t5–5 | audio | 1:04:39 |  | [ישיבה 110- בוקר. נאום הסיכום של האוזנר. הס"ד והגסטאפו. לכל אחד מחבר המרעים תפקיד מוגדר במז](https://www.youtube.com/watch?v=0-J9w1tJKKw) | text+title |
| 110 | morning t21–21 | audio | 1:04:46 |  | [ישיבה 110- בוקר. נאום הסיכום של האוזנר. על השבועה שח?ייבה נאמנות ללא מצרים לאדולף](https://www.youtube.com/watch?v=OAiD61Z2B1g) | text+title |
| 110 | morning t32–32 | audio | 1:03:50 |  | [ישיבה 110- בוקר. נאום הסיכום של האוזנר. ולזאסן הוסיף, כי עשה את הדברים האיומים מתוך חדווה ](https://www.youtube.com/watch?v=10PkaEWjUF8) | text+title |
| 110 | morning | film | 46:26 |  | [משפט אייכמן - ישיבה מספר 110 - ישיבת בוקר](https://www.youtube.com/watch?v=AUfD3KAGDbA) | title |
| 110 | morning | film | 46:26 |  | [משפט אייכמן - ישיבה מספר 110 - ישיבת בוקר](https://www.youtube.com/watch?v=-m_k_Yap4Ms) | title |
| 110 | morning | film | 45:50 |  | [משפט אייכמן - ישיבה מספר 110 - ישיבת בוקר](https://www.youtube.com/watch?v=j9E4ctAiUpI) | title |
| 110 | morning/afternoon | film | 58:22 |  | [משפט אייכמן   ישיבה מספר 110+111   ישיבת בוקר+ אחר הצהריים](https://www.youtube.com/watch?v=i7G76nYI9xc) | title |
| 110 |  t32–32 | audio | 1:03:50 |  | [משפט אייכמן- ישיבה 110](https://www.youtube.com/watch?v=dNI0-mcn65s) | text+title |
| 111 | afternoon t0–4 | audio | 1:04:23 |  | [ישיבה 111- אחה"צ. האוזנר ממשיך בנאום הסיכום. מזכיר 2 ארועים - 1) התייצבות אייכמן בפני הימל](https://www.youtube.com/watch?v=_srCb1N76tM) | text+title |
| 111 |  t12–12 | audio | 1:03:43 |  | [משפט אייכמן- ישיבה 111](https://www.youtube.com/watch?v=iShSlg2HVic) | text+title |
| 111 | afternoon t12–12 | audio | 1:03:42 |  | [ישיבה 111- אחה"צ. האוזנר ממשיך בנאום הסיכום. מתאר את שטת המצודים בערים שונות של אירופה.](https://www.youtube.com/watch?v=y1YL5yRgcng) | text+title |
| 111 | afternoon t20–27 | audio | 20:14 |  | [ישיבה 111- אחה"צ. האוזנר ממשיך בנאום הסיכום. קבע את כיווני הנסיעה להשמדה (חתם את גזר דינם ](https://www.youtube.com/watch?v=ZlkIPcT1f2I) | text+title |
| 111 | afternoon | film | 59:00 |  | [משפט אייכמן   ישיבה מספר 111   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=u_rn67jgrBo) | title |
| 111 | afternoon | film | 27:46 |  | [משפט אייכמן   ישיבה מספר 111   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=tLFjj5v28GA) | title |
| 111 | afternoon | film | 27:46 |  | [משפט אייכמן - ישיבה מספר 111 - ישיבת אחר הצהריים](https://www.youtube.com/watch?v=M-I1CUBAF9A) | title |
| 111 | afternoon #1 | film | 43:59 |  | [משפט אייכמן   ישיבה מספר 111   ישיבת אחר הצהריים 1](https://www.youtube.com/watch?v=TTUiG0XoJNE) | title |
| 112 | morning t0–4 | audio | 1:04:46 |  | [ישיבה 112- בוקר. האוזנר ממשיך בנאום הסיכום. ישיבה מס' 112 כ"ז באב תשכ"א (9 באוגוסט 1961)](https://www.youtube.com/watch?v=vDOZCiUxwgA) | text+title |
| 112 | morning t21–21 | audio | 46:38 |  | [ישיבה 112- בוקר. האוזנר ממשיך בנאום הסיכום. כאשר השפעתו של מילר עלתה במשרד הראשי לביטחון ה](https://www.youtube.com/watch?v=js0oP_Bx3V8) | text+title |
| 112 | morning t22–23 | audio | 1:05:16 |  | [ישיבה 112- בוקר. האוזנר ממשיך בנאום הסיכום. יסיים את טיעונו ביום שני על כל פנים, כנראה גם ](https://www.youtube.com/watch?v=ME7tsgOntDg) | text+title |
| 112 | morning t47–47 | audio | 32:03 |  | [ישיבה 113- בוקר. האוזנר ממשיך בנאום הסיכום. גרייזר, מי שהיה גאולייטר של הוורתגאו (Warthega](https://www.youtube.com/watch?v=qzMeKLO2dhA) | text (title says 113) |
| 112 | morning | film | 51:58 |  | [משפט אייכמן - ישיבה מספר 112 - ישיבת בוקר](https://www.youtube.com/watch?v=rGx80fMXGAg) | title |
| 112 | morning | film | 41:42 |  | [משפט אייכמן - ישיבה מספר 112 - ישיבת בוקר](https://www.youtube.com/watch?v=q2LtBdxy2mo) | title |
| 112 | morning | film | 1:00:28 |  | [משפט אייכמן   ישיבה מספר 112   ישיבת בוקר](https://www.youtube.com/watch?v=rHz1UVxLK7w) | title |
| 112 | morning | film | 57:30 |  | [משפט אייכמן   ישיבה מספר 112   ישיבת בוקר](https://www.youtube.com/watch?v=lGTTzW1pYpo) | title |
| 112 | afternoon | film | 48:15 |  | [משפט אייכמן   ישיבה מספר 112   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=-Zd93Ou1BWM) | title |
| 112 | afternoon | film | 19:25 |  | [משפט אייכמן   ישיבה מספר 112   ישיבת אחר הצהריים](https://www.youtube.com/watch?v=dGC4cy-3aa4) | title |
| 113 | morning t28–28 | audio | 1:04:32 |  | [ישיבה 113- בוקר. האוזנר ממשיך בנאום הסיכום. לא נשכח את החסד שגמל עמנו בית המלוכה הבלגי והמ](https://www.youtube.com/watch?v=npknFCYXA2A) | text+title |
| 113 | morning t60–60 | audio | 1:04:31 |  | [ישיבה 113- בוקר. האוזנר ממשיך בנאום הסיכום. את המדינות הגרורות לתת להם את היהודים. תנו את ](https://www.youtube.com/watch?v=e2PqWPf_wJo) | text+title |
| 113 | morning t81–81 | audio | 49:16 |  | [ישיבה 114- בוקר. דברי סיכום של הסניגור סרוואציוס. אין צורך בהשגחה מיוחדת. אפילו בלי אותו מ](https://www.youtube.com/watch?v=ppn6Fz0UXqY) | text (title says 114) |
| 113 | morning | film | 58:08 |  | [משפט אייכמן   ישיבה 113  ישיבת בוקר](https://www.youtube.com/watch?v=COCu7P_2rQU) | title |
| 113 | morning | film | 58:08 |  | [משפט אייכמן   ישיבה 113  ישיבת בוקר](https://www.youtube.com/watch?v=QVQseHeVDxw) | title |
| 113 | morning | film | 35:45 |  | [משפט אייכמן   ישיבה מספר 113   ישיבת בוקר](https://www.youtube.com/watch?v=Fk1ZZB9EW0o) | title |
| 113 | morning | film | 12:16 |  | [משפט אייכמן   ישיבה מספר 113   ישיבת בוקר](https://www.youtube.com/watch?v=5UVca30D7DU) | title |
| 113 | morning | film | 59:19 |  | [משפט אייכמן   ישיבה מספר 113   ישיבת בוקר](https://www.youtube.com/watch?v=9_RjOObok8w) | title |
| 113 | morning | film | 51:36 |  | [משפט אייכמן   ישיבה מספר 113   ישיבת בוקר](https://www.youtube.com/watch?v=lw2xcv3bNdk) | title |
| 113 | morning #1 | film | 36:02 |  | [משפט אייכמן   ישיבה מספר 113   ישיבת בוקר 1](https://www.youtube.com/watch?v=79ghx4sJ8Yo) | title |
| 113 | morning #2 | film | 58:08 |  | [משפט אייכמן   ישיבה 113  ישיבת בוקר 2](https://www.youtube.com/watch?v=cmkUe4R2nT0) | title |
| 113 |  t0–4 | audio | 1:04:44 |  | [ישיבה מס' 113 כ"ח באב תשכ"א (10 באוגוסט 1961) אב בית הדין אני פותח את הישיבה המאה ושלוש עש](https://www.youtube.com/watch?v=2t9vS3w1W3M) | text+title |
| 114 | morning t0–3 | audio | 1:04:31 |  | [ישיבה 114- בוקר. דברי סיכום של הסניגור סרוואציוס. ישיבה מס' 114 ב' באלול תשכ"א (14 באוגוסט](https://www.youtube.com/watch?v=JbYMyAwnNOs) | text+title |
| 114 | morning t14–14 | audio | 1:15:28 |  | [ישיבה 114- בוקר. דברי סיכום של הסניגור סרוואציוס. פרטי האישום 1?6: תמצית האישום נשארת כדלק](https://www.youtube.com/watch?v=2zS4sFKEBNo) | text+title |
| 114 | morning t24–24 | audio | 1:01:32 |  | [ישיבה 114- בוקר. דברי סיכום של הסניגור סרוואציוס. אני מגיע עתה לפרט העיקרי באישום ? פרט המ](https://www.youtube.com/watch?v=_xlY7PW6vag) | text+title |
| 114 | morning t25–25 | audio | 1:04:48 |  | [ישיבה 114- בוקר. דברי סיכום של הסניגור סרוואציוס. ועתה ? לעדויות עדי התביעה שבגרמניה.](https://www.youtube.com/watch?v=Vhb1IrX6grU) | text+title |
| 114 | morning t25–25 | audio | 1:03:46 |  | [ישיבה 114- בוקר. דברי סיכום של הסניגור סרוואציוס. ועתה ? לעדויות עדי התביעה שבגרמניה.](https://www.youtube.com/watch?v=e8amfKWsU4k) | text+title |
| 114 | morning | film | 17:26 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=OvO_v1MzAPc) | title |
| 114 | morning | film | 17:26 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=fPXPZ6w_rdY) | title |
| 114 | morning | film | 32:36 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=rGEmpcjDQuM) | title |
| 114 | morning | film | 39:22 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=YHr7Uht8KqM) | title |
| 114 | morning | film | 59:39 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=wpIi2Ou_UJw) | title |
| 114 | morning | film | 19:07 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=d8rTsA0HMWo) | title |
| 114 | morning | film | 37:35 |  | [משפט אייכמן   ישיבה מספר 114   ישיבת בוקר](https://www.youtube.com/watch?v=TcKJnCoPTG0) | title |
| 114 |  t60–60 | audio | 17:38 |  | [ולסיום, יש לדון בעוד נקודה אחת הראויה לתשומת לב מיוחדת. הכוונה היא לשאלת ההתיישנות.](https://www.youtube.com/watch?v=hovBk25eMNM) | text |
| 114 |  t82–82 | audio | 1:02:21 |  | [המשך דבריו של השופט בנימין הלוי בעמ' 1662 במילים: בבלגיה לא היו מוסמכים לעצור את המבקש מסת](https://www.youtube.com/watch?v=1WTIlYgFsUQ) | text |
| 114 |  t94–99 | audio | 1:02:28 |  | [המשך דברי השופט רווה החל מעמ'1684 במילים: נסקור ביצוע הפתרון הסופי לארצותיו. מסתיים בעמ' 1](https://www.youtube.com/watch?v=2fIMmec6x3U) | text |
| 114 |  t102–109 | audio | 1:03:07 |  | [מתחיל בעמ' 1694 בדבריו של אב"ד משה לנדאו:המערכה האחרונה בטרגדיה של יהדות אירופה, אחרי דברי](https://www.youtube.com/watch?v=QK0itRml0TI) | text |
| 114 |  t127–137 | audio | 1:02:59 |  | [מתחיל בעמ' 1710 במילים של השופט בנימין הלוי: נתיני חוץ כאלה הוא מטפל מסתיים בעמ' 1717 בילי](https://www.youtube.com/watch?v=mpSeR9KEhPg) | text |
| 114 |  t137–146 | audio | 1:05:12 |  | [מתחיל בעמ' 1717 במילים של השופט הלוי: רשמית לנשיא מרכז היהודים מסתיים בעמ' 1724](https://www.youtube.com/watch?v=XrIswIwCsc4) | text |
| 114 |  t156–157 | audio | 1:01:46 |  | [מתחיל בעמ' 1730 במילים שלהשופט רווה :שנאמרו שם בעמ' 1642 מסתיים בעמ' 1736 בדבריו של אב"ד מ](https://www.youtube.com/watch?v=4J0KQwNNWRw) | text |
| 115 |  t102–102 | audio | 27:06 |  | [ישיבה 115 המשך דבריו של השופט רווה מתחיל בעמ' 1691 : לפי הדוח היוגוסלבי הרשמי מסתיים בעמ' ](https://www.youtube.com/watch?v=lAj3mxwSUjU) | title ⚠ text points to session 114 (5 matches); kept the title |
| 115 |  | audio | 1:02:34 |  | [מתחיל בדברי השופט בנימין הלויבעמ' : 1649 military necessity מסתיים בעמ' 1658 במילים: על אף](https://www.youtube.com/watch?v=F_w95S4kptk) | pages (Judgment) |
| 115 |  | audio | 1:02:30 |  | [המשך דבריו של השופט בנימין הלוי מתחיל בעמ' 1658 במילים: ולהשפלת כבודו מסתיים בעמ' 1662 במי](https://www.youtube.com/watch?v=PhAU-np2zFM) | pages (Judgment) |
| 115 |  | audio | 1:01:34 |  | [דבריו של השופט יצחק רווה עדיין ישיבה 115 מתחיל בעמ' 1677 : מתאשרת ע"י הפרוטוקול של](https://www.youtube.com/watch?v=e8ksV6vw4qg) | title |
| 115 |  | audio | 1:04:45 |  | [מתחיל בעמ' 1705 . אב"ד אומר יכולים לתאר שהיו הולכות נשים... מסתיים בעמ' 1710 במילים של השו](https://www.youtube.com/watch?v=rgeE21hrY40) | pages (Judgment) |
| 115 |  | audio | 59:35 |  | [מתחיל בעמ' 1724 במילים של השופט רווה : השערה שאולי היתה לגינתר במישרין. מסתיים בעמ'](https://www.youtube.com/watch?v=zI0nY319u6c) | pages (Judgment) |
| 115 |  | audio | 1:01:50 |  | [מתחיל בעמ' 1736במיליו של אב"ד משה לנדאו במילים: 15.11.1940 מסתיים במילים של אב"ד לנדאו](https://www.youtube.com/watch?v=dRL_HnKF2Fs) | pages (Judgment) |
| 115 |  | audio | 1:01:16 |  | [מתחיל בעמ' 1742 במילים נאציונליסט טוב מסתיים בעמ' 1749 במילים של אדם בשם לנדוי (לא אב בית ](https://www.youtube.com/watch?v=MxSIDleyTAI) | pages (Judgment) |
| 115 |  | audio | 18:38 |  | [מתחיל בעמ' 1749 במילים של אב"ד : שאדוני כתב מסתיים בעמ' 1750 סיום ישיבה](https://www.youtube.com/watch?v=Qv1y37kdNDI) | pages (Judgment) |
| 115 |  | audio | 1:01:27 |  | [ישיבה 115 - פסק דין של בית המשפט המחוזי ירושלים . מר משה לנדאו פותח את השיבה ה 115 עומד](https://www.youtube.com/watch?v=2sua03BM4VY) | title |
| 120 |  t0–2 | audio | 1:03:56 |  | [ישיבה מס' 120 ו' בטבת תשכ"ב (13 בדצמבר 1961) אב בית הדין אני פותח את הישיבה המאה ועשרים של](https://www.youtube.com/watch?v=db6BdVxd0Bg) | text+title |
| 120 |  t3–15 | audio | 29:20 |  | [האם עקב זאת לא יוטל אותו עונש שבכוחו של בית המשפט להטיל על הארכי-רוצח שנלכד בכף? כבר נקבע ](https://www.youtube.com/watch?v=5zC9JDPRvG0) | text |
| 121 |  | film | 4:26 |  | [ארכיון המדינה  משפט אייכמן   ישיבה מספר 121   פסק הדין](https://www.youtube.com/watch?v=npWsCJI2ebE) | title |
| 121 |  | film | 4:26 |  | [ארכיון המדינה  משפט אייכמן   ישיבה מספר 121   פסק הדין](https://www.youtube.com/watch?v=558iQElQQU4) | title |
| 121 |  #1 | film | 15:33 |  | [משפט אייכמן   ישיבה מספר 121   פסק הדין 1](https://www.youtube.com/watch?v=btT2KgvM5GY) | title |
| 121 |  #2 | film | 4:26 |  | [ארכיון המדינה  משפט אייכמן   ישיבה מספר 121   פסק הדין 2](https://www.youtube.com/watch?v=Abge2Lt4wxA) | title |

## Trial uploads not yet placed

| Session | Part | Media | Length | Witnesses | Title | Placed by |
|---|---|---|---|---|---|---|
| ? |  | audio | 1:02:55 |  | [המשך דבריו של השופט בנימין הלויבמילים : עמ' 1670 1910 בעמ' 170 ואילך מסתיים בעמ' 1677](https://www.youtube.com/watch?v=_TFL27Hr7Mo) | — |
| ? |  | unknown |  |  | [](https://www.youtube.com/watch?v=4y3u6y2Xi1E) | — |
| ? |  | unknown |  |  | [](https://www.youtube.com/watch?v=8py72orXVPM) | — |
| ? |  | unknown |  |  | [](https://www.youtube.com/watch?v=OakaF9gvSSU) | — |
| ? |  | film | 9:07 |  | [ישיבת הפתיחה משפט אייכמן-גנזך המדינה-Eichmann trial](https://www.youtube.com/watch?v=FWYE-cXYGKY) | — |
| ? |  | film | 10:01 |  | [פסק דין משפט אייכמן- ארכיון המדינה Eichmann Trial Verdict](https://www.youtube.com/watch?v=AWXCx8LLK7w) | — |
| ? |  | film | 10:00 |  | [עדים במשפט אייכמן-גנזך המדינה Eichmann Trail Witnesses](https://www.youtube.com/watch?v=GHZYqHGbJIQ) | — |
| ? |  | compilation | 9:32 |  | [Witnesses At The EichmannTrial-Israel State Archives](https://www.youtube.com/watch?v=qob0mSk9f5w) | — |
| ? |  | film | 48:55 |  | [עדויות במשפט אייכמן עברית-ארכיון המדינה](https://www.youtube.com/watch?v=lfgJk4BFez4) | — |
| ? |  | film | 3:46 |  | [קטעי סרטים שהוצגו ע"י התביעה במשפט אייכמן](https://www.youtube.com/watch?v=J2BkkDp5nBw) | — |
| ? |  | film | 23:31 |  | [משפט אייכמן](https://www.youtube.com/watch?v=j9osT0ZbvJo) | — |
| ? |  | film | 8:40 |  | [משפט אייכמן](https://www.youtube.com/watch?v=uUmtrH29e4A) | — |
| ? |  | film | 12:20 |  | [משפט אייכמן](https://www.youtube.com/watch?v=ZH_1LHBwPzg) | — |
| ? |  | film | 1:01:35 |  | [משפט אייכמן](https://www.youtube.com/watch?v=YYmryZjroNc) | — |
| ? |  | film | 18:52 |  | [משפט אייכמן](https://www.youtube.com/watch?v=Gi47fT3crag) | — |
| ? |  | film | 7:29 |  | [משפט אייכמן](https://www.youtube.com/watch?v=hAB-YcNYxCA) | — |
| ? |  | film | 1:01:36 |  | [משפט אייכמן](https://www.youtube.com/watch?v=miuY35cEUC8) | — |
| ? |  | film | 19:32 |  | [משפט אייכמן](https://www.youtube.com/watch?v=Iqg6US4anwA) | — |
| ? |  | film | 35:45 |  | [משפט אייכמן](https://www.youtube.com/watch?v=sIiDT1Ux-iM) | — |
| ? |  | film | 2:29 |  | [משפט אייכמן](https://www.youtube.com/watch?v=cTtajZIqgfs) | — |
| ? |  | film | 35:16 |  | [משפט אייכמן](https://www.youtube.com/watch?v=7wfZ7Vxjb7c) | — |
| ? |  | audio | 3:22 |  | [משפט אייכמן](https://www.youtube.com/watch?v=zEfv-afLrco) | — |
| ? |  | film | 27:25 |  | [משפט אייכמן](https://www.youtube.com/watch?v=OLuXf9y7kxI) | — |
| ? |  | film | 8:02 |  | [משפט אייכמן עדות של רבקה יוסלבסקה](https://www.youtube.com/watch?v=rOSTHIthG3g) | — |
| ? |  | film | 26:53 |  | [משפט אייכמן](https://www.youtube.com/watch?v=sfLWAdEOyCc) | — |
| ? |  | film | 24:06 |  | [משפט אייכמן- תשובת האוזנר](https://www.youtube.com/watch?v=YlkoQFwpD50) | — |
| ? |  | film | 23:55 |  | [משפט אייכמן- רק מילא פקודות](https://www.youtube.com/watch?v=mimlWuxWM8Y) | — |
| ? |  | film | 5:13 |  | [משפט אייכמן- האוזנר משיב](https://www.youtube.com/watch?v=S_JyNPLSwck) | — |
| ? |  | film | 18:24 |  | [משפט אייכמן- על סמכות בית משפט](https://www.youtube.com/watch?v=7s7lTCalZc8) | — |
| ? |  | film | 6:38 |  | [משפט אייכמן- עונה לשאלות השופטים](https://www.youtube.com/watch?v=Exw-rqX1qfc) | — |
| ? |  | film | 1:39 |  | [משפט אייכמן-  יצחק זוקרמן](https://www.youtube.com/watch?v=XpNxfNjT6NE) | — |
| ? |  | film | 42:12 |  | [witnesses at eicmann trial 2](https://www.youtube.com/watch?v=JU7W6HxUXRk) | — |
| ? |  | film | 42:37 |  | [משפט אייכמן- לקט עדויות](https://www.youtube.com/watch?v=4plJea_2oOI) | — |
| ? |  | film | 42:12 |  | [witnesses at eicmann trial](https://www.youtube.com/watch?v=8MM25QxPkxc) | — |
| ? |  | audio | 28:51 |  | [ארכיון המדינה  משפט אייכמן ישיבה לפני פסק דין](https://www.youtube.com/watch?v=8nohDoX6Qu8) | — |
| ? |  | audio | 29:01 |  | [ארכיון המדינה  עדותה של יוסלבסקה רבקה 15](https://www.youtube.com/watch?v=X2iZqgj02_8) | — |
| ? |  | audio | 1:04:33 |  | [ארכיון המדינה  עדותה של יוסלבסקה רבקה](https://www.youtube.com/watch?v=EVG_LAAsJtU) | — |
| ? |  | audio | 1:04:17 |  | [משפט אייכמן-](https://www.youtube.com/watch?v=GcXbfrnrfG0) | — |
| ? |  | audio | 1:01:28 |  | [אייכמן. תאור הפתרון הסופי.השמדת הילדים ורדיפתם.](https://www.youtube.com/watch?v=AFHvYwXKnBo) | — |
| ? |  | audio | 1:04:46 |  | [את אייכמן לראשונה. לנדוי- מספר על חקירת אפרים הופשטטר את אייכמן. לס -מזהה את אייכמן. אחרי ](https://www.youtube.com/watch?v=Pbr7N3yL2Oo) | — |
| ? |  | audio | 1:05:11 |  | [משפט אייכמן- פסק דין](https://www.youtube.com/watch?v=QoHmnJrKnzc) | — |
| ? |  | film | 12:38 |  | [משפט אייכמן](https://www.youtube.com/watch?v=XWDOPHmbe3E) | — |
| ? |  | film | 4:30 |  | [משפט אייכמן](https://www.youtube.com/watch?v=l9HLPa6gPfY) | — |
| ? |  | film | 50:24 |  | [משפט אייכמן- נאום האוזנר](https://www.youtube.com/watch?v=Y75jFFqHj9o) | — |
| ? |  | film | 8:39 |  | [משפט אייכמן](https://www.youtube.com/watch?v=D8oy-8xaUHE) | — |
| ? |  | film | 9:51 |  | [משפט אייכמן](https://www.youtube.com/watch?v=bmzVvc1pntE) | — |
| ? |  | audio | 1:04:40 |  | [טס-136-14](https://www.youtube.com/watch?v=592LUiCpHow) | — |
| ? |  | film | 13:46 |  | [משפט אייכמן](https://www.youtube.com/watch?v=a6N-Zvmj0uQ) | — |
| ? |  | film | 6:51 |  | [משפט אייכמן](https://www.youtube.com/watch?v=VYayS2dVZEo) | — |
| ? |  | film | 5:47 |  | [משפט אייכמן העד מגיש שני מיכלים](https://www.youtube.com/watch?v=YBA-Hk4Oi3M) | — |
| ? |  | film | 10:47 |  | [משפט אייכמן  המשך על פסילת השופטים](https://www.youtube.com/watch?v=6q6MKvn_5g8) | — |
| ? |  | film | 13:36 |  | [משפט אייכמן  על פסילת השופטים](https://www.youtube.com/watch?v=RsaQ6Q1043Y) | — |
| ? |  | film | 1:00:53 |  | [משפט אייכמן](https://www.youtube.com/watch?v=9r1jkt8ChBg) | — |
| ? |  | film | 1:01:36 |  | [משפט אייכמן](https://www.youtube.com/watch?v=vXPFZaStRNY) | — |
| ? |  | film | 1:01:53 |  | [1467670 mpg](https://www.youtube.com/watch?v=7DI-XtNRxa8) | — |
| ? |  | film | 46:26 |  | [1443698](https://www.youtube.com/watch?v=W8JYXJHUFQQ) | — |
| ? |  | film | 51:58 |  | [1443687](https://www.youtube.com/watch?v=s4si1nz6vJY) | — |
| ? |  | film | 7:05 |  | [1443349](https://www.youtube.com/watch?v=GLIfWuG7onE) | — |
| ? |  | film | 53:06 |  | [1443367](https://www.youtube.com/watch?v=KOWoBPQVbBQ) | — |
| ? |  | film | 45:50 |  | [1446776](https://www.youtube.com/watch?v=uujFOvRGwMM) | — |
| ? |  | film | 1:04:22 |  | [1443507](https://www.youtube.com/watch?v=WKM9S6OcZSk) | — |
| ? |  | film | 8:40 |  | [משפט אייכמן](https://www.youtube.com/watch?v=TDq4ha9FdKc) | — |
| ? |  | film | 41:42 |  | [1446741](https://www.youtube.com/watch?v=4tHrCPvSKuQ) | — |
| ? |  | film | 39:44 |  | [1446765](https://www.youtube.com/watch?v=2Tcv-gl3xRI) | — |
| ? |  | film | 1:01:13 |  | [1446768](https://www.youtube.com/watch?v=kyR04gQx480) | — |
| ? |  | film | 19:32 |  | [משפט אייכמן](https://www.youtube.com/watch?v=c-zKJLnTAnE) | — |
| ? |  | film | 1:05:25 |  | [1443777](https://www.youtube.com/watch?v=Z2feE3wq2cA) | — |
| ? |  | film | 46:23 |  | [1443761](https://www.youtube.com/watch?v=E0SLYdPehew) | — |
| ? |  | film | 1:04:01 |  | [1443768](https://www.youtube.com/watch?v=YEDFHqUXB-8) | — |
| ? |  | film | 8:17 |  | [משפט אייכמן העד מגיש שני מיכלים](https://www.youtube.com/watch?v=eAEAqmoOQiY) | — |
| ? |  | film | 7:00 |  | [משפט אייכמן](https://www.youtube.com/watch?v=UEj8raD1D24) | — |
| ? |  | film | 19:51 |  | [משפט אייכמן](https://www.youtube.com/watch?v=lyx-Xrgap7M) | — |
| ? |  | film | 27:02 |  | [משפט אייכמן](https://www.youtube.com/watch?v=GYKLbtXvW0I) | — |
| ? |  #1 | film | 22:32 |  | [משפט אייכמן  סרט 1](https://www.youtube.com/watch?v=ise0FF0lSSQ) | — |
| ? |  #1 | audio | 32:39 |  | [משפט אייכמן   סרט 1א   פעם שניה](https://www.youtube.com/watch?v=oD9mQTb_FRI) | — |
| ? |  #2 | film | 22:31 |  | [משפט אייכמן  סרט 2](https://www.youtube.com/watch?v=5wBATcV3z9k) | — |
| ? |  #3 | film | 22:20 |  | [משפט אייכמן  סרט 3](https://www.youtube.com/watch?v=ebtU56t9UOo) | — |
| ? |  #3 | film | 17:17 |  | [משפט אייכמן  סרט 3](https://www.youtube.com/watch?v=vn1MDzWws-w) | — |

## Related (not the trial)

| Session | Part | Media | Length | Witnesses | Title | Placed by |
|---|---|---|---|---|---|---|
| ? |  | audio | 32:38 |  | [משפט (חקירת) אייכמן-סרט ג1 - לשכה 06](https://www.youtube.com/watch?v=8D5Zuey6wBo) | — |
| ? |  | film | 8:17 |  | [חקירת אייכמן במשפט אייכמן](https://www.youtube.com/watch?v=oebcVdtCVGY) | — |
| ? |  | audio | 32:46 |  | [משפט אייכמן   החקירה המשטרתית לשכה 06   תיקי מינהל לשכה  06   סרטי צילום כרך ב'  18 12 60](https://www.youtube.com/watch?v=KagNKJXTjHc) | — |
| ? |  | audio | 1:13:00 |  | [סיפור לכידתו של אייכמן](https://www.youtube.com/watch?v=-PcCdWbHakI) | — |
| ? |  | audio | 22:18 |  | [בן גוריון על אייכמן](https://www.youtube.com/watch?v=rmECnCvcWOs) | — |
| ? |  | audio | 31:21 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ה' 1](https://www.youtube.com/watch?v=2U6-si2SqhA) | — |
| ? |  | audio | 32:34 |  | [משפט אייכמן  - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ט'](https://www.youtube.com/watch?v=3gkv5e97GUM) | — |
| ? |  | audio | 10:48 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ז'](https://www.youtube.com/watch?v=hNMVbJbfgzU) | — |
| ? |  | audio | 10:48 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ז'](https://www.youtube.com/watch?v=8186wtE4AaM) | — |
| ? |  | audio | 31:38 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ד'](https://www.youtube.com/watch?v=qHqhh0ZwIU0) | — |
| ? |  | audio | 31:21 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ה'](https://www.youtube.com/watch?v=gxwIKmygi7w) | — |
| ? |  | audio | 47:02 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ח'](https://www.youtube.com/watch?v=j4JdJv_kgWs) | — |
| ? |  | audio | 32:59 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך א'](https://www.youtube.com/watch?v=qKkcgD9O7rg) | — |
| ? |  | audio | 32:34 |  | [משפט אייכמן  - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ט'](https://www.youtube.com/watch?v=Y1kDp3lK7pE) | — |
| ? |  | audio | 50:57 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך י'](https://www.youtube.com/watch?v=_iaGkxy_Row) | — |
| ? |  | audio | 47:02 |  | [משפט אייכמן - החקירה המשטרתית (לשכה 06) - תיקי מינהל לשכה  06 - סרטי צילום כרך ח'](https://www.youtube.com/watch?v=8ov67Wfitn4) | — |
| ? |  | audio | 52:45 |  | [משפט אייכמן -  "ששה מיליון קטגורים"](https://www.youtube.com/watch?v=GiBr1M82pNw) | — |
| ? |  | audio | 3:34 |  | [כתבה בערוץ הטלוויזיה הגרמני 2DF בנושא חשיפה ראשונה של מסמכים על  משפט אייכמן](https://www.youtube.com/watch?v=Kcmc4gZbK1I) | — |
| ? |  | audio | 59:36 |  | [מתנדבי משמר האזרחי](https://www.youtube.com/watch?v=XKFKu8BEdaE) | — |
