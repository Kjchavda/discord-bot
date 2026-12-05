/**
 * @typedef {import('discord.js').ChatInputCommandInteraction} ChatInputCommandInteraction
 */

/**
 * @typedef {Object} SlashCommand
 * @property {import('discord.js').SlashCommandBuilder | import('discord.js').SlashCommandSubcommandsOnlyBuilder | import('discord.js').SlashCommandOptionsOnlyBuilder} data
 * @property {(interaction: ChatInputCommandInteraction) => Promise<void>} execute
 */

export {};