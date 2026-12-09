# Vakum

Ask AI about selected text without leaving your notes.

## Features

- **Vakum**: Select text and choose **Vakum**. The selection is sent as the prompt and the answer is written in Markdown directly below it.
- **Vakum New**: Select text and choose **Vakum New**. A split pane opens where you type a follow-up question. When you select **Ask**, the pane becomes a new untitled note with the highlighted text, your question and the answer. The selected text in the original note becomes a link to the new note, and the original note is sent as context.
- **Linked files are read**: Wikilinks, embeds and Markdown links in the selection (and in your follow-up question) are resolved. Notes and text files are included as text, PDFs are converted to text, and images are sent to the model so vision-capable models can see them.
- **Follow-ups keep their context**: Notes made by **Vakum New** store a `vakum-source` property. Using **Vakum** inside them also sends the original note.

Both actions are available:

- in the floating buttons shown under selected text (can be turned off),
- in the editor's right-click menu, next to cut, copy and paste,
- in the command palette, so you can bind hotkeys or add them to the mobile toolbar.

## Agents

Add as many agents as you like in **Settings → Vakum** and pick a **Main agent**. You can also switch with the **Vakum: Choose main agent** command.

| Preset | Notes |
| --- | --- |
| OpenAI | API key required |
| Anthropic (Claude) | API key required |
| Google Gemini | API key required |
| Big Pickle (OpenCode Zen) | OpenCode Zen API key, model `big-pickle` |
| OpenRouter | API key required; many models including Llama |
| Ollama | Local. Run `ollama pull llama3.2` and keep Ollama running |
| LM Studio | Local. Start the LM Studio server |
| Custom | Any OpenAI-compatible endpoint |

API keys are stored in Obsidian's keychain (secret storage), not in the plugin's `data.json`. Requires Obsidian 1.11.4 or later.

## Privacy and network use

Vakum makes network requests only when you run **Vakum** or **Vakum New**, and only to the agent you configured. Each request includes:

- the selected text and your question,
- the current note (configurable with **Include the current note**) or, for **Vakum New**, the original note,
- the content of files linked from the selection or question (notes, text files, PDF text, images).

With a local agent (Ollama, LM Studio) nothing leaves your machine. With a cloud agent, this content is sent to that provider and handled under its terms. There is no telemetry.

## Development

```bash
npm install
npm run dev     # watch
npm run build   # production build
npm run lint
```
