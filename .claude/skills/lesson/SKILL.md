---
name: lesson
description: Turn a mistake, bug or repeated correction into something that prevents it next time - a test, a check, or as a last resort a written rule. Use after fixing a bug, or when the owner corrects the same thing twice.
---

# Lesson: make it impossible to repeat

1. Say in one sentence what went wrong, and in one more why nothing caught it.
2. Pick the strongest guard that fits, from the top:
   1. **A test** that fails on the old behaviour. Prove it: undo the fix, see it fail, restore the fix.
   2. **A type or a check** that `npm run verify` runs.
   3. **A rule** in `AGENTS.md`, only when a machine can't check it. One line: what to do, and why.
3. Before adding a rule, look for one it replaces. Keep `AGENTS.md` short enough to be read
   every time; remove rules that a test now covers.
4. Run `npm run verify`, then show the owner the guard you added.
