# Tests for the slide reader and the chunking in index_lab_material.py.
# They build a tiny fake .pptx (a zip of XML files), so no PowerPoint file or heavy package is needed.

import zipfile

import index_lab_material as indexer

SLIDE_XML = (
    '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
    "<p:cSld><p:spTree><p:sp><p:txBody>{paragraphs}</p:txBody></p:sp></p:spTree></p:cSld></p:sld>"
)


def paragraph(*runs):
    return "<a:p>" + "".join(runs) + "</a:p>"


def run(text):
    return f"<a:r><a:t>{text}</a:t></a:r>"


def make_deck(path, slides):
    """slides: {slide number: xml paragraphs}. Writes them to ppt/slides/slideN.xml."""
    with zipfile.ZipFile(path, "w") as archive:
        for number, paragraphs in slides.items():
            archive.writestr(f"ppt/slides/slide{number}.xml", SLIDE_XML.format(paragraphs=paragraphs))
    return path


def test_slides_are_read_in_numeric_order_and_short_ones_skipped(tmp_path):
    long_line = "Hang the masses from the pulleys and balance the ring."
    deck = make_deck(tmp_path / "deck.ppsx", {
        10: paragraph(run(long_line), run(" Ten")),
        2: paragraph(run(long_line), run(" Two")),
        3: paragraph(run("Title only")),  # under 40 characters: skipped
    })

    text, kept, skipped = indexer.read_slides_text(deck)

    assert (kept, skipped) == (2, 1)
    assert text.index("--- SLIDE 2 ---") < text.index("--- SLIDE 10 ---")
    assert "Title only" not in text
    assert f"{long_line} Two" in text


def test_one_line_per_paragraph_and_line_breaks_become_spaces():
    xml = SLIDE_XML.format(paragraphs=(
        paragraph(run("Vector Addition"), "<a:br/>", run("of Forces"))
        + paragraph(run("Second"), run(" paragraph"))
        + paragraph()  # empty paragraph: dropped
    ))

    assert indexer.read_slide_lines(xml) == ["Vector Addition of Forces", "Second paragraph"]


def test_chunks_are_800_chars_with_150_overlap():
    text = "".join(chr(65 + i % 26) for i in range(2000))

    chunks = indexer.chunk_text(text)

    assert [len(chunk) for chunk in chunks] == [800, 800, 700, 50]
    assert chunks[0][-150:] == chunks[1][:150]


def test_slide_records_use_slides_ids_and_skip_bad_files(tmp_path):
    make_deck(tmp_path / "deck.pptx", {1: paragraph(run("x" * 1000))})
    (tmp_path / "~$deck.pptx").write_bytes(b"not a zip")  # PowerPoint lock file

    records = indexer.collect_slide_records(tmp_path)

    assert [record[0] for record in records] == ["slides_0", "slides_1"]
    assert all(record[2]["source"] == "lab_slides" for record in records)
