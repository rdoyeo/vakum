import { requestUrl } from 'obsidian';

export function errorMessage(e: unknown): string {
	return e instanceof Error ? e.message : String(e);
}

/**
 * Sends a JSON POST through Obsidian's `requestUrl`, which works on mobile
 * and is not subject to CORS (needed for local servers like Ollama).
 */
export async function postJson<T>(
	url: string,
	headers: Record<string, string>,
	body: unknown,
): Promise<T> {
	let res;
	try {
		res = await requestUrl({
			url,
			method: 'POST',
			contentType: 'application/json',
			headers,
			body: JSON.stringify(body),
			throw: false,
		});
	} catch (e) {
		throw new Error(`Could not reach ${url}. ${errorMessage(e)}`);
	}
	if (res.status >= 400) {
		throw new Error(`Request failed (${res.status}): ${readError(res.text)}`);
	}
	return res.json as T;
}

function readError(text: string): string {
	try {
		const json = JSON.parse(text) as {
			error?: string | { message?: string };
			message?: string;
		};
		if (typeof json.error === 'string') return json.error;
		return json.error?.message ?? json.message ?? text.slice(0, 300);
	} catch {
		return text.slice(0, 300);
	}
}
