
import fitz

PDF_PATH = "backend/data/uploads/revised_family_code_213_2000.pdf"

# Open the PDF
document = fitz.open(PDF_PATH)

print("PDF successfully opened!")
print("Total pages:", len(document))

# Check the first 10 pages
for page_number in range(min(10, len(document))):

    page = document[page_number]

    # Extract text
    text = page.get_text("text")

    print("\n----------------------------")
    print("Page:", page_number + 1)
    print("Extracted characters:", len(text))

    print("Text preview:")
    print(text[:500])
