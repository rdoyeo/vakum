import { postJson } from './http';
import { ProviderCall, trimSlash } from './types';

interface OpenAIResponse {
	choices?: { message?: { content?: string | null } }[];
}

/** OpenAI's chat completions API, also spoken by LM Studio, OpenRouter, OpenCode Zen and others. */
export async function callOpenAI({
	model,
	baseUrl,
	apiKey,
	request,
}: ProviderCall): Promise<string> {
	const content = request.images.length
		? [
				{ type: 'text', text: request.prompt },
				...request.images.map((img) => ({
					type: 'image_url',
					image_url: { url: `data:${img.mimeType};base64,${img.base64}` },
				})),
			]
		: request.prompt;

	const headers: Record<string, string> = {};
	if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

	const json = await postJson<OpenAIResponse>(
		`${trimSlash(baseUrl)}/chat/completions`,
		headers,
		{
			model,
			messages: [
				{ role: 'system', content: request.system },
				{ role: 'user', content },
			],
		},
	);
	return json.choices?.[0]?.message?.content ?? '';
}
