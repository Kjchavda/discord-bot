import {
	ChannelType,
	MessageFlags,
	PermissionFlagsBits,
	SlashCommandBuilder,
} from 'discord.js';

import { clearCategoryId, getCategoryId, setCategoryId } from '../../db/database.js';

/** @type {import('../../types.js').SlashCommand['data']} */
export const data = new SlashCommandBuilder()
	.setName('settings')
	.setDescription('Configure voice room categories')
	.setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
	.addSubcommandGroup((group) =>
		group
			.setName('category')
			.setDescription('Configure voice room categories')
			.addSubcommand((subcommand) =>
				subcommand
					.setName('set')
					.setDescription('Set a voice room category')
					.addStringOption((option) =>
						option
							.setName('type')
							.setDescription('The room type')
							.setRequired(true)
							.addChoices(
								{ name: 'Focus Rooms', value: 'focus' },
								{ name: 'Pomodoro Rooms', value: 'pomo' },
							),
					)
					.addChannelOption((option) =>
						option
							.setName('category')
							.setDescription('The category where rooms will be created')
							.addChannelTypes(ChannelType.GuildCategory)
							.setRequired(true),
					),
			)
			.addSubcommand((subcommand) =>
				subcommand
					.setName('clear')
					.setDescription('Clear a voice room category')
					.addStringOption((option) =>
						option
							.setName('type')
							.setDescription('The room type')
							.setRequired(true)
							.addChoices(
								{ name: 'Focus Rooms', value: 'focus' },
								{ name: 'Pomodoro Rooms', value: 'pomo' },
							),
					),
			)
			.addSubcommand((subcommand) =>
				subcommand
					.setName('view')
					.setDescription('View configured voice room categories'),
			),
	);

/** @type {import('../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
	if (!interaction.inGuild()) {
		return interaction.reply({
			content: 'Settings can only be used in a server.',
			flags: MessageFlags.Ephemeral,
		});
	}

	const subcommand = interaction.options.getSubcommand();

	if (subcommand === 'set') {
		const roomType = interaction.options.getString('type', true);
		const category = interaction.options.getChannel('category', true);
		setCategoryId(roomType, interaction.guildId, category.id);

		return interaction.reply({
			content: `The ${roomType === 'focus' ? 'Focus' : 'Pomodoro'} room category is now **${category.name}**.`,
			flags: MessageFlags.Ephemeral,
		});
	}

	if (subcommand === 'clear') {
		const roomType = interaction.options.getString('type', true);
		clearCategoryId(roomType, interaction.guildId);

		return interaction.reply({
			content: `The ${roomType === 'focus' ? 'Focus' : 'Pomodoro'} room category has been cleared.`,
			flags: MessageFlags.Ephemeral,
		});
	}

	if (subcommand === 'view') {
		const focusCategoryId = getCategoryId('focus', interaction.guildId);
		const pomoCategoryId = getCategoryId('pomo', interaction.guildId);

		const formatCategory = (id) => {
			if (!id) return 'Not set';
			const channel = interaction.guild.channels.cache.get(id);
			return channel ? `**${channel.name}** (\`${id}\`)` : `Deleted category (\`${id}\`)`;
		};

		return interaction.reply({
			content: [
				`**Focus Rooms:** ${formatCategory(focusCategoryId)}`,
				`**Pomodoro Rooms:** ${formatCategory(pomoCategoryId)}`,
			].join('\n'),
			flags: MessageFlags.Ephemeral,
		});
	}
}