import {
    ChannelType,
    MessageFlags,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from "discord.js";

import { getCategoryId } from '../../db/database.js';

function findSessionByOwner(sessions, guildId, userId) {
    for (const [channelId, session] of sessions) {
        if (session.guildId === guildId && session.ownerId === userId) {
            return [channelId, session];
        }
    }
    return null;
}

async function startPhase(channel, session, nextPhase, skipRename = false) {
    const mins = nextPhase === "work" ? session.workMinutes : session.breakMinutes;
    const durationMs = mins * 60_000;
    session.phase = nextPhase;
    session.endsAt = Date.now() + durationMs;

    const prefix = nextPhase === "work" ? "🔴 [Work]" : "🟢 [Break]";

    if (!skipRename) {
        await channel.setName(`${prefix} ${session.topic}`).catch(() => {});
    }

    const unix = Math.floor(session.endsAt / 1000);
    const msg =
        nextPhase === "work"
            ? `🔴 **Work block (${mins}m)** started! Mute up and focus — break begins <t:${unix}:R>.`
            : `🟢 **Break time (${mins}m)**! Unmute, stretch, and check off tasks — work resumes <t:${unix}:R>.`;

    await channel.send(msg).catch(() => {});

    if (session.phaseTimer) {
        clearTimeout(session.phaseTimer);
    }

    session.phaseTimer = setTimeout(async () => {
        if (!channel.client.pomoSessions.has(channel.id)) return;

        if (nextPhase === "work") {
            session.cyclesCompleted++;
            await startPhase(channel, session, "break");
        } else if (nextPhase === "break") {
            await startPhase(channel, session, "work");
        }
    }, durationMs);
}

/** @type {import('../../types.js').SlashCommand['data']} */
export const data = new SlashCommandBuilder()
    .setName("pomo")
    .setDescription("Pomodoro commands")
    .addSubcommand((subcommand) =>
        subcommand
            .setName("start")
            .setDescription("Creates a new temporary voice channel with work/break pattern")
            .addStringOption((option) =>
                option.setName("topic").setDescription("Set the topic for the session"),
            )
            .addIntegerOption((option) =>
                option
                    .setName("work")
                    .setDescription("Set the work timer in minutes (default 25m)")
                    .setMinValue(5)
                    .setMaxValue(120),
            )
            .addIntegerOption((option) =>
                option
                    .setName("break")
                    .setDescription("Set the break timer in minutes (default 5m)")
                    .setMinValue(1)
                    .setMaxValue(60),
            ),
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("status")
            .setDescription("View the status of pomodoro voice channels"),
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("end")
            .setDescription("End your active pomodoro session."),
    );

/** @type {import('../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
    if (!interaction.inGuild()) {
        return interaction.reply({
            content: "Pomodoro commands can only be used in a server.",
            flags: MessageFlags.Ephemeral,
        });
    }

    /** @type {import('../../types.js').PomoSessionMap} */
    const sessions = interaction.client.pomoSessions;
    const focusSessions = interaction.client.focusSessions;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === "start") {
        const parentId =
            getCategoryId('pomo', interaction.guildId) ?? process.env.devParentId;
        if (!parentId) {
            return interaction.reply({
                content:
                    "An admin must set the Pomodoro category with `/settings category set` before you can start a room.",
                flags: MessageFlags.Ephemeral,
            });
        }

        const user = interaction.user;

        const existingPomo = findSessionByOwner(sessions, interaction.guildId, user.id);
        if (existingPomo) {
            return interaction.reply({
                content: `You already have an active Pomodoro room (<#${existingPomo[0]}>). Run \`/pomo end\` before starting a new one.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        if (focusSessions) {
            const existingFocus = findSessionByOwner(focusSessions, interaction.guildId, user.id);
            if (existingFocus) {
                return interaction.reply({
                    content: `You already have an active focus room (<#${existingFocus[0]}>). Run \`/focus end\` before starting a Pomodoro room.`,
                    flags: MessageFlags.Ephemeral,
                });
            }
        }

        const topic = interaction.options.getString("topic") ?? "Random topic";
        const workMins = interaction.options.getInteger("work") ?? 25;
        const breakMins = interaction.options.getInteger("break") ?? 5;

        try {
            await interaction.deferReply();

            const channel = await interaction.guild.channels.create({
                name: `🔴 [Work] ${topic}`,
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

            const session = {
                guildId: interaction.guildId,
                ownerId: user.id,
                topic: topic,
                phase: "work",
                workMinutes: workMins,
                breakMinutes: breakMins,
                cyclesCompleted: 0,
                endsAt: null,
                phaseTimer: null,
                cleanupTimer: null,
            };
            sessions.set(channel.id, session);

            await interaction.editReply(
                `Created Pomodoro room ${channel} (${workMins}m work / ${breakMins}m break).`,
            );

            await startPhase(channel, session, "work", true);
        } catch (error) {
            console.error(error);
            const errorPayload = {
                content:
                    "Failed to create the voice channel. Check my Manage Channels permission.",
                flags: MessageFlags.Ephemeral,
            };

            if (interaction.deferred || interaction.replied) {
                await interaction.followUp(errorPayload);
            } else {
                await interaction.reply(errorPayload);
            }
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
            return interaction.reply("No active Pomodoro sessions.");
        }

        const lines = [
            "**Channel** | **Topic** | **Phase** | **Next phase** | **Cycles**",
        ];

        for (const [channelId, session] of guildEntries) {
            const nextPhase = session.endsAt
                ? `<t:${Math.floor(session.endsAt / 1000)}:R>`
                : "Starting";
            lines.push(
                `<#${channelId}> | ${session.topic} | ${session.phase} | ${nextPhase} | ${session.cyclesCompleted}`,
            );
        }

        return interaction.reply(lines.join("\n"));
    }

    if (subcommand === "end") {
        const match = findSessionByOwner(sessions, interaction.guildId, interaction.user.id);

        if (!match) {
            return interaction.reply({
                content: "You don't have an active Pomodoro session to end.",
                flags: MessageFlags.Ephemeral,
            });
        }

        const [targetChannelId, targetSession] = match;

        try {
            if (targetSession.cleanupTimer) {
                clearTimeout(targetSession.cleanupTimer);
            }
            if (targetSession.phaseTimer) {
                clearTimeout(targetSession.phaseTimer);
            }

            sessions.delete(targetChannelId);

            const channel = interaction.guild.channels.cache.get(targetChannelId);
            if (channel) {
                await channel.delete("User request to end Pomodoro session.");
            }

            return interaction.reply(
                `Ended Pomodoro session **${targetSession.topic}** (${targetSession.cyclesCompleted} ${targetSession.cyclesCompleted === 1 ? "cycle" : "cycles"} completed).`,
            );
        } catch (error) {
            console.error(error);
            return interaction.reply({
                content:
                    "Failed to delete the voice channel. Check my Manage Channels permission.",
                flags: MessageFlags.Ephemeral,
            });
        }
    }
}