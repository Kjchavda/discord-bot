import { SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder().setName('ping').setDescription("Pong");

export async function execute(interaction){
    const response = await interaction.reply({
        content: 'Pinging...',
        withResponse: true
    });

    const roundTripLatency = response.resource.message.createdTimestamp - interaction.createdTimestamp;

    await interaction.editReply(
        `Pong! \nRoundtrip Latency: **${roundTripLatency}ms**`
    );
};