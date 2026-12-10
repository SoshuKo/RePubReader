"""Shared markup for public discovery and measurement."""
import hashlib
import json

def analytics_tag(root, prefix):
    asset = 'assets/reader/analytics.js'
    version = hashlib.sha256((root / asset).read_bytes()).hexdigest()[:12]
    return f'<script defer src="{prefix}{asset}?v={version}"></script>'

def schema(data):
    payload = {'@context': 'https://schema.org', **data}
    return '<script type="application/ld+json">' + json.dumps(payload, ensure_ascii=False).replace('<', r'\u003c') + '</script>'
