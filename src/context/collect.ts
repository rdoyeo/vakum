import { App, TFile, arrayBufferToBase64, getLinkpath } from 'obsidian';
import { ChatImage } from '../providers/types';
import { extractPdfText } from './pdf';

/** Upper bound on text taken from any single file. */
const MAX_FILE_CHARS = 60_000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const TEXT_EXTENSIONS = new Set([
	'md', 'txt', 'csv', 'tsv', 'json', 'canvas', 'yaml', 'yml', 'xml', 'html',
	'css', 'js', 'ts', 'py', 'tex', 'bib',
]);
const IMAGE_TYPES: Record<string, string> = {
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	gif: 'image/gif',
	webp: 'image/webp',
};

export interface ContextDocument {
	path: string;
	text: string;
}

export interface CollectedContext {
	documents: ContextDocument[];
	images: ChatImage[];
}

/** Returns the raw link targets (wikilinks, embeds and Markdown links) found in some text. */
export function findLinkTargets(text: string): string[] {
	const targets: string[] = [];
	for (const match of text.matchAll(/!?\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
		if (match[1]) targets.push(match[1]);
	}
	for (const match of text.matchAll(/!?\[[^\]]*\]\((<[^>]+>|[^)\s]+)[^)]*\)/g)) {
		let target = match[1];
		if (!target) continue;
		if (target.startsWith('<')) target = target.slice(1, -1);
		// Skip web links and other URL schemes.
		if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
		try {
			targets.push(decodeURIComponent(target));
		} catch {
			targets.push(target);
		}
	}
	return targets;
}

/** Resolves link targets to vault files, skipping duplicates and unresolved links. */
export function resolveLinks(
	app: App,
	targets: string[],
	sourcePath: string,
): TFile[] {
	const files = new Map<string, TFile>();
	for (const target of targets) {
		const file = app.metadataCache.getFirstLinkpathDest(
			getLinkpath(target.trim()),
			sourcePath,
		);
		if (file) files.set(file.path, file);
	}
	return [...files.values()];
}

/** Reads each file into text or an image the model can see. */
export async function readFiles(
	app: App,
	files: TFile[],
): Promise<CollectedContext> {
	const context: CollectedContext = { documents: [], images: [] };
	for (const file of files) {
		const ext = file.extension.toLowerCase();
		try {
			if (ext === 'pdf') {
				const text = await extractPdfText(app, file, MAX_FILE_CHARS);
				context.documents.push({ path: file.path, text: clip(text) });
			} else if (TEXT_EXTENSIONS.has(ext)) {
				const text = await app.vault.cachedRead(file);
				context.documents.push({ path: file.path, text: clip(text) });
			} else if (IMAGE_TYPES[ext] && file.stat.size <= MAX_IMAGE_BYTES) {
				const data = await app.vault.readBinary(file);
				context.images.push({
					name: file.path,
					mimeType: IMAGE_TYPES[ext],
					base64: arrayBufferToBase64(data),
				});
			} else {
				context.documents.push({
					path: file.path,
					text: '(Attachment could not be read: unsupported or too large.)',
				});
			}
		} catch (e) {
			console.warn(`Vakum: could not read ${file.path}`, e);
		}
	}
	return context;
}

/** Finds and reads every file linked from `text`. */
export async function collectLinkedContext(
	app: App,
	text: string,
	sourcePath: string,
	exclude: string[] = [],
): Promise<CollectedContext> {
	const files = resolveLinks(app, findLinkTargets(text), sourcePath).filter(
		(file) => !exclude.includes(file.path),
	);
	return readFiles(app, files);
}

/**
 * Notes made by "Vakum New" record their origin in the `vakum-source`
 * property, so follow-ups inside them still see the original note.
 */
export function getSourceNote(app: App, file: TFile): TFile | null {
	const source: unknown =
		app.metadataCache.getFileCache(file)?.frontmatter?.['vakum-source'];
	if (typeof source !== 'string') return null;
	const [target] = findLinkTargets(source);
	return target
		? app.metadataCache.getFirstLinkpathDest(getLinkpath(target), file.path)
		: null;
}

function clip(text: string): string {
	return text.length > MAX_FILE_CHARS
		? `${text.slice(0, MAX_FILE_CHARS)}\n…(truncated)`
		: text;
}
