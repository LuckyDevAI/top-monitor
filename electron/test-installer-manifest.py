import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("installer_manifest", Path(__file__).with_name("installer-manifest.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class InstallerManifestTests(unittest.TestCase):
    def test_only_packaged_files_are_removed(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "resources").mkdir()
            (root / "resources" / "app.js").write_text("app")
            result = module.manifest(root)
            self.assertIn('Delete "$INSTDIR\\resources\\app.js"', result)
            self.assertIn('RMDir "$INSTDIR\\resources"', result)
            self.assertNotIn("RMDir /r", result)
            self.assertNotIn("personal.txt", result)
            installer = Path(__file__).with_name("installer.nsi").read_text()
            self.assertNotIn("RMDir /r", installer)
            self.assertIn("ValidateDestination", installer)

    def test_removes_nested_directories_from_inside_out(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "resources" / "app").mkdir(parents=True)
            result = module.manifest(root)
            self.assertLess(result.index('RMDir "$INSTDIR\\resources\\app"'), result.index('RMDir "$INSTDIR\\resources"'))

if __name__ == "__main__":
    unittest.main()