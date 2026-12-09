import { TFile } from 'obsidian';
import type VakumPlugin from '../main';
import { ContextDocument, collectLinkedContext } from '../context/collect';
import { buildPrompt } from '../context/prompt';
import { ChatRequest } from '../providers/types';
import { DEFAULT_SYSTEM_PROMPT } from '../settings';

export interface RequestInput {
	/** The note links are resolved from. */
	file: TFile;
	note?: ContextDocument;
	sourceNote?: ContextDocument;
	selection: string;
	question?: string;
}

/** Reads everything linked from the selection (and question) and builds the request. */
export async function buildRequest(
	plugin: VakumPlugin,
	input: RequestInput,
): Promise<ChatRequest> {
	const exclude = [input.note?.path, input.sourceNote?.path].filter(
		(path): path is string => !!path,
	);
	const linked = await collectLinkedContext(
		plugin.app,
		`${input.selection}\n${input.question ?? ''}`,
		input.file.path,
		exclude,
	);
	return {
		system: plugin.settings.systemPrompt.trim() || DEFAULT_SYSTEM_PROMPT,
		prompt: buildPrompt({
			note: input.note,
			sourceNote: input.sourceNote,
			linked: linked.documents,
			imageNames: linked.images.map((img) => img.name),
			selection: input.selection,
			question: input.question,
		}),
		images: linked.images,
	};
}
