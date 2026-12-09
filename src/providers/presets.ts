import { ProviderKind } from '../settings';

/** A starting point for a new agent in the settings tab. */
export interface AgentPreset {
	label: string;
	kind: ProviderKind;
	model: string;
	baseUrl: string;
	/** Local models run on this machine and need no API key. */
	local: boolean;
}

export const PRESETS: Record<string, AgentPreset> = {
	openai: {
		label: 'OpenAI',
		kind: 'openai',
		model: 'gpt-5-mini',
		baseUrl: 'https://api.openai.com/v1',
		local: false,
	},
	anthropic: {
		label: 'Anthropic (Claude)',
		kind: 'anthropic',
		model: 'claude-sonnet-5-5',
		baseUrl: 'https://api.anthropic.com',
		local: false,
	},
	gemini: {
		label: 'Google Gemini',
		kind: 'gemini',
		model: 'gemini-2.5-flash',
		baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
		local: false,
	},
	bigPickle: {
		label: 'Big Pickle (OpenCode Zen)',
		kind: 'openai',
		model: 'big-pickle',
		baseUrl: 'https://opencode.ai/zen/v1',
		local: false,
	},
	openrouter: {
		label: 'OpenRouter',
		kind: 'openai',
		model: 'meta-llama/llama-3.3-70b-instruct',
		baseUrl: 'https://openrouter.ai/api/v1',
		local: false,
	},
	ollama: {
		label: 'Ollama (local Llama, etc.)',
		kind: 'ollama',
		model: 'llama3.2',
		baseUrl: 'http://localhost:11434',
		local: true,
	},
	lmstudio: {
		label: 'LM Studio (local)',
		kind: 'openai',
		model: 'local-model',
		baseUrl: 'http://localhost:1234/v1',
		local: true,
	},
	custom: {
		label: 'Custom (OpenAI-compatible)',
		kind: 'openai',
		model: '',
		baseUrl: 'http://localhost:8080/v1',
		local: false,
	},
};

export const KIND_LABELS: Record<ProviderKind, string> = {
	openai: 'OpenAI-compatible',
	anthropic: 'Anthropic',
	gemini: 'Google Gemini',
	ollama: 'Ollama',
};
