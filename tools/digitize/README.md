# Figure digitizer

Regenerates `src/data/book/fig6_*.ts` from the vector geometry of the book's figures. It needs `pip install pymupdf`.

```
python -I tools/digitize/digitize.py sources/book-rajan-heat-treatment.pdf <scratch>/figs.json
python -I tools/digitize/gen_ts.py <scratch>/figs.json src/data/book
```

`digitize.py` holds the per-figure axis tick tables, which were read from the page. It also holds the path indices of each curve and asserts their bounding boxes, so a different PDF fails loudly. Keep `figs.json` outside the repo.
