"""Version navigation without changing canonical URLs or requiring JavaScript."""
import hashlib
import html
import json
import posixpath
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


def versioned_url(value, source, generated, base, revision):
    url = urlsplit(html.unescape(value))
    site = urlsplit(base)
    if not url.path or url.scheme not in ('', 'https'):
        return value
    if url.netloc and url.netloc != site.netloc:
        return value
    if url.netloc or url.path.startswith('/'):
        if not url.path.startswith(site.path):
            return value
        target = url.path[len(site.path):]
    else:
        target = posixpath.normpath(posixpath.join(posixpath.dirname(source), url.path))
    target = target or 'index.html'
    if target not in generated or not target.endswith(('.html', '.txt')):
        return value
    query = dict(parse_qsl(url.query, keep_blank_values=True))
    query['v'] = revision
    return html.escape(urlunsplit(url._replace(query=urlencode(query))), quote=True)


def finalize_pages(root, generated, base):
    # Hash the unversioned output, so a second build is identical and every
    # content/navigation/asset change gets a new navigation cache key.
    digest = hashlib.sha256()
    for path in sorted(generated):
        digest.update(path.encode())
        digest.update((root / path).read_bytes())
    revision = digest.hexdigest()[:16]
    for path in sorted(generated):
        if path == 'llms.txt' or path.startswith('text/') and path.endswith('.txt'):
            # Version discovery links, never the author's episode text.
            source = (root / path).read_text()
            source = re.sub(re.escape(base) + r'[^\s)]+',
                lambda m: html.unescape(versioned_url(m[0], path, generated, base, revision)), source)
            (root / path).write_text(source)
        if not path.endswith('.html'):
            continue
        source = (root / path).read_text()
        source = source.replace('</head>', f'<meta name="repub:revision" content="{revision}"></head>')
        source = source.replace('window.READER_PAGE={', 'window.READER_PAGE={"version":"' + revision + '",')
        def link(match):
            tag = match.group()
            # Canonical URLs stay stable. Only actual navigation and text
            # alternatives carry a cache key; no crawler-specific content.
            if tag.startswith('<link') and 'rel="alternate"' not in tag:
                return tag
            return re.sub(r'href="([^"]+)"', lambda m: 'href="' + versioned_url(m[1], path, generated, base, revision) + '"', tag)
        source = re.sub(r'<(?:a|link)\b[^>]*>', link, source)
        (root / path).write_text(source)
    status_path = root / 'site-status.json'
    status = json.loads(status_path.read_text())
    status['revision'] = revision
    status_path.write_text(json.dumps(status, ensure_ascii=False, indent=2) + '\n')
    return revision
