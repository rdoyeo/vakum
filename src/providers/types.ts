export interface ChatImage {
	name: string;
	mimeType: string;
	base64: string;
}

/** A single-turn request: one system prompt, one user message. */
export interface ChatRequest {
	system: string;
	prompt: string;
	images: ChatImage[];
}

export interface ProviderCall {
	model: string;
	baseUrl: string;
	apiKey: string | null;
	request: ChatRequest;
}

export function trimSlash(url: string): string {
	return url.replace(/\/+$/, '');
}
