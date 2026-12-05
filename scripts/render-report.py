from pathlib import Path
import fitz

root = Path(__file__).resolve().parents[1]
source = root / "report" / "report.pdf"
out = root / "evidence" / "report-render"
out.mkdir(parents=True, exist_ok=True)
doc = fitz.open(source)
for index, page in enumerate(doc):
    pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
    pix.save(out / f"page-{index + 1}.png")
print(f"Rendered {len(doc)} pages to {out}")
