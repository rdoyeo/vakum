import { FuzzySuggestModal } from 'obsidian';
import type VakumPlugin from '../main';
import { AgentConfig } from '../settings';

/** Lets the user switch the main agent from the command palette. */
export class AgentPickerModal extends FuzzySuggestModal<AgentConfig> {
	constructor(private plugin: VakumPlugin) {
		super(plugin.app);
		this.setPlaceholder('Choose the main agent');
	}

	getItems(): AgentConfig[] {
		return this.plugin.settings.agents;
	}

	getItemText(agent: AgentConfig): string {
		const main = agent.id === this.plugin.settings.mainAgentId ? ' (main)' : '';
		return `${agent.name} · ${agent.model}${main}`;
	}

	onChooseItem(agent: AgentConfig): void {
		this.plugin.settings.mainAgentId = agent.id;
		void this.plugin.saveSettings();
	}
}
