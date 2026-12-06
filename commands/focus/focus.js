import {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

const { devParentId: parentId } = process.env;      //TODO: refactor to parse parentId from settings set by admins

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
      .setDescription("View the status of voice channels")
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName("end")
      .setDescription("End the voice channel")
  );;

/** @type {import '../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();
  if (subcommand === "start") {
    const topic = interaction.options.getString("topic") ?? "Random topic";

    const user = interaction.user;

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

      await Promise.all(
        [interaction.reply(`Created voice channel: ${channel}`),
        interaction.client.focusSessions.set(
          channel.id, {
          ownerId: user.id,
          topic: topic,
          startedAt: Date.now(),
          cleanupTimer: null
        }
        )]
      );


    } catch (error) {
      console.error(error);
      await interaction.reply({
        content:
          "Failed to create the voice channel. Check my Manage Channels permission.",
        flags: MessageFlags.Ephemeral,
      });
    }
    // await interaction.reply(
    //     `This should create a voice channel with name ${topic}`
    // );
  }

  if (subcommand === "status") {
    const sessions = interaction.client.focusSessions;

    if (sessions.size === 0) {
      await interaction.reply(`No active focus rooms`);
    } else {
      const lines = [];

      for (const [channelId, session] of sessions) {
        const elapsedTime = Math.floor((Date.now() - session.startedAt) / 60000);
        lines.push(`-----Channel----- | -----Topic----- | Time`);
        lines.push(`<#${channelId}> | ${session.topic} | ${elapsedTime}`);
      }

      const response = lines.join('\n');

      await interaction.reply(`${response}`);
    }
  }

  if (subcommand === "end") {
    const currChannel = interaction.member.voice.channel;
    const sessions = interaction.client.focusSessions;
    if (!currChannel) {
      return await interaction.reply({
        content:
          "Failed to end the voice channel. You aren't in any focus session currently.",
        flags: MessageFlags.Ephemeral,
      });
    } else if (!sessions.get(currChannel.id)) {
      return await interaction.reply({
        content: "Not an existing focus room",
        flags: MessageFlags.Ephemeral,
      });
    }

    const session = sessions.get(currChannel.id);

    if (session.ownerId !== interaction.user.id) {
      await interaction.reply({
        content: "You did not start this focus room, you cannot end it.",
        flags: MessageFlags.Ephemeral,
      });
    }

    if (session.ownerId === interaction.user.id) {
      try {
        await interaction.guild.channels.delete(
          currChannel.id,
          'User request to end focus room.'
        );

        await Promise.all(
          [
            interaction.client.focusSessions.delete(currChannel.id),
            interaction.reply(`Channel succesfully deleted`)
          ]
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
}
