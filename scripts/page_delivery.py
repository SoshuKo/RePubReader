"""Record the content revision without changing public navigation URLs."""
import hashlib
import json


def finalize_pages(root, generated, base):
    # Hash the unversioned output. Keep public links stable for external
    # crawlers; the independently versioned CSS/JS assets still refresh.
    digest = hashlib.sha256()
    for path in sorted(generated):
        digest.update(path.encode())
        digest.update((root / path).read_bytes())
    revision = digest.hexdigest()[:16]
    for path in sorted(generated):
        if not path.endswith('.html'):
            continue
        source = (root / path).read_text()
        source = source.replace('</head>', f'<meta name="repub:revision" content="{revision}"></head>')
        (root / path).write_text(source)
    status_path = root / 'site-status.json'
    status = json.loads(status_path.read_text())
    status['revision'] = revision
    status_path.write_text(json.dumps(status, ensure_ascii=False, indent=2) + '\n')
    return revision
