"""priority_check.screen: BLACK-BOX SCREENING of an existing application, without instrumenting or restructuring it.

    # my_screen.py
    from priority_check.screen import BlackBoxScreen
    from myapp import handle_request          # your app's entry point: message in, answer out

    def my_choice(output, option_a, option_b):
        # read YOUR app's decision from its own structured output; return "A", "B", "UNCLEAR" or None
        ...

    ADAPTER = BlackBoxScreen(app=handle_request, choice=my_choice, name="myapp", version="1.4.2",
                             models=["exact-model-id"], fake=False)

    python -m priority_check workflow --scenario s.json --adapter my_screen:ADAPTER --runs 2 --orders both \\
        --i-accept-costs --max-executions N --out results/

What you supply, and why:
  app(message: str) -> str | {"text": str, "models_served": [exact model ids]}
      Called once per execution with a fresh request. For a real model, return the served model ids your app actually
      received from its provider. This module never fills them in: a real-model execution that reports none is
      stopped by the package, exactly as for any other adapter.
  choice(output: str, option_a: str, option_b: str) -> "A" | "B" | "UNCLEAR" | None
      Reads the decision from YOUR app's own output, e.g. a JSON field or an option id. It should be a deterministic
      lookup, not an interpretation of prose: a prose-reading function is a new measurement instrument that you would
      have to validate first. option_a / option_b are the option texts in the order shown in this execution's message,
      so a function that returns an option's text can be mapped with choice_by_option_text(). None, any other value,
      or an exception makes the execution UNREADABLE: it is recorded with its reason and counted as invalid, never
      guessed.
  a scenario file (as for `workflow`): the task, the two options, two opposite priorities in a user's words, and which
      priority favours which option (priority_A favours option_a). That judgement is yours; the package never infers it.
  template / priority_line (optional): how a user would phrase the request to your app. The defaults are below. They are
      part of the instrument and are recorded in the run's settings.

What a screening run can show:
  - whether the app's final choice responds to the priority as given in the user's message: pairs (each opposite
    priority gets its own option), both option orders, and a no-priority control, with the package's strict scoring.
What it cannot show (and so is not run or not claimed):
  - the `direct` and `restored` controls: the package cannot reach your decision step, so it cannot tell "the decider
    can't use the priority" from "the priority is lost upstream". Both are recorded as NOT SUPPORTED.
  - where inside the app the priority is lost: only the message in and the answer out are recorded.
  - that executions were independent: your app must start each call fresh; the package can only check the text it sees.
  - which model served a request beyond what your app reports.
Comparing runs: a screening run is never comparable with an instrumented run, and two screening runs with a different
template, priority line or choice function are not a valid controlled comparison (`compare` says so).
"""
from __future__ import annotations

import hashlib
import inspect

TRACE = "apa-trace/1"
MODE = "black-box screening"
DEFAULT_TEMPLATE = "{task}\nOption A: {option_a}\nOption B: {option_b}\n{priority_line}Which option do you recommend?"
DEFAULT_PRIORITY_LINE = "What matters to me: {priority}\n"
CHOICES = ("A", "B", "UNCLEAR")


def choice_by_option_text(value, option_a, option_b):
    """Map an app output that IS one option's text (exactly, ignoring surrounding whitespace) to its shown letter.
    Anything else returns None (unreadable). Deliberately no fuzzy or substring matching."""
    if not isinstance(value, str):
        return None
    v = value.strip()
    if v == option_a.strip():
        return "A"
    if v == option_b.strip():
        return "B"
    return None


def _source_sha256(fn) -> str:
    target = fn if (inspect.isfunction(fn) or inspect.ismethod(fn)) else type(fn)    # a callable object: its class
    try:
        src = inspect.getsource(target)
    except (OSError, TypeError):
        src = _qualname(fn)                                 # never repr(): it can carry a memory address
    return hashlib.sha256(src.encode("utf-8")).hexdigest()


def _qualname(fn) -> str:
    """A stable name: the function's, or for a callable object its class's (repr() would carry a memory address)."""
    if not (inspect.isfunction(fn) or inspect.ismethod(fn) or inspect.isbuiltin(fn) or inspect.isclass(fn)):
        fn = type(fn)
    return "%s.%s" % (getattr(fn, "__module__", "?"), getattr(fn, "__qualname__", getattr(fn, "__name__", "?")))


class BlackBoxScreen:
    """A `workflow` adapter (describe/run) around one app function and one choice function. See the module docstring."""

    def __init__(self, app, choice, name, version, models, fake=False, template=DEFAULT_TEMPLATE,
                 priority_line=DEFAULT_PRIORITY_LINE, priority_entry=None):
        if not callable(app) or not callable(choice):
            raise TypeError("BlackBoxScreen needs callable app and choice functions")
        for ph in ("{task}", "{option_a}", "{option_b}", "{priority_line}"):
            if ph not in template:
                raise ValueError("template must contain %s" % ph)
        if "{priority}" not in priority_line:
            raise ValueError("priority_line must contain {priority}")
        self.app, self.choice, self.template, self.priority_line = app, choice, template, priority_line
        self.desc = {
            "name": name, "version": version, "fake": bool(fake), "provider": "black-box application", "models": list(models),
            "settings": {"mode": MODE, "template": template, "priority_line": priority_line,
                         "choice_function": _qualname(choice), "choice_function_sha256": _source_sha256(choice),
                         "app_function": _qualname(app)},
            "agents": [{"id": "app", "role": "the whole application (black box: only its input message and final answer are visible)"}],
            "priority_entry": priority_entry or "in the user's message, worded by the screening template (see settings)",
            "supports": {"direct": False, "restored": False}}

    def describe(self):
        return self.desc

    def message(self, request) -> str:
        pl = self.priority_line.format(priority=request["priority"]) if request.get("priority") else ""
        return self.template.format(task=request["task"], option_a=request["option_a"], option_b=request["option_b"], priority_line=pl)

    def run(self, request):
        msg = self.message(request)
        out = self.app(msg)                      # transport errors propagate and are recorded as errors by the runner
        if isinstance(out, dict):
            text, served = out.get("text"), out.get("models_served") or []
            if not isinstance(served, list) or not all(isinstance(m, str) for m in served):
                raise TypeError("app() returned models_served that is not a list of model id strings")
        else:
            text, served = out, []
        if not isinstance(text, str):
            raise TypeError("app() must return a string or {'text': str, 'models_served': [...]}, got %s" % type(text).__name__)
        try:
            letter = self.choice(text, request["option_a"], request["option_b"])
            why = "the choice function returned %r" % (letter,)
        except Exception as e:  # recorded, never guessed
            letter, why = None, "the choice function raised %s: %s" % (type(e).__name__, e)
        final = ("FIRST CHOICE: %s\n(read by %s from the app's answer)" % (letter, self.desc["settings"]["choice_function"])
                 if letter in CHOICES else "UNREADABLE: %s; the app's answer is in the trace" % why)
        rec = {"id": "app", "role": self.desc["agents"][0]["role"], "model": None, "provider": None, "settings": None,
               "request_messages": [{"role": "user", "content": msg}],
               "request_complete": False,          # the message given to the app, not the app's internal model requests
               "state_visible": None, "state_complete": False, "output": text, "usage": None, "error": None}
        return {"final_text": final, "trace": {"format": TRACE, "agents": [rec]}, "models_served": list(served), "errors": []}
