"""Local synthetic classroom credential; never prints its value."""
import os
from pathlib import Path
folder = Path(".local")
folder.mkdir(exist_ok=True, mode=0o700)
folder.chmod(0o700)
path = folder / "api_token"
if not path.exists():
    with path.open("x") as stream:
        stream.write("DEMO_ONLY_" + os.urandom(24).hex() + "\n")
    path.chmod(0o600)
print("Local synthetic token ready; no real credential is used.")
