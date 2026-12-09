import { ContextDocument } from './collect';

export interface PromptParts {
	/** The note the user is working in. */
	note?: ContextDocument;
	/** Where `note` came from, for notes made by "Vakum New". */
	sourceNote?: ContextDocument;
	/** Files linked from the selection or question. */
	linked: ContextDocument[];
	/** Names of images attached to the request. */
	imageNames: string[];
	/** The text the user selected. */
	selection: string;
	/** A follow-up question about the selection; absent when the selection itself is the prompt. */
	question?: string;
}

function block(tag: string, doc: ContextDocument): string {
	return `<${tag} path="${doc.path}">\n${doc.text}\n</${tag}>`;
}

/** Lays out the user message so the model can tell context from the request. */
export function buildPrompt(parts: PromptParts): string {
	const sections: string[] = [];
	if (parts.sourceNote) sections.push(block('original_note', parts.sourceNote));
	if (parts.note) sections.push(block('current_note', parts.note));
	for (const doc of parts.linked) sections.push(block('linked_file', doc));
	if (parts.imageNames.length) {
		sections.push(`Attached images: ${parts.imageNames.join(', ')}`);
	}

	if (parts.question !== undefined) {
		sections.push(
			`<highlighted_text>\n${parts.selection}\n</highlighted_text>`,
			`The user highlighted the text above in the original note and asks:\n\n${parts.question}`,
		);
	} else {
		sections.push(
			`Respond to the following text the user selected in their note. ` +
				`Treat it as the prompt; links in it point to the linked files above.\n\n${parts.selection}`,
		);
	}
	return sections.join('\n\n');
}
