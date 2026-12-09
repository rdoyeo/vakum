import { Editor, MarkdownFileInfo, Notice, Plugin } from 'obsidian';
import { askInline } from './commands/ask-inline';
import { openFollowUp } from './commands/ask-new';
import { AgentConfig, DEFAULT_SETTINGS, VakumSettings } from './settings';
import { AgentPickerModal } from './ui/agent-picker';
import { QuestionView, VIEW_TYPE_QUESTION } from './ui/question-view';
import { selectionToolbar } from './ui/selection-toolbar';
import { VakumSettingTab } from './ui/settings-tab';

export default class VakumPlugin extends Plugin {
	settings!: VakumSettings;

	async onload() {
		await this.loadSettings();

		this.registerView(VIEW_TYPE_QUESTION, (leaf) => new QuestionView(leaf));
		this.registerEditorExtension(selectionToolbar(this));
		this.addSettingTab(new VakumSettingTab(this.app, this));

		// Right-click menu, alongside cut, copy and paste.
		this.registerEvent(
			this.app.workspace.on('editor-menu', (menu, editor, info) => {
				if (!editor.somethingSelected() || !info.file) return;
				const file = info.file;
				menu.addItem((item) =>
					item
						.setTitle('Vakum')
						.setIcon('sparkles')
						.setSection('selection')
						.onClick(() => void askInline(this, editor, file)),
				);
				menu.addItem((item) =>
					item
						.setTitle('Vakum New')
						.setIcon('columns-2')
						.setSection('selection')
						.onClick(() => void openFollowUp(this, editor, file)),
				);
			}),
		);

		this.addCommand({
			id: 'ask-inline',
			name: 'Ask about selection (answer below)',
			icon: 'sparkles',
			editorCheckCallback: (checking, editor, info) =>
				this.runOnSelection(checking, editor, info, askInline),
		});
		this.addCommand({
			id: 'ask-new',
			name: 'Ask a follow-up in a new note',
			icon: 'columns-2',
			editorCheckCallback: (checking, editor, info) =>
				this.runOnSelection(checking, editor, info, openFollowUp),
		});
		this.addCommand({
			id: 'choose-main-agent',
			name: 'Choose main agent',
			callback: () => new AgentPickerModal(this).open(),
		});
	}

	private runOnSelection(
		checking: boolean,
		editor: Editor,
		info: MarkdownFileInfo,
		action: typeof askInline,
	): boolean {
		if (!editor.somethingSelected() || !info.file) return false;
		if (!checking) void action(this, editor, info.file);
		return true;
	}

	/** The main agent, or the first one if the main agent was removed. */
	getMainAgent(): AgentConfig | undefined {
		const { agents, mainAgentId } = this.settings;
		return agents.find((agent) => agent.id === mainAgentId) ?? agents[0];
	}

	/** Like {@link getMainAgent}, but tells the user what to do when there is none. */
	requireMainAgent(): AgentConfig | undefined {
		const agent = this.getMainAgent();
		if (!agent) {
			new Notice('Add an AI agent in Settings → Vakum first.');
		} else if (!agent.model) {
			new Notice(`Set a model for ${agent.name} in Settings → Vakum.`);
			return undefined;
		}
		return agent;
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<VakumSettings>,
		);
		this.settings.agents = [...this.settings.agents];
		const { agents } = this.settings;
		if (!agents.some((agent) => agent.id === this.settings.mainAgentId)) {
			this.settings.mainAgentId = agents[0]?.id ?? '';
		}
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
