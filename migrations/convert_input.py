"""Convert saved Meta Ad Library search inputs without calling any service."""
import argparse
from datetime import date
import json
from pathlib import Path
import re
import sys
from urllib.parse import parse_qsl, urlsplit

PROFILES = ("apify-facebook-ads", "curious-coder-ads")
APIFY = set("startUrls resultsLimit activeStatus sorting onlyAdsNewerThan onlyAdsOlderThan "
            "isDetailsPerAd includeAboutPage onlyTotal enrichWithEcommerceData".split())
CURIOUS = {"urls", "limitPerSource", "count", "scrapeAdDetails", "runTag", "proxy",
           *("scrapePageAds." + k for k in ("activeStatus", "sortBy", "countryCode", "period"))}
SORT = {"total_impressions": "impressions", "relevancy_monthly_grouped": "recent",
        "impressions_desc": "impressions", "most_recent": "recent"}
FACEBOOK = {"facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com",
            "business.facebook.com", "mbasic.facebook.com", "fb.com", "www.fb.com"}
NOT_PAGES = set("ads events groups help login marketplace photo photos plugins posts reel reels share video videos watch".split())


def mapped(value, key, choices):
    if not isinstance(value, str) or value not in choices:
        raise ValueError(f"{key} has an unsupported value")
    return choices[value]


def page_path(path, params):
    pieces = path.strip("/").split("/")
    first = pieces[0]
    numeric = lambda value: re.fullmatch(r"[0-9]+", value) is not None
    if first == "profile.php":
        return len(pieces) == 1 and numeric(params.get("id", ""))
    if first in {"pages", "people"}:
        return len(pieces) >= 2 and numeric(pieces[-1])
    return len(pieces) == 1 and first.lower() not in NOT_PAGES and re.fullmatch(
        r"(?=[A-Za-z0-9.\-]*[A-Za-z0-9])[A-Za-z0-9.\-]+", first
    ) and not first.lower().endswith(".php")


def urls_and_order(rows, key, order):
    if not isinstance(rows, list) or not rows:
        raise ValueError(f"{key} must contain at least one URL")
    urls, orders = [], set()
    for row in rows:
        if not isinstance(row, dict) or set(row) != {"url"} or not isinstance(row["url"], str):
            raise ValueError(f"{key} entries must be objects containing only a URL")
        url = row["url"]
        if not re.fullmatch(r"https?://[A-Za-z.]+/[^\s\\]*", url, re.IGNORECASE):
            raise ValueError(f"{key} must contain public Facebook URLs without credentials or ports")
        parts = urlsplit(url)
        if parts.hostname not in FACEBOOK or not parts.path.strip("/"):
            raise ValueError(f"{key} must contain Facebook Page or Ad Library URLs")
        pairs = parse_qsl(parts.query, keep_blank_values=True)
        params = dict(reversed(pairs))
        this_order = order
        if parts.path.rstrip("/") == "/ads/library":
            ad_id = params.get("id", "")
            page_id = params.get("view_all_page_id", "")
            if ad_id and not re.fullmatch(r"[0-9]+", ad_id) or not (
                ad_id or re.fullmatch(r"[1-9][0-9]*", page_id) or params.get("q", "").strip()
            ):
                raise ValueError("Ad Library URLs must identify an ad, advertiser or keyword search")
            modes = [v for k, v in pairs if k == "sort_data[mode]"]
            directions = [v for k, v in pairs if k == "sort_data[direction]"]
            if len(modes) > 1 or len(directions) > 1 or any(d != "desc" for d in directions):
                raise ValueError("Unsupported sort in Ad Library URL; use a descending sort")
            if modes:
                this_order = mapped(modes[0], "Ad Library URL sort", SORT)
        elif not page_path(parts.path, params):
            raise ValueError(f"{key} must contain an original Facebook Page or Ad Library URL")
        urls.append(url)
        orders.add(this_order)
    if len(orders) != 1:
        raise ValueError("URLs use different sorts; convert each sort group separately")
    return urls, orders.pop()


