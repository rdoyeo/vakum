import { Editor, Notice, TFile } from 'obsidian';
import type VakumPlugin from '../main';
import { getSourceNote } from '../context/collect';
import { askAgent } from '../providers';
import { errorMessage } from '../providers/http';
import { makePlaceholder, replaceInNote } from '../utils/notes';
import { buildRequest } from './request';

/** "Vakum": treats the selection as the prompt and writes the answer below it. */
export async function askInline(
	plugin: VakumPlugin,
	editor: Editor,
	file: TFile,
): Promise<void> {
	const { app } = plugin;
	const selection = editor.getSelection();
	if (!selection.trim()) {
		new Notice('Select some text first.');
		return;
	}
	const agent = plugin.requireMainAgent();
	if (!agent) return;

	const noteText = editor.getValue();

	// Reserve a spot under the last selected line for the answer.
	const from = editor.getCursor('from');
	const to = editor.getCursor('to');
	const line = to.ch === 0 && to.line > from.line ? to.line - 1 : to.line;
	const placeholder = makePlaceholder();
	const inserted = `\n\n${placeholder}\n`;
	editor.replaceRange(inserted, { line, ch: editor.getLine(line).length });

	try {
		const sourceFile = getSourceNote(app, file);
		const request = await buildRequest(plugin, {
			file,
			note: plugin.settings.includeNoteContext
				? { path: file.path, text: noteText }
				: undefined,
			sourceNote:
				sourceFile && sourceFile.path !== file.path
					? { path: sourceFile.path, text: await app.vault.cachedRead(sourceFile) }
					: undefined,
			selection,
		});
		const answer = await askAgent(app, agent, request);
		if (!(await replaceInNote(app, file, placeholder, answer))) {
			new Notice('Vakum could not find where to put the answer.');
		}
	} catch (e) {
		if (!(await replaceInNote(app, file, inserted, ''))) {
			await replaceInNote(app, file, placeholder, '');
		}
		new Notice(`Vakum (${agent.name}): ${errorMessage(e)}`, 10000);
	}
}
