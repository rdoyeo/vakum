import { postJson } from './http';
import { ProviderCall, trimSlash } from './types';

interface GeminiResponse {
	candidates?: { content?: { parts?: { text?: string }[] } }[];
}

export async function callGemini({
	model,
	baseUrl,
	apiKey,
	request,
}: ProviderCall): Promise<string> {
	const parts = [
		{ text: request.prompt },
		...request.images.map((img) => ({
			inline_data: { mime_type: img.mimeType, data: img.base64 },
		})),
	];

	const json = await postJson<GeminiResponse>(
		`${trimSlash(baseUrl)}/models/${encodeURIComponent(model)}:generateContent`,
		{ 'x-goog-api-key': apiKey ?? '' },
		{
			systemInstruction: { parts: [{ text: request.system }] },
			contents: [{ role: 'user', parts }],
		},
	);
	return (json.candidates?.[0]?.content?.parts ?? [])
		.map((part) => part.text ?? '')
		.join('');
}
