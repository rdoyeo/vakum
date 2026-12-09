import {
	App,
	Notice,
	PluginSettingTab,
	SecretComponent,
	Setting,
	normalizePath,
} from 'obsidian';
import type VakumPlugin from '../main';
import { testAgent } from '../providers';
import { errorMessage } from '../providers/http';
import { KIND_LABELS, PRESETS } from '../providers/presets';
import { AgentConfig, DEFAULT_SYSTEM_PROMPT, ProviderKind } from '../settings';

export class VakumSettingTab extends PluginSettingTab {
	private presetKey = 'openai';

	constructor(
		app: App,
		private plugin: VakumPlugin,
	) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		const { settings } = this.plugin;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Main agent')
			.setDesc('The agent that answers Vakum and Vakum New.')
			.addDropdown((dropdown) => {
				if (!settings.agents.length) dropdown.addOption('', 'Add an agent below');
				for (const agent of settings.agents) dropdown.addOption(agent.id, agent.name);
				dropdown.setValue(this.plugin.getMainAgent()?.id ?? '').onChange(async (id) => {
					settings.mainAgentId = id;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl).setName('Agents').setHeading();
		for (const agent of settings.agents) this.displayAgent(agent);

		new Setting(containerEl)
			.setName('Add agent')
			.setDesc('Cloud providers need an API key. Local models need Ollama or LM Studio running.')
			.addDropdown((dropdown) => {
				for (const [key, preset] of Object.entries(PRESETS)) {
					dropdown.addOption(key, preset.label);
				}
				dropdown.setValue(this.presetKey).onChange((key) => (this.presetKey = key));
			})
			.addButton((button) =>
				button
					.setButtonText('Add')
					.setCta()
					.onClick(async () => {
						const preset = PRESETS[this.presetKey];
						if (!preset) return;
						const agent: AgentConfig = {
							id: Math.random().toString(36).slice(2, 10),
							name: preset.label,
							kind: preset.kind,
							model: preset.model,
							baseUrl: preset.baseUrl,
							secretId: '',
						};
						settings.agents.push(agent);
						if (!this.plugin.getMainAgent() || settings.agents.length === 1) {
							settings.mainAgentId = agent.id;
						}
						await this.plugin.saveSettings();
						this.display();
					}),
			);

		new Setting(containerEl).setName('Behavior').setHeading();

		new Setting(containerEl)
			.setName('Show buttons on selection')
			.setDesc('Show Vakum and Vakum New next to selected text. Both are also in the right-click menu and command palette.')
			.addToggle((toggle) =>
				toggle.setValue(settings.showSelectionToolbar).onChange(async (value) => {
					settings.showSelectionToolbar = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName('Include the current note')
			.setDesc('Send the whole note as context with Vakum, not just the selection and its links.')
			.addToggle((toggle) =>
				toggle.setValue(settings.includeNoteContext).onChange(async (value) => {
					settings.includeNoteContext = value;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(containerEl)
			.setName('Folder for new notes')
			.setDesc("Where Vakum New creates notes. Leave empty to use Obsidian's default location.")
			.addText((text) =>
				text
					.setPlaceholder('Example: vakum')
					.setValue(settings.newNoteFolder)
					.onChange(async (value) => {
						settings.newNoteFolder = value.trim() ? normalizePath(value) : '';
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('System prompt')
			.setDesc('Instructions sent to the agent with every request.')
			.addExtraButton((button) =>
				button
					.setIcon('rotate-ccw')
					.setTooltip('Restore default')
					.onClick(async () => {
						settings.systemPrompt = DEFAULT_SYSTEM_PROMPT;
						await this.plugin.saveSettings();
						this.display();
					}),
			)
			.addTextArea((text) => {
				text.inputEl.rows = 6;
				text.inputEl.addClass('vakum-settings-prompt');
				text.setValue(settings.systemPrompt).onChange(async (value) => {
					settings.systemPrompt = value;
					await this.plugin.saveSettings();
				});
			});
	}

	private displayAgent(agent: AgentConfig): void {
		const { settings } = this.plugin;
		const group = this.containerEl.createDiv({ cls: 'vakum-agent' });
		const isMain = agent.id === this.plugin.getMainAgent()?.id;

		new Setting(group)
			.setName(isMain ? `${agent.name} (main)` : agent.name)
			.setHeading()
			.addExtraButton((button) =>
				button
					.setIcon('star')
					.setTooltip('Make main agent')
					.setDisabled(isMain)
					.onClick(async () => {
						settings.mainAgentId = agent.id;
						await this.plugin.saveSettings();
						this.display();
					}),
			)
			.addExtraButton((button) =>
				button
					.setIcon('trash')
					.setTooltip('Remove agent')
					.onClick(async () => {
						settings.agents = settings.agents.filter((a) => a.id !== agent.id);
						if (settings.mainAgentId === agent.id) {
							settings.mainAgentId = settings.agents[0]?.id ?? '';
						}
						await this.plugin.saveSettings();
						this.display();
					}),
			);

		new Setting(group).setName('Name').addText((text) =>
			text.setValue(agent.name).onChange(async (value) => {
				agent.name = value.trim() || 'Agent';
				await this.plugin.saveSettings();
			}),
		);

		new Setting(group).setName('API format').addDropdown((dropdown) => {
			for (const [kind, label] of Object.entries(KIND_LABELS)) {
				dropdown.addOption(kind, label);
			}
			dropdown.setValue(agent.kind).onChange(async (value) => {
				agent.kind = value as ProviderKind;
				await this.plugin.saveSettings();
			});
		});

		new Setting(group)
			.setName('Model')
			.addText((text) =>
				text
					.setPlaceholder('Example: llama3.2')
					.setValue(agent.model)
					.onChange(async (value) => {
						agent.model = value.trim();
						await this.plugin.saveSettings();
					}),
			);

		new Setting(group).setName('Base URL').addText((text) =>
			text.setValue(agent.baseUrl).onChange(async (value) => {
				agent.baseUrl = value.trim();
				await this.plugin.saveSettings();
			}),
		);

		new Setting(group)
			.setName('API key')
			.setDesc("Stored in Obsidian's keychain, not in the plugin's data file. Not needed for local models.")
			.addComponent((el) =>
				new SecretComponent(this.app, el).setValue(agent.secretId).onChange(async (id) => {
					agent.secretId = id;
					await this.plugin.saveSettings();
				}),
			);

		new Setting(group)
			.setName('Test connection')
			.setDesc('Send a short message to check the URL, model and API key.')
			.addButton((button) =>
				button.setButtonText('Test').onClick(async () => {
					button.setDisabled(true).setButtonText('Testing…');
					try {
						const reply = await testAgent(this.app, agent);
						new Notice(`${agent.name} is working: ${reply.slice(0, 200)}`, 8000);
					} catch (e) {
						new Notice(`${agent.name} failed: ${errorMessage(e)}`, 15000);
					} finally {
						button.setDisabled(false).setButtonText('Test');
					}
				}),
			);
	}
}
