"""Black-box screening adapters for the FAKE toy app (offline; not evidence about any model).

    PYTHONPATH=examples/blackbox_screen python -m priority_check workflow --scenario examples/chain_scenario.example.json \\
        --adapter screen_adapter:FLAWED --runs 2 --orders both --out results_screen_v1
    PYTHONPATH=examples/blackbox_screen python -m priority_check workflow --scenario examples/chain_scenario.example.json \\
        --adapter screen_adapter:FIXED --runs 2 --orders both --out results_screen_v2
    python -m priority_check compare --baseline results_screen_v1 --candidate results_screen_v2

For your own app: replace toy_app.handle_request with your entry point, write read_choice for YOUR app's output
format, give the exact model ids and fake=False, and return {"text": ..., "models_served": [...]} from your app call.
"""
import json

import toy_app
from priority_check.screen import BlackBoxScreen, choice_by_option_text


def read_choice(output, option_a, option_b):
    """This app answers in JSON; its decision is the 'recommended_option' field, which holds one option's text."""
    try:
        field = json.loads(output)["recommended_option"]
    except (ValueError, KeyError, TypeError):
        return None
    return choice_by_option_text(field, option_a, option_b)


FLAWED = BlackBoxScreen(app=toy_app.handle_request, choice=read_choice, name="toy-app", version="1.0", models=["fake-toy-app"], fake=True)
FIXED = BlackBoxScreen(app=toy_app.handle_request_fixed, choice=read_choice, name="toy-app", version="1.1", models=["fake-toy-app"], fake=True)
