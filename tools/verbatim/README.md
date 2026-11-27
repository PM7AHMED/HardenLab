# Verbatim check

`verbatim.py` looks for text copied from the sources into the build. It reads the text layer of the book (printed pages 108-122) and of lecture 04, cuts it into runs of 6 words, and reports every run of the build output (`dist/`) that matches, merged into the longest runs. It needs `pip install pymupdf`.

```
npm run build
python tools/verbatim/verbatim.py sources/book-rajan-heat-treatment.pdf sources/lecture-04-hardenability.pdf dist
```

Expected hits are numbers only (table cells, axis labels), slide titles used as source labels, and the symbolic formula `DI = Dc (base diameter) x FMn x FCr x FNi`. Any hit that is a prose sentence is a defect: paraphrase it in Arabic and cite the page.
