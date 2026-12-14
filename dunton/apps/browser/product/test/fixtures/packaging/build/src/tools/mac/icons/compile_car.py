import pathlib
import sys

catalog = pathlib.Path(sys.argv[-1])
(catalog.parent.parent / "Assets.car").write_bytes(b"fixture Assets.car\n")
