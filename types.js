/**
 * @typedef {import('discord.js').ChatInputCommandInteraction} ChatInputCommandInteraction
 */

/**
 * @typedef {Object} SlashCommand
 * @property {import('discord.js').SlashCommandBuilder | import('discord.js').SlashCommandSubcommandsOnlyBuilder | import('discord.js').SlashCommandOptionsOnlyBuilder} data
 * @property {(interaction: ChatInputCommandInteraction) => Promise<void>} execute
 */

/**
 * @typedef {Object} PomoTask
 * @property {string} id
 * @property {string} text
 * @property {boolean} completed
 */

/**
 * @typedef {Object} PomoSession
 * @property {string} guildId
 * @property {string} ownerId - Identifies who can end the Pomo room (`interaction.user.id`).
 * @property {string} topic - Clean base name without 🔴 [Work] / 🟢 [Break] prefixes (default: "Study Sprint").
 * @property {'work' | 'break'} phase - Current sprint phase.
 * @property {number} workMinutes - Length of each work block in minutes (default: 25).
 * @property {number} breakMinutes - Length of each break block in minutes (default: 5).
 * @property {number} cyclesCompleted - Increments each time a 'work' block finishes (starts at 0).
 * @property {number} endsAt - Unix timestamp in ms (`Date.now() + ms`) when the current phase flips.
 * @property {NodeJS.Timeout | null} phaseTimer - `setTimeout` handle for the next phase transition.
 * @property {NodeJS.Timeout | null} cleanupTimer - `setTimeout` handle used by `voiceStateUpdate` when the room empties.
 * @property {Map<string, PomoTask[]>} todos - Per-user task lists (`userId -> PomoTask[]`).
 */

/**
 * @typedef {Map<string, PomoSession>} PomoSessionMap - Keyed by `channel.id`.
 */

export {};