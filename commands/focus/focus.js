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
    );

/** @type {import '../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === "start") {
        const topic = interaction.options.getString("topic") ?? "Random topic";

        const server = interaction.guild;

        try {
            const channel = await interaction.guild.channels.create({
                name: topic,
                parent: parentId,
                type: ChannelType.GuildVoice,
                permissionOverwrites: [
                    {
                        id: interaction.user.id,
                        allow: [
                            PermissionFlagsBits.ManageChannels,
                            PermissionFlagsBits.Connect,
                        ],
                    },
                ],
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
        // await interaction.reply(
        //     `This should create a voice channel with name ${topic}`
        // );
    }
}
