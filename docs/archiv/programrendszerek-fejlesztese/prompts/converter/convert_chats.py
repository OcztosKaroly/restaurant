import json
from pathlib import Path

def extract_messages(data):
    if not isinstance(data, dict):
        return []

    reqs = data.get("requests", [])
    messages = []

    print("REQ count:", len(reqs))

    for req in reqs:
        msg = req.get("message", {})

        user_text = msg.get("text")

        if not user_text:
            parts = msg.get("parts", [])
            user_text = "\n".join(
                p.get("text", "") for p in parts if isinstance(p, dict)
            ).strip()

        if user_text:
            messages.append({"role": "user", "content": user_text})

        resp = req.get("response", [])
        if isinstance(resp, list):
            texts = [
                r.get("value")
                for r in resp
                if isinstance(r, dict) and isinstance(r.get("value"), str)
            ]

            if texts:
                messages.append({
                    "role": "assistant",
                    "content": "\n".join(texts)
                })

    print("PARSED messages:", len(messages))
    return messages


def to_html(messages):
    html = ["<html><body>"]

    for m in messages:
        html.append(f"<div><b>{m['role']}</b><pre>{m['content']}</pre></div>")

    html.append("</body></html>")
    return "\n".join(html)


def process_file(file, output_dir):
    with open(file, "r", encoding="utf-8") as f:
        data = json.load(f)

    messages = extract_messages(data)

    if not messages:
        print(f"Nincs message → kihagyva: {file}")
        return

    html = to_html(messages)

    out_file = output_dir / f"{file.stem}.html"
    out_file.write_text(html, encoding="utf-8")

    print(f"KÉSZ: {out_file}")


def main():
    input_dir = Path(".")
    output_dir = Path("readable")
    output_dir.mkdir(exist_ok=True)

    json_files = list(input_dir.glob("*.json"))

    if not json_files:
        print("Nincs JSON fájl a mappában.")
        return

    for file in json_files:
        print(f"Feldolgozás: {file.name}")
        process_file(file, output_dir)


if __name__ == "__main__":
    main()

    # If you want to use the pre made styles, you should copy this to the html file, 
    # right after the <html> tag:
    # <head>
    #     <link rel="stylesheet" href="styles.css">
    # </head>