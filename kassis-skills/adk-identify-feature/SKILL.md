---
name: adk.identify-feature
description: >-
  Turn each surviving behavior into one FR- or NFR- row. Call find_core_feature
  and get_facade before choosing a rung. Do not scaffold in this skill.
---

# Identify a feature

Turn each surviving behavior into one `FR-` or `NFR-` row. Call `find_core_feature` and `get_facade` before choosing a rung. Do not scaffold in this skill.

Rungs, lowest first: `configuration`, `extension-point`, `facade`, `own-code`, `gap`.

- `configuration`: Studio, Weave, a rule, or a prompt already does this.
- `extension-point`: an existing contribution point does this.
- `facade`: an existing facade does this. The addon calls it. Ask for approval is `facade`.
- `own-code`: the addon has to own a table, a screen, an external call, or a job. A vendor HTTP API with no facade is `own-code`, and the plan names the egress host.
- `gap`: the ADK cannot do this. The row also goes in `GAPS.md`.

A packaged need becomes `configuration`, `extension-point`, or `facade`. Split a sentence that needs two rungs. Use `own-code` only when the tools do not cover a table, screen, host, or job.