def convert(profile, data):
    """Return (Actor input, review notes) for a supported saved input."""
    if profile not in PROFILES:
        raise ValueError("Unknown migration profile")
    if not isinstance(data, dict):
        raise ValueError("Input must be a JSON object")
    apify = profile == "apify-facebook-ads"
    if set(data) - (APIFY if apify else CURIOUS):
        raise ValueError("Input includes unknown fields; consult the migration guide")
    fields = {
        "isDetailsPerAd" if apify else "scrapeAdDetails": "includeAdDetails",
        **({"includeAboutPage": "includeAboutPage"} if apify else {}),
    }
    for key in fields.keys() | ({"onlyTotal", "enrichWithEcommerceData"} if apify else set()):
        if key in data and type(data[key]) is not bool:
            raise ValueError(f"{key} must be a boolean")
    if data.get("onlyTotal") or data.get("enrichWithEcommerceData"):
        raise ValueError("Count-only and commerce enrichment need a separate migration; see the guide")
    if not apify:
        if "count" in data or data.get("scrapePageAds.period", "") != "":
            raise ValueError("Global counts and rolling periods need a separate migration; see the guide")
        if "proxy" in data and data["proxy"] != {}:
            raise ValueError("Review custom proxy settings separately before switching")
        if "runTag" in data and not isinstance(data["runTag"], str):
            raise ValueError("runTag must be a string")

    notes = []
    limit_key = "resultsLimit" if apify else "limitPerSource"
    limit = data.get(limit_key, 200)
    if type(limit) not in (int, float) or not (1 <= limit <= 2**53 - 1) or int(limit) != limit:
        raise ValueError(f"{limit_key} must be a positive safe integer")
    if limit_key not in data:
        notes.append("No per-source limit was set; using 200. Review this cap before running.")
    sort_key = "sorting" if apify else "scrapePageAds.sortBy"
    sorts = ({"": "impressions", "total_impressions": "impressions",
              "relevancy_monthly_grouped": "recent"} if apify
             else {"impressions_desc": "impressions", "most_recent": "recent"})
    order = mapped(data.get(sort_key, "" if apify else "impressions_desc"), sort_key, sorts)
    url_key = "startUrls" if apify else "urls"
    urls, order = urls_and_order(data.get(url_key), url_key, order)
    status_key = "activeStatus" if apify else "scrapePageAds.activeStatus"
    statuses = {"active": "active", "inactive": "inactive", **({"": "all"} if apify else {"all": "all"})}
    status = mapped(data.get(status_key, "" if apify else "all"), status_key, statuses)
    out = {"startUrls": urls, "maxAdsPerQuery": int(limit), "activeStatus": status, "sortBy": order}
    for old, new in fields.items():
        if old in data:
            out[new] = data[old]
    if apify:
        for old, new in (("onlyAdsNewerThan", "dateFrom"), ("onlyAdsOlderThan", "dateTo")):
            if old not in data:
                continue
            value = data[old]
            if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
                raise ValueError(f"{old} needs an absolute date (YYYY-MM-DD)")
            try:
                date.fromisoformat(value)
            except ValueError:
                raise ValueError(f"{old} needs a valid calendar date") from None
            out[new] = value
        if "dateFrom" in out and "dateTo" in out and out["dateFrom"] > out["dateTo"]:
            raise ValueError("Start date must not be later than end date")
    else:
        key = "scrapePageAds.countryCode"
        country = data.get(key, "ALL")
        if not isinstance(country, str) or not re.fullmatch(r"(?:ALL|[A-Z]{2})", country):
            raise ValueError(f"{key} must be ALL or an uppercase two-letter country code")
        out["country"] = country
        if data.get("runTag"):
            notes.append("runTag is not an Actor input here; attach it in your export step.")
    return out, notes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", choices=PROFILES)
    parser.add_argument("input", help="JSON file, or - for stdin")
    args = parser.parse_args()
    try:
        raw = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
        output, notes = convert(args.profile, json.loads(raw))
    except json.JSONDecodeError:
        parser.exit(2, "Conversion failed: input is not valid JSON\n")
    except (OSError, UnicodeError):
        parser.exit(2, "Conversion failed: could not read input as UTF-8\n")
    except ValueError as exc:
        parser.exit(2, f"Conversion failed: {exc}\n")
    for note in notes:
        print(f"Review: {note}", file=sys.stderr)
    print(json.dumps(output, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
