import { postJson } from './http';
import { ProviderCall, trimSlash } from './types';

interface AnthropicResponse {
	content?: { type: string; text?: string }[];
}

export async function callAnthropic({
	model,
	baseUrl,
	apiKey,
	request,
}: ProviderCall): Promise<string> {
	const content = [
		...request.images.map((img) => ({
			type: 'image',
			source: { type: 'base64', media_type: img.mimeType, data: img.base64 },
		})),
		{ type: 'text', text: request.prompt },
	];

	const json = await postJson<AnthropicResponse>(
		`${trimSlash(baseUrl)}/v1/messages`,
		{ 'x-api-key': apiKey ?? '', 'anthropic-version': '2023-06-01' },
		{
			model,
			max_tokens: 8192,
			system: request.system,
			messages: [{ role: 'user', content }],
		},
	);
	return (json.content ?? [])
		.filter((block) => block.type === 'text')
		.map((block) => block.text ?? '')
		.join('');
}
