"""Fill upstream's Russian catalogue; fail closed on incomplete upgrades."""
import json
import re
import sys
import tomllib
from pathlib import Path

source = Path(sys.argv[1])
path = source / "i18n/ru-RU.toml"
catalogue = tomllib.loads(path.read_text())
reference = tomllib.loads((source / "i18n/template.toml").read_text())
overrides = json.loads(Path(__file__).with_name("ru.json").read_text())

def placeholders(value):
    # Named values, named tags and positional tags must survive translation.
    return sorted(re.findall(r"%\([^)]+\)|%\[%\w+|%\[(?!%)|%s", value))

for key, value in overrides.items():
    if key not in reference and not key.startswith("poliklot/"):
        raise ValueError(f"Unknown upstream message: {key}")
    if key in reference and placeholders(reference[key].get("default", "")) != placeholders(value):
        raise ValueError(f"Changed placeholders: {key}")
    catalogue.setdefault(key, {})["default"] = value

missing = [key for key in reference if key != "__meta__" and not catalogue.get(key, {}).get("default")]
if missing:
    raise ValueError(f"Missing Russian translations: {missing}")

# Preserve existing plural forms, metadata and comments, replacing only defaults.
text = path.read_text()
for key, value in overrides.items():
    pattern = r'(?ms)^\["' + re.escape(key) + r'"\]\n.*?(?=^\[|\Z)'
    match = re.search(pattern, text)
    if not match:
        text += f'\n[{json.dumps(key)}]\n  default = {json.dumps(value, ensure_ascii=False)}\n'
        continue
    entry = catalogue[key]
    block = f'[{json.dumps(key)}]\n' + ''.join(
        f'  {field} = {json.dumps(content, ensure_ascii=False)}\n'
        for field, content in entry.items()
    ) + '\n'
    text = text[:match.start()] + block + text[match.end():]

tomllib.loads(text)  # Never bake an invalid catalogue into the binary.
path.write_text(text)
print(f"Russian catalogue complete: {len(reference) - 1} messages")
