# Open the local ADK page

**Status:** Draft
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-12-08

This page is for this **kassis-adk** checkout on Windows. `kassis-addon` is not on the PATH here. PowerShell will not run a program from the current folder unless the name starts with `.\`. The file `packages/addon-cli/bin/kassis-addon.mjs` loads `packages/addon-cli/lib/` when that folder exists. That packed copy can be older than this checkout and can omit `ui`, so it prints the command list and returns to the prompt.

## Start

From the repository root `C:\Users\Joe Assaf\Documents\GitHub\kassis-adk`:

```powershell
node --experimental-strip-types tools/adk/kassis-addon.mjs ui "C:\path\to\the-addon"
```

Replace `C:\path\to\the-addon` with the addon folder. That folder is the one that contains `brd\` and `.kassis\`. Omit the path only when the shell is already inside that addon folder. Do not use the `kassis-adk` folder itself, and do not use `packages\addon-cli\bin`.

The command prints one line, `http://127.0.0.1:<port>/`, and then waits. The prompt does not come back. Open that address in the browser. Leave this terminal open.

The page has three sections. **Settings** holds the folder where new addons are created and the agent (endpoint, model, key, and a health check). **Create New Addon** makes a new folder under that path, installs the Kassis packages, then walks the steps. **Addons List** shows each addon as draft, published, or revoked. Open one to continue it. The folder you passed on the command line is the addon that is open when the page starts. Restart the page after this checkout changes.

## Stop

The page is that same terminal. It does not open a second command window.

- The prompt is back, and the last line is not an `http://127.0.0.1:` address: the page is not running. Nothing has to be stopped.
- The prompt is not back, and the last line is the address: press Ctrl+C in that terminal.

If the terminal was closed and the page is still open in the browser, stop the Node process:

```powershell
Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
  Where-Object { $_.CommandLine -like '*kassis-addon*' } |
  Select-Object ProcessId, CommandLine
```

Then stop the printed process id:

```powershell
Stop-Process -Id <pid>
```

## Ship token

`KASSIS_ADK_TOKEN` is not a file in this repo and not a key under `~\.kassis\keys`. Those files sign the addon. The token is an API key that the running Kassis site shows once.

On the local site (`http://localhost` while `kassis-nginx` is on port 80):

1. Sign in as an administrator.
2. Open `http://localhost/settings/mcp`.
3. Tick the option that includes write access.
4. Create the key.
5. Copy `KASSIS_PLUGIN_API_KEY` from the box on that page. Closing the page hides it. Create another key if you did not copy it.

Stop the ADK page, then in that same PowerShell window:

```powershell
$env:KASSIS_ADK_TOKEN = "<the copied key>"
node --experimental-strip-types tools/adk/kassis-addon.mjs ui "C:\Users\Joe Assaf\Documents\Kassis Addons\calculator"
```

`kassis-addon dev` is a different host image. It is not required when `kassis-nginx` is already serving port 80. **Instance URL** is `http://localhost`.

## Model

The agent model is the **Model** field in **Settings**. OpenAI Luna is `gpt-6-luna`. GPT-6.2 is `gpt-6.2-sol` or `gpt-6.2-astra`. After changing it, click **Save agent**, then **Check health**. A GPT-6 model is called with medium reasoning effort. The key stays in `~\.kassis\adk-ui-agent.json`. Restart the page after that file is edited by hand.
