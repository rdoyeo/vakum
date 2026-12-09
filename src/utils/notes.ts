import {
	App,
	Editor,
	EditorPosition,
	MarkdownView,
	TFile,
	TFolder,
	normalizePath,
} from 'obsidian';

/** A unique marker inserted where an answer will go, so it can be found again after the user keeps typing. */
export function makePlaceholder(): string {
	const id = Math.random().toString(36).slice(2, 10);
	return `*Vakum is thinking…* %%vakum-${id}%%`;
}

/** Returns an editor showing `file`, if one is open. */
export function findOpenEditor(app: App, file: TFile): Editor | null {
	for (const leaf of app.workspace.getLeavesOfType('markdown')) {
		if (leaf.view instanceof MarkdownView && leaf.view.file?.path === file.path) {
			return leaf.view.editor;
		}
	}
	return null;
}

/** The note's current text, including unsaved edits in an open editor. */
export async function readLatest(app: App, file: TFile): Promise<string> {
	return findOpenEditor(app, file)?.getValue() ?? app.vault.cachedRead(file);
}

/**
 * Replaces the first occurrence of `search` in a note. Goes through an open
 * editor when there is one (keeping undo history and cursor), and through the
 * file otherwise. `hint` is checked first, before searching the whole note.
 */
export async function replaceInNote(
	app: App,
	file: TFile,
	search: string,
	replacement: string,
	hint?: { from: EditorPosition; to: EditorPosition },
): Promise<boolean> {
	const editor = findOpenEditor(app, file);
	if (editor) {
		if (hint && editor.getRange(hint.from, hint.to) === search) {
			editor.replaceRange(replacement, hint.from, hint.to);
			return true;
		}
		const index = editor.getValue().indexOf(search);
		if (index === -1) return false;
		editor.replaceRange(
			replacement,
			editor.offsetToPos(index),
			editor.offsetToPos(index + search.length),
		);
		return true;
	}

	let found = false;
	await app.vault.process(file, (data) => {
		const index = data.indexOf(search);
		if (index === -1) return data;
		found = true;
		return data.slice(0, index) + replacement + data.slice(index + search.length);
	});
	return found;
}

/** Creates `Untitled.md` (or `Untitled 1.md`, …) in the given folder, or next to `sourcePath` if no folder is set. */
export async function createUntitledNote(
	app: App,
	folderSetting: string,
	sourcePath: string,
	content: string,
): Promise<TFile> {
	let folder = normalizePath(folderSetting.trim() || '/');
	if (!folderSetting.trim()) {
		folder = app.fileManager.getNewFileParent(sourcePath).path;
	} else if (!(app.vault.getAbstractFileByPath(folder) instanceof TFolder)) {
		await app.vault.createFolder(folder);
	}

	const prefix = folder === '/' ? '' : `${folder}/`;
	let path = normalizePath(`${prefix}Untitled.md`);
	for (let n = 1; app.vault.getAbstractFileByPath(path); n++) {
		path = normalizePath(`${prefix}Untitled ${n}.md`);
	}
	return app.vault.create(path, content);
}

export function quote(text: string): string {
	return text
		.split('\n')
		.map((line) => `> ${line}`)
		.join('\n');
}
