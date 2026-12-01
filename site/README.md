# The Relay · Anchor-Preservation Auditor (website)

A static interactive research website, supported by a Cosmos Institute grant. It replays recorded AI decisions
from the five-model, 40-dilemma, six-handoff study and runs locally in the browser with no cookies or analytics.

## View it locally

```
python3 -m http.server 8000
```

then open http://127.0.0.1:8000/ in a browser. Opening index.html directly from disk also works.

## Contents

Every file is listed with its SHA-256 in `MANIFEST.sha256`; `BUILD_REPORT.json` records which source
commit it was built from and what was left out.

## Licence & Third-party attribution

The site's code is MIT-licensed and its original content CC BY 4.0; published dilemma texts keep their own
Creative Commons licences (Singer et al. 2019 CC BY 4.0; Hadar-Shoval et al. 2024 CC BY 4.0; Hanselmann &
Tanner 2008 Cambridge Core CC BY 3.0 display with pre-2013 SJDM caveat; Christensen et al. 2014 text withheld),
and recorded model outputs are not licensed by the project. See `privacy.html`, `LICENSING.md`, and
`THIRD_PARTY_NOTICES.md`.
