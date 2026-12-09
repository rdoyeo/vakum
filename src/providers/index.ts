import { App } from 'obsidian';
import { AgentConfig, ProviderKind } from '../settings';
import { callAnthropic } from './anthropic';
import { callGemini } from './gemini';
import { callOllama } from './ollama';
import { callOpenAI } from './openai';
import { ChatRequest, ProviderCall } from './types';

const CALLERS: Record<ProviderKind, (call: ProviderCall) => Promise<string>> = {
	openai: callOpenAI,
	anthropic: callAnthropic,
	gemini: callGemini,
	ollama: callOllama,
};

/** Servers on this machine or the local network, which usually need no key. */
function isLocalUrl(url: string): boolean {
	try {
		const host = new URL(url).hostname;
		return (
			host === 'localhost' ||
			host.endsWith('.local') ||
			/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/.test(host)
		);
	} catch {
		return false;
	}
}

/**
 * Looks up the agent's API key in Obsidian's keychain. Fails loudly instead of
 * sending an unauthenticated request, which some providers answer with
 * confusing errors (e.g. "free usage limit reached").
 */
export function resolveApiKey(app: App, agent: AgentConfig): string | null {
	if (agent.secretId) {
		const key = app.secretStorage.getSecret(agent.secretId)?.trim();
		if (!key) {
			throw new Error(
				`The API key "${agent.secretId}" is empty or missing from the keychain. Choose or re-enter it in Settings → Vakum.`,
			);
		}
		return key;
	}
	if (agent.kind !== 'ollama' && !isLocalUrl(agent.baseUrl)) {
		throw new Error(`${agent.name} has no API key. Add one in Settings → Vakum.`);
	}
	return null;
}

/** Sends one request to an agent and returns its Markdown answer. */
export async function askAgent(
	app: App,
	agent: AgentConfig,
	request: ChatRequest,
): Promise<string> {
	const answer = await CALLERS[agent.kind]({
		model: agent.model,
		baseUrl: agent.baseUrl,
		apiKey: resolveApiKey(app, agent),
		request,
	});
	if (!answer.trim()) throw new Error(`${agent.name} returned an empty answer.`);
	return answer.trim();
}

/** Sends a tiny request to check the URL, model and key. */
export async function testAgent(app: App, agent: AgentConfig): Promise<string> {
	return askAgent(app, agent, {
		system: 'Reply with one short sentence.',
		prompt: 'Say hello.',
		images: [],
	});
}
