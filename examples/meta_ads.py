"""Print the example input, or run the Actor explicitly with --run."""
import argparse
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

URL = ("https://api.apify.com/v2/acts/deepmine~meta-ad-library/run-sync-get-dataset-items"
       "?timeout=120&maxTotalChargeUsd=0.10")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", action="store_true", help="Start a live Actor run")
    args = parser.parse_args()
    data = json.loads(Path(__file__).with_name("meta-ads-input.json").read_text(encoding="utf-8"))
    if args.run:
        token = os.getenv("APIFY_TOKEN")
        if not token:
            parser.exit(2, "Set APIFY_TOKEN before running.\n")
        request = Request(URL, method="POST", data=json.dumps(data).encode("utf-8"),
                          headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"})
        try:
            with build_opener(NoRedirect()).open(request, timeout=150) as response:
                data = json.load(response)
        except HTTPError as exc:
            parser.exit(1, f"Apify returned HTTP {exc.code}; check the run in Apify Console.\n")
        except (URLError, TimeoutError, ValueError):
            parser.exit(1, "No usable response from Apify; check the run in Apify Console.\n")
        if not isinstance(data, list):
            parser.exit(1, "Expected a JSON array from Apify.\n")
    print(json.dumps(data, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
