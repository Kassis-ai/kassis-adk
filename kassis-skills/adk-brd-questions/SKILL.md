---
name: adk.brd-questions
description: >-
  Read brd/order.json and the documents in that order. Where a BRD is silent,
  ask the end user on the page and wait. Do not invent a Must.
---

# BRD questions

Read `brd/order.json` and the documents in that order. Where a BRD is silent, ask the end user on the page and wait. Do not invent a Must.

Ask only what the documents do not already answer about the business and where the data comes from. Kassis already knows permissions, screens, login, and case storage. Look those up with find_core_feature and get_facade. Do not ask the user to explain them.

- Where does this data live today, and who owns it?
- What must be kept, for how long, and what is only temporary?
- What can a person reject, and what happens to the business result?
- Which system outside Kassis sends or receives this data?

Ask these together. A follow-up goes under the question it continues. Do not repeat a question. Show each question beside the passage that prompted it. Keep the answer. A later document replaces an earlier requirement. The surviving text is what goes into REQUIREMENTS.md. The replaced text does not get its own FR- id.
