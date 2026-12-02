"""Offline contract and conversion checks for the public examples."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "migrations"))
from convert_input import convert  # noqa: E402

MIGRATIONS = ("apify-facebook-ads", "curious-coder-ads")
TARGET = "deepmine/meta-ad-library"
WORKFLOWS = {
    "meta-ads-competitor-spy-slack-notion": "deepmine/meta-ad-monitor",
    "meta-ads-advertiser-leads-sheets": "deepmine/facebook-ad-leads",
}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def examples(profile):
    return [json.loads(s) for s in re.findall(
        r"```json\n(.*?)\n```", (ROOT / "migrations" / f"from-{profile}.md").read_text(encoding="utf-8"), re.S
    )]


def workflow_input(name):
    nodes = load(ROOT / "n8n" / f"{name}.json")["nodes"]
    code = next(node["parameters"]["jsCode"] for node in nodes if node["name"] == "Configure")
    return json.loads(code.split("const config = ", 1)[1].split(";\n", 1)[0])["actorInput"]


def assert_value(test, value, field):
    test.assertIs(type(value), {"boolean": bool, "integer": int, "string": str, "array": list}[field["type"]])
    if "enum" in field:
        test.assertIn(value, field["enum"])
    if "minimum" in field:
        test.assertGreaterEqual(value, field["minimum"])
    if "maximum" in field:
        test.assertLessEqual(value, field["maximum"])
    if "items" in field:
        for item in value:
            assert_value(test, item, field["items"])


def snapshot():
    return load(ROOT / "migrations" / "contracts.json")


def payloads():
    for profile in MIGRATIONS:
        before, _ = examples(profile)
        yield TARGET, convert(profile, before)[0]
    yield TARGET, load(ROOT / "examples" / "meta-ads-input.json")
    for name, slug in WORKFLOWS.items():
        yield slug, workflow_input(name)


class MigrationTest(unittest.TestCase):
    def assert_input(self, payload, schema):
        fields = schema["properties"]
        self.assertFalse(set(schema.get("required", ())) - payload.keys())
        for key, value in payload.items():
            with self.subTest(key=key):
                self.assertIn(key, fields)
                assert_value(self, value, fields[key])

    def test_documented_conversions_and_contract(self):
        public = snapshot()[TARGET]
        generated = set()
        for profile in MIGRATIONS:
            with self.subTest(profile=profile):
                before, expected = examples(profile)
                actual, notes = convert(profile, before)
                self.assertEqual(actual, expected)
                self.assertEqual(notes, [])
                self.assert_input(actual, {"properties": public})
                generated.update(actual)
        self.assertEqual(generated, public.keys())

    @unittest.skipUnless(os.environ.get("META_ADS_SCHEMA_FILES"), "Actor schema files not supplied")
    def test_against_original_actor_schemas(self):
        schemas = {}
        for filename in os.environ["META_ADS_SCHEMA_FILES"].split(os.pathsep):
            path = Path(filename)
            slug = "deepmine/" + load(path.with_name("actor.json"))["name"]
            self.assertNotIn(slug, schemas)
            schemas[slug] = load(path)
        self.assertEqual(set(schemas), {TARGET, *WORKFLOWS.values()})
        for slug, payload in payloads():
            with self.subTest(actor=slug):
                self.assert_input(payload, schemas[slug])
        for key, field in snapshot()[TARGET].items():
            real = schemas[TARGET]["properties"][key]
            for constraint, value in field.items():
                if constraint == "items" and "items" not in real:
                    self.assertEqual(value, {"type": "string"})
                    self.assertEqual(real.get("editor"), "stringList")
                else:
                    self.assertEqual(real[constraint], value)

    def test_defaults_notes_and_curated_url_filters(self):
        url = "https://www.facebook.com/ads/library/?q=shoes&sort_data%5Bmode%5D=total_impressions"
        before = {"urls": [{"url": url}], "runTag": "weekly", "scrapePageAds.sortBy": "most_recent"}
        actual, notes = convert(MIGRATIONS[1], before)
        self.assertEqual(actual, {
            "startUrls": [url], "activeStatus": "all", "sortBy": "impressions",
            "maxAdsPerQuery": 200, "country": "ALL",
        })
        self.assertEqual(len(notes), 2)
        self.assert_input(actual, {"properties": snapshot()[TARGET]})

    def test_rejects_unmappable_or_invalid_inputs(self):
        initial = {"startUrls": [{"url": "https://www.facebook.com/Gymshark/"}]}
        for conflict in [
            {"resultsLimit": 0}, {"resultsLimit": True}, {"onlyTotal": True}, {"enrichWithEcommerceData": True},
            {"onlyAdsNewerThan": "2 days"}, {"onlyAdsNewerThan": "2026-02-29"}, {"activeStatus": "all"},
            {"onlyAdsNewerThan": "2026-03-02", "onlyAdsOlderThan": "2026-03-01"}, {"unused": True},
            {"startUrls": [{"url": "https://www.facebook.com@example.com/Gymshark/"}]},
            {"startUrls": [{"url": "https://www.facebook.com/share/p/123/"}]},
            {"startUrls": [{"url": "https://www.facebook.com/ads/library/?country=US"}]},
            {"startUrls": [{"url": "https://www.facebook.com/ads/library/?q=x&sort_data[mode]=unknown"}]},
            {"startUrls": [*initial["startUrls"], {
                "url": "https://www.facebook.com/ads/library/?q=x&sort_data[mode]=relevancy_monthly_grouped"
            }]},
        ]:
            with self.subTest(conflict=conflict), self.assertRaises(ValueError):
                convert(MIGRATIONS[0], {**initial, **conflict})
        for conflict in [{"count": 100}, {"scrapePageAds.period": "last24h"}, {"proxy": {"country": "GB"}},
                         {"scrapePageAds.countryCode": "us"}, {"scrapeAdDetails": "false"}]:
            with self.subTest(conflict=conflict), self.assertRaises(ValueError):
                convert(MIGRATIONS[1], {"urls": initial["startUrls"], **conflict})

    def test_cli_stdout_contains_only_json(self):
        before, after = examples(MIGRATIONS[0])
        run = subprocess.run([sys.executable, str(ROOT / "migrations/convert_input.py"), MIGRATIONS[0], "-"],
                             input=json.dumps(before), text=True, capture_output=True, check=True)
        self.assertEqual(json.loads(run.stdout), after)
        self.assertEqual(run.stderr, "")

    def test_python_example_defaults_to_preview(self):
        run = subprocess.run([sys.executable, str(ROOT / "examples/meta_ads.py")],
                             text=True, capture_output=True, check=True)
        self.assertEqual(json.loads(run.stdout), load(ROOT / "examples/meta-ads-input.json"))

    def test_all_json_files_parse(self):
        for path in ROOT.rglob("*.json"):
            if ".git" not in path.parts:
                with self.subTest(file=path.relative_to(ROOT)):
                    load(path)


if __name__ == "__main__":
    unittest.main()
