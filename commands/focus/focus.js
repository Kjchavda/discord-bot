import {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import { getCategoryId } from '../../db/database.js';

/** @type {import('../../types.js').SlashCommand['data']} */
export const data = new SlashCommandBuilder()
  .setName("focus")
  .setDescription("Focus commands")
  .addSubcommand((subcommand) =>
    subcommand
      .setName("start")
      .setDescription("Creates a new temporary voice channel")
      .addStringOption((option) =>
        option.setName("topic").setDescription("Set the topic for the session"),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName("status")
      .setDescription("View the status of voice channels"),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName("end")
      .setDescription("End your active focus room"),
  );

/** @type {import('../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
  if (!interaction.inGuild()) {
    return interaction.reply({
      content: "Focus commands can only be used in a server.",
      flags: MessageFlags.Ephemeral,
    });
  }

  const subcommand = interaction.options.getSubcommand();
  const sessions = interaction.client.focusSessions;

  if (subcommand === "start") {
    const parentId =
      getCategoryId('focus', interaction.guildId) ?? process.env.devParentId;
    if (!parentId) {
      return interaction.reply({
        content:
          "An admin must set the Focus category with `/settings category set` before you can start a room.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const user = interaction.user;

    // Enforce 1 active focus room per user
    for (const [existingChannelId, existingSession] of sessions) {
      if (
        existingSession.guildId === interaction.guildId &&
        existingSession.ownerId === user.id
      ) {
        return interaction.reply({
          content: `You already have an active focus room (<#${existingChannelId}>). Run \`/focus end\` before starting a new one.`,
          flags: MessageFlags.Ephemeral,
        });
      }
    }

    const topic = interaction.options.getString("topic") ?? "Random topic";

    try {
      const channel = await interaction.guild.channels.create({
        name: topic,
        parent: parentId,
        type: ChannelType.GuildVoice,
        permissionOverwrites: [
          {
            id: user.id,
            allow: [
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.Connect,
            ],
          },
        ],
      });

      sessions.set(channel.id, {
        guildId: interaction.guildId,
        ownerId: user.id,
        topic: topic,
        startedAt: Date.now(),
        cleanupTimer: null,
      });

      await interaction.reply(`Created voice channel: ${channel}`);
    } catch (error) {
      console.error(error);
      await interaction.reply({
        content:
          "Failed to create the voice channel. Check my Manage Channels permission.",
        flags: MessageFlags.Ephemeral,
      });
    }
  }

  if (subcommand === "status") {
    const guildEntries = [];
    for (const [channelId, session] of sessions) {
      if (session.guildId === interaction.guildId) {
        guildEntries.push([channelId, session]);
      }
    }

    if (guildEntries.length === 0) {
      return interaction.reply("No active focus rooms.");
    }

    const lines = ["**Channel** | **Topic** | **Elapsed**"];

    for (const [channelId, session] of guildEntries) {
      const elapsedMinutes = Math.floor((Date.now() - session.startedAt) / 60_000);
      lines.push(`<#${channelId}> | ${session.topic} | ${elapsedMinutes}m`);
    }

    await interaction.reply(lines.join("\n"));
  }

  if (subcommand === "end") {
    // Find the active room owned by the user (works whether they are in voice or not)
    let targetChannelId = null;
    let targetSession = null;

    for (const [channelId, session] of sessions) {
      if (
        session.guildId === interaction.guildId &&
        session.ownerId === interaction.user.id
      ) {
        targetChannelId = channelId;
        targetSession = session;
        break;
      }
    }

    if (!targetSession) {
      return interaction.reply({
        content: "You don't have an active focus room to end.",
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      // 1. Cancel any pending auto-cleanup timer
      if (targetSession.cleanupTimer) {
        clearTimeout(targetSession.cleanupTimer);
      }

      // 2. Remove from state BEFORE deleting the channel so voiceStateUpdate ignores it
      sessions.delete(targetChannelId);

      // 3. Delete the channel if it still exists
      const channel = interaction.guild.channels.cache.get(targetChannelId);
      if (channel) {
        await channel.delete("User request to end focus room.");
      }

      const totalMinutes = Math.floor((Date.now() - targetSession.startedAt) / 60_000);
      await interaction.reply(
        `Ended focus room **${targetSession.topic}** (${totalMinutes}m).`
      );
    } catch (error) {
      console.error(error);
      await interaction.reply({
        content:
          "Failed to delete the voice channel. Check my Manage Channels permission.",
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}