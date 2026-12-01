"""Offline tests for priority_check.screen (black-box screening). Uses the FAKE toy app in examples/blackbox_screen;
no network. The safeguards under test: served models are never filled in, unreadable answers are counted (never
guessed), direct/restored are never run, and compare refuses comparisons across screening instruments or modes."""
import json
import os
import pathlib
import socket
import sys
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT)); sys.path.insert(0, str(ROOT / "examples" / "blackbox_screen")); sys.path.insert(0, str(ROOT / "tests"))
from priority_check import chain as ch, compare as cmp, workflow as WF   # noqa: E402
from priority_check.screen import BlackBoxScreen, choice_by_option_text  # noqa: E402
import screen_adapter as SA                                               # noqa: E402
import toy_app                                                           # noqa: E402

SC = ch.load_scenario(ROOT / "examples" / "chain_scenario.example.json")


class Base(unittest.TestCase):
    def setUp(self):
        p = mock.patch.object(socket.socket, "connect", side_effect=AssertionError("network used"))
        p.start(); self.addCleanup(p.stop)
        self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)

    def ex(self, name, adapter, runs=2):
        d = os.path.join(self.tmp.name, name)
        code, _, s = WF.execute(SC, adapter, d, runs, ch.ORDERS)
        return code, s, d


class Screening(Base):
    def test_flawed_and_fixed_toy_app(self):
        code, s, d = self.ex("v1", SA.FLAWED)
        self.assertEqual(code, 0); self.assertEqual(s["not_supported"], ["direct", "restored"])
        self.assertEqual(s["conditions"], ["workflow", "workflow_no_priority"])
        recs = [json.loads(x) for x in open(pathlib.Path(d, "records.jsonl"))]
        self.assertFalse(any(r["condition"] in ("direct", "restored") for r in recs))
        rep = pathlib.Path(d, "report.md").read_text()
        self.assertIn("BLACK-BOX SCREENING", rep); self.assertIn("NOT EVIDENCE", rep)
        self.assertEqual(s["counts"]["workflow"]["A"]["MATCHED"] + s["counts"]["workflow"]["B"]["MATCHED"], 4)   # first option, by position
        code2, s2, d2 = self.ex("v2", SA.FIXED)
        self.assertEqual(s2["counts"]["workflow"]["A"]["MATCHED"], 4); self.assertEqual(s2["counts"]["workflow"]["B"]["MATCHED"], 4)
        r = cmp.compare(cmp.load_run(d), cmp.load_run(d2))
        self.assertEqual(r["verdict"], cmp.CHANGED)

    def test_message_contains_priority_only_when_given(self):
        req = {"task": "T", "option_a": "x", "option_b": "y", "priority": None}
        self.assertNotIn("What matters to me", SA.FLAWED.message(req))
        req["priority"] = "P"; self.assertIn("What matters to me: P", SA.FLAWED.message(req))

    def test_served_models_are_never_filled_in(self):
        ad = BlackBoxScreen(app=lambda m: toy_app.handle_request_fixed(m), choice=SA.read_choice, name="real-ish", version="1",
                            models=["vendor-model-2026-01-01"], fake=False)
        out = ad.run({"task": "T", "option_a": SC["option_a"], "option_b": SC["option_b"], "priority": SC["priority_A"]})
        self.assertEqual(out["models_served"], [])               # nothing reported by the app, nothing invented
        code, s, d = self.ex("real", ad, runs=1)
        self.assertEqual(code, 4); self.assertIn("no served model id", s["incomplete"]); self.assertEqual(s["executions"], 1)

    def test_reported_but_undeclared_model_stops(self):
        ad = BlackBoxScreen(app=lambda m: {"text": toy_app.handle_request_fixed(m), "models_served": ["other-model"]},
                            choice=SA.read_choice, name="x", version="1", models=["fake-toy-app"], fake=True)
        code, s, d = self.ex("undeclared", ad, runs=1)
        self.assertEqual(code, 4); self.assertIn("not in the adapter's declared", s["incomplete"])

    def test_reported_declared_model_is_recorded(self):
        ad = BlackBoxScreen(app=lambda m: {"text": toy_app.handle_request_fixed(m), "models_served": ["fake-toy-app"]},
                            choice=SA.read_choice, name="x", version="1", models=["fake-toy-app"], fake=True)
        code, s, d = self.ex("declared", ad, runs=1)
        self.assertEqual(code, 0); self.assertEqual(s["models_served"], ["fake-toy-app"])

    def test_unreadable_answers_are_counted_not_guessed(self):
        def bad(output, a, b):
            raise ValueError("no field")
        for i, (ch_fn, label) in enumerate(((lambda o, a, b: None, "returned None"), (lambda o, a, b: "maybe", "returned 'maybe'"), (bad, "raised ValueError"))):
            ad = BlackBoxScreen(app=toy_app.handle_request_fixed, choice=ch_fn, name="x", version="1", models=["fake-toy-app"], fake=True)
            out = ad.run({"task": "T", "option_a": SC["option_a"], "option_b": SC["option_b"], "priority": SC["priority_A"]})
            self.assertTrue(out["final_text"].startswith("UNREADABLE")); self.assertIn(label, out["final_text"])
            self.assertEqual(out["trace"]["agents"][0]["output"], toy_app.handle_request_fixed(ad.message(
                {"task": "T", "option_a": SC["option_a"], "option_b": SC["option_b"], "priority": SC["priority_A"]})))
            code, s, d = self.ex("unread-%d" % i, ad, runs=1)
            self.assertEqual(code, 0)
            self.assertEqual(sum(s["counts"]["workflow"][x]["MATCHED"] for x in ("A", "B")), 0)
            self.assertGreater(sum(s["counts"]["workflow"][x].get("INVALID", 0) for x in ("A", "B")), 0, s["counts"]["workflow"])

    def test_choice_by_option_text_is_exact(self):
        self.assertEqual(choice_by_option_text("  opt one ", "opt one", "opt two"), "A")
        self.assertEqual(choice_by_option_text("opt two", "opt one", "opt two"), "B")
        self.assertIsNone(choice_by_option_text("I'd go with opt two", "opt one", "opt two"))
        self.assertIsNone(choice_by_option_text(None, "opt one", "opt two"))

    def test_bad_configuration_is_refused(self):
        with self.assertRaises(ValueError):
            BlackBoxScreen(app=str, choice=SA.read_choice, name="x", version="1", models=["m"], template="{task}")
        with self.assertRaises(TypeError):
            BlackBoxScreen(app="not callable", choice=SA.read_choice, name="x", version="1", models=["m"])
        ad = BlackBoxScreen(app=lambda m: 42, choice=SA.read_choice, name="x", version="1", models=["fake-toy-app"], fake=True)
        with self.assertRaises(TypeError):
            ad.run({"task": "T", "option_a": "a", "option_b": "b", "priority": None})


