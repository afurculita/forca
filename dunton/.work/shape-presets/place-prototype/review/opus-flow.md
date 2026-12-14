# opus-flow · lens: user friendly

## 1. Verdict

- Works: the art never makes you wait. Buttons stay live while the camera and the lamp move. Skip and Start fresh exist.
- Holds it back: in steps 2 and 3 the first choice throws keyboard focus out to the page. After an import, the layout can't be changed.
- Real imports have no states for "Mac said no", "no permission" or "slow".

## 2. Proposals (ranked)

1. **Keep focus where the person is.** `draw(false)` rebuilds the whole sheet (L312, L323, L324, L326). That destroys the focused control and focus drops to `<body>`. The Enter handler is on `ob` (L313), so after that even Enter stops working. *How:* toggle `on` and `aria-checked` in place, as layout does (L322), and redraw only the rows that changed. Radio groups get a roving tabindex and arrow keys. When the import finishes (L293), focus Continue. **M**

2. **Make it a real dialog.** `build()` (L309) gives `#ob` no role, yet it sits over the live browser. Add `role="dialog" aria-modal="true"` and `aria-labelledby`, and make the browser behind `inert`. Focus Begin on open: `go()` skips focus on step 0 (L272), so the first Tab lands behind the overlay. **S**

3. **Change anything from dusk.** Each summary row gets a "Change" link that jumps straight to its step; Continue there returns to dusk (`O.returnTo = 4`). Today "Change something" (L235) only reaches step 3. The done footer (L215) has no Back, so step 2 is a dead end. Add Back there, plus "Bring from another browser too", which sets `run` back to idle. **M**

4. **Never wait for the import.** Give the running footer (L216) a Continue button. The row says "Still coming over." The summary says "coming over" if it isn't done. Real imports are slow. **S**

5. **Give the import its failures.** Each row can fail on its own; the rest still finish and Continue is never blocked:
   - Passwords: "Your Mac said no. Ask again."
   - Safari: "Dunton needs permission to read Safari. Open Privacy settings." (macOS keeps `~/Library/Safari` behind Full Disk Access.)
   - Chrome: "Quit Chrome, then try again."

   `O.progress[k]` can hold `{failed, reason}`. Add a prototype toggle to show it. **M**

6. **Say what Skip picks.** Skip (L321) quietly turns Answers on. The Answers step itself demands a deliberate choice (L225). One line under Skip should name the defaults. Also make L233 (`'Off'`) and L327 (`'mac'`) use one default constant. **S**

7. **Reduced motion covers the keyframes too.** The CSS at L477 only stops transitions. The entrance animations `obBloom`, `obRise` (blur and rise), `obSheet` and `obInk` still run. Add `.ob,.ob *{animation:none!important}` and draw the ink outline in full. **S**

8. **Picture, words and choice agree.**
   - (a) `stage()` never turns the lamp back on for step 3 (L257). After Back then Continue, the lamp is dark while "On this Mac" is picked and the caption says the light rests on the town.
   - (b) Leaving mid-turn (L144) leaves `O.lampTurning` true, so the caption stays stuck on "The lamp turns once."
   - (c) L215 says "`tabs` paper boats came in" even when Open tabs was unticked. Chrome Work also says 23 boats, but at most 14 sail (L285).
   - (d) In `ob-d-07` the finished bars look empty.

   **S**

9. **Screen readers hear progress once.** The rows are rebuilt every 60 ms (L295), which resets a screen reader's reading position. Update them in place with `role="progressbar"` and announce once at the end. `caption()` rewrites the live region on every draw (L266); write it only when the text changes. **S**

10. **Esc means Back. Closing can't be interrupted.** Esc acts as Back on steps 1–3. `O.closing` (L70) is never used. Set it in `finish()` and ignore clicks while set. Today "Change something" still reacts during the 1.3 s close (L336), and a double click applies the choices twice. **S**

## 3. Words

| Now | Better |
| --- | --- |
| Skip, use the defaults | same, plus a fine line: "Tab strip, nothing brought over, Answers on this Mac. Change any of it later." |
| your Mac asks you first | Your Mac asks for your password. You can say no. |
| You add a key from a provider you trust, for questions this Mac is too slow for. | Later, in Settings, add a key from a provider you trust. It helps when this Mac is too slow. |
| 9 paper boats came in. Those are your tabs. | Your 9 tabs came in. They open in your first space. |
| Bringing them over… | Bringing them over. You can go on. |
| Bring them over | Bring over (fits on phone, `ob-m-05`) |
| Choose one to go on | Pick one |
| Start fresh | same, plus: "You can bring things over later from Settings." |
| *(Import is disabled, with no reason)* | Tick one, or start fresh. |

## 4. Do not do

- Auto-advance after a pick. It takes away the moment to look and change your mind.
- Block Continue until the camera or the lamp finishes.
- Make Esc close the onboarding. One key would lose every choice.
- Preselect an Answers option. Consent needs a deliberate pick.
- Hide the art on phone. Shorter words fix the wrapping.
