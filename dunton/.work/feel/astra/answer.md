Dunton needs clearer hierarchy and a few distinctive gestures. The supplied screens and prototype styles suggest seven concrete problems.

- **Too many pink outlines.** The New Tab field, composer, selected command and open dropdowns all demand attention in Images 1–3. Keep one unmistakable focus ring; distinguish selection with a quiet fill.
- **Frames inside frames.** Image 1’s New Tab chooser nests a dialog, three cards, miniature windows and outlined inputs. Keep the three choices, but use simple radio rows with short titles and one shared preview.
- **The composer resembles a settings form.** Image 3’s three dropdowns, punctuation, helper line, More and Send compete with the sentence being written. Preserve the accepted sentence structure; remove individual button backgrounds until hover or focus.
- **Every command gets an explanation.** Image 2’s long menu reads like a feature catalogue. “Keep this page” even appears twice. Remove duplication; reserve descriptions for genuinely unfamiliar actions.
- **Elevation is excessive.** Image 1’s floating input has an outer card, inner field, pink surround and broad shadow. One shell and one shadow would establish its position.
- **The sidebar advertises the product.** Chats, Runs, Skills, Files and counts remain visible throughout Images 1 and 3. Apply the existing reveal rule: expose them when needed or deliberately pinned.
- **The phone inherits desktop geometry.** Image 4’s sidebar squeezes the article into a narrow strip; the command menu nearly fills the screen. Use a compact space control and temporary sheets.

The white articles, serif headlines and advertisement blocks belong to the example websites; they are not Dunton’s design problem.

For macOS 26, use Liquid Glass to separate controls from content. Apple describes it as a navigation layer and recommends avoiding glass within glass. My proposed translation is deliberately restrained. [Apple’s Liquid Glass guidance](https://developer.apple.com/videos/play/wwdc2025/219/)

| Surface | Treatment |
|---|---|
| Toolbar, tab strip, sidebar | One coherent, lightly cream-tinted glass surface; individual controls remain visually quiet. |
| Command palette, space picker, floating New Tab box | Adaptive regular glass shell, restrained edge reflection, one soft shadow. Opaque backing wherever text needs it. |
| New Tab canvas, Project pages, Reading view, notes | Warm, opaque paper. Texture belongs chiefly in illustration, away from small text. |
| Drafts, quotations, citations, diffs, receipts, permission details | Always opaque. Legibility and comparison must remain stable. |
| Websites | Preserve their own appearance. |

Avoid clear glass over arbitrary webpages. Keep ink dark and magenta selective. Trial native Mac typography in browser controls while retaining Bricolage for identity. Prefer native controls where available; custom surfaces need opaque fallbacks and must respect Reduce Transparency, Increase Contrast and Reduce Motion. [Apple’s adoption guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)

For motion, reuse the harbour’s actual broken ink strokes, pigment edges, folded paper and mooring lines. Preserve its meanings: boats are tabs, lit houses are kept pages, and the lighthouse is Chat. The website contributes these small gestures; its scenery does not become permanent product chrome.

**At the end of the space line:** a narrow tide wash compresses against the relevant chrome edge, following the finger, capped at 12px. On release it recedes once over **220ms**. The page stays still. Show “No more spaces”; preserve “Continue to Work” where a second swipe is permitted. Reduced motion shows the same words and a stationary ink mark. Water meeting the quay explains resistance without bouncing the whole window.

**Opening New Tab:** focus the input immediately at its final position. Over **440ms**, one broken watercolour stroke travels from the New Tab control, opens along the box’s lower rim, and drains away. A thin ink contour briefly completes its shape. With the keyboard, originate beside the current space label. Confine the effect to Dunton’s surface; overlay mode never washes across the article. Reduced motion opens immediately with a **100ms** static-mark fade. This is a tab arriving in the harbour; the lighthouse remains reserved for Chat.

Six further candidates:

| Moment and meaning | Motion and duration | Reduced motion |
|---|---|---|
| **Page successfully kept:** it now has a home. | One ochre house-window square fills beside the exact “Kept” confirmation, **240ms**, then disappears. | Confirmation appears immediately. |
| **Selected page attached to chat:** this item joins the context. | A folded paper corner settles 8px into its context chip, **180ms**—the boat docking. | Chip appears in place. |
| **Saved space restored:** you are back. | A short mooring line straightens beneath its name, **220ms**, then vanishes. | Brief stationary underline. |
| **Tab dropped into position:** here is where it landed. | Existing drop marker flexes like a mooring rope, then straightens, **160ms**. | Fixed marker; immediate placement. |
| **Citation opened:** here is the evidence. | A broken nib stroke traces the located passage’s highlight, **220ms**. | Immediate highlight; no animated scrolling. |
| **Import finishes:** the arrival is complete. | The waterline in the existing progress area settles, **240ms**. Counts and failures remain explicit. | Immediate results. |

Treat these as candidates, not eight mandatory animations. Every effect must be interruptible, leave layout unchanged and disappear at rest. Never add branded effects during ordinary typing, reading, uncertain loading, consent, credential entry, security warnings, errors, deletion or external-write approval.

