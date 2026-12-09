import {
	App,
	Editor,
	EditorPosition,
	Notice,
	TFile,
	WorkspaceLeaf,
} from 'obsidian';
import type VakumPlugin from '../main';
import { askAgent } from '../providers';
import { errorMessage } from '../providers/http';
import { QuestionView, VIEW_TYPE_QUESTION } from '../ui/question-view';
import {
	createUntitledNote,
	makePlaceholder,
	quote,
	readLatest,
	replaceInNote,
} from '../utils/notes';
import { buildRequest } from './request';

export interface FollowUpTarget {
	sourceFile: TFile;
	selection: string;
	from: EditorPosition;
	to: EditorPosition;
}

/** "Vakum New": opens a split where the user types a question about the selection. */
export async function openFollowUp(
	plugin: VakumPlugin,
	editor: Editor,
	file: TFile,
): Promise<void> {
	const selection = editor.getSelection();
	if (!selection.trim()) {
		new Notice('Select some text first.');
		return;
	}
	if (!plugin.requireMainAgent()) return;

	const target: FollowUpTarget = {
		sourceFile: file,
		selection,
		from: editor.getCursor('from'),
		to: editor.getCursor('to'),
	};
	const leaf = plugin.app.workspace.getLeaf('split', 'vertical');
	await leaf.setViewState({ type: VIEW_TYPE_QUESTION, active: true });
	if (leaf.view instanceof QuestionView) {
		leaf.view.start(target, (question) =>
			submitFollowUp(plugin, target, question, leaf),
		);
	}
}

/** Creates the follow-up note, links it from the selection, and fills in the answer. */
async function submitFollowUp(
	plugin: VakumPlugin,
	target: FollowUpTarget,
	question: string,
	leaf: WorkspaceLeaf,
): Promise<void> {
	const { app } = plugin;
	const agent = plugin.requireMainAgent();
	if (!agent) return;

	const { sourceFile, selection } = target;
	const originalText = await readLatest(app, sourceFile);
	const placeholder = makePlaceholder();
	const sourceLink = app.metadataCache.fileToLinktext(sourceFile, '');
	const content = [
		'---',
		`vakum-source: "[[${sourceLink}]]"`,
		'---',
		quote(selection.trim()),
		'',
		'## Question',
		'',
		question,
		'',
		'## Answer',
		'',
		placeholder,
		'',
	].join('\n');

	let note: TFile;
	try {
		note = await createUntitledNote(
			app,
			plugin.settings.newNoteFolder,
			sourceFile.path,
			content,
		);
	} catch (e) {
		new Notice(`Vakum could not create the note: ${errorMessage(e)}`);
		return;
	}

	await linkSelection(app, target, note);
	await leaf.openFile(note);

	try {
		const request = await buildRequest(plugin, {
			file: sourceFile,
			sourceNote: { path: sourceFile.path, text: originalText },
			selection,
			question,
		});
		const answer = await askAgent(app, agent, request);
		await replaceInNote(app, note, placeholder, answer);
	} catch (e) {
		const message = errorMessage(e);
		await replaceInNote(
			app,
			note,
			placeholder,
			`> [!error] Vakum (${agent.name}) could not answer\n> ${message}`,
		);
		new Notice(`Vakum (${agent.name}): ${message}`, 10000);
	}
}

/**
 * Turns the selection into a link to the new note. Selections that already
 * contain links or span lines keep their text, with a link added after them.
 */
async function linkSelection(
	app: App,
	target: FollowUpTarget,
	note: TFile,
): Promise<void> {
	const { sourceFile, selection } = target;
	const link = (alias: string) =>
		app.fileManager.generateMarkdownLink(note, sourceFile.path, undefined, alias);

	const [, lead = '', core = '', trail = ''] =
		/^(\s*)([\s\S]*?)(\s*)$/.exec(selection) ?? [];
	const replacement = /[\n[\]|]/.test(core)
		? `${lead}${core} ${link('↗')}${trail}`
		: `${lead}${link(core)}${trail}`;

	const linked = await replaceInNote(app, sourceFile, selection, replacement, {
		from: target.from,
		to: target.to,
	});
	if (!linked) {
		new Notice('Vakum could not find the selected text to link the new note.');
	}
}
