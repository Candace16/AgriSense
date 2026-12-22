"""Regional observations and cached, dated crop-disease news searches."""
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from functools import lru_cache
from html import unescape
import json
from pathlib import Path
import re
from threading import Lock
from time import monotonic
from urllib.parse import urlparse
from xml.etree import ElementTree

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from agrisense.api.db.models import Detection
from agrisense.api.db.session import get_db

router = APIRouter(prefix="/api/v1/regional", tags=["Regional disease map"])
BOUNDARIES = Path(__file__).resolve().parents[2] / "knowledge" / "india_regions.geojson"
FEED = "https://news.google.com/rss/search"
CROP = re.compile(r"\b(crops?|paddy|rice|wheat|maize|corn|banana|citrus|orchards?|coffee|tea|cotton|potato(?:es)?|tomato(?:es)?|grapes?|apples?|sugarcane|cardamom|pepper|chill?i|ginger|turmeric|arecanut|coconut|millets?|soybean|pulses?|groundnut|mustard|onions?|mango(?:es)?|plantations?)\b", re.I)
DISEASE = re.compile(r"\b(diseases?|blight|rust|wilt|blast|mildew|rot|leaf curl|leaf spot|scab|mosaic|greening|fung(?:al|us)|smut|canker|anthracnose|sigatoka)\b", re.I)
ALIASES = {"IN-MH":["Pune","Nashik","Nagpur"],"IN-UT":["Uttarakhand","Nainital","Dehradun"],
           "IN-KA":["Bengaluru","Bangalore","Belagavi"],"IN-TN":["Coimbatore","Thanjavur","Madurai"],
           "IN-PB":["Ludhiana","Bathinda"],"IN-GJ":["Ahmedabad","Surat","Rajkot"],
           "IN-KL":["Wayanad","Idukki"],"IN-HP":["Shimla","Kullu"],"IN-AP":["Guntur"],
           "IN-OR":["Orissa"],"IN-TG":["Telangana"],"IN-WB":["West Bengal","Kolkata"]}
_cache = {}
_locks = {}


@lru_cache(maxsize=1)
def boundaries():
    return json.loads(BOUNDARIES.read_bytes())


@lru_cache(maxsize=1)
def region_names():
    return {f["properties"]["code"]: f["properties"]["name"] for f in boundaries()["features"]}


@router.get("/boundaries")
def map_shapes():
    return JSONResponse(boundaries(), headers={"Cache-Control":"public, max-age=86400"})


def parse_articles(xml, now):
    rows, seen = [], set()
    for item in ElementTree.fromstring(xml).findall("./channel/item"):
        source = (item.findtext("source") or "").strip()
        title = unescape((item.findtext("title") or "").strip())
        if source:
            title = title.removesuffix(" - " + source)
        link = (item.findtext("link") or "").strip()
        if not title or not source or urlparse(link).scheme != "https" or not urlparse(link).hostname:
            continue
        try:
            published = parsedate_to_datetime(item.findtext("pubDate") or "").astimezone(timezone.utc)
        except (ValueError, TypeError, OverflowError):
            continue
        if not now - timedelta(days=90) <= published <= now or not CROP.search(title) or not DISEASE.search(title):
            continue
        normalized = " ".join(title.casefold().split())
        if normalized in seen:
            continue
        seen.add(normalized)
        mentions = []
        for code, name in region_names().items():
            if any(re.search(r"\b" + re.escape(place) + r"\b", title, re.I)
                   for place in [name, *ALIASES.get(code, [])]):
                mentions.append(code)
        rows.append({"title":title, "source":source, "url":link, "published":published.isoformat(),
                     "mentions":mentions})
    return sorted(rows, key=lambda row:row["published"], reverse=True)


@router.get("/news")
def news(region: str = "IN"):
    if region != "IN" and region not in region_names():
        raise HTTPException(422, "Unknown news region")
    # The fixed region allowlist bounds both the cache and concurrent provider requests.
    with _locks.setdefault(region, Lock()):
        cached = _cache.get(region)
        if cached and monotonic() < cached[0]:
            return cached[1]
        place = region_names().get(region, "India")
        query = (f'"{place}" (crop OR paddy OR wheat OR potato OR banana OR apple OR cotton OR tomato) '
                 '(disease OR blight OR wilt OR blast OR rust OR mildew OR rot) when:90d')
        now = datetime.now(timezone.utc)
        try:
            with httpx.stream("GET", FEED, params={"q":query,"hl":"en-IN","gl":"IN","ceid":"IN:en"},
                              timeout=8, headers={"User-Agent":"CropDet/1.0"}) as reply:
                reply.raise_for_status()
                body = bytearray()
                for part in reply.iter_bytes():
                    body.extend(part)
                    if len(body) > 2_000_000:
                        raise ValueError("Feed too large")
            data = {"region":region,"articles":parse_articles(bytes(body), now),
                    "checked":now.isoformat(),"state":"current"}
            ttl = 900
        except (httpx.HTTPError, ValueError, ElementTree.ParseError):
            previous = cached[1] if cached else {}
            cutoff = (now - timedelta(days=90)).isoformat()
            data = {"region":region,"articles":[r for r in previous.get("articles",[]) if r["published"] >= cutoff],
                    "checked":previous.get("checked"),"state":"stale" if previous.get("checked") else "unavailable"}
            ttl = 60
        _cache[region] = monotonic()+ttl, data
        return data


@router.get("/reports")
def reports(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    # Existing public observations only. Private notebooks have a separate authenticated endpoint.
    dimensions = (func.date(Detection.created_at), func.round(Detection.lat * 10),
                  func.round(Detection.lon * 10), Detection.crop, Detection.disease)
    rows = db.query(*dimensions, func.count(Detection.id)).filter(
        Detection.created_at >= now.replace(tzinfo=None) - timedelta(days=90),
        Detection.lat.isnot(None), Detection.lon.isnot(None), Detection.status == "success",
        Detection.is_confident.is_(True), ~func.lower(Detection.class_id).like("%healthy"),
    ).group_by(*dimensions).all()
    return {"checked":now.isoformat(),"reports":[{"date":str(day),"lat":float(lat)/10,"lon":float(lon)/10,
            "crop":crop,"disease":disease,"count":count} for day,lat,lon,crop,disease,count in rows]}