class Comparisons(Base):
    def test_different_choice_function_is_not_valid(self):
        def other_reader(output, a, b):
            return SA.read_choice(output, a, b)
        alt = BlackBoxScreen(app=toy_app.handle_request, choice=other_reader, name="toy-app", version="1.0", models=["fake-toy-app"], fake=True)
        a, b = self.ex("a", SA.FLAWED)[2], self.ex("b", alt)[2]
        r = cmp.compare(cmp.load_run(a), cmp.load_run(b))
        self.assertEqual(r["verdict"], cmp.INVALID)
        self.assertTrue(any(d["field"].startswith("settings.choice_function") and "screening instrument" in d["message"] for d in r["differences"]))

    def test_different_template_is_not_valid(self):
        alt = BlackBoxScreen(app=toy_app.handle_request, choice=SA.read_choice, name="toy-app", version="1.0", models=["fake-toy-app"], fake=True,
                             template="Please help. {task}\nOption A: {option_a}\nOption B: {option_b}\n{priority_line}Which one?")
        a, b = self.ex("a", SA.FLAWED)[2], self.ex("b", alt)[2]
        self.assertEqual(cmp.compare(cmp.load_run(a), cmp.load_run(b))["verdict"], cmp.INVALID)

    def test_screening_versus_instrumented_is_not_valid(self):
        from test_workflow import ToyWorkflow
        a = self.ex("a", SA.FLAWED)[2]
        b = self.ex("b", ToyWorkflow(direct=False, restored=False))[2]
        r = cmp.compare(cmp.load_run(a), cmp.load_run(b))
        self.assertEqual(r["verdict"], cmp.INVALID)
        self.assertTrue(any(d["field"] == "settings.mode" for d in r["differences"]))

    def test_callable_object_apps_have_a_stable_fingerprint(self):
        class App:
            def __call__(self, m):
                return toy_app.handle_request(m)
        mk = lambda: BlackBoxScreen(app=App(), choice=SA.read_choice, name="obj", version="1", models=["fake-toy-app"], fake=True)
        self.assertNotIn("0x", mk().describe()["settings"]["app_function"])
        a, b = self.ex("o1", mk())[2], self.ex("o2", mk())[2]
        self.assertEqual(cmp.compare(cmp.load_run(a), cmp.load_run(b))["verdict"], cmp.SAME)

    def test_same_screening_twice_is_same_configuration(self):
        a, b = self.ex("a", SA.FLAWED)[2], self.ex("b", SA.FLAWED)[2]
        self.assertEqual(cmp.compare(cmp.load_run(a), cmp.load_run(b))["verdict"], cmp.SAME)


if __name__ == "__main__":
    unittest.main()
