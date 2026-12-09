import { postJson } from './http';
import { ProviderCall, trimSlash } from './types';

interface OllamaResponse {
	message?: { content?: string };
}

/** Ollama's native chat API, for local models such as Llama. */
export async function callOllama({
	model,
	baseUrl,
	apiKey,
	request,
}: ProviderCall): Promise<string> {
	const headers: Record<string, string> = {};
	if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

	const json = await postJson<OllamaResponse>(
		`${trimSlash(baseUrl)}/api/chat`,
		headers,
		{
			model,
			stream: false,
			messages: [
				{ role: 'system', content: request.system },
				{
					role: 'user',
					content: request.prompt,
					images: request.images.map((img) => img.base64),
				},
			],
		},
	);
	return json.message?.content ?? '';
}
