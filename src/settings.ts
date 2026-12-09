/** The API format an agent speaks. */
export type ProviderKind = 'openai' | 'anthropic' | 'gemini' | 'ollama';

/** One AI agent the user has configured. */
export interface AgentConfig {
	id: string;
	/** Display name shown in menus and settings. */
	name: string;
	kind: ProviderKind;
	model: string;
	baseUrl: string;
	/** ID of the API key in Obsidian's secret storage. Empty for local models. */
	secretId: string;
}

/** The settings this plugin saves. */
export interface VakumSettings {
	agents: AgentConfig[];
	/** The agent used for every request. */
	mainAgentId: string;
	systemPrompt: string;
	/** Send the whole current note along with the selection. */
	includeNoteContext: boolean;
	/** Show the floating Vakum buttons whenever text is selected. */
	showSelectionToolbar: boolean;
	/** Folder for notes made by "Vakum New". Empty uses Obsidian's default location. */
	newNoteFolder: string;
}

export const DEFAULT_SYSTEM_PROMPT =
	"You are Vakum, an assistant that lives inside the user's Obsidian vault. " +
	'Answer in clean Markdown that reads well when placed inside a note. ' +
	'Use the notes and attachments provided as context, and say so when the context does not contain the answer. ' +
	'Do not wrap the whole answer in a code block and do not repeat the question.';

/** The value of each setting until the user changes it. */
export const DEFAULT_SETTINGS: VakumSettings = {
	agents: [],
	mainAgentId: '',
	systemPrompt: DEFAULT_SYSTEM_PROMPT,
	includeNoteContext: true,
	showSelectionToolbar: true,
	newNoteFolder: '',
};
