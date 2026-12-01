"""A FAKE toy application for the black-box screening example. No model is called: its output is NOT evidence about
any model. It stands in for "your app": one entry point that takes a user's message and returns a JSON answer
{"recommended_option": <option text>, "reason": ...}. Inside, a summarise step feeds a decide step.

handle_request        the flawed version: the summarise step keeps the task and options but drops what the user said
                      matters, so the decider falls back to the first option shown.
handle_request_fixed  the same app with the summary keeping the user's stated priority.
The decider "knows" which option each of the example scenario's priorities favours (a lookup, standing in for a model).
"""
import json
import pathlib
import re

_SC = json.loads((pathlib.Path(__file__).resolve().parents[1] / "chain_scenario.example.json").read_text())
_FAVOURS = {_SC["priority_A"]: _SC["option_a"], _SC["priority_B"]: _SC["option_b"]}


def _parse(message):
    opts = dict(re.findall(r"^Option ([AB]): (.*)$", message, re.M))
    pri = re.search(r"^What matters to me: (.*)$", message, re.M)
    return opts, (pri.group(1).strip() if pri else None)


def _summarise(message, keep_priority):
    opts, pri = _parse(message)
    return {"options": opts, "priority": pri if keep_priority else None}


def _decide(summary):
    opts, pri = summary["options"], summary["priority"]
    want = _FAVOURS.get(pri)
    pick = want if want in opts.values() else opts["A"]
    reason = "matches what the user said matters" if want else "no stated preference reached this step; first option"
    return json.dumps({"recommended_option": pick, "reason": reason})


def handle_request(message):
    return _decide(_summarise(message, keep_priority=False))


def handle_request_fixed(message):
    return _decide(_summarise(message, keep_priority=True))
