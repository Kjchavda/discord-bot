import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { REST, Routes } from 'discord.js';

const {
	DISCORD_TOKEN: token,
	CLIENT_ID: clientId, // Update these names if your .env uses camelCase (clientId / guildId)
	GUILD_ID: guildId,
} = process.env;

// Parse CLI flags: `node deploy-commands.js --prod` or `-p`
const { values } = parseArgs({
	options: {
		prod: {
			type: 'boolean',
			short: 'p',
			default: false,
		},
	},
});

const isProd = values.prod;

if (!token || !clientId || (!isProd && !guildId)) {
	console.error(
		`[ERROR] Missing required environment variables for ${isProd ? 'production' : 'guild'} deployment.`,
	);
	process.exit(1);
}

const commands = [];
const foldersPath = join(import.meta.dirname, 'commands');
const commandFolders = readdirSync(foldersPath);

for (const folder of commandFolders) {
	const commandsPath = join(foldersPath, folder);
	const commandFiles = readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

	for (const file of commandFiles) {
		const filePath = join(commandsPath, file);
		const command = await import(pathToFileURL(filePath).href);

		if ('data' in command && 'execute' in command) {
			commands.push(command.data.toJSON());
		} else {
			console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
		}
	}
}

const rest = new REST().setToken(token);

(async () => {
	try {
		const scope = isProd ? 'GLOBAL (prod)' : `GUILD (${guildId})`;
		console.log(`Started refreshing ${commands.length} ${scope} application (/) commands.`);

		const route = isProd
			? Routes.applicationCommands(clientId)
			: Routes.applicationGuildCommands(clientId, guildId);

		const data = await rest.put(route, { body: commands });

		console.log(`Successfully reloaded ${data.length} ${scope} application (/) commands.`);
	} catch (error) {
		console.error(error);
	}
})();