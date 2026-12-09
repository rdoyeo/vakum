import { App, TFile, loadPdfJs } from 'obsidian';

// Minimal shapes of the pdf.js objects we touch; Obsidian types loadPdfJs as `any`.
interface PdfTextItem {
	str?: string;
}
interface PdfPage {
	getTextContent(): Promise<{ items: PdfTextItem[] }>;
}
interface PdfDocument {
	numPages: number;
	getPage(n: number): Promise<PdfPage>;
	destroy(): Promise<void>;
}
interface PdfJs {
	getDocument(src: { data: Uint8Array }): { promise: Promise<PdfDocument> };
}

/** Extracts plain text from a PDF using the pdf.js build bundled with Obsidian. */
export async function extractPdfText(
	app: App,
	file: TFile,
	maxChars: number,
): Promise<string> {
	const pdfjs = (await loadPdfJs()) as PdfJs;
	const data = new Uint8Array(await app.vault.readBinary(file));
	const doc = await pdfjs.getDocument({ data }).promise;
	try {
		const pages: string[] = [];
		let length = 0;
		for (let n = 1; n <= doc.numPages && length < maxChars; n++) {
			const page = await doc.getPage(n);
			const content = await page.getTextContent();
			const text = content.items.map((item) => item.str ?? '').join(' ');
			pages.push(`[Page ${n}]\n${text}`);
			length += text.length;
		}
		return pages.join('\n\n');
	} finally {
		await doc.destroy();
	}
}
