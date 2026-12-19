"""Generate explicit NSIS removals; never recursively remove a user's folder."""
from pathlib import Path
import sys

def manifest(root: Path) -> str:
    def escaped(path: Path) -> str:
        return str(path.relative_to(root)).replace("/", "\\").replace("$", "$$").replace('"', '$\\"')
    files = sorted(path for path in root.rglob("*") if path.is_file())
    directories = sorted((path for path in root.rglob("*") if path.is_dir()), key=lambda path: (-len(path.parts), str(path)))
    return "\n".join([*(f'Delete "$INSTDIR\\{escaped(path)}"' for path in files), *(f'RMDir "$INSTDIR\\{escaped(path)}"' for path in directories)]) + "\n"

if __name__ == "__main__":
    print(manifest(Path(sys.argv[1])), end="")